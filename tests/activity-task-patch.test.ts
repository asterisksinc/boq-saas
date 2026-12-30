import { describe, expect, it } from "vitest";
import { activityTaskPatchSchema } from "../lib/api/validation";

describe("task partial update", () => {
  it("changes only what was sent", () => {
    expect(activityTaskPatchSchema.parse({ status: "completed" })).toEqual({ status: "completed" });
    expect(activityTaskPatchSchema.parse({ name: "Order tiles" })).toEqual({ name: "Order tiles" });
  });

  it("still validates", () => {
    expect(() => activityTaskPatchSchema.parse({ status: "nope" })).toThrow();
    expect(() => activityTaskPatchSchema.parse({})).toThrow();
  });
});
