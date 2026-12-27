/**
 * Read, change and write a row only if nobody else wrote it in between.
 * `updated_at` is the version. Each write sets it here, so the guard holds even
 * if a table's touch trigger is missing (where there is one, it overrides this).
 */
export type CasOutcome<Row, Stop> =
  | { status: "saved"; row: Row }
  | { status: "stopped"; value: Stop }
  | { status: "missing" }
  | { status: "conflict" }
  | { status: "error" };

export async function compareAndSet<Row extends { updated_at: string }, Stop = never>(options: {
  read: () => Promise<Row | null>;
  /** Runs again on every retry, against the freshly read row */
  change: (row: Row) => { values: Record<string, unknown> } | { stop: Stop };
  /** Must update only where updated_at still equals `expected`, returning null if nothing matched */
  write: (values: Record<string, unknown>, expected: string) => Promise<{ row: Row | null; failed: boolean }>;
  attempts?: number;
}): Promise<CasOutcome<Row, Stop>> {
  const attempts = options.attempts ?? 5;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const current = await options.read();
    if (!current) return { status: "missing" };
    const next = options.change(current);
    if ("stop" in next) return { status: "stopped", value: next.stop };
    // Never stamp the version we just read, even within the same millisecond
    const stamp = new Date(Math.max(Date.now(), (Date.parse(current.updated_at) || 0) + 1)).toISOString();
    const written = await options.write({ ...next.values, updated_at: stamp }, current.updated_at);
    if (written.failed) return { status: "error" };
    if (written.row) return { status: "saved", row: written.row };
    // Someone else got there first: wait a moment, unevenly, and start over
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 40 * (attempt + 1)));
  }
  return { status: "conflict" };
}
