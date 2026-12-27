import { describe, expect, it } from "vitest";
import { compareAndSet } from "../lib/server/compare-and-set";

type Row = { names: string[]; updated_at: string };

function store() {
  let row: Row = { names: [], updated_at: "0" };
  return {
    get row() { return row; },
    read: async () => ({ ...row, names: [...row.names] }),
    write: async (values: Record<string, unknown>, expected: string) => {
      if (row.updated_at !== expected) return { row: null, failed: false };
      // No trigger here: the version moves only because compareAndSet sends it
      row = { ...row, ...(values as Partial<Row>) };
      return { row, failed: false };
    },
  };
}

const add = (db: ReturnType<typeof store>, name: string) =>
  compareAndSet<Row>({ read: db.read, write: db.write, change: (r) => ({ values: { names: [...r.names, name] } }) });

describe("compare-and-set for JSON stored in a description", () => {
  it("keeps both changes when two writers read the same version", async () => {
    const db = store();
    const results = await Promise.all([add(db, "Wardrobes"), add(db, "Lofts")]);
    expect(results.map((r) => r.status)).toEqual(["saved", "saved"]);
    expect([...db.row.names].sort()).toEqual(["Lofts", "Wardrobes"]);
  });

  it("gives up with a conflict instead of overwriting", async () => {
    const db = store();
    const result = await compareAndSet<Row>({
      read: db.read,
      change: () => ({ values: { names: ["mine"] } }),
      write: async () => ({ row: null, failed: false }),
      attempts: 3,
    });
    expect(result.status).toBe("conflict");
    expect(db.row.names).toEqual([]);
  });

  it("writes nothing when the change stops, or the row is gone", async () => {
    const db = store();
    const stopped = await compareAndSet<Row, string>({ read: db.read, write: db.write, change: () => ({ stop: "duplicate" }) });
    expect(stopped).toEqual({ status: "stopped", value: "duplicate" });
    const missing = await compareAndSet<Row>({ read: async () => null, write: db.write, change: () => ({ values: {} }) });
    expect(missing.status).toBe("missing");
    expect(db.row.updated_at).toBe("0");
  });
});
