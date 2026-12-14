import * as XLSX from "xlsx";
import { getApiErrorMessage, parseApiResponse } from "../api/auth";
import { getInvoicePdf } from "../api/invoices";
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

async function paymentsApi<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`/api/v1${path}`, {
        credentials: "include",
        ...init,
    });
    const raw = await res.json().catch(() => ({}));
    if (!res.ok || (raw && typeof raw === "object" && "error" in raw && raw.error)) {
        throw new Error(getApiErrorMessage(raw));
    }
    return parseApiResponse<T>(raw);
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

export async function loadPaymentsWorkspace(): Promise<PaymentWorkspaceData> {
    const data = await paymentsApi<{
        payments: PaymentRecord[];
        projects: PaymentProjectOption[];
        invoices: PaymentInvoiceOption[];
        currency?: string;
    }>("/payments");

    return {
        payments: data.payments || [],
        projects: data.projects || [],
        invoices: data.invoices || [],
        backendAvailable: true,
        usingMockData: false,
        currency: data.currency || data.invoices?.[0]?.currency || "INR",
    };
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

export async function uploadPaymentReceipt(file: File): Promise<PaymentReceipt> {
    const fileError = validateReceiptFile(file);
    if (fileError) throw new Error(fileError);
    const form = new FormData();
    form.append("file", file);
    const data = await paymentsApi<{ path: string; name: string; type: string; size: number; url: string | null }>(
        "/payments/receipts/upload",
        { method: "POST", body: form }
    );
    return {
        name: data.name,
        type: data.type,
        size: data.size,
        url: data.url || "",
        path: data.path,
    };
}

export async function recordNewPayment(
    input: PaymentInput,
    context: {
        useBackend?: boolean;
        invoices: PaymentInvoiceOption[];
        projects: PaymentProjectOption[];
    }
): Promise<{ paymentId?: string }> {
    const invoice = context.invoices.find((i) => i.id === input.invoiceId) ?? null;
    const errors = validatePaymentInput(input, invoice);
    const firstError = Object.values(errors)[0];
    if (firstError) throw new Error(firstError);

    const paidAt = new Date(`${input.paymentDate}T12:00:00`).toISOString();
    const created = await paymentsApi<PaymentRecord>("/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            invoiceId: input.invoiceId,
            amount: round2(input.amount),
            paidAt,
            method: input.method,
            reference: input.reference?.trim() || null,
            notes: input.notes?.trim() || null,
            purpose: input.purpose.trim(),
            boqReference: invoice?.boqRef ?? null,
            ...(input.receipt?.path
                ? {
                      receiptPath: input.receipt.path,
                      receiptName: input.receipt.name,
                      receiptMime: input.receipt.type,
                      receiptSize: input.receipt.size,
                  }
                : {}),
        }),
    });
    return { paymentId: created.id };
}

export async function updatePaymentRecord(
    paymentId: string,
    input: PaymentInput
): Promise<PaymentRecord> {
    return paymentsApi<PaymentRecord>(`/payments/${encodeURIComponent(paymentId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            amount: round2(input.amount),
            paidAt: new Date(`${input.paymentDate}T12:00:00`).toISOString(),
            method: input.method,
            reference: input.reference?.trim() || null,
            notes: input.notes?.trim() || null,
            purpose: input.purpose.trim(),
            ...(input.receipt === null ? { clearReceipt: true } : {}),
        }),
    });
}

export async function deletePaymentRecord(paymentId: string): Promise<void> {
    await paymentsApi(`/payments/${encodeURIComponent(paymentId)}`, {
        method: "DELETE",
    });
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
            await paymentsApi("/payments", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    invoiceId: row.matchedInvoiceId!,
                    amount: row.amount,
                    paidAt: new Date(`${row.paymentDate}T12:00:00`).toISOString(),
                    method: row.method,
                    reference: row.reference || null,
                    notes: row.notes || row.purpose,
                    purpose: row.purpose,
                }),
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
