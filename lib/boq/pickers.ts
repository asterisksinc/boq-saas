/** Figma #114 and #115: what the sub-category and item pickers offer, and what a picked item becomes. */
import { SYSTEM_CATEGORIES } from "./categoryChecklist";

export type PickerCategory = {
    id: string;
    parent_id: string | null;
    name: string;
    default_unit?: string | null;
    default_tax_percent?: number | string | null;
    default_waste_percent?: number | string | null;
};

export type PickerItem = {
    id: string;
    category_id: string | null;
    name: string;
    unit?: string | null;
    spec?: string | null;
    preferred_vendor?: string | null;
    selling_rate?: number | string | null;
    sellingRate?: number | string | null;
};

const key = (name: string) => name.trim().toLowerCase();

/** The costing categories whose items belong under a BOQ category or one of its sub-categories (matched by name). */
export function itemCategories(all: PickerCategory[], category: string, subcategory?: string | null): PickerCategory[] {
    if (subcategory) {
        const named = all.filter((c) => key(c.name) === key(subcategory));
        const under = named.filter((c) => all.some((p) => p.id === c.parent_id && key(p.name) === key(category)));
        return under.length ? under : named;
    }
    const own = all.filter((c) => key(c.name) === key(category));
    return [...own, ...all.filter((c) => !own.includes(c) && own.some((p) => p.id === c.parent_id))];
}

/** Sub-category names to tick: the costing children of the category, then the system checklist, minus those added. */
export function subcategoryOptions(all: PickerCategory[], category: string, existing: string[]): string[] {
    const parents = all.filter((c) => key(c.name) === key(category)).map((c) => c.id);
    const names = [
        ...all.filter((c) => c.parent_id && parents.includes(c.parent_id)).map((c) => c.name),
        ...(SYSTEM_CATEGORIES.find((c) => key(c.name) === key(category))?.subcategories ?? []),
    ];
    const seen = new Set(existing.map(key));
    return names.filter((name) => !seen.has(key(name)) && !!seen.add(key(name)));
}

export const sellingRate = (item: PickerItem) => Number(item.sellingRate ?? item.selling_rate) || 0;

/** Quantity 1 at the library's selling rate (markup is billed on top), waste and GST from the item's category. */
export function pickedItemPayload(item: PickerItem, all: PickerCategory[], subcategory?: { id: string; name: string } | null) {
    const category = all.find((c) => c.id === item.category_id);
    return {
        name: item.name,
        description: item.spec?.trim() || undefined,
        unit: item.unit || category?.default_unit || "Nos",
        quantity: 1,
        rate: sellingRate(item),
        wastePercent: Number(category?.default_waste_percent ?? 0),
        taxPercent: Number(category?.default_tax_percent ?? 18),
        subcategoryId: subcategory?.id,
        subcategoryName: subcategory?.name,
    };
}
