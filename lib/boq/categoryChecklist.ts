import checklist from "./category-checklist.json";

/** The system categories (figma #102). Edit category-checklist.json, not this file. */
export const SYSTEM_CATEGORIES: { name: string; subcategories: string[] }[] = checklist.categories;

const key = (name: string) => name.trim().toLowerCase();

/**
 * The cards to offer: the system list, then the workspace's own top-level costing
 * categories. The defaults that Costing seeds itself are left out: they repeat the list.
 */
export function categoryOptions(costing: { name: string; parent_id: string | null }[]): string[] {
    const options = SYSTEM_CATEGORIES.map((c) => c.name);
    const seen = new Set([...options, ...checklist.hiddenCostingNames].map(key));
    for (const category of costing) {
        if (category.parent_id || seen.has(key(category.name))) continue;
        seen.add(key(category.name));
        options.push(category.name);
    }
    return options;
}

/** Rows for adding several categories to a room at once, or the names that are already there. */
export function planCategoryInsert(names: string[], existing: { name: string; sort_order: number | null }[]) {
    const taken = new Set(existing.map((c) => key(c.name)));
    // Reversed so that the first spelling of a repeated name is the one kept
  const unique = [...new Map([...names].reverse().map((n) => [key(n), n.trim()])).values()].reverse();
    const duplicates = unique.filter((n) => taken.has(key(n)));
    const last = existing.reduce((max, c) => Math.max(max, c.sort_order ?? 0), 0);
    return { duplicates, rows: unique.map((name, i) => ({ name, sort_order: last + i + 1 })) };
}
