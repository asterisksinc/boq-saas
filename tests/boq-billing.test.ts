import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { billableLine, boqBilling } from "@/lib/boq/billing";

describe("billableLine", () => {
    it("bills waste", () => {
        // 10 × 100 × 1.10 = 1100, +18% GST
        expect(billableLine({ quantity: 10, rate: 100, wastePercent: 10, taxPercent: 18 }, 0)).toMatchObject({ billedRate: 110, taxable: 1100, tax: 198, total: 1298 });
    });

    it("bills markup on top of waste", () => {
        // 10 × 100 × 1.10 × 1.20 = 1320, +18% GST
        expect(billableLine({ quantity: 10, rate: 100, wastePercent: 10, taxPercent: 18 }, 20)).toMatchObject({ billedRate: 132, cost: 1100, markup: 220, taxable: 1320, tax: 237.6, total: 1557.6 });
    });

    it("reads database column names and numeric strings", () => {
        expect(billableLine({ quantity: "2", rate: "50.00", waste_percent: "5", tax_percent: "12" }, "10")).toMatchObject({ billedRate: 57.75, taxable: 115.5, tax: 13.86 });
    });

    it("applies GST once, never on the stored amount", () => {
        const item = { quantity: 1, rate: 1000, taxPercent: 18, amount: 1180 };
        expect(billableLine(item, 0).total).toBe(1180);
    });

    it("keeps a stored 0% tax and defaults only a missing one to 18%", () => {
        expect(billableLine({ quantity: 1, rate: 100, taxPercent: 0 }, 0).tax).toBe(0);
        expect(billableLine({ quantity: 1, rate: 100 }, 0).tax).toBe(18);
    });

    it("keeps a line equal to quantity × billed rate, as invoice_items computes it", () => {
        const line = billableLine({ quantity: 3, rate: 33.33, wastePercent: 7, taxPercent: 18 }, 15);
        expect(line.taxable).toBe(Math.round(line.quantity * line.billedRate * 100) / 100);
    });

    it("bills a fractional quantity as it is", () => {
        expect(billableLine({ quantity: 0.5, rate: 200, taxPercent: 18 }, 0).taxable).toBe(100);
    });
});

describe("boqBilling", () => {
    const items = [
        { quantity: 1, rate: 1000, wastePercent: 10, taxPercent: 18 },
        { quantity: 2, rate: 500, taxPercent: 5 },
    ];

    it("taxes each item at its own rate", () => {
        // taxable: 1100 × 1.10 = 1210 and 1000 × 1.10 = 1100
        expect(boqBilling(items, 10)).toMatchObject({ subtotal: 2100, markup: 210, taxable: 2310, tax: 272.8, total: 2582.8, taxRate: null });
    });

    it("reports the rate when every item shares it", () => {
        expect(boqBilling([items[1], items[1]], 0).taxRate).toBe(5);
    });

    it("has nothing to bill without items", () => {
        expect(boqBilling([], 25)).toMatchObject({ lines: [], subtotal: 0, markup: 0, tax: 0, total: 0, taxRate: null });
    });
});

describe("the three billing paths use it", () => {
    const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
    const route = read("app/api/v1/[...path]/route.ts");
    const endpoint = route.slice(route.indexOf("async function createClientInvoice("), route.indexOf("invoiceNumber: created.invoice_code"));
    const form = read("app/invoices/page.tsx");
    const boqView = read("components/boqs/BoqDetailView.tsx");

    it("client endpoint: bills from items with markup and per-item tax", () => {
        expect(endpoint).toContain("boqBilling(boqItems, boq.markup_percent)");
        expect(endpoint).toContain("waste_percent, tax_percent");
        expect(endpoint).toContain("tax_amount: line.tax");
        expect(endpoint).not.toMatch(/\.amount\b|body\.taxRate/);
    });

    it("invoice form: bills from items, and never copies a GST-inclusive total when there are none", () => {
        expect(form).toContain("boqBilling(boqItems, detail.markupPercent)");
        expect(form).not.toContain("boq.grandTotal || boq.subtotal");
    });

    it("BOQ screen: totals come from the same function, with no invented markup", () => {
        expect(boqView).toContain("boqBilling(allUniqueItems, boqData?.markupPercent)");
        expect(boqView).not.toContain("markupPercent : 18");
    });
});

describe("every BOQ total comes from the same function", () => {
    const route = readFileSync("app/api/v1/[...path]/route.ts", "utf8").replace(/\r\n/g, "\n");
    const body = (name: string) => {
        const start = route.indexOf(`async function ${name}(`) >= 0 ? route.indexOf(`async function ${name}(`) : route.indexOf(`function ${name}(`);
        return route.slice(start, route.indexOf("\n}\n", start));
    };

    it.each(["getClientBoqsList", "getClientBoqDetail", "dashboardOverview", "computeProjectsMetrics", "boqDto"])("%s", (name) => {
        expect(body(name)).toContain("boqBilling(");
    });

    it("no total is summed from the stored GST-inclusive amount", () => {
        for (const name of ["getClientBoqsList", "getClientBoqDetail", "dashboardOverview", "boqStats", "getBoq", "reportsAnalytics"]) {
            expect(body(name)).not.toMatch(/(row|item|it)(\s+as any)?\)?\.amount/);
        }
    });
});
