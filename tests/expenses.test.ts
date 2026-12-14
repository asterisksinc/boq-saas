import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
    computeAmounts, createExpense, projectExpenseKpis, projectExpenseTotal, deleteExpense, exportExpenses, listExpenses, updateExpense, validateExpense,
    type Expense, type ExpenseInput,
} from "../lib/expenses/store";
import { computeExpenseAmounts } from "../lib/server/expenses";

const input = (over: Partial<ExpenseInput> = {}): ExpenseInput => ({
    type: "project", date: "2026-08-02", baseAmount: 84590, taxApplicable: true, taxRate: 18, category: "materials",
    projectId: "p1", projectName: "Oberoi Residence - Bandra", projectType: "Residential", paymentMethod: "cash",
    reference: null, receipt: null, ...over,
});

describe("Expenses (Sales & Finance)", () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("adds GST on top of the base amount consistently on client and server", () => {
        expect(computeAmounts(84590, true, 18)).toEqual({ baseAmount: 84590, taxAmount: 15226.2, totalAmount: 99816.2 });
        expect(computeAmounts(99790, false, 18)).toEqual({ baseAmount: 99790, taxAmount: 0, totalAmount: 99790 });
        expect(computeExpenseAmounts(84590, true, 18)).toEqual({ baseAmount: 84590, taxAmount: 15226.2, totalAmount: 99816.2 });
        expect(computeExpenseAmounts(99790, false, 18)).toEqual({ baseAmount: 99790, taxAmount: 0, totalAmount: 99790 });
    });

    it("validates required fields like the Figma form", () => {
        const errors = validateExpense({ type: "project", date: "", baseAmount: 0, taxApplicable: true, taxRate: null, category: undefined, projectId: null, paymentMethod: undefined }, new Date("2026-11-27"));
        expect(Object.keys(errors).sort()).toEqual(["baseAmount", "category", "date", "paymentMethod", "projectId", "taxRate"]);
        expect(validateExpense(input({ date: "2027-01-01" }), new Date("2026-11-27")).date).toMatch(/future/);
        // Office / overhead expenses don't need a project.
        expect(validateExpense(input({ type: "office", projectId: null }), new Date("2026-11-27"))).toEqual({});
    });

    it("sends create, list, filter, update, and delete operations to backend API without local mock fallback", async () => {
        const createdA: Expense = {
            id: "exp-1",
            code: "EXP-0001",
            type: "project",
            date: "2026-08-01",
            baseAmount: 84590,
            taxApplicable: true,
            taxRate: 18,
            taxAmount: 15226.2,
            totalAmount: 99816.2,
            category: "materials",
            projectId: "p1",
            projectName: "Oberoi Residence - Bandra",
            projectType: "Residential",
            paymentMethod: "cash",
            reference: null,
            receipt: null,
            createdAt: "2026-08-01T00:00:00.000Z",
            updatedAt: "2026-08-01T00:00:00.000Z",
        };
        const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
            const target = String(url);
            if (target === "/api/v1/expenses" && init?.method === "POST") {
                const body = JSON.parse(String(init.body));
                expect(body.projectId).toBe(body.type === "office" ? null : "p1");
                return new Response(JSON.stringify({ data: createdA }), { status: 201, headers: { "Content-Type": "application/json" } });
            }
            if (target.startsWith("/api/v1/expenses?") || target === "/api/v1/expenses") {
                return new Response(
                    JSON.stringify({ data: { items: [createdA], total: 1, totals: { amount: 99816.2, tax: 15226.2 } } }),
                    { status: 200, headers: { "Content-Type": "application/json" } }
                );
            }
            if (target === "/api/v1/expenses/exp-1" && init?.method === "PATCH") {
                return new Response(
                    JSON.stringify({ data: { ...createdA, taxRate: 5, taxAmount: 4229.5, totalAmount: 88819.5 } }),
                    { status: 200, headers: { "Content-Type": "application/json" } }
                );
            }
            if (target === "/api/v1/expenses/exp-1" && init?.method === "DELETE") {
                return new Response(JSON.stringify({ data: { deleted: true } }), { status: 200, headers: { "Content-Type": "application/json" } });
            }
            return new Response(JSON.stringify({ error: { message: "Unexpected URL" } }), { status: 404 });
        });
        vi.stubGlobal("fetch", fetchMock);

        const a = await createExpense(input({ date: "2026-08-01" }));
        expect(a.code).toBe("EXP-0001");
        const listed = await listExpenses({ search: "oberoi", receipt: "missing" });
        expect(listed.total).toBe(1);
        expect(listed.items[0].code).toBe("EXP-0001");

        const edited = await updateExpense(a.id, input({ taxRate: 5 }));
        expect(edited.code).toBe(a.code);
        expect(edited.taxAmount).toBe(4229.5);
        await expect(updateExpense(a.id, input({ baseAmount: -1 }))).rejects.toThrow(/greater than 0/);

        await deleteExpense(a.id);
        expect(fetchMock).toHaveBeenCalledWith("/api/v1/expenses/exp-1", expect.objectContaining({ method: "DELETE" }));
    });

    it("exports to Excel via /api/v1/expenses/export", async () => {
        const fetchMock = vi.fn(async (url: string | URL | Request) => {
            expect(String(url)).toBe("/api/v1/expenses/export?projectId=p1");
            return new Response(new Uint8Array(1200), {
                status: 200,
                headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
            });
        });
        vi.stubGlobal("fetch", fetchMock);
        const blob = await exportExpenses({ projectId: "p1" });
        expect(blob.size).toBeGreaterThan(1000);
    });

    it("sits in Sales & Finance after Invoices and in the New menu", () => {
        const rail = readFileSync("components/DashboardRail.tsx", "utf8");
        expect(rail).toMatch(/"\/invoices"[^\n]*\n\s*\{ route: "\/expenses", icon: "nav-expenses", label: "Expenses" \}/);
        expect(readFileSync("components/header/NewMenuPopover.tsx", "utf8")).toContain('router.push("/expenses?create=true")');
        const page = readFileSync("app/expenses/page.tsx", "utf8");
        for (const text of ["Every expense accounted for and every project in control.", "Search expense by amount, project", "New Expense", "Total Expenses"]) expect(page).toContain(text);
        const drawer = readFileSync("components/expenses/ExpenseDrawer.tsx", "utf8");
        for (const text of ["Expense Type", "Expense Date", "Base Amount (INR)", "Tax Applicable", "Link to Project", "Payment Method", "Reference Number (Optional)", "Receipt / Supporting Documents", "Edit Expense", "Add Expense"]) expect(drawer).toContain(text);
    });

    it("computes the project KPI cards from received, backend expenses total, and outstanding", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async (url: string | URL | Request) => {
                expect(String(url)).toBe("/api/v1/expenses/summary?projectId=p1");
                return new Response(JSON.stringify({ data: { totalAmount: 16800 } }), {
                    status: 200,
                    headers: { "Content-Type": "application/json" },
                });
            })
        );
        const total = await projectExpenseTotal("p1");
        expect(total).toBe(16800);
        // Received 50,000 of 80,000 invoiced -> 30,000 outstanding.
        expect(projectExpenseKpis({ received: 50000, outstanding: 30000, expenses: total }))
            .toEqual({ received: 50000, expenses: 16800, balance: 33200, outstanding: 30000 });
        // Spending more than received gives a negative balance.
        expect(projectExpenseKpis({ received: 10000, outstanding: 0, expenses: 16800 }).balance).toBe(-6800);
    });

    it("adds an Expenses tab to the project detail with the KPI cards and the preview drawer", () => {
        const page = readFileSync("app/projects/[id]/page.tsx", "utf8");
        expect(page).toMatch(/"Costing", "Expenses", "Project Workspace"/);
        expect(page).toContain("<ProjectExpenses");
        const tab = readFileSync("components/expenses/ProjectExpenses.tsx", "utf8");
        for (const k of ["Amount Received from Client", "Total Expenses", "Project Balance", "Outstanding Balance", " on this project"]) expect(tab).toContain(k);
        const drawer = readFileSync("components/expenses/ExpenseDrawer.tsx", "utf8");
        expect(drawer).toContain("Expenses Preview");
        expect(drawer).toContain("Approval Timeline &amp; Audit History");
    });
});
