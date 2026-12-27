import { describe, expect, it } from "vitest";
import { itemCategories, pickedItemPayload, subcategoryOptions } from "@/lib/boq/pickers";

const categories = [
    { id: "a", parent_id: null, name: "Painting & Polishing", default_tax_percent: 12, default_waste_percent: 5, default_unit: "sqft" },
    { id: "b", parent_id: "a", name: "Primer" },
    { id: "c", parent_id: null, name: "Flooring" },
    { id: "d", parent_id: "c", name: "Primer" },
];

describe("item picker", () => {
    it("lists the category and its sub-categories", () => {
        expect(itemCategories(categories, "painting & polishing").map((c) => c.id)).toEqual(["a", "b"]);
    });

    it("keeps a sub-category to its own parent", () => {
        expect(itemCategories(categories, "Painting & Polishing", "primer").map((c) => c.id)).toEqual(["b"]);
    });

    it("lists nothing for a category the library does not have", () => {
        expect(itemCategories(categories, "Waterproofing")).toEqual([]);
    });

    it("adds quantity 1 at the selling rate, with the category's waste and tax", () => {
        const item = { id: "i", category_id: "a", name: "Emulsion", selling_rate: "250.00", spec: "Two coats" };
        expect(pickedItemPayload(item, categories, { id: "s", name: "Primer" })).toEqual({
            name: "Emulsion", description: "Two coats", unit: "sqft", quantity: 1, rate: 250,
            wastePercent: 5, taxPercent: 12, subcategoryId: "s", subcategoryName: "Primer",
        });
    });
});

describe("sub-category picker", () => {
    it("offers the costing children that are not added yet", () => {
        expect(subcategoryOptions(categories, "Painting & Polishing", [])).toEqual(["Primer"]);
        expect(subcategoryOptions(categories, "Painting & Polishing", ["primer"])).toEqual([]);
    });
});
