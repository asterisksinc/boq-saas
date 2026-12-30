/** Data shapes for the small product scenes drawn by components/illustrations/Scene.tsx. All values are sample data. */
export type SceneSpec =
  | { kind: "table"; title: string; badge?: string; head: string[]; rows: string[][]; total?: [string, string] }
  | { kind: "list"; title: string; badge?: string; rows: [title: string, sub: string, pill?: string][] }
  | { kind: "form"; title: string; fields: [label: string, value: string][]; button: string }
  | { kind: "flow"; title: string; nodes: string[]; note: string }
  | { kind: "bars"; title: string; value: string; delta?: string; bars: [label: string, a: number, b: number][]; legend: [string, string] }
  | { kind: "area"; title: string; value: string; delta?: string; points: number[]; ticks: string[] }
  | { kind: "doc"; title: string; sub: string; rows: [string, string][]; total: [string, string]; stamp?: string; button?: string }
  | { kind: "chat"; title: string; rows: [side: "in" | "out", text: string][]; button?: string }
  | { kind: "tasks"; title: string; items: [label: string, done: boolean][] }
  | { kind: "stages"; title: string; steps: string[]; active: number; note: string }
  | { kind: "files"; title: string; badge?: string; items: [name: string, type: "folder" | "PDF" | "XLS" | "JPG" | "DWG"][] }
  | { kind: "search"; query: string; chips: string[]; rows: [title: string, sub: string, pill?: string][] }
  | { kind: "code"; title: string; sub: string; code: string; done: string }
  | { kind: "upload"; title: string; file: string; note: string; rows: [string, string][] }
  | { kind: "map"; title: string; pins: [label: string, x: number, y: number][] }
  | { kind: "board"; title: string; sub: string; mode?: "grid" | "edit" }
  | { kind: "scatter"; items: [label: string, x: number, y: number][]; missing: string };

export type Tone = "good" | "brand" | "warn" | "bad" | "mute";

const TONES: Record<string, Tone> = {
  Paid: "good", Approved: "good", Won: "good", Verified: "good", Done: "good", Matched: "good", Received: "good", Live: "good", Active: "good", Signed: "good", Completed: "good",
  Sent: "brand", Qualified: "brand", New: "brand", Shared: "brand", Current: "brand", "In progress": "brand", Review: "brand", Viewed: "brand", Contacted: "brand", Proposal: "brand",
  Pending: "warn", "Due soon": "warn", Changes: "warn", "No reply": "warn", "Changes asked": "warn", Planning: "warn",
  Overdue: "bad", Missing: "bad", Lost: "bad", Unknown: "bad",
};

/** Status colour for a pill label; unlisted labels are neutral. */
export const toneOf = (label: string): Tone => TONES[label] ?? "mute";
