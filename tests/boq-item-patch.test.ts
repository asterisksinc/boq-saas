import { describe, expect, it } from "vitest";
import { boqItemPatchSchema } from "../lib/api/validation";

describe("BOQ item partial update (figma #117)", () => {
  it("changes only what was sent", () => {
    // zod 4 fills defaults inside .partial(), which reset waste to 0 and tax to 18
    expect(boqItemPatchSchema.parse({ quantity: 3 })).toEqual({ quantity: 3 });
    expect(boqItemPatchSchema.parse({ rate: 1500 })).toEqual({ rate: 1500 });
  });

  it("keeps the create rules", () => {
    expect(() => boqItemPatchSchema.parse({ quantity: 0 })).toThrow();
    expect(() => boqItemPatchSchema.parse({ rate: -1 })).toThrow();
    expect(() => boqItemPatchSchema.parse({ amount: 5 })).toThrow();
  });
});
