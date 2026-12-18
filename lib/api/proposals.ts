import { apiDownloadBlob, apiRequest } from "./client";
import type { Proposal, ProposalSummary, PaginatedResponse } from "../types";
import type { QuotationData, QuotationDefaults } from "../proposals/types";

async function fetchApi<T>(path: string, options: RequestInit = {}): Promise<T> {
    return apiRequest<T>(path, options);
}

export interface ProposalListResponse extends PaginatedResponse<Proposal> {
    facets?: {
        clients: string[];
        projects: Array<{ id: string | null; name: string }>;
    };
}

export async function listProposals(params?: {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: string;
    client?: string;
    projectId?: string;
    dateFrom?: string;
    dateTo?: string;
    sortBy?: string;
    sortDir?: "asc" | "desc";
}): Promise<ProposalListResponse> {
    const sp = new URLSearchParams();
    if (params?.page) sp.set("page", String(params.page));
    if (params?.pageSize) sp.set("pageSize", String(params.pageSize));
    if (params?.search) sp.set("search", params.search);
    if (params?.status) sp.set("status", params.status);
    if (params?.client) sp.set("client", params.client);
    if (params?.projectId) sp.set("projectId", params.projectId);
    if (params?.dateFrom) sp.set("dateFrom", params.dateFrom);
    if (params?.dateTo) sp.set("dateTo", params.dateTo);
    if (params?.sortBy) sp.set("sortBy", params.sortBy);
    if (params?.sortDir) sp.set("sortDir", params.sortDir);
    const q = sp.toString();
    return fetchApi<ProposalListResponse>(`/api/v1/proposals${q ? `?${q}` : ""}`);
}

export async function getProposalSummary(): Promise<ProposalSummary> {
    return fetchApi<ProposalSummary>("/api/v1/proposals/summary");
}

export async function getProposalDefaults(): Promise<{
    defaults: QuotationDefaults;
    company: QuotationData["company"];
    bankDetails: QuotationData["bankDetails"];
    preparedBy: string;
    signatureUrl: string | null;
    nextQuotationNumber: string;
}> {
    return fetchApi("/api/v1/proposals/defaults");
}

export async function updateProposalDefaults(input: Partial<QuotationDefaults>): Promise<{
    defaults: QuotationDefaults;
}> {
    return fetchApi("/api/v1/proposals/defaults", {
        method: "PATCH",
        body: JSON.stringify(input),
    });
}

export async function createProposal(input: {
    projectId?: string | null;
    projectName: string;
    clientName: string;
    sourceType?: string;
    sourceId?: string | null;
    sourceLabel?: string | null;
    proposedValue: number;
    expiryDate?: string | null;
    internalNotes?: string | null;
    scopeItems?: string[];
    proposalTitle?: string | null;
    quotationNumber?: string | null;
    quotationDate?: string | null;
    validTill?: string | null;
    priceVersion?: string | null;
    preparedBy?: string | null;
    revisionNumber?: string | null;
    parentProposalId?: string | null;
    clientContact?: string | null;
    clientEmail?: string | null;
    propertyName?: string | null;
    configuration?: string | null;
    siteLocation?: string | null;
    discountAmount?: number | null;
    taxPercent?: number | null;
    boqIds?: string[];
    quotationData?: QuotationData | null;
}): Promise<Proposal> {
    return fetchApi<Proposal>("/api/v1/proposals", { method: "POST", body: JSON.stringify(input) });
}

export async function getProposal(proposalId: string): Promise<Proposal> {
    return fetchApi<Proposal>(`/api/v1/proposals/${proposalId}`);
}

export async function updateProposal(proposalId: string, input: Record<string, unknown>): Promise<Proposal> {
    return fetchApi<Proposal>(`/api/v1/proposals/${proposalId}`, { method: "PATCH", body: JSON.stringify(input) });
}

export async function deleteProposal(proposalId: string): Promise<{ archived: true }> {
    return fetchApi<{ archived: true }>(`/api/v1/proposals/${proposalId}`, { method: "DELETE" });
}

export async function changeProposalStatus(proposalId: string, status: string): Promise<Proposal> {
    return fetchApi<Proposal>(`/api/v1/proposals/${proposalId}/status`, { method: "POST", body: JSON.stringify({ status }) });
}

export async function createProposalRevision(proposalId: string): Promise<Proposal> {
    return fetchApi<Proposal>(`/api/v1/proposals/${proposalId}/revision`, { method: "POST" });
}

export async function getProposalPdf(proposalId: string): Promise<Blob> {
    return apiDownloadBlob(`/api/v1/proposals/${proposalId}/pdf`);
}

export async function previewProposalPdf(quotationData: QuotationData): Promise<Blob> {
    return apiDownloadBlob("/api/v1/proposals/preview-pdf", {
        method: "POST",
        body: JSON.stringify({ quotationData }),
    });
}

export async function recordProposalView(proposalId: string): Promise<{ viewCount: number }> {
    return fetchApi<{ viewCount: number }>(`/api/v1/proposals/${proposalId}/view`, { method: "POST" });
}
