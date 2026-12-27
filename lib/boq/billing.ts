/**
 * The one billing formula for BOQ items. Waste and markup are both billable, and GST is applied once:
 *
 *     quantity × rate × (1 + waste) × (1 + markup), then GST at the item's own tax rate
 *
 * Do not bill from `boq_items.amount`: that database column already includes waste and GST.
 * Waste and markup go into the unit rate (rounded to paise), so an invoice line is exactly quantity × rate.
 */
type Numeric = number | string | null | undefined;

export type BillableItem = {
    quantity?: Numeric;
    rate?: Numeric;
    wastePercent?: Numeric;
    waste_percent?: Numeric;
    taxPercent?: Numeric;
    tax_percent?: Numeric;
};

export const DEFAULT_TAX_PERCENT = 18;

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** A stored 0 is a real value; only a missing or unreadable one takes the fallback. */
const num = (value: Numeric, fallback: number) =>
    value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? fallback : Number(value);

export function billableLine(item: BillableItem, markupPercent: Numeric) {
    const quantity = num(item.quantity, 0);
    const rate = num(item.rate, 0);
    const waste = num(item.wastePercent ?? item.waste_percent, 0);
    const taxRate = num(item.taxPercent ?? item.tax_percent, DEFAULT_TAX_PERCENT);
    const withWaste = rate * (1 + waste / 100);
    const billedRate = round2(withWaste * (1 + num(markupPercent, 0) / 100));
    const cost = round2(quantity * withWaste);
    const taxable = round2(quantity * billedRate);
    const tax = round2((taxable * taxRate) / 100);
    return { quantity, billedRate, cost, markup: round2(taxable - cost), taxable, taxRate, tax, total: round2(taxable + tax) };
}

/** Totals for a set of items. `taxRate` is null when the items carry different rates. */
export function boqBilling(items: BillableItem[], markupPercent: Numeric) {
    const lines = items.map((item) => billableLine(item, markupPercent));
    const sum = (key: "cost" | "markup" | "taxable" | "tax") => round2(lines.reduce((total, line) => total + line[key], 0));
    const taxable = sum("taxable");
    const tax = sum("tax");
    const rates = new Set(lines.map((line) => line.taxRate));
    return {
        lines,
        subtotal: sum("cost"),
        markup: sum("markup"),
        taxable,
        tax,
        total: round2(taxable + tax),
        taxRate: rates.size === 1 ? lines[0].taxRate : null,
    };
}
