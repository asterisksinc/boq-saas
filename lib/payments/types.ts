export const PAYMENT_METHODS = [
    { value: "bank_transfer", label: "Bank Transfer" },
    { value: "upi", label: "UPI" },
    { value: "cash", label: "Cash" },
    { value: "cheque", label: "Cheque" },
    { value: "card", label: "Card" },
    { value: "other", label: "Other" },
] as const;

export const PAYMENT_STATUSES = [
    { value: "paid", label: "Paid" },
    { value: "partial", label: "Partial" },
    { value: "pending", label: "Pending" },
    { value: "overdue", label: "Overdue" },
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]["value"];

export interface PaymentReceipt {
    name: string;
    type: string;
    size: number;
    url: string;
    path?: string;
}

export interface PaymentRecord {
    id: string;
    paymentCode: string;
    purpose: string;
    boqRef: string | null;
    projectId: string | null;
    projectName: string;
    projectCode: string;
    invoiceId: string;
    invoiceNumber: string;
    clientName: string;
    invoiceAmount: number;
    paidAmount: number;
    invoiceBalance: number;
    currency: string;
    paymentDate: string; // YYYY-MM-DD
    paidAtIso: string;
    method: PaymentMethod;
    status: PaymentStatus;
    reference: string | null;
    notes: string | null;
    receipt: PaymentReceipt | null;
    recordedBy?: string | null;
    createdAt: string;
    updatedAt: string;
    isMock: boolean;
}

export interface PaymentInput {
    purpose: string;
    projectId: string;
    invoiceId: string;
    amount: number;
    paymentDate: string;
    method: PaymentMethod;
    reference?: string | null;
    notes?: string | null;
    receipt?: PaymentReceipt | null;
}

export interface PaymentFilterState {
    dateFrom: string;
    dateTo: string;
    projectId: string;
    invoiceId: string;
    status: string;
    method: string;
}

export type PaymentSortField =
    | "paymentCode"
    | "purpose"
    | "projectName"
    | "paidAmount"
    | "invoiceBalance"
    | "paymentDate";

export type PaymentSortDirection = "asc" | "desc";

export interface PaymentProjectOption {
    id: string;
    name: string;
    projectCode: string;
    clientName: string;
    boqRef: string | null;
}

export interface PaymentInvoiceOption {
    id: string;
    invoiceNumber: string;
    systemCode?: string | null;
    projectId: string | null;
    projectName: string;
    projectCode: string | null;
    boqRef: string | null;
    clientName: string;
    milestone: string | null;
    totalAmount: number;
    totalPaid: number;
    outstanding: number;
    status: string;
    currency: string;
    dueDate: string;
}

export interface PaymentWorkspaceData {
    payments: PaymentRecord[];
    projects: PaymentProjectOption[];
    invoices: PaymentInvoiceOption[];
    backendAvailable: boolean;
    usingMockData: boolean;
    currency: string;
}

export interface ParsedPaymentImportRow {
    rowNumber: number;
    purpose: string;
    projectName: string;
    invoiceNumber: string;
    amount: number;
    paymentDate: string;
    method: PaymentMethod;
    reference: string;
    notes: string;
    matchedInvoiceId?: string;
    errors: string[];
    valid: boolean;
}
