import { describe, expect, it } from "vitest";
import { moodBoardPatchSchema } from "../lib/api/validation";

describe("mood board partial update", () => {
  it("leaves categories and images alone when they are not sent", () => {
    expect(moodBoardPatchSchema.parse({ status: "ARCHIVED" })).toEqual({ status: "ARCHIVED" });
    expect(moodBoardPatchSchema.parse({ coverImage: null })).toEqual({ coverImage: null });
  });

  it("can still empty them on purpose", () => {
    expect(moodBoardPatchSchema.parse({ images: [] })).toEqual({ images: [] });
  });
});
