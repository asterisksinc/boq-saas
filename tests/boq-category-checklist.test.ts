import { describe, expect, it } from "vitest";
import { SYSTEM_CATEGORIES, categoryOptions, planCategoryInsert } from "../lib/boq/categoryChecklist";

describe("BOQ category checklist (figma #102, #103)", () => {
  it("has the eleven system categories, each with a sub-category list to fill in", () => {
    expect(SYSTEM_CATEGORIES).toHaveLength(11);
    expect(SYSTEM_CATEGORIES.every((c) => Array.isArray(c.subcategories))).toBe(true);
  });

  it("adds the workspace's own top-level categories, not repeats or seeded defaults", () => {
    const options = categoryOptions([
      { name: "Glass Work", parent_id: null },
      { name: "waterproofing", parent_id: null },
      { name: "Lighting & Electrical", parent_id: null },
      { name: "Office Furniture", parent_id: "p1" },
    ]);
    expect(options.slice(11)).toEqual(["Glass Work"]);
  });

  it("reports names the room already has, ignoring case", () => {
    expect(planCategoryInsert(["Waterproofing", "Glass Work"], [{ name: "waterproofing", sort_order: 0 }]).duplicates).toEqual(["Waterproofing"]);
  });

  it("drops repeats in one request and keeps the picked order after existing rows", () => {
    const plan = planCategoryInsert(["B", " a ", "b", "A"], [{ name: "Old", sort_order: 4 }]);
    expect(plan.duplicates).toEqual([]);
    expect(plan.rows).toEqual([{ name: "B", sort_order: 5 }, { name: "a", sort_order: 6 }]);
  });
});
