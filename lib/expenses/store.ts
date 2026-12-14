/**
 * Expenses (Sales & Finance). Figma "User Design" → Expenses, Expenses - New Expense, Expenses - View Expense.
 *
 * Browser-only store, the same approach the Vendor Marketplace uses until a backend table exists. Each expense is a
 * company cost, optionally linked to a project, with GST handled as base amount + tax. Planned REST contract:
 *   GET    /api/v1/expenses?search&category&paymentMethod&projectId&receipt&page&pageSize
 *   POST   /api/v1/expenses                 ExpenseInput -> Expense
 *   PATCH  /api/v1/expenses/:id             Partial<ExpenseInput> -> Expense
 *   DELETE /api/v1/expenses/:id
 *   GET    /api/v1/expenses/export          xlsx
 */

export const EXPENSE_TYPES = [
    { value: "project", label: "Project Expense" },
    { value: "office", label: "Office / Overhead Expense" },
] as const;

export const EXPENSE_CATEGORIES = [
    { value: "materials", label: "Materials" },
    { value: "furniture", label: "Furniture" },
    { value: "travel", label: "Travel & Transport" },
    { value: "office", label: "Office Expenses" },
    { value: "site", label: "Site Expenses" },
    { value: "professional", label: "Professional Fees" },
    { value: "labour", label: "Labour" },
    { value: "other", label: "Other" },
] as const;

export const PAYMENT_METHODS = [
    { value: "bank_transfer", label: "Bank Transfer" },
    { value: "upi", label: "UPI" },
    { value: "cash", label: "Cash" },
    { value: "card", label: "Card" },
    { value: "cheque", label: "Cheque" },
] as const;

/** GST slabs offered when "Tax Applicable" is ticked. */
export const TAX_RATES = [5, 12, 18, 28] as const;

export type ExpenseType = (typeof EXPENSE_TYPES)[number]["value"];
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]["value"];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];

export interface ExpenseReceipt {
    name: string;
    type: string;
    size: number;
    /** data: URL kept with the expense until receipts move to storage. */
    url: string;
}

export interface Expense {
    id: string;
    code: string;
    type: ExpenseType;
    date: string; // yyyy-mm-dd
    baseAmount: number;
    taxApplicable: boolean;
    taxRate: number | null;
    taxAmount: number;
    totalAmount: number;
    category: ExpenseCategory;
    projectId: string | null;
    projectName: string | null;
    projectType: string | null;
    paymentMethod: PaymentMethod;
    reference: string | null;
    receipt: ExpenseReceipt | null;
    /** Display name of the person who recorded it, when known. */
    createdBy?: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface ExpenseInput {
    type: ExpenseType;
    date: string;
    baseAmount: number;
    taxApplicable: boolean;
    taxRate: number | null;
    category: ExpenseCategory;
    projectId: string | null;
    projectName: string | null;
    projectType: string | null;
    paymentMethod: PaymentMethod;
    reference: string | null;
    receipt: ExpenseReceipt | null;
    createdBy?: string | null;
}

export interface ExpenseFilters {
    search?: string;
    category?: string;
    paymentMethod?: string;
    projectId?: string;
    receipt?: "" | "attached" | "missing";
}

export const RECEIPT_MAX_BYTES = 2 * 1024 * 1024;
export const RECEIPT_TYPES = ["image/png", "image/jpeg", "image/webp", "application/pdf"];

const STORAGE_KEY = "boq-saas:expenses:v1";

export const label = <T extends ReadonlyArray<{ value: string; label: string }>>(list: T, value: string | null | undefined) =>
    list.find((x) => x.value === value)?.label ?? (value || "—");

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Tax and total from the base amount. Tax is base x rate when "Tax Applicable" is ticked. */
export function computeAmounts(baseAmount: number, taxApplicable: boolean, taxRate: number | null) {
    const base = round2(baseAmount);
    const tax = taxApplicable && taxRate ? round2((base * taxRate) / 100) : 0;
    return { baseAmount: base, taxAmount: tax, totalAmount: round2(base + tax) };
}

/** Returns field errors; an empty object means the input is valid. */
export function validateExpense(input: Partial<ExpenseInput>, today = new Date()): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!input.type) errors.type = "Choose an expense type.";
    if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) errors.date = "Choose the expense date.";
    else if (input.date > new Date(today.getTime() + 864e5).toISOString().slice(0, 10)) errors.date = "The date can't be in the future.";
    if (!Number.isFinite(input.baseAmount) || (input.baseAmount ?? 0) <= 0) errors.baseAmount = "Enter an amount greater than 0.";
    else if ((input.baseAmount ?? 0) > 1e11) errors.baseAmount = "That amount is too large.";
    if (input.taxApplicable && !input.taxRate) errors.taxRate = "Choose the GST rate.";
    if (!input.category) errors.category = "Choose a category.";
    if (input.type === "project" && !input.projectId) errors.projectId = "Link this expense to a project.";
    if (!input.paymentMethod) errors.paymentMethod = "Choose how it was paid.";
    if (input.reference && input.reference.length > 80) errors.reference = "Keep the reference under 80 characters.";
    return errors;
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, { credentials: "include", ...init });
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok) {
        const errPayload = contentType.includes("application/json") ? await res.json().catch(() => null) : null;
        throw new Error(errPayload?.error?.message || `Request failed (${res.status}).`);
    }
    const payload = await res.json();
    return payload.data as T;
}

export async function uploadExpenseReceipt(file: File): Promise<ExpenseReceipt & { path?: string }> {
    const form = new FormData();
    form.append("file", file);
    const data = await apiRequest<{ path: string; name: string; type: string; size: number; url: string | null }>(
        "/api/v1/expenses/receipts/upload",
        { method: "POST", body: form }
    );
    return {
        name: data.name,
        type: data.type,
        size: data.size,
        url: data.url || "",
        ...(data.path ? { path: data.path } : {}),
    };
}

export async function listExpenses(
    filters: ExpenseFilters & { page?: number; pageSize?: number } = {}
): Promise<{ items: Expense[]; total: number; totals: { amount: number | null; tax: number | null } }> {
    const sp = new URLSearchParams();
    if (filters.search) sp.set("search", filters.search);
    if (filters.category) sp.set("category", filters.category);
    if (filters.paymentMethod) sp.set("method", filters.paymentMethod);
    if (filters.projectId) sp.set("projectId", filters.projectId);
    if (filters.receipt) sp.set("receipt", filters.receipt);
    if (filters.page) sp.set("page", String(filters.page));
    if (filters.pageSize) sp.set("pageSize", String(filters.pageSize));
    const qs = sp.toString();
    return apiRequest(`/api/v1/expenses${qs ? `?${qs}` : ""}`);
}

function serializeExpensePayload(input: ExpenseInput) {
    const receiptWithPath = input.receipt as (ExpenseReceipt & { path?: string }) | null;
    return {
        type: input.type,
        date: input.date,
        baseAmount: input.baseAmount,
        taxApplicable: input.taxApplicable,
        taxRate: input.taxApplicable ? input.taxRate : null,
        category: input.category,
        projectId: input.type === "project" ? input.projectId : null,
        paymentMethod: input.paymentMethod,
        reference: input.reference?.trim() || null,
        ...(receiptWithPath
            ? {
                  receiptPath: receiptWithPath.path ?? null,
                  receiptName: receiptWithPath.name,
                  receiptMime: receiptWithPath.type,
                  receiptSize: receiptWithPath.size,
              }
            : { clearReceipt: true }),
    };
}

export async function createExpense(input: ExpenseInput): Promise<Expense> {
    const errors = validateExpense(input);
    const first = Object.values(errors)[0];
    if (first) throw new Error(first);
    const payload: Record<string, unknown> = serializeExpensePayload(input);
    const { clearReceipt: _, ...createBody } = payload;
    return apiRequest<Expense>("/api/v1/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createBody),
    });
}

export async function updateExpense(id: string, input: ExpenseInput): Promise<Expense> {
    const errors = validateExpense(input);
    const first = Object.values(errors)[0];
    if (first) throw new Error(first);
    return apiRequest<Expense>(`/api/v1/expenses/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(serializeExpensePayload(input)),
    });
}

export async function deleteExpense(id: string): Promise<void> {
    await apiRequest(`/api/v1/expenses/${encodeURIComponent(id)}`, {
        method: "DELETE",
    });
}

export async function exportExpenses(filters: ExpenseFilters): Promise<Blob> {
    const sp = new URLSearchParams();
    if (filters.projectId) sp.set("projectId", filters.projectId);
    const qs = sp.toString();
    const res = await fetch(`/api/v1/expenses/export${qs ? `?${qs}` : ""}`, { credentials: "include" });
    if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error?.message || "Failed to export expenses.");
    }
    return res.blob();
}

/** Sum of every expense linked to a project (base + tax) from the backend database. */
export async function projectExpenseTotal(projectId: string): Promise<number> {
    const data = await apiRequest<{ totalAmount: number | null }>(
        `/api/v1/expenses/summary?projectId=${encodeURIComponent(projectId)}`
    );
    return Number(data.totalAmount || 0);
}

/**
 * Project expense KPIs.
 *  Amount received   = total the client has paid against the project's invoices
 *  Total expenses    = sum of all expenses on the project
 *  Project balance   = amount received - total expenses
 *  Outstanding       = invoiced to the client but not yet paid
 */
export function projectExpenseKpis(input: { received: number; outstanding: number; expenses: number }) {
    const received = round2(input.received || 0);
    const expenses = round2(input.expenses || 0);
    return { received, expenses, balance: round2(received - expenses), outstanding: round2(input.outstanding || 0) };
}

export function formatINR(n: number | null | undefined) {
    if (n == null || !Number.isFinite(n)) return "—";
    return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}
