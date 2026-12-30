import { isPublicPage } from "@/lib/public-routes";

export type ApiEnvelope<T> = {
    data?: T;
    error?: {
        code?: string;
        message?: string;
        fields?: Record<string, string[]>;
        requestId?: string;
    };
    requestId?: string;
};

export class ApiError extends Error {
    status: number;
    code: string;
    fields?: Record<string, string[]>;
    requestId?: string;

    constructor(
        message: string,
        opts: {
            status?: number;
            code?: string;
            fields?: Record<string, string[]>;
            requestId?: string;
        } = {}
    ) {
        super(message);
        this.name = "ApiError";
        this.status = opts.status ?? 500;
        this.code = opts.code ?? "INTERNAL_ERROR";
        this.fields = opts.fields;
        this.requestId = opts.requestId;
    }
}

export function isApiError(error: unknown): error is ApiError {
    return error instanceof ApiError || (
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        "code" in error &&
        error instanceof Error
    );
}

export function isForbiddenError(error: unknown): boolean {
    return isApiError(error) && (error.status === 403 || error.code === "FORBIDDEN");
}

export function isPaymentRequiredError(error: unknown): boolean {
    return isApiError(error) && (error.status === 402 || error.code === "PAYMENT_REQUIRED");
}

export function isConflictError(error: unknown): boolean {
    return isApiError(error) && (error.status === 409 || error.code === "CONFLICT");
}

export function isRateLimitedError(error: unknown): boolean {
    return isApiError(error) && (error.status === 429 || error.code === "RATE_LIMITED");
}

export function getValidationFields(error: unknown): Record<string, string[]> {
    if (isApiError(error) && error.fields && typeof error.fields === "object") {
        return error.fields;
    }
    return {};
}

export function getFieldError(error: unknown, field: string): string | undefined {
    const messages = getValidationFields(error)[field];
    return Array.isArray(messages) && messages.length > 0 ? messages[0] : undefined;
}

export function parseApiResponse<T>(payload: unknown): T & { requestId?: string } {
    const response = payload as ApiEnvelope<T>;
    if (response && typeof response === "object" && "data" in response) {
        const requestId = response.requestId ?? response.error?.requestId;
        const inner = response.data;
        if (Array.isArray(inner)) {
            return Object.assign([...inner], requestId ? { requestId } : {}) as unknown as T & { requestId?: string };
        }
        if (inner && typeof inner === "object") {
            return { ...(inner as Record<string, unknown>), requestId } as T & { requestId?: string };
        }
        if (inner === undefined || inner === null) {
            return (inner ?? ({} as T)) as T & { requestId?: string };
        }
        return inner as T & { requestId?: string };
    }
    return payload as T & { requestId?: string };
}

export function getApiErrorMessage(payload: unknown): string {
    if (payload instanceof ApiError && payload.message) {
        return payload.message;
    }
    if (payload instanceof Error && payload.message) {
        return payload.message;
    }

    if (payload && typeof payload === "object") {
        const response = payload as ApiEnvelope<unknown> & { message?: string };
        if (response.error?.message) return response.error.message;
        if (response.message) return response.message;
    }
    return "Something went wrong. Please try again.";
}

function defaultCodeForStatus(status: number): string {
    switch (status) {
        case 400:
            return "VALIDATION_ERROR";
        case 401:
            return "UNAUTHENTICATED";
        case 402:
            return "PAYMENT_REQUIRED";
        case 403:
            return "FORBIDDEN";
        case 404:
            return "NOT_FOUND";
        case 409:
            return "CONFLICT";
        case 413:
            return "PAYLOAD_TOO_LARGE";
        case 429:
            return "RATE_LIMITED";
        default:
            return status >= 500 ? "INTERNAL_ERROR" : "REQUEST_FAILED";
    }
}

function sanitizeServerMessage(message: string, status: number, reqId?: string): string {
    let clean = message.trim() || "Something went wrong. Please try again.";
    if (status >= 500) {
        // Never leak raw stack traces to the UI
        if (/\n\s+at\s+\S+/i.test(clean) || clean.length > 260) {
            clean = "An unexpected server error occurred. Please try again.";
        }
        if (reqId && !clean.includes(reqId)) {
            clean = `${clean} (Request ID: ${reqId})`;
        }
    }
    return clean;
}

const authClearedListeners = new Set<() => void>();
let refreshInFlight: Promise<boolean> | null = null;

export function registerAuthFailureHandler(handler: () => void): () => void {
    authClearedListeners.add(handler);
    return () => {
        authClearedListeners.delete(handler);
    };
}

function clearAuthAndRedirectToLogin() {
    authClearedListeners.forEach((fn) => {
        try {
            fn();
        } catch {
            // ignore listener error
        }
    });
    if (typeof window !== "undefined") {
        try {
            window.dispatchEvent(new CustomEvent("boq:auth-cleared"));
        } catch {
            // ignore event dispatch failure
        }
        const isTestEnv =
            typeof process !== "undefined" &&
            (Boolean(process.env?.VITEST) || process.env?.NODE_ENV === "test");
        if (isTestEnv) return;

        const pathname = window.location.pathname || "/";
        const isPublic =
            pathname === "/" ||
            pathname.startsWith("/login") ||
            pathname.startsWith("/register") ||
            pathname.startsWith("/verify-email") ||
            pathname.startsWith("/forgot-password") ||
            pathname.startsWith("/reset-password") ||
            pathname.startsWith("/auth/") ||
            pathname.startsWith("/client/login") ||
            pathname.startsWith("/client/invitation") ||
            pathname.startsWith("/legal") ||
            // Client-portal screens still send an expired session to /client/login.
            (isPublicPage(pathname) && pathname !== "/client" && !pathname.startsWith("/client/"));

        if (!isPublic) {
            const loginPath = pathname.startsWith("/client") ? "/client/login" : "/login";
            const nextParam = encodeURIComponent(`${pathname}${window.location.search || ""}`);
            window.location.assign(`${loginPath}?reason=expired&next=${nextParam}`);
        }
    }
}

async function refreshSessionOnce(): Promise<boolean> {
    if (!refreshInFlight) {
        refreshInFlight = fetch("/api/v1/auth/refresh", {
            method: "POST",
            credentials: "include",
            cache: "no-store",
        })
            .then((res) => res.ok)
            .catch(() => false)
            .finally(() => {
                refreshInFlight = null;
            });
    }
    return refreshInFlight;
}

function buildApiErrorFromResponse(response: Response, payload: unknown): ApiError {
    const env = (payload && typeof payload === "object" ? payload : {}) as ApiEnvelope<unknown> & {
        message?: string;
    };
    const reqId =
        env.error?.requestId ||
        env.requestId ||
        response.headers.get("x-request-id") ||
        undefined;
    const code = env.error?.code || defaultCodeForStatus(response.status);
    const rawMsg =
        env.error?.message ||
        env.message ||
        `Request failed (${response.status}).`;
    return new ApiError(sanitizeServerMessage(rawMsg, response.status, reqId), {
        status: response.status,
        code,
        fields: env.error?.fields,
        requestId: reqId,
    });
}

export type ApiRequestOptions = RequestInit & {
    skipAuthRefresh?: boolean;
};

async function executeFetch(path: string, options: ApiRequestOptions = {}, isRetry = false): Promise<Response> {
    const method = (options.method || "GET").toUpperCase();
    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
    const headers: Record<string, string> = {};

    if (!isFormData && options.body !== undefined) {
        headers["Content-Type"] = "application/json";
    } else if (!isFormData && !options.headers) {
        headers["Content-Type"] = "application/json";
    }

    const mergedHeaders = new Headers(headers);
    if (options.headers) {
        new Headers(options.headers).forEach((value, key) => {
            if (isFormData && key.toLowerCase() === "content-type") return;
            mergedHeaders.set(key, value);
        });
    }
    if (isFormData) {
        mergedHeaders.delete("content-type");
    }

    const response = await fetch(path, {
        ...options,
        method,
        credentials: "include",
        cache: "no-store",
        headers: mergedHeaders,
    });

    if (
        response.status === 401 &&
        method === "GET" &&
        !isRetry &&
        !options.skipAuthRefresh &&
        path !== "/api/v1/auth/refresh"
    ) {
        const refreshed = await refreshSessionOnce();
        if (refreshed) {
            return executeFetch(path, options, true);
        }
        if (path !== "/api/v1/auth/me") {
            clearAuthAndRedirectToLogin();
        } else {
            authClearedListeners.forEach((fn) => {
                try { fn(); } catch { /* ignore */ }
            });
        }
    }

    return response;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    const response = await executeFetch(path, options);
    const ct = response.headers?.get?.("content-type") || "";
    if (ct.includes("application/pdf")) {
        if (!response.ok) {
            throw new ApiError("PDF could not be generated.", {
                status: response.status,
                code: defaultCodeForStatus(response.status),
                requestId: response.headers?.get?.("x-request-id") || undefined,
            });
        }
        return response.blob() as unknown as T;
    }

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw buildApiErrorFromResponse(response, payload);
    }
    return parseApiResponse<T>(payload);
}

export async function apiFetch(path: string, options: ApiRequestOptions = {}): Promise<Response> {
    return executeFetch(path, options);
}

export async function apiDownloadBlobResponse(
    path: string,
    options: ApiRequestOptions = {}
): Promise<{ blob: Blob; filename?: string; headers: Headers }> {
    const response = await executeFetch(path, { ...options, method: options.method || "GET" });
    if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw buildApiErrorFromResponse(response, payload);
    }
    const contentDisposition = response.headers.get("content-disposition");
    const match = contentDisposition?.match(/filename="?([^"]+)"?/i);
    const blob = await response.blob();
    return {
        blob,
        filename: match?.[1],
        headers: response.headers,
    };
}

export async function apiDownloadBlob(path: string, options: ApiRequestOptions = {}): Promise<Blob> {
    const result = await apiDownloadBlobResponse(path, options);
    return result.blob;
}

export async function apiUploadFormData<T>(path: string, formData: FormData, options: ApiRequestOptions = {}): Promise<T> {
    return apiRequest<T>(path, {
        ...options,
        method: options.method || "POST",
        body: formData,
    });
}

export const apiClient = {
    request: apiRequest,
    get: <T>(path: string, options: ApiRequestOptions = {}) =>
        apiRequest<T>(path, { ...options, method: "GET" }),
    post: <T>(path: string, body?: unknown, options: ApiRequestOptions = {}) =>
        apiRequest<T>(path, {
            ...options,
            method: "POST",
            body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
        }),
    patch: <T>(path: string, body?: unknown, options: ApiRequestOptions = {}) =>
        apiRequest<T>(path, {
            ...options,
            method: "PATCH",
            body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
        }),
    put: <T>(path: string, body?: unknown, options: ApiRequestOptions = {}) =>
        apiRequest<T>(path, {
            ...options,
            method: "PUT",
            body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
        }),
    delete: <T>(path: string, body?: unknown, options: ApiRequestOptions = {}) =>
        apiRequest<T>(path, {
            ...options,
            method: "DELETE",
            body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
        }),
    uploadFormData: apiUploadFormData,
    downloadBlob: apiDownloadBlob,
};

export type ClientInvitationDetails = {
    id: string;
    token: string;
    projectId: string;
    projectName: string;
    projectStatus: string;
    email: string;
    clientName: string;
    companyName: string;
    inviterName: string;
    role: string;
    status: string;
    expiresAt: string;
    hasExistingAccount?: boolean;
};

export type ClientProjectDetails = {
    id: string;
    projectCode: string;
    name: string;
    clientName: string;
    status: string;
    location: string;
    projectType: string;
    companyName: string;
    projectManager: string;
};

export type ClientDocumentItem = {
    id: string;
    title: string;
    reference: string;
    referenceNumber?: string;
    type: "proposal" | "contract" | "document";
    status: "awaiting_signature" | "signed";
    viewUrl: string;
    requiresSignature: boolean;
    signedAt: string | null;
    signerName?: string | null;
    signedBy?: string | null;
    version?: string;
    fileSize?: string;
};

export type ClientOnboardingState = {
    currentStep: "welcome" | "documents" | "dashboard";
    completedSteps: string[];
    status: "in_progress" | "completed";
    signedDocumentsCount: number;
    allDocumentsSigned: boolean;
};

export type ClientDashboardData = {
    project: {
        id: string;
        projectCode: string;
        name: string;
        clientName: string;
        status: string;
        location: string;
        projectType: string;
        startDate: string | null;
        targetCompletionDate: string | null;
        companyName: string;
        projectManager: string;
        projectManagerEmail: string;
    };
    documents: Array<{
        id: string;
        title: string;
        reference: string;
        status: "awaiting_signature" | "signed";
        signedAt: string | null;
        viewUrl: string;
    }>;
    boqs: Array<{
        id: string;
        boq_number?: string;
        boqNumber?: string;
        version?: string;
        status?: string;
        grand_total?: number;
        grandTotal?: number;
        updated_at?: string;
    }>;
    invoices: Array<{
        id: string;
        invoice_number?: string;
        invoiceNumber?: string;
        status?: string;
        total?: number;
        due_date?: string;
        dueDate?: string;
        updated_at?: string;
    }>;
};

async function clientApiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
    return apiRequest<T>(path, options);
}

export async function inspectClientInvitation(token: string): Promise<{
    invitation: ClientInvitationDetails;
    alreadyAccepted?: boolean;
}> {
    return clientApiFetch<{ invitation: ClientInvitationDetails; alreadyAccepted?: boolean }>(
        `/api/v1/invitations/${encodeURIComponent(token)}`
    );
}

export async function acceptClientInvitation(token: string): Promise<{
    accepted: boolean;
    projectId: string;
    projectName: string;
}> {
    return clientApiFetch<{ accepted: boolean; projectId: string; projectName: string }>(
        `/api/v1/invitations/${encodeURIComponent(token)}`,
        { method: "POST" }
    );
}

export async function registerClientAccount(
    token: string,
    data: { fullName: string; email: string; password: string; confirmPassword: string }
): Promise<{
    success: boolean;
    userId: string;
    projectId: string;
    projectName: string;
}> {
    return clientApiFetch<{
        success: boolean;
        userId: string;
        projectId: string;
        projectName: string;
    }>(`/api/v1/invitations/${encodeURIComponent(token)}/register`, {
        method: "POST",
        body: JSON.stringify(data),
    });
}

export const inspectClientInvite = async (token: string): Promise<ClientInvitationDetails> => {
    const res = await inspectClientInvitation(token);
    return res.invitation;
};

export const acceptClientInvite = acceptClientInvitation;

export async function registerClientInvite(
    token: string,
    data: { fullName: string; email?: string; password: string; confirmPassword: string }
) {
    let email = data.email;
    if (!email) {
        const inspected = await inspectClientInvitation(token);
        email = inspected.invitation.email;
    }
    return registerClientAccount(token, {
        fullName: data.fullName,
        email: email,
        password: data.password,
        confirmPassword: data.confirmPassword,
    });
}

export async function getClientProject(projectId: string): Promise<{ project: ClientProjectDetails }> {
    return clientApiFetch<{ project: ClientProjectDetails }>(
        `/api/v1/client/projects/${encodeURIComponent(projectId)}`
    );
}

export async function getClientDocuments(projectId: string): Promise<{ items: ClientDocumentItem[] }> {
    return clientApiFetch<{ items: ClientDocumentItem[] }>(
        `/api/v1/client/projects/${encodeURIComponent(projectId)}/documents`
    );
}

export async function signClientDocument(
    projectId: string,
    documentId: string,
    input: {
        signerName: string;
        consent: boolean;
        signatureType?: "draw" | "type";
        signatureData?: string;
        signatureText?: string;
    }
): Promise<{
    signed: boolean;
    documentId: string;
    documentTitle: string;
    documentReference: string;
    status: string;
    signedAt: string;
    signerName: string;
}> {
    return clientApiFetch<{
        signed: boolean;
        documentId: string;
        documentTitle: string;
        documentReference: string;
        status: string;
        signedAt: string;
        signerName: string;
    }>(`/api/v1/client/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(documentId)}/sign`, {
        method: "POST",
        body: JSON.stringify(input),
    });
}

export async function getClientOnboarding(projectId: string): Promise<{ onboarding: ClientOnboardingState }> {
    return clientApiFetch<{ onboarding: ClientOnboardingState }>(
        `/api/v1/client/projects/${encodeURIComponent(projectId)}/onboarding`
    );
}

export async function updateClientOnboarding(
    projectId: string,
    step: "welcome" | "documents" | "dashboard"
): Promise<{
    currentStep: string;
    completedSteps: string[];
    status: string;
}> {
    return clientApiFetch<{
        currentStep: string;
        completedSteps: string[];
        status: string;
    }>(`/api/v1/client/projects/${encodeURIComponent(projectId)}/onboarding`, {
        method: "PATCH",
        body: JSON.stringify({ step }),
    });
}

export async function getClientDashboard(projectId?: string): Promise<ClientDashboardData> {
    const q = projectId ? `?projectId=${encodeURIComponent(projectId)}` : "";
    return clientApiFetch<ClientDashboardData>(`/api/v1/client/dashboard${q}`);
}

export type ClientBoqListItem = {
    id: string;
    projectId: string;
    projectName: string;
    boqNumber: string;
    version: string;
    status: string;
    decisionStatus?: "yet_to_approve" | "approved" | "revision_requested" | "rejected" | "draft";
    issuedBy?: string;
    estimatedAreaValue?: string;
    roomsCount: number;
    itemsCount: number;
    estimatedValue: number;
    grandTotal: number;
    subtotal: number;
    progress?: number;
    date: string;
    updatedAt: string;
};

export type ClientBoqRoomItem = {
    id: string;
    name: string;
    description: string | null;
    unit: string;
    quantity: number;
    rate: number;
    wastePercent?: number;
    taxPercent?: number;
    amount: number;
};

export type ClientBoqCategory = {
    id: string;
    name: string;
    description: string | null;
    items: ClientBoqRoomItem[];
};

export type ClientBoqRoom = {
    id: string;
    name: string;
    description: string | null;
    categories: ClientBoqCategory[];
};

export type ClientBoqDetail = {
    id: string;
    projectId: string;
    projectName: string;
    projectCode: string;
    clientName: string;
    boqNumber: string;
    version: string;
    status: string;
    decisionStatus?: "yet_to_approve" | "approved" | "revision_requested" | "rejected" | "draft";
    issuedBy?: string;
    areaSqft?: number | null;
    subtotal: number;
    markupPercent: number;
    markupAmount: number;
    taxPercent: number;
    taxAmount: number;
    grandTotal: number;
    roomsCovered?: number;
    totalItems?: number;
    rooms: ClientBoqRoom[];
    updatedAt: string;
};

export type ClientInvoiceListItem = {
    id: string;
    invoiceNumber: string;
    systemCode?: string;
    manualNumber?: string | null;
    documentType: string;
    clientName: string;
    projectId: string;
    projectName: string;
    issueDate: string;
    dueDate: string;
    milestone: string;
    taxRate: number;
    subtotal: number;
    taxAmount: number;
    totalAmount: number;
    totalPaid: number;
    outstanding: number;
    currency: string;
    status: string;
    updatedAt: string;
};

export type ClientInvoiceDetail = ClientInvoiceListItem & {
    billingAddress?: Record<string, string>;
    reference?: string | null;
    additionalNotes?: string | null;
    bankDetails?: Record<string, string>;
    projectCode?: string;
    companyName?: string;
    clientEmail?: string;
    relatedBoqNumber?: string;
    relatedBoqId?: string | null;
    termsAndConditions?: {
        paymentTerms: string[];
        paymentConditions: string[];
    };
    items: Array<{
        id?: string;
        position?: number;
        description: string;
        quantity: number;
        rate: number;
        amount?: number;
    }>;
    payments: Array<{
        id: string;
        amount: number;
        paid_at: string;
        method: string | null;
        reference: string | null;
        notes: string | null;
    }>;
};

export type ClientApprovalKpis = {
    total: number;
    overdue: number;
    inReview: number;
    approved: number;
    trends?: {
        totalTrend?: string;
        overdueTrend?: string;
        inReviewTrend?: string;
        approvedTrend?: string;
    };
};

export type ClientApprovalItem = {
    id: string;
    title: string;
    type: string;
    stage?: string;
    stageColor?: string;
    requestedBy?: {
        name: string;
        role?: string;
    };
    description: string;
    projectId: string;
    projectName: string;
    projectCode: string;
    status: "draft" | "sent" | "in_review" | "pending" | "approved" | "rejected" | "changes_required" | "cancelled";
    dueDate: string | null;
    isOverdue?: boolean;
    requestedAt: string;
    decidedAt: string | null;
    attachments: Array<{
        name: string;
        url: string;
        type?: string;
        size?: string;
        updatedAt?: string;
    }>;
    comments: Array<{
        id: string;
        body: string;
        author_id?: string;
        created_at?: string;
        createdAt?: string;
    }>;
    proposalId?: string;
};

export async function listClientProjects(): Promise<{ items: ClientProjectDetails[] }> {
    return clientApiFetch<{ items: ClientProjectDetails[] }>("/api/v1/client/projects");
}

export async function listClientBoqs(params?: {
    page?: number;
    pageSize?: number;
    status?: string;
    search?: string;
    projectId?: string;
}): Promise<{
    items: ClientBoqListItem[];
    page: number;
    pageSize: number;
    total: number;
    hasMore: boolean;
    pendingApprovals: number;
}> {
    const sp = new URLSearchParams();
    if (params?.page) sp.set("page", String(params.page));
    if (params?.pageSize) sp.set("pageSize", String(params.pageSize));
    if (params?.status) sp.set("status", params.status);
    if (params?.search) sp.set("search", params.search);
    if (params?.projectId) sp.set("projectId", params.projectId);
    const q = sp.toString();
    return clientApiFetch(`/api/v1/client/boqs${q ? `?${q}` : ""}`);
}

export async function getClientBoq(boqId: string): Promise<ClientBoqDetail> {
    return clientApiFetch<ClientBoqDetail>(`/api/v1/client/boqs/${encodeURIComponent(boqId)}`);
}

export async function submitClientBoqDecision(
    boqId: string,
    payload: {
        action: "APPROVE" | "REQUEST_MINOR_REVISION" | "REQUEST_MAJOR_REVISION" | "REJECT" | "approve" | "revise_minor" | "revise_major" | "reject";
        version: string;
        confirmation?: boolean;
        comments?: string;
        reason?: string;
    }
): Promise<{ success: boolean; status: string; decidedAt: string; message?: string }> {
    return clientApiFetch(`/api/v1/client/boqs/${encodeURIComponent(boqId)}/decision`, {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export async function listClientDocuments(params?: {
    projectId?: string;
    search?: string;
    status?: string;
    type?: string;
}): Promise<{ items: ClientDocumentItem[] }> {
    const sp = new URLSearchParams();
    if (params?.projectId) sp.set("projectId", params.projectId);
    if (params?.search) sp.set("search", params.search);
    if (params?.status) sp.set("status", params.status);
    if (params?.type) sp.set("type", params.type);
    const q = sp.toString();
    return clientApiFetch<{ items: ClientDocumentItem[] }>(`/api/v1/client/documents${q ? `?${q}` : ""}`);
}

export async function listClientInvoices(params?: {
    page?: number;
    pageSize?: number;
    status?: string;
    search?: string;
    projectId?: string;
}): Promise<{
    items: ClientInvoiceListItem[];
    summary: {
        totalInvoiced: number;
        collected: number;
        outstanding: number;
        totalCount: number;
    };
    page: number;
    pageSize: number;
    total: number;
    hasMore: boolean;
}> {
    const sp = new URLSearchParams();
    if (params?.page) sp.set("page", String(params.page));
    if (params?.pageSize) sp.set("pageSize", String(params.pageSize));
    if (params?.status) sp.set("status", params.status);
    if (params?.search) sp.set("search", params.search);
    if (params?.projectId) sp.set("projectId", params.projectId);
    const q = sp.toString();
    return clientApiFetch(`/api/v1/client/invoices${q ? `?${q}` : ""}`);
}

export async function getClientInvoice(invoiceId: string): Promise<ClientInvoiceDetail> {
    return clientApiFetch<ClientInvoiceDetail>(`/api/v1/client/invoices/${encodeURIComponent(invoiceId)}`);
}

export async function payClientInvoice(
    invoiceId: string,
    payload?: {
        amount?: number;
        method?: string;
        reference?: string;
        notes?: string;
    }
): Promise<{
    success: boolean;
    invoiceId: string;
    amount: number;
    totalPaid: number;
    outstanding: number;
    status: string;
}> {
    return clientApiFetch(`/api/v1/client/invoices/${encodeURIComponent(invoiceId)}/pay`, {
        method: "POST",
        body: JSON.stringify(payload ?? {}),
    });
}

export async function createClientInvoice(payload: {
    boqId: string;
    issueDate?: string;
    dueDate?: string;
    milestone?: string;
}): Promise<{
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    status: string;
}> {
    return clientApiFetch("/api/v1/client/invoices", {
        method: "POST",
        body: JSON.stringify(payload),
    });
}

export async function listClientApprovals(params?: {
    projectId?: string;
    search?: string;
    status?: string;
    stage?: string;
    page?: number;
    pageSize?: number;
}): Promise<{
    items: ClientApprovalItem[];
    pendingCount: number;
    decidedCount: number;
    kpis?: ClientApprovalKpis;
    page?: number;
    pageSize?: number;
    total?: number;
    hasMore?: boolean;
}> {
    const sp = new URLSearchParams();
    if (params?.projectId) sp.set("projectId", params.projectId);
    if (params?.search) sp.set("search", params.search);
    if (params?.status) sp.set("status", params.status);
    if (params?.stage) sp.set("stage", params.stage);
    if (params?.page) sp.set("page", String(params.page));
    if (params?.pageSize) sp.set("pageSize", String(params.pageSize));
    const q = sp.toString();
    return clientApiFetch(`/api/v1/client/approvals${q ? `?${q}` : ""}`);
}

export async function submitClientApprovalDecision(
    approvalId: string,
    decision: "approved" | "rejected" | "changes_required",
    comment?: string
): Promise<{ id: string; status: string; decidedAt?: string }> {
    return clientApiFetch(`/api/v1/client/approvals/${encodeURIComponent(approvalId)}/decision`, {
        method: "POST",
        body: JSON.stringify({ decision, comment }),
    });
}

export async function addClientApprovalComment(
    approvalId: string,
    body: string
): Promise<{ id: string; body: string; author_id?: string; created_at?: string; createdAt?: string }> {
    return clientApiFetch(`/api/v1/client/approvals/${encodeURIComponent(approvalId)}/comments`, {
        method: "POST",
        body: JSON.stringify({ body }),
    });
}

