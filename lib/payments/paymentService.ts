import * as XLSX from "xlsx";
import { getApiErrorMessage, parseApiResponse } from "../api/auth";
import { getInvoice, getInvoicePdf, listInvoices, recordPayment } from "../api/invoices";
import type { Boq, Invoice, PaginatedResponse, Project } from "../types";
import { MOCK_INVOICES, MOCK_PAYMENTS, MOCK_PROJECTS } from "./paymentMockData";
import {
    PAYMENT_METHODS,
    PAYMENT_STATUSES,
    type ParsedPaymentImportRow,
    type PaymentFilterState,
    type PaymentInput,
    type PaymentInvoiceOption,
    type PaymentMethod,
    type PaymentProjectOption,
    type PaymentReceipt,
    type PaymentRecord,
    type PaymentSortDirection,
    type PaymentSortField,
    type PaymentStatus,
    type PaymentWorkspaceData,
} from "./types";

export const RECEIPT_MAX_BYTES = 2 * 1024 * 1024;
export const RECEIPT_ACCEPT_TYPES = [
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
    "application/pdf",
];

const MOCK_STORE_KEY = "boq-saas:payments-mock:v1";
const META_STORE_KEY = "boq-saas:payments-meta:v1";

interface PaymentEnrichmentMeta {
    purpose?: string;
    boqRef?: string | null;
    receipt?: PaymentReceipt | null;
}

interface MockPaymentStore {
    seq: number;
    payments: PaymentRecord[];
}

export const EMPTY_PAYMENT_FILTERS: PaymentFilterState = {
    dateFrom: "",
    dateTo: "",
    projectId: "",
    invoiceId: "",
    status: "",
    method: "",
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function paymentMethodLabel(method: string | null | undefined): string {
    return PAYMENT_METHODS.find((m) => m.value === method)?.label ?? (method ? method.replace(/_/g, " ") : "Other");
}

export function paymentStatusLabel(status: string | null | undefined): string {
    return PAYMENT_STATUSES.find((s) => s.value === status)?.label ?? (status ? status.replace(/_/g, " ") : "Pending");
}

export function formatCompactINR(value: number, currency = "INR"): string {
    if (value === null || value === undefined || Number.isNaN(value)) return "₹0";
    const symbol = currency === "INR" ? "₹" : `${currency} `;
    const abs = Math.abs(value);
    const sign = value < 0 ? "-" : "";
    if (abs >= 10000000) {
        const cr = abs / 10000000;
        const formatted = cr % 1 === 0 ? cr.toString() : cr.toFixed(2).replace(/0$/, "").replace(/\.$/, "");
        return `${sign}${symbol}${formatted}Cr`;
    }
    if (abs >= 100000) {
        const l = abs / 100000;
        const formatted = l % 1 === 0 ? l.toString() : l.toFixed(2).replace(/0$/, "").replace(/\.$/, "");
        return `${sign}${symbol}${formatted}L`;
    }
    return `${sign}${symbol}${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(abs)}`;
}

export function formatFullINR(value: number, currency = "INR"): string {
    if (value === null || value === undefined || Number.isNaN(value)) return "₹0";
    const symbol = currency === "INR" ? "₹" : `${currency} `;
    const abs = Math.abs(value);
    const sign = value < 0 ? "-" : "";
    return `${sign}${symbol}${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(abs)}`;
}

export function formatPaymentDate(value: string | null | undefined): string {
    if (!value) return "—";
    const isoDay = value.slice(0, 10);
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(isoDay) ? new Date(`${isoDay}T00:00:00`) : new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    const day = parsed.getDate();
    const mod100 = day % 100;
    const suffix =
        mod100 >= 11 && mod100 <= 13
            ? "th"
            : day % 10 === 1
                ? "st"
                : day % 10 === 2
                    ? "nd"
                    : day % 10 === 3
                        ? "rd"
                        : "th";
    const month = parsed.toLocaleDateString("en-GB", { month: "short" });
    const year = parsed.getFullYear();
    return `${day}${suffix} ${month}, ${year}`;
}

function readMetaMap(): Record<string, PaymentEnrichmentMeta> {
    if (typeof window === "undefined") return {};
    try {
        const raw = window.localStorage.getItem(META_STORE_KEY);
        return raw ? (JSON.parse(raw) as Record<string, PaymentEnrichmentMeta>) : {};
    } catch {
        return {};
    }
}

function writeMetaEntry(paymentId: string, meta: PaymentEnrichmentMeta) {
    if (typeof window === "undefined") return;
    try {
        const map = readMetaMap();
        map[paymentId] = { ...map[paymentId], ...meta };
        window.localStorage.setItem(META_STORE_KEY, JSON.stringify(map));
    } catch {
        // Ignore browser storage quota issues for optional receipt cache
    }
}

let mockCache: MockPaymentStore | null = null;

function readMockStore(): MockPaymentStore {
    if (mockCache) return mockCache;
    if (typeof window === "undefined") {
        mockCache = { seq: 192, payments: [...MOCK_PAYMENTS] };
        return mockCache;
    }
    try {
        const raw = window.localStorage.getItem(MOCK_STORE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw) as MockPaymentStore;
            if (Array.isArray(parsed.payments)) {
                mockCache = parsed;
                return mockCache;
            }
        }
    } catch {
        // Fall through to default sample seed
    }
    mockCache = { seq: 192, payments: [...MOCK_PAYMENTS] };
    try {
        window.localStorage.setItem(MOCK_STORE_KEY, JSON.stringify(mockCache));
    } catch {
        // Ignore storage failure
    }
    return mockCache;
}

function writeMockStore(store: MockPaymentStore) {
    mockCache = store;
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(MOCK_STORE_KEY, JSON.stringify(store));
    } catch {
        throw new Error("Could not save payment in browser storage. Try a smaller receipt file.");
    }
}

export function getMockPaymentsSnapshot(): PaymentRecord[] {
    const store = readMockStore();
    return recomputeInvoiceBalancesOnPayments(store.payments, deriveMockInvoices(store.payments));
}

/** Recompute mock invoice paid/outstanding/status values from current mock payment rows. */
export function deriveMockInvoices(payments: PaymentRecord[]): PaymentInvoiceOption[] {
    const paidByInvoice = new Map<string, number>();
    for (const p of payments) {
        paidByInvoice.set(p.invoiceId, round2((paidByInvoice.get(p.invoiceId) ?? 0) + p.paidAmount));
    }
    return MOCK_INVOICES.map((inv) => {
        const totalPaid = paidByInvoice.get(inv.id) ?? 0;
        const outstanding = Math.max(0, round2(inv.totalAmount - totalPaid));
        const status =
            outstanding <= 0
                ? "paid"
                : inv.dueDate < "2026-11-30" && totalPaid < inv.totalAmount
                    ? "overdue"
                    : totalPaid > 0
                        ? "partial"
                        : "pending";
        return { ...inv, totalPaid, outstanding, status };
    });
}

function recomputeInvoiceBalancesOnPayments(
    payments: PaymentRecord[],
    invoices: PaymentInvoiceOption[]
): PaymentRecord[] {
    const invMap = new Map(invoices.map((i) => [i.id, i]));
    const byInvoice = new Map<string, PaymentRecord[]>();
    for (const p of payments) {
        const list = byInvoice.get(p.invoiceId) ?? [];
        list.push(p);
        byInvoice.set(p.invoiceId, list);
    }

    const updatedBalance = new Map<string, { balance: number; status: PaymentStatus }>();
    for (const [invoiceId, rows] of byInvoice.entries()) {
        const inv = invMap.get(invoiceId);
        const total = inv?.totalAmount ?? rows[0]?.invoiceAmount ?? 0;
        const chronological = [...rows].sort((a, b) => a.paidAtIso.localeCompare(b.paidAtIso));
        let runningPaid = 0;
        for (const r of chronological) {
            runningPaid = round2(runningPaid + r.paidAmount);
            const balance = Math.max(0, round2(total - runningPaid));
            const status = normalizePaymentStatus(inv?.status, balance);
            updatedBalance.set(r.id, { balance, status });
        }
    }

    return payments.map((p) => {
        const computed = updatedBalance.get(p.id);
        return computed
            ? { ...p, invoiceBalance: computed.balance, status: computed.status }
            : p;
    });
}

function normalizePaymentStatus(invoiceStatus: string | undefined, balance: number): PaymentStatus {
    const s = (invoiceStatus || "").toLowerCase();
    if (balance <= 0 || s === "paid") return "paid";
    if (s === "overdue") return "overdue";
    if (s === "partial") return "partial";
    return "pending";
}

function normalizeMethod(raw: string | null | undefined): PaymentMethod {
    const value = (raw || "").toLowerCase().trim();
    if (value === "bank_transfer" || value === "upi" || value === "cash" || value === "cheque" || value === "card" || value === "other") {
        return value;
    }
    if (value.includes("bank") || value.includes("neft") || value.includes("rtgs") || value.includes("imps")) return "bank_transfer";
    if (value.includes("upi")) return "upi";
    if (value.includes("cash")) return "cash";
    if (value.includes("cheq") || value.includes("check")) return "cheque";
    if (value.includes("card")) return "card";
    return "other";
}

async function fetchAllInvoices(): Promise<Invoice[]> {
    const all: Invoice[] = [];
    for (let page = 1; page <= 5; page++) {
        const res = await listInvoices({ page, pageSize: 100 });
        all.push(...(res.items ?? []));
        if (!res.hasMore) break;
    }
    return all;
}

async function fetchAllProjects(): Promise<Project[]> {
    const response = await fetch("/api/v1/projects?page=1&pageSize=100", {
        credentials: "include",
        cache: "no-store",
    });
    if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(getApiErrorMessage(payload));
    }
    const payload = await response.json().catch(() => ({}));
    const data = parseApiResponse<PaginatedResponse<Project>>(payload);
    return data.items ?? [];
}

async function fetchAllBoqs(): Promise<Boq[]> {
    const response = await fetch("/api/v1/boqs?page=1&pageSize=100", {
        credentials: "include",
        cache: "no-store",
    });
    if (!response.ok) return [];
    const payload = await response.json().catch(() => ({}));
    const data = parseApiResponse<PaginatedResponse<Boq>>(payload);
    return data.items ?? [];
}

function buildBackendPayments(
    detailedInvoices: Invoice[],
    projects: PaymentProjectOption[],
    boqs: Boq[]
): PaymentRecord[] {
    const metaMap = readMetaMap();
    const projectById = new Map(projects.map((p) => [p.id, p]));
    const projectByName = new Map(projects.map((p) => [p.name.toLowerCase(), p]));
    const boqByProject = new Map<string, string>();
    for (const b of boqs) {
        if (b.projectId && !boqByProject.has(b.projectId)) {
            boqByProject.set(b.projectId, b.boqNumber);
        }
    }

    const rawEntries: Array<{
        inv: Invoice;
        pay: NonNullable<Invoice["payments"]>[number];
        proj?: PaymentProjectOption;
        balanceAfter: number;
    }> = [];

    for (const inv of detailedInvoices) {
        const payments = [...(inv.payments ?? [])].sort((a, b) =>
            (a.paidAt || a.createdAt || "").localeCompare(b.paidAt || b.createdAt || "")
        );
        let runningPaid = 0;
        const proj =
            (inv.projectId ? projectById.get(inv.projectId) : undefined) ??
            (inv.projectName ? projectByName.get(inv.projectName.toLowerCase()) : undefined);

        for (const pay of payments) {
            runningPaid = round2(runningPaid + Number(pay.amount || 0));
            const balanceAfter = Math.max(0, round2(Number(inv.totalAmount || 0) - runningPaid));
            rawEntries.push({ inv, pay, proj, balanceAfter });
        }
    }

    // Assign stable sequential PAY-00001+ codes chronologically
    rawEntries.sort((a, b) =>
        (a.pay.paidAt || a.pay.createdAt || "").localeCompare(b.pay.paidAt || b.pay.createdAt || "")
    );

    const records: PaymentRecord[] = rawEntries.map((entry, idx) => {
        const { inv, pay, proj, balanceAfter } = entry;
        const meta = metaMap[pay.id];
        const paymentCode = `PAY-${String(idx + 1).padStart(5, "0")}`;
        const paidAtIso = pay.paidAt || pay.createdAt || new Date().toISOString();
        const paymentDate = paidAtIso.slice(0, 10);
        const boqRef =
            meta?.boqRef ??
            (inv.projectId ? boqByProject.get(inv.projectId) : undefined) ??
            proj?.boqRef ??
            inv.reference ??
            null;
        const purpose =
            meta?.purpose ||
            inv.milestone ||
            (pay.notes && pay.notes.length <= 72 ? pay.notes : null) ||
            "Invoice Payment";

        return {
            id: pay.id,
            paymentCode,
            purpose,
            boqRef,
            projectId: inv.projectId ?? proj?.id ?? null,
            projectName: inv.projectName || proj?.name || "General Project",
            projectCode: proj?.projectCode || (inv.projectId ? `PRJ-${inv.projectId.slice(0, 8).toUpperCase()}` : "—"),
            invoiceId: inv.id,
            invoiceNumber: inv.invoiceNumber || inv.systemCode || "INV-0001",
            clientName: inv.clientName || "Client",
            invoiceAmount: Number(inv.totalAmount || 0),
            paidAmount: Number(pay.amount || 0),
            invoiceBalance: balanceAfter,
            currency: inv.currency || "INR",
            paymentDate,
            paidAtIso,
            method: normalizeMethod(pay.method),
            status: normalizePaymentStatus(inv.status, balanceAfter),
            reference: pay.reference ?? null,
            notes: pay.notes ?? null,
            receipt: meta?.receipt ?? null,
            createdAt: pay.createdAt || paidAtIso,
            updatedAt: pay.createdAt || paidAtIso,
            isMock: false,
        };
    });

    return records.sort((a, b) => b.paidAtIso.localeCompare(a.paidAtIso));
}

export async function loadPaymentsWorkspace(options?: { preferSample?: boolean }): Promise<PaymentWorkspaceData> {
    try {
        const [invoices, rawProjects, boqs] = await Promise.all([
            fetchAllInvoices(),
            fetchAllProjects().catch(() => []),
            fetchAllBoqs().catch(() => []),
        ]);

        const boqByProject = new Map<string, string>();
        for (const b of boqs) {
            if (b.projectId && !boqByProject.has(b.projectId)) {
                boqByProject.set(b.projectId, b.boqNumber);
            }
        }

        const projects: PaymentProjectOption[] = rawProjects.map((p) => ({
            id: p.id,
            name: p.name,
            projectCode: p.projectCode || `PRJ-${p.id.slice(0, 8).toUpperCase()}`,
            clientName: p.clientName || "Client",
            boqRef: boqByProject.get(p.id) ?? null,
        }));

        const projectById = new Map(projects.map((p) => [p.id, p]));

        const invoiceOptions: PaymentInvoiceOption[] = invoices
            .filter((inv) => inv.type === "invoice" && inv.status !== "void")
            .map((inv) => {
                const proj = inv.projectId ? projectById.get(inv.projectId) : undefined;
                return {
                    id: inv.id,
                    invoiceNumber: inv.invoiceNumber || inv.systemCode || "INV-0001",
                    systemCode: inv.systemCode ?? null,
                    projectId: inv.projectId ?? null,
                    projectName: inv.projectName || proj?.name || "General Project",
                    projectCode: proj?.projectCode ?? null,
                    boqRef: (inv.projectId ? boqByProject.get(inv.projectId) : undefined) ?? inv.reference ?? null,
                    clientName: inv.clientName || "Client",
                    milestone: inv.milestone ?? null,
                    totalAmount: Number(inv.totalAmount || 0),
                    totalPaid: Number(inv.totalPaid || 0),
                    outstanding: Number(inv.outstanding ?? Math.max(0, Number(inv.totalAmount || 0) - Number(inv.totalPaid || 0))),
                    status: inv.status,
                    currency: inv.currency || "INR",
                    dueDate: inv.dueDate || "",
                };
            });

        const invoicesWithPayments = invoices.filter((inv) => Number(inv.totalPaid || 0) > 0);
        const detailedInvoices: Invoice[] = [];
        for (let i = 0; i < invoicesWithPayments.length; i += 5) {
            const batch = invoicesWithPayments.slice(i, i + 5);
            const settled = await Promise.all(batch.map((inv) => getInvoice(inv.id).catch(() => null)));
            for (const item of settled) {
                if (item) detailedInvoices.push(item);
            }
        }

        const realPayments = buildBackendPayments(detailedInvoices, projects, boqs);

        if (realPayments.length > 0 && !options?.preferSample) {
            return {
                payments: realPayments,
                projects,
                invoices: invoiceOptions,
                backendAvailable: true,
                usingMockData: false,
                currency: invoiceOptions[0]?.currency || "INR",
            };
        }

        if (options?.preferSample) {
            const mockStore = readMockStore();
            const mockInvoices = deriveMockInvoices(mockStore.payments);
            return {
                payments: recomputeInvoiceBalancesOnPayments(mockStore.payments, mockInvoices),
                projects: MOCK_PROJECTS,
                invoices: mockInvoices,
                backendAvailable: true,
                usingMockData: true,
                currency: "INR",
            };
        }

        return {
            payments: [],
            projects,
            invoices: invoiceOptions,
            backendAvailable: true,
            usingMockData: false,
            currency: invoiceOptions[0]?.currency || "INR",
        };
    } catch {
        const mockStore = readMockStore();
        const mockInvoices = deriveMockInvoices(mockStore.payments);
        return {
            payments: recomputeInvoiceBalancesOnPayments(mockStore.payments, mockInvoices),
            projects: MOCK_PROJECTS,
            invoices: mockInvoices,
            backendAvailable: false,
            usingMockData: true,
            currency: "INR",
        };
    }
}

export function validatePaymentInput(
    input: Partial<PaymentInput>,
    invoice?: PaymentInvoiceOption | null,
    editingPreviousAmount = 0
): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!input.purpose || !input.purpose.trim()) {
        errors.purpose = "Payment purpose is required.";
    } else if (input.purpose.trim().length > 200) {
        errors.purpose = "Keep payment purpose under 200 characters.";
    }
    if (!input.projectId) {
        errors.projectId = "Please select a linked project.";
    }
    if (!input.invoiceId) {
        errors.invoiceId = "Please select a linked invoice.";
    }
    const amt = Number(input.amount);
    if (!Number.isFinite(amt) || amt <= 0) {
        errors.amount = "Payment amount must be greater than zero.";
    } else if (invoice) {
        const allowedMax = round2((invoice.outstanding ?? 0) + editingPreviousAmount);
        if (amt > allowedMax) {
            errors.amount = `Amount cannot exceed remaining invoice balance (${formatFullINR(allowedMax, invoice.currency)}).`;
        }
    }
    if (!input.paymentDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.paymentDate)) {
        errors.paymentDate = "Payment date is required.";
    }
    if (!input.method) {
        errors.method = "Payment method is required.";
    }
    if (input.reference && input.reference.trim().length > 200) {
        errors.reference = "Transaction reference must be 200 characters or fewer.";
    }
    if (input.notes && input.notes.trim().length > 1000) {
        errors.notes = "Notes must be 1000 characters or fewer.";
    }
    return errors;
}

export function validateReceiptFile(file: File): string | null {
    if (!RECEIPT_ACCEPT_TYPES.includes(file.type) && !/\.(png|jpe?g|webp|pdf)$/i.test(file.name)) {
        return "Supported receipt formats are PNG, JPG, WebP, or PDF.";
    }
    if (file.size < 1 || file.size > RECEIPT_MAX_BYTES) {
        return "Receipt file size must be 2 MB or smaller.";
    }
    return null;
}

export async function recordNewPayment(
    input: PaymentInput,
    context: {
        useBackend: boolean;
        invoices: PaymentInvoiceOption[];
        projects: PaymentProjectOption[];
    }
): Promise<{ paymentId?: string }> {
    const invoice = context.invoices.find((i) => i.id === input.invoiceId) ?? null;
    const errors = validatePaymentInput(input, invoice);
    const firstError = Object.values(errors)[0];
    if (firstError) throw new Error(firstError);

    if (context.useBackend) {
        const paidAt = new Date(`${input.paymentDate}T12:00:00`).toISOString();
        const combinedNotes = input.notes?.trim()
            ? input.notes.trim()
            : input.purpose.trim();
        const updatedInvoice = await recordPayment(input.invoiceId, {
            amount: round2(input.amount),
            paidAt,
            method: input.method,
            reference: input.reference?.trim() || undefined,
            notes: combinedNotes,
            milestone: input.purpose.trim(),
        });

        const matchingPayment = (updatedInvoice.payments ?? []).find(
            (p) =>
                Math.abs(Number(p.amount) - round2(input.amount)) < 0.01 &&
                (!input.reference?.trim() || p.reference === input.reference.trim())
        ) ?? updatedInvoice.payments?.[0];

        if (matchingPayment?.id) {
            writeMetaEntry(matchingPayment.id, {
                purpose: input.purpose.trim(),
                boqRef: invoice?.boqRef ?? null,
                receipt: input.receipt ?? null,
            });
        }
        return { paymentId: matchingPayment?.id };
    }

    const store = readMockStore();
    const project = context.projects.find((p) => p.id === input.projectId) ?? null;
    const nextSeq = store.seq + 1;
    const now = new Date().toISOString();
    const newPaid = round2(input.amount);
    const currentOutstanding = invoice?.outstanding ?? 0;
    const nextBalance = Math.max(0, round2(currentOutstanding - newPaid));
    const paymentId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `mock-pay-${Date.now()}`;

    const record: PaymentRecord = {
        id: paymentId,
        paymentCode: `PAY-${String(nextSeq).padStart(5, "0")}`,
        purpose: input.purpose.trim(),
        boqRef: invoice?.boqRef ?? project?.boqRef ?? null,
        projectId: project?.id ?? input.projectId,
        projectName: project?.name ?? invoice?.projectName ?? "Project",
        projectCode: project?.projectCode ?? invoice?.projectCode ?? "—",
        invoiceId: input.invoiceId,
        invoiceNumber: invoice?.invoiceNumber ?? "INV-0000",
        clientName: invoice?.clientName ?? project?.clientName ?? "Client",
        invoiceAmount: invoice?.totalAmount ?? newPaid,
        paidAmount: newPaid,
        invoiceBalance: nextBalance,
        currency: invoice?.currency ?? "INR",
        paymentDate: input.paymentDate,
        paidAtIso: `${input.paymentDate}T12:00:00.000Z`,
        method: input.method,
        status: nextBalance <= 0 ? "paid" : "partial",
        reference: input.reference?.trim() || null,
        notes: input.notes?.trim() || null,
        receipt: input.receipt ?? null,
        createdAt: now,
        updatedAt: now,
        isMock: true,
    };

    writeMockStore({ seq: nextSeq, payments: [record, ...store.payments] });
    return { paymentId };
}

export function updateMockPayment(
    paymentId: string,
    input: PaymentInput,
    invoices: PaymentInvoiceOption[],
    projects: PaymentProjectOption[]
): PaymentRecord {
    const store = readMockStore();
    const existing = store.payments.find((p) => p.id === paymentId);
    if (!existing) throw new Error("Payment record could not be found.");

    const invoice = invoices.find((i) => i.id === input.invoiceId) ?? null;
    const prevContribution = existing.invoiceId === input.invoiceId ? existing.paidAmount : 0;
    const errors = validatePaymentInput(input, invoice, prevContribution);
    const firstError = Object.values(errors)[0];
    if (firstError) throw new Error(firstError);

    const project = projects.find((p) => p.id === input.projectId) ?? null;
    const now = new Date().toISOString();
    const updated: PaymentRecord = {
        ...existing,
        purpose: input.purpose.trim(),
        boqRef: invoice?.boqRef ?? project?.boqRef ?? existing.boqRef,
        projectId: project?.id ?? input.projectId,
        projectName: project?.name ?? invoice?.projectName ?? existing.projectName,
        projectCode: project?.projectCode ?? invoice?.projectCode ?? existing.projectCode,
        invoiceId: input.invoiceId,
        invoiceNumber: invoice?.invoiceNumber ?? existing.invoiceNumber,
        clientName: invoice?.clientName ?? project?.clientName ?? existing.clientName,
        invoiceAmount: invoice?.totalAmount ?? existing.invoiceAmount,
        paidAmount: round2(input.amount),
        paymentDate: input.paymentDate,
        paidAtIso: `${input.paymentDate}T12:00:00.000Z`,
        method: input.method,
        reference: input.reference?.trim() || null,
        notes: input.notes?.trim() || null,
        receipt: input.receipt ?? null,
        updatedAt: now,
        isMock: true,
    };

    const nextList = store.payments.map((p) => (p.id === paymentId ? updated : p));
    const derived = deriveMockInvoices(nextList);
    const balanced = recomputeInvoiceBalancesOnPayments(nextList, derived);
    writeMockStore({ seq: store.seq, payments: balanced });
    return balanced.find((p) => p.id === paymentId) ?? updated;
}

export function deleteMockPayment(paymentId: string) {
    const store = readMockStore();
    const nextList = store.payments.filter((p) => p.id !== paymentId);
    const derived = deriveMockInvoices(nextList);
    const balanced = recomputeInvoiceBalancesOnPayments(nextList, derived);
    writeMockStore({ seq: store.seq, payments: balanced });
}

export function filterPayments(
    payments: PaymentRecord[],
    search: string,
    filters: PaymentFilterState
): PaymentRecord[] {
    const q = search.trim().toLowerCase();
    const normalizedQ = q.replace(/[₹,\s+]/g, "");

    return payments.filter((p) => {
        if (filters.dateFrom && p.paymentDate < filters.dateFrom) return false;
        if (filters.dateTo && p.paymentDate > filters.dateTo) return false;
        if (filters.projectId && p.projectId !== filters.projectId && p.projectName !== filters.projectId) return false;
        if (filters.invoiceId && p.invoiceId !== filters.invoiceId && p.invoiceNumber !== filters.invoiceId) return false;
        if (filters.status && p.status !== filters.status) return false;
        if (filters.method && p.method !== filters.method) return false;

        if (q) {
            const textHay = [
                p.paymentCode,
                p.purpose,
                p.boqRef,
                p.projectName,
                p.projectCode,
                p.invoiceNumber,
                p.clientName,
                p.reference,
                paymentMethodLabel(p.method),
                formatPaymentDate(p.paymentDate),
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const amountHay = [
                String(p.paidAmount),
                String(p.invoiceAmount),
                String(p.invoiceBalance),
                formatCompactINR(p.paidAmount, p.currency),
                formatFullINR(p.paidAmount, p.currency),
                formatCompactINR(p.invoiceBalance, p.currency),
            ]
                .join(" ")
                .toLowerCase()
                .replace(/[₹,\s+]/g, "");

            const matchesText = textHay.includes(q);
            const matchesAmount = normalizedQ.length > 0 && amountHay.includes(normalizedQ);
            if (!matchesText && !matchesAmount) return false;
        }
        return true;
    });
}

export function sortPayments(
    payments: PaymentRecord[],
    field: PaymentSortField,
    direction: PaymentSortDirection
): PaymentRecord[] {
    const dir = direction === "asc" ? 1 : -1;
    return [...payments].sort((a, b) => {
        switch (field) {
            case "paidAmount":
                return (a.paidAmount - b.paidAmount) * dir;
            case "invoiceBalance":
                return (a.invoiceBalance - b.invoiceBalance) * dir;
            case "paymentDate":
                return (a.paymentDate.localeCompare(b.paymentDate) || a.paidAtIso.localeCompare(b.paidAtIso)) * dir;
            case "purpose":
                return a.purpose.localeCompare(b.purpose) * dir;
            case "projectName":
                return a.projectName.localeCompare(b.projectName) * dir;
            case "paymentCode":
            default:
                return a.paymentCode.localeCompare(b.paymentCode) * dir;
        }
    });
}

export function exportPaymentsToExcel(payments: PaymentRecord[]): Blob {
    const rows = payments.map((p) => ({
        "Payment ID": p.paymentCode,
        Purpose: p.purpose,
        "BOQ Reference": p.boqRef ?? "",
        "Linked Project": p.projectName,
        "Project ID": p.projectCode,
        "Linked Invoice": p.invoiceNumber,
        "Client Name": p.clientName,
        "Invoice Amount (INR)": p.invoiceAmount,
        "Paid (INR)": p.paidAmount,
        "Invoice Balance (INR)": p.invoiceBalance,
        "Payment Method": paymentMethodLabel(p.method),
        Status: paymentStatusLabel(p.status),
        "Transaction Reference": p.reference ?? "",
        Receipt: p.receipt ? `Attached (${p.receipt.name})` : "Not Attached",
        Date: formatPaymentDate(p.paymentDate),
        Notes: p.notes ?? "",
    }));

    const sheetData = rows.length
        ? rows
        : [
            {
                "Payment ID": "",
                Purpose: "",
                "BOQ Reference": "",
                "Linked Project": "",
                "Project ID": "",
                "Linked Invoice": "",
                "Client Name": "",
                "Invoice Amount (INR)": "",
                "Paid (INR)": "",
                "Invoice Balance (INR)": "",
                "Payment Method": "",
                Status: "",
                "Transaction Reference": "",
                Receipt: "",
                Date: "",
                Notes: "",
            },
        ];

    const worksheet = XLSX.utils.json_to_sheet(sheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Payments");
    const buffer = XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
    return new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
}

export function parsePaymentImportSheet(
    rawRows: Record<string, unknown>[],
    invoices: PaymentInvoiceOption[]
): ParsedPaymentImportRow[] {
    const normalizeKey = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, "");

    const pickValue = (row: Record<string, unknown>, candidates: string[]): string => {
        for (const candidate of candidates) {
            const norm = normalizeKey(candidate);
            for (const [k, v] of Object.entries(row)) {
                if (normalizeKey(k) === norm && v !== undefined && v !== null && String(v).trim() !== "") {
                    return String(v).trim();
                }
            }
        }
        return "";
    };

    const remainingByInvoice = new Map<string, number>();
    for (const inv of invoices) {
        remainingByInvoice.set(inv.id, inv.outstanding);
    }

    return rawRows.map((row, idx) => {
        const purpose = pickValue(row, ["purpose", "paymentpurpose", "description", "milestone"]);
        const projectName = pickValue(row, ["project", "projectname", "linkedproject"]);
        const invoiceNumber = pickValue(row, ["invoicenumber", "invoice", "linkedinvoice", "invoiceid", "invno"]);
        const amountRaw = pickValue(row, ["amount", "paid", "paidamount", "paymentamount"]);
        const dateRaw = pickValue(row, ["date", "paymentdate", "paidat"]);
        const methodRaw = pickValue(row, ["method", "paymentmethod", "mode"]);
        const reference = pickValue(row, ["reference", "transactionreference", "utr", "ref"]);
        const notes = pickValue(row, ["notes", "remarks", "comment"]);

        const amount = Number.parseFloat(amountRaw.replace(/[^0-9.-]/g, ""));
        const errors: string[] = [];

        if (!purpose) errors.push("Purpose is required");
        if (!invoiceNumber) errors.push("Linked Invoice is required");
        if (!Number.isFinite(amount) || amount <= 0) errors.push("Amount must be > 0");

        let paymentDate = "";
        if (dateRaw) {
            const numSerial = Number(dateRaw);
            if (!Number.isNaN(numSerial) && numSerial > 20000 && numSerial < 80000 && /^\d+(\.\d+)?$/.test(dateRaw)) {
                const utcDays = Math.floor(numSerial - 25569);
                const d = new Date(utcDays * 86400 * 1000);
                paymentDate = d.toISOString().slice(0, 10);
            } else {
                const parsed = new Date(dateRaw);
                if (!Number.isNaN(parsed.getTime())) {
                    paymentDate = parsed.toISOString().slice(0, 10);
                }
            }
        }
        if (!paymentDate) errors.push("Valid payment date is required");

        const method = normalizeMethod(methodRaw);

        const normInv = invoiceNumber.toLowerCase();
        const matched = invoices.find(
            (inv) =>
                inv.invoiceNumber.toLowerCase() === normInv ||
                (inv.systemCode && inv.systemCode.toLowerCase() === normInv) ||
                inv.id.toLowerCase() === normInv
        );

        if (invoiceNumber && !matched) {
            errors.push(`Invoice "${invoiceNumber}" not found in open workspace invoices`);
        } else if (matched && Number.isFinite(amount) && amount > 0) {
            const avail = remainingByInvoice.get(matched.id) ?? 0;
            if (amount > avail) {
                errors.push(`Exceeds remaining balance (${formatFullINR(avail, matched.currency)})`);
            } else {
                remainingByInvoice.set(matched.id, round2(avail - amount));
            }
        }

        return {
            rowNumber: idx + 2,
            purpose: purpose || "Payment",
            projectName: matched?.projectName || projectName || "—",
            invoiceNumber: matched?.invoiceNumber || invoiceNumber || "—",
            amount: Number.isFinite(amount) ? round2(amount) : 0,
            paymentDate,
            method,
            reference,
            notes,
            matchedInvoiceId: matched?.id,
            errors,
            valid: errors.length === 0,
        };
    });
}

export async function commitImportedPayments(
    rows: ParsedPaymentImportRow[]
): Promise<{ imported: number; failed: number; errors: string[] }> {
    const validRows = rows.filter((r) => r.valid && r.matchedInvoiceId);
    let imported = 0;
    const errors: string[] = [];

    for (const row of validRows) {
        try {
            await recordPayment(row.matchedInvoiceId!, {
                amount: row.amount,
                paidAt: new Date(`${row.paymentDate}T12:00:00`).toISOString(),
                method: row.method,
                reference: row.reference || undefined,
                notes: row.notes || row.purpose,
                milestone: row.purpose,
            });
            imported++;
        } catch (err) {
            errors.push(`Row ${row.rowNumber} (${row.invoiceNumber}): ${err instanceof Error ? err.message : "Failed"}`);
        }
    }

    return { imported, failed: rows.length - imported, errors };
}

export async function downloadLinkedInvoicePdf(invoiceId: string, invoiceNumber: string) {
    const blob = await getInvoicePdf(invoiceId);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${invoiceNumber || "Invoice"}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Open a receipt data URL or hosted URL in a new browser tab safely. */
export function openReceiptInNewTab(receipt: PaymentReceipt) {
    if (!receipt.url || typeof window === "undefined") return;
    if (receipt.url.startsWith("data:")) {
        try {
            const [header, payload] = receipt.url.split(",", 2);
            const mimeMatch = header.match(/data:([^;]+)/);
            const mime = mimeMatch ? mimeMatch[1] : receipt.type || "application/octet-stream";
            let bytes: Uint8Array<ArrayBuffer>;
            if (header.includes(";base64")) {
                const binary = atob(payload);
                bytes = new Uint8Array(new ArrayBuffer(binary.length));
                for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
            } else {
                const encoded = new TextEncoder().encode(decodeURIComponent(payload));
                bytes = new Uint8Array(new ArrayBuffer(encoded.byteLength));
                bytes.set(encoded);
            }
            const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
            window.open(blobUrl, "_blank", "noopener,noreferrer");
            window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
            return;
        } catch {
            // Fall through to standard open
        }
    }
    window.open(receipt.url, "_blank", "noopener,noreferrer");
}

/** Test utility to reset browser mock state cleanly. */
export function __resetMockPayments() {
    mockCache = null;
    if (typeof window === "undefined") return;
    try {
        window.localStorage.removeItem(MOCK_STORE_KEY);
        window.localStorage.removeItem(META_STORE_KEY);
    } catch {
        // ignore
    }
}
