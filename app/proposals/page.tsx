"use client";

import { InlineLoader } from "@/components/Preloader";
import "./proposals-redesign.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    AlertCircle,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Copy,
    Download,
    Eye,
    FileText,
    GitBranch,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    SlidersHorizontal,
    Send,
    Trash2,
    X,
    XCircle,
} from "lucide-react";
import DashboardRail from "@/components/DashboardRail";
import DashboardHeader from "@/components/DashboardHeader";
import TableEmptyState from "@/components/shared/TableEmptyState";
import ProposalEditorModal from "@/components/proposals/ProposalEditorModal";
import ProposalPreviewModal from "@/components/proposals/ProposalPreviewModal";
import { apiRequest, getApiErrorMessage } from "@/lib/api/client";
import {
    changeProposalStatus,
    createProposal,
    createProposalRevision,
    deleteProposal,
    getProposal,
    getProposalPdf,
    getProposalSummary,
    listProposals,
    type ProposalListResponse,
} from "@/lib/api/proposals";
import { formatIndianRupee, formatQuoteDate } from "@/lib/proposals/calculations";
import type { QuotationData } from "@/lib/proposals/types";
import type { Proposal, ProposalSummary } from "@/lib/types";
import { toast } from "@/components/ui/Toast";
import ActionMenu from "@/components/ui/ActionMenu";

interface ProposalTemplatePreset {
    id: string;
    name: string;
    category: string;
    description: string;
    estimatedValue: number;
    defaultScopeItems: string[];
}

interface EditorModalState {
    open: boolean;
    mode: "create" | "edit";
    proposalId: string | null;
    initialTemplate: ProposalTemplatePreset | null;
    initialSourceType?: "scratch" | "boq" | "duplicate" | "template";
    initialBoqId?: string | null;
}

interface PreviewModalState {
    open: boolean;
    proposalId: string | null;
    draftQuotation: QuotationData | null;
}

const DEFAULT_EDITOR_STATE: EditorModalState = {
    open: false,
    mode: "create",
    proposalId: null,
    initialTemplate: null,
};

const DEFAULT_PREVIEW_STATE: PreviewModalState = {
    open: false,
    proposalId: null,
    draftQuotation: null,
};

function getStatusBadgeMeta(item: Proposal): { label: string; className: string } {
    const raw = String(item.status || "draft").toLowerCase();
    if (raw === "draft") return { label: "Draft", className: "draft-status" };
    if (raw === "viewed" || (raw === "sent" && Number(item.viewCount || 0) > 0)) {
        return { label: "Viewed", className: "viewed-status" };
    }
    if (raw === "sent") return { label: "Sent", className: "sent-status" };
    if (raw === "accepted") return { label: "Accepted", className: "accepted-status" };
    if (raw === "approved") return { label: "Approved", className: "approved-status" };
    if (raw === "won") return { label: "Accepted", className: "won-status" };
    if (raw === "rejected") return { label: "Rejected", className: "rejected-status" };
    if (raw === "lost") return { label: "Rejected", className: "lost-status" };
    if (raw === "expired") return { label: "Expired", className: "expired-status" };
    if (raw === "revisions") return { label: "Revisions", className: "revisions-status" };
    return {
        label: raw.charAt(0).toUpperCase() + raw.slice(1),
        className: "draft-status",
    };
}

function normalizeDateForDisplay(iso: string | null | undefined): string {
    if (!iso) return "—";
    return formatQuoteDate(iso);
}

export default function ProposalsPage() {
    const [proposals, setProposals] = useState<Proposal[]>([]);
    const [summary, setSummary] = useState<ProposalSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [summaryLoading, setSummaryLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyRowId, setBusyRowId] = useState<string | null>(null);

    // Filter, Search & Sort states
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [clientFilter, setClientFilter] = useState("");
    const [projectFilter, setProjectFilter] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [sortOption, setSortOption] = useState("updatedAt:desc");

    // Server-provided filter facets
    const [clientFacets, setClientFacets] = useState<string[]>([]);
    const [projectFacets, setProjectFacets] = useState<Array<{ id: string | null; name: string }>>([]);

    // Pagination states
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalCount, setTotalCount] = useState(0);

    // Modal states
    const [editorModal, setEditorModal] = useState<EditorModalState>(DEFAULT_EDITOR_STATE);
    const [previewModal, setPreviewModal] = useState<PreviewModalState>(DEFAULT_PREVIEW_STATE);
    const [showTemplatesModal, setShowTemplatesModal] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Proposal | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Row actions menu state
    const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const showToast = useCallback((msg: string) => {
        toast.success(msg);
    }, []);

    // Debounce search input
    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedSearch(searchQuery.trim());
            setPage(1);
        }, 250);
        return () => clearTimeout(t);
    }, [searchQuery]);

    // Close dropdown on click outside
    useEffect(() => {
        function handleDocClick(e: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setOpenDropdownId(null);
            }
        }
        document.addEventListener("mousedown", handleDocClick);
        return () => document.removeEventListener("mousedown", handleDocClick);
    }, []);

    // Handle deep links (?edit=, ?preview=, ?create=, ?boqId=)
    useEffect(() => {
        if (typeof window === "undefined") return;
        const sp = new URLSearchParams(window.location.search);
        const editId = sp.get("edit");
        const previewId = sp.get("preview");
        const boqId = sp.get("boqId");
        const createFlag = sp.get("create");

        if (editId) {
            setEditorModal({
                open: true,
                mode: "edit",
                proposalId: editId,
                initialTemplate: null,
            });
        } else if (previewId) {
            setPreviewModal({
                open: true,
                proposalId: previewId,
                draftQuotation: null,
            });
        } else if (boqId) {
            setEditorModal({
                open: true,
                mode: "create",
                proposalId: null,
                initialTemplate: null,
                initialSourceType: "boq",
                initialBoqId: boqId,
            });
        } else if (createFlag === "1" || createFlag === "true") {
            setEditorModal({
                open: true,
                mode: "create",
                proposalId: null,
                initialTemplate: null,
                initialSourceType: "scratch",
            });
        }
    }, []);

    const [sortBy, sortDir] = useMemo(() => {
        const parts = sortOption.split(":");
        return [parts[0] || "updatedAt", (parts[1] === "asc" ? "asc" : "desc") as "asc" | "desc"];
    }, [sortOption]);

    const loadProposals = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const data: ProposalListResponse = await listProposals({
                page,
                pageSize,
                search: debouncedSearch || undefined,
                status: statusFilter !== "all" ? statusFilter : undefined,
                client: clientFilter || undefined,
                projectId: projectFilter || undefined,
                dateFrom: dateFrom || undefined,
                dateTo: dateTo || undefined,
                sortBy,
                sortDir,
            });
            setProposals(Array.isArray(data.items) ? data.items : []);
            setTotalCount(Number(data.total ?? 0));
            if (data.facets) {
                setClientFacets(data.facets.clients || []);
                setProjectFacets(data.facets.projects || []);
            }
        } catch (err) {
            setError(getApiErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, debouncedSearch, statusFilter, clientFilter, projectFilter, dateFrom, dateTo, sortBy, sortDir]);

    const loadSummary = useCallback(async () => {
        setSummaryLoading(true);
        try {
            const data = await getProposalSummary();
            setSummary(data);
        } catch {
            // Summary failure is non-blocking; table still works
        } finally {
            setSummaryLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadProposals();
    }, [loadProposals]);

    useEffect(() => {
        void loadSummary();
    }, [loadSummary]);

    const hasActiveFilters = Boolean(
        searchQuery.trim() ||
        statusFilter !== "all" ||
        clientFilter ||
        projectFilter ||
        dateFrom ||
        dateTo ||
        sortOption !== "updatedAt:desc"
    );

    const clearAllFilters = () => {
        setSearchQuery("");
        setDebouncedSearch("");
        setStatusFilter("all");
        setClientFilter("");
        setProjectFilter("");
        setDateFrom("");
        setDateTo("");
        setSortOption("updatedAt:desc");
        setPage(1);
    };

    const handleDownloadPdf = async (item: Proposal) => {
        setBusyRowId(item.id);
        setOpenDropdownId(null);
        try {
            const blob = await getProposalPdf(item.id);
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            const safeRef = (item.quotationNumber || item.proposalCode || "Quotation").replace(/[^A-Za-z0-9._-]+/g, "-");
            a.download = `${safeRef}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
            showToast(`Downloaded PDF for ${item.quotationNumber || item.proposalCode}`);
        } catch (err) {
            toast.error(getApiErrorMessage(err));
        } finally {
            setBusyRowId(null);
        }
    };

    const handleStatusChange = async (item: Proposal, nextStatus: string, label: string) => {
        setBusyRowId(item.id);
        setOpenDropdownId(null);
        try {
            await changeProposalStatus(item.id, nextStatus);
            showToast(`${item.quotationNumber || item.proposalCode} marked as ${label}`);
            await Promise.all([loadProposals(), loadSummary()]);
        } catch (err) {
            toast.error(getApiErrorMessage(err));
        } finally {
            setBusyRowId(null);
        }
    };

    const handleDuplicate = async (item: Proposal) => {
        setBusyRowId(item.id);
        setOpenDropdownId(null);
        try {
            const full = await getProposal(item.id);
            const q = full.quotationData ? structuredClone(full.quotationData) : null;
            const todayIso = new Date().toISOString().slice(0, 10);
            const baseTitle = full.proposalTitle || full.projectName || "Quotation";
            const copyTitle = `${baseTitle} (Copy)`;
            if (q) {
                q.quote.quotationNumber = "";
                q.quote.quotationDate = todayIso;
                q.quote.revisionNumber = "R0";
                q.quote.proposalTitle = copyTitle;
            }
            const duplicated = await createProposal({
                projectId: full.projectId,
                projectName: full.projectName,
                clientName: full.clientName,
                sourceType: "duplicate",
                sourceId: full.id,
                sourceLabel: `Copied from ${full.quotationNumber || full.proposalCode}`,
                proposedValue: full.proposedValue,
                expiryDate: full.validTill || full.expiryDate || null,
                internalNotes: full.internalNotes || null,
                scopeItems: full.scopeItems || [],
                proposalTitle: copyTitle,
                quotationDate: todayIso,
                validTill: full.validTill || full.expiryDate || null,
                priceVersion: full.priceVersion || null,
                preparedBy: full.preparedBy || null,
                revisionNumber: "R0",
                clientContact: full.clientContact || null,
                clientEmail: full.clientEmail || null,
                propertyName: full.propertyName || null,
                configuration: full.configuration || null,
                siteLocation: full.siteLocation || null,
                discountAmount: full.discountAmount ?? null,
                taxPercent: full.taxPercent ?? null,
                quotationData: q,
            });
            showToast(`Duplicated into ${duplicated.quotationNumber || duplicated.proposalCode}`);
            await Promise.all([loadProposals(), loadSummary()]);
        } catch (err) {
            toast.error(getApiErrorMessage(err));
        } finally {
            setBusyRowId(null);
        }
    };

    const handleCreateRevision = async (item: Proposal) => {
        setBusyRowId(item.id);
        setOpenDropdownId(null);
        try {
            const revision = await createProposalRevision(item.id);
            showToast(`Created revision ${revision.quotationNumber || revision.proposalCode}`);
            await Promise.all([loadProposals(), loadSummary()]);
            setEditorModal({
                open: true,
                mode: "edit",
                proposalId: revision.id,
                initialTemplate: null,
            });
        } catch (err) {
            toast.error(getApiErrorMessage(err));
        } finally {
            setBusyRowId(null);
        }
    };

    const confirmDeleteProposal = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await deleteProposal(deleteTarget.id);
            showToast(`Deleted ${deleteTarget.quotationNumber || deleteTarget.proposalCode}`);
            setDeleteTarget(null);
            await Promise.all([loadProposals(), loadSummary()]);
        } catch (err) {
            toast.error(getApiErrorMessage(err));
        } finally {
            setDeleting(false);
        }
    };

    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const pageNumbers = useMemo(() => {
        const list: number[] = [];
        const start = Math.max(1, page - 2);
        const end = Math.min(totalPages, start + 4);
        for (let p = start; p <= end; p++) list.push(p);
        return list;
    }, [page, totalPages]);

    const openNewProposal = () => {
        setEditorModal({
            open: true,
            mode: "create",
            proposalId: null,
            initialTemplate: null,
            initialSourceType: "scratch",
        });
    };

    return (
        <main className="fig-dashboard">
            <div className="fig-dashboard-glow" />
            <DashboardRail current="/proposals" />

            <div className="fig-dashboard-main">
                <DashboardHeader
                    title="Proposals"
                    onNew={openNewProposal}
                    onSearch={(q) => {
                        setSearchQuery(q);
                    }}
                />

                <div className="fig-dashboard-container proposals-main-container">

                    {/* Sub-header */}
                    <div className="proposals-sub-header">
                        <div className="proposals-title-group">
                            <h1>Proposals</h1>
                            <p>
                                Generate client-ready interior quotations from BOQs or templates with live room-wise
                                summaries and downloadable PDFs.
                            </p>
                        </div>

                        <div className="proposals-header-buttons">
                            <button
                                type="button"
                                className="btn-templates"
                                onClick={() => setShowTemplatesModal(true)}
                            >
                                <FileText size={16} />
                                <span>Templates</span>
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div className="proposals-error-banner" role="alert">
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                                <AlertCircle size={16} />
                                <span>{error}</span>
                            </span>
                            <button type="button" onClick={() => void loadProposals()}>
                                Retry
                            </button>
                        </div>
                    )}

                    {/* KPI Summary Cards */}
                    <section className="proposals-summary-row" aria-label="Proposal KPI Summary">
                        <div className="proposals-kpi-card">
                            <div className="proposals-kpi-label">Total Sent</div>
                            {summaryLoading ? (
                                <div className="proposals-kpi-value proposals-kpi-value-skeleton is-skeleton">0</div>
                            ) : (
                                <div className="proposals-kpi-value">{summary?.totalSent ?? 0}</div>
                            )}
                            <div className="proposals-kpi-period">Last 30 days</div>
                        </div>

                        <div className="proposals-kpi-card">
                            <div className="proposals-kpi-label">Win Rate</div>
                            {summaryLoading ? (
                                <div className="proposals-kpi-value proposals-kpi-value-skeleton is-skeleton">0%</div>
                            ) : (
                                <div className="proposals-kpi-value">{summary?.winRate ?? 0}%</div>
                            )}
                            <div className="proposals-kpi-period">Accepted &amp; Approved</div>
                        </div>

                        <div className="proposals-kpi-card">
                            <div className="proposals-kpi-label">Avg. Value</div>
                            {summaryLoading ? (
                                <div className="proposals-kpi-value proposals-kpi-value-skeleton is-skeleton">₹0</div>
                            ) : (
                                <div className="proposals-kpi-value">
                                    {formatIndianRupee(summary?.averageValue ?? 0, false)}
                                </div>
                            )}
                            <div className="proposals-kpi-period">Per quotation</div>
                        </div>

                        <div className="proposals-kpi-card">
                            <div className="proposals-kpi-label">Pending Response</div>
                            {summaryLoading ? (
                                <div className="proposals-kpi-value proposals-kpi-value-skeleton is-skeleton">0</div>
                            ) : (
                                <div className="proposals-kpi-value">{summary?.pendingResponse ?? 0}</div>
                            )}
                            <div className="proposals-kpi-period">Awaiting client</div>
                        </div>
                    </section>

                    {/* Filter & Sorting Toolbar */}
                    <section className="proposals-filter-bar" aria-label="Quotation filters and sorting">
                        <div className="proposals-filter-search-wrap">
                            <Search size={15} className="proposals-filter-search-icon" />
                            <input
                                type="search"
                                className="proposals-filter-input proposals-filter-search"
                                placeholder="Search quote number, title, client, or project..."
                                aria-label="Search proposals"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>

                        {/* Figma #129: search, filter and primary action share one row, as on Costing Library */}
                        <button
                            type="button"
                            className={`proposals-filter-toggle ${filtersOpen || hasActiveFilters ? "is-active" : ""}`}
                            aria-label="Filters"
                            aria-expanded={filtersOpen}
                            onClick={() => setFiltersOpen((open) => !open)}
                        >
                            <SlidersHorizontal size={18} aria-hidden="true" />
                        </button>
                            <button
                                type="button"
                                className="btn-new-proposal"
                                onClick={openNewProposal}
                            >
                                <Plus size={16} strokeWidth={2.5} />
                                <span>Create Proposal</span>
                            </button>

                        {filtersOpen && (
                        <div className="proposals-filter-controls">
                            <select
                                className="proposals-filter-select"
                                aria-label="Filter by status"
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setPage(1);
                                }}
                            >
                                <option value="all">All Statuses</option>
                                <option value="draft">Draft</option>
                                <option value="sent">Sent</option>
                                <option value="viewed">Viewed</option>
                                <option value="accepted">Accepted</option>
                                <option value="rejected">Rejected</option>
                                <option value="expired">Expired</option>
                            </select>

                            <select
                                className="proposals-filter-select"
                                aria-label="Filter by client"
                                value={clientFilter}
                                onChange={(e) => {
                                    setClientFilter(e.target.value);
                                    setPage(1);
                                }}
                            >
                                <option value="">All Clients</option>
                                {clientFacets.map((client) => (
                                    <option key={client} value={client}>
                                        {client}
                                    </option>
                                ))}
                            </select>

                            <select
                                className="proposals-filter-select"
                                aria-label="Filter by project"
                                value={projectFilter}
                                onChange={(e) => {
                                    setProjectFilter(e.target.value);
                                    setPage(1);
                                }}
                            >
                                <option value="">All Projects</option>
                                {projectFacets.map((proj) => {
                                    const val = proj.id || proj.name;
                                    return (
                                        <option key={val} value={val}>
                                            {proj.name}
                                        </option>
                                    );
                                })}
                            </select>

                            <div className="proposals-date-range-group">
                                <input
                                    type="date"
                                    className="proposals-filter-date"
                                    aria-label="From date"
                                    title="Created from date"
                                    value={dateFrom}
                                    onChange={(e) => {
                                        setDateFrom(e.target.value);
                                        setPage(1);
                                    }}
                                />
                                <span className="proposals-date-sep">to</span>
                                <input
                                    type="date"
                                    className="proposals-filter-date"
                                    aria-label="To date"
                                    title="Created to date"
                                    value={dateTo}
                                    onChange={(e) => {
                                        setDateTo(e.target.value);
                                        setPage(1);
                                    }}
                                />
                            </div>

                            <select
                                className="proposals-filter-select"
                                aria-label="Sort proposals"
                                value={sortOption}
                                onChange={(e) => {
                                    setSortOption(e.target.value);
                                    setPage(1);
                                }}
                            >
                                <option value="updatedAt:desc">Sort: Recently Updated</option>
                                <option value="createdAt:desc">Created Date (Newest)</option>
                                <option value="createdAt:asc">Created Date (Oldest)</option>
                                <option value="validTill:asc">Valid Until (Soonest)</option>
                                <option value="totalAmount:desc">Total Amount (High-Low)</option>
                                <option value="totalAmount:asc">Total Amount (Low-High)</option>
                                <option value="quoteNumber:asc">Quote Number (A-Z)</option>
                                <option value="clientName:asc">Client Name (A-Z)</option>
                            </select>

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    className="proposals-filter-reset-btn"
                                    onClick={clearAllFilters}
                                    title="Clear all filters"
                                >
                                    <RotateCcw size={13} />
                                    <span>Clear</span>
                                </button>
                            )}
                        </div>
                        )}
                    </section>

                    {/* Proposals & Quotations Listing Table */}
                    <div className="proposals-table-container">
                        <div className="proposals-table-wrapper">
                            <table className="proposals-table">
                                <thead>
                                    <tr>
                                        <th className="col-th-quote">ID</th>
                                        <th className="col-th-name">Proposal Name</th>
                                        <th className="col-th-project">Project</th>
                                        <th className="col-th-client">Client</th>
                                        <th className="col-th-status">Status</th>
                                        <th className="col-th-value">Value</th>
                                        <th className="col-th-sent">Sent</th>
                                        <th className="col-th-expiry">Expiry</th>
                                        <th className="col-th-views">Views</th>
                                        <th className="col-th-actions">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan={10} className="proposals-table-loading">
                                                <InlineLoader label="Loading proposals and quotations..." />
                                            </td>
                                        </tr>
                                    ) : proposals.length === 0 ? (
                                        <tr>
                                            <td colSpan={10} className="proposals-table-empty">
                                                <TableEmptyState
                                                    title="No Proposals found"
                                                    text={
                                                        hasActiveFilters
                                                            ? "No quotations match your active filters."
                                                            : "Create your first quotation from scratch, a BOQ, or a template."
                                                    }
                                                    actionLabel={hasActiveFilters ? undefined : "Create Proposal"}
                                                    onAction={hasActiveFilters ? undefined : openNewProposal}
                                                    action={
                                                        hasActiveFilters ? (
                                                            <button
                                                                type="button"
                                                                className="proposal-btn-secondary-outline"
                                                                onClick={clearAllFilters}
                                                            >
                                                                Reset Filters
                                                            </button>
                                                        ) : undefined
                                                    }
                                                />
                                            </td>
                                        </tr>
                                    ) : (
                                        proposals.map((item) => {
                                            const badge = getStatusBadgeMeta(item);
                                            const quoteRef = item.quotationNumber || item.proposalCode;
                                            const proposalTitle =
                                                item.proposalTitle ||
                                                item.sourceLabel ||
                                                item.projectName ||
                                                "Client Quotation";
                                            const validUntilDt = normalizeDateForDisplay(
                                                item.validTill || item.expiryDate
                                            );
                                            const isDraft = String(item.status || "").toLowerCase() === "draft";
                                            const isBusy = busyRowId === item.id;

                                            return (
                                                <tr key={item.id}>
                                                    <td className="cell-id">
                                                        <button
                                                            type="button"
                                                            className="proposal-quote-link-btn"
                                                            onClick={() =>
                                                                setPreviewModal({
                                                                    open: true,
                                                                    proposalId: item.id,
                                                                    draftQuotation: null,
                                                                })
                                                            }
                                                            title="Preview quotation PDF"
                                                        >
                                                            <span>{quoteRef}</span>
                                                            {item.revisionNumber && (
                                                                <span className="proposal-table-rev-tag">
                                                                    {item.revisionNumber}
                                                                </span>
                                                            )}
                                                        </button>
                                                    </td>
                                                    <td className="cell-proposal-name" title={proposalTitle}>
                                                        <div className="proposal-name-main">{proposalTitle}</div>
                                                        {item.sourceType === "boq" && item.sourceLabel && (
                                                            <div className="proposal-name-sub">{item.sourceLabel}</div>
                                                        )}
                                                    </td>
                                                    <td className="cell-project">
                                                        <span className="cell-project-text" title={item.projectName}>
                                                            {item.projectName || "—"}
                                                        </span>
                                                        {(item.configuration || item.siteLocation) && (
                                                            <span className="proposal-project-sub">
                                                                {[item.configuration, item.siteLocation]
                                                                    .filter(Boolean)
                                                                    .join(" • ")}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="cell-client">
                                                        <div className="proposal-client-main">
                                                            {item.clientName || "—"}
                                                        </div>
                                                        {item.propertyName && (
                                                            <div className="proposal-client-sub">
                                                                {item.propertyName}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td>
                                                        <div className="proposal-status-cell-stack">
                                                            <span className={`status-badge ${badge.className}`}>
                                                                {badge.label}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="cell-value">
                                                        <div className="proposal-amount-main">
                                                            {formatIndianRupee(item.proposedValue || 0, false)}
                                                        </div>
                                                        <div className="proposal-amount-sub">
                                                            {item.taxPercent !== undefined && item.taxPercent !== null
                                                                ? `Incl. ${item.taxPercent}% GST`
                                                                : "Grand Total"}
                                                        </div>
                                                    </td>
                                                    <td className="cell-date">{item.sentAt ? normalizeDateForDisplay(item.sentAt) : "—"}</td>
                                                    <td className="cell-expiry">{validUntilDt}</td>
                                                    <td className="cell-views">{Number(item.viewCount || 0)}</td>
                                                    <td className="proposals-actions-cell">
                                                        {isDraft ? (
                                                            <button
                                                                type="button"
                                                                className="btn-send-draft"
                                                                disabled={isBusy}
                                                                onClick={() =>
                                                                    void handleStatusChange(item, "sent", "Sent")
                                                                }
                                                            >
                                                                Send
                                                            </button>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                className="btn-preview"
                                                                onClick={() =>
                                                                    setPreviewModal({
                                                                        open: true,
                                                                        proposalId: item.id,
                                                                        draftQuotation: null,
                                                                    })
                                                                }
                                                            >
                                                                View
                                                            </button>
                                                        )}

                                                        <button
                                                            type="button"
                                                            className="btn-row-icon"
                                                            title="Edit Proposal"
                                                            aria-label={`Edit ${quoteRef}`}
                                                            onClick={() =>
                                                                setEditorModal({
                                                                    open: true,
                                                                    mode: "edit",
                                                                    proposalId: item.id,
                                                                    initialTemplate: null,
                                                                })
                                                            }
                                                        >
                                                            <Pencil size={14} />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="btn-row-icon"
                                                            title="Download PDF"
                                                            aria-label={`Download PDF for ${quoteRef}`}
                                                            disabled={isBusy}
                                                            onClick={() => void handleDownloadPdf(item)}
                                                        >
                                                            <Download size={14} />
                                                        </button>

                                                        <div
                                                            className="actions-menu-wrapper"
                                                            ref={openDropdownId === item.id ? dropdownRef : null}
                                                        >
                                                            <button
                                                                type="button"
                                                                className="btn-row-more"
                                                                aria-label={`More actions for ${quoteRef}`}
                                                                aria-expanded={openDropdownId === item.id}
                                                                onClick={() =>
                                                                    setOpenDropdownId((prev) =>
                                                                        prev === item.id ? null : item.id
                                                                    )
                                                                }
                                                            >
                                                                ⋯
                                                            </button>

                                                            {openDropdownId === item.id && (
                                                                <ActionMenu>
                                                                  <div className="proposals-dropdown-menu" role="menu">
                                                                      <button
                                                                          type="button"
                                                                          className="proposals-dropdown-item"
                                                                          role="menuitem"
                                                                          onClick={() => {
                                                                              setOpenDropdownId(null);
                                                                              setPreviewModal({
                                                                                  open: true,
                                                                                  proposalId: item.id,
                                                                                  draftQuotation: null,
                                                                              });
                                                                          }}
                                                                      >
                                                                          <Eye size={14} />
                                                                          <span>Preview Proposal</span>
                                                                      </button>
                                                                      <button
                                                                          type="button"
                                                                          className="proposals-dropdown-item"
                                                                          role="menuitem"
                                                                          onClick={() => {
                                                                              setOpenDropdownId(null);
                                                                              setEditorModal({
                                                                                  open: true,
                                                                                  mode: "edit",
                                                                                  proposalId: item.id,
                                                                                  initialTemplate: null,
                                                                              });
                                                                          }}
                                                                      >
                                                                          <Pencil size={14} />
                                                                          <span>Edit Proposal</span>
                                                                      </button>
                                                                      <button
                                                                          type="button"
                                                                          className="proposals-dropdown-item"
                                                                          role="menuitem"
                                                                          onClick={() => void handleDuplicate(item)}
                                                                      >
                                                                          <Copy size={14} />
                                                                          <span>Duplicate Proposal</span>
                                                                      </button>
                                                                      {isDraft && (
                                                                          <button
                                                                              type="button"
                                                                              className="proposals-dropdown-item"
                                                                              role="menuitem"
                                                                              onClick={() =>
                                                                                  void handleStatusChange(
                                                                                      item,
                                                                                      "sent",
                                                                                      "Sent"
                                                                                  )
                                                                              }
                                                                          >
                                                                              <Send size={14} />
                                                                              <span>Mark as Sent</span>
                                                                          </button>
                                                                      )}
                                                                      {!["accepted", "approved", "won"].includes(
                                                                          String(item.status).toLowerCase()
                                                                      ) && (
                                                                              <button
                                                                                  type="button"
                                                                                  className="proposals-dropdown-item"
                                                                                  role="menuitem"
                                                                                  onClick={() =>
                                                                                      void handleStatusChange(
                                                                                          item,
                                                                                          "accepted",
                                                                                          "Accepted"
                                                                                      )
                                                                                  }
                                                                              >
                                                                                  <CheckCircle2 size={14} color="var(--success-solid)" />
                                                                                  <span>Mark Accepted</span>
                                                                              </button>
                                                                          )}
                                                                      {!["rejected", "lost"].includes(
                                                                          String(item.status).toLowerCase()
                                                                      ) && (
                                                                              <button
                                                                                  type="button"
                                                                                  className="proposals-dropdown-item"
                                                                                  role="menuitem"
                                                                                  onClick={() =>
                                                                                      void handleStatusChange(
                                                                                          item,
                                                                                          "rejected",
                                                                                          "Rejected"
                                                                                      )
                                                                                  }
                                                                              >
                                                                                  <XCircle size={14} color="var(--danger-solid)" />
                                                                                  <span>Mark Rejected</span>
                                                                              </button>
                                                                          )}
                                                                      <button
                                                                          type="button"
                                                                          className="proposals-dropdown-item"
                                                                          role="menuitem"
                                                                          onClick={() => void handleCreateRevision(item)}
                                                                      >
                                                                          <GitBranch size={14} />
                                                                          <span>Create Revision</span>
                                                                      </button>
                                                                      <button
                                                                          type="button"
                                                                          className="proposals-dropdown-item"
                                                                          role="menuitem"
                                                                          onClick={() => void handleDownloadPdf(item)}
                                                                      >
                                                                          <Download size={14} />
                                                                          <span>Download PDF</span>
                                                                      </button>
                                                                      <button
                                                                          type="button"
                                                                          className="proposals-dropdown-item danger"
                                                                          role="menuitem"
                                                                          onClick={() => {
                                                                              setOpenDropdownId(null);
                                                                              setDeleteTarget(item);
                                                                          }}
                                                                      >
                                                                          <Trash2 size={14} />
                                                                          <span>Delete Proposal</span>
                                                                      </button>
                                                                  </div>
                                                                </ActionMenu>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Footer */}
                        <div className="proposals-pagination">
                            <div className="proposals-total-arrivals">
                                Showing {proposals.length} of {totalCount} quotation{totalCount === 1 ? "" : "s"}
                            </div>

                            <div className="pagination-controls">
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    aria-label="Previous page"
                                >
                                    <ChevronLeft size={16} />
                                </button>
                                {pageNumbers.map((p) => (
                                    <button
                                        key={p}
                                        type="button"
                                        className={page === p ? "active" : ""}
                                        onClick={() => setPage(p)}
                                    >
                                        {p}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    disabled={page >= totalPages}
                                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                    aria-label="Next page"
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>

                            <div className="page-size-control">
                                <span className="page-size-label">Show per Page:</span>
                                <div className="page-size-select-box">
                                    <select
                                        value={pageSize}
                                        aria-label="Rows per page"
                                        onChange={(e) => {
                                            setPageSize(Number(e.target.value));
                                            setPage(1);
                                        }}
                                    >
                                        <option value={10}>10</option>
                                        <option value={25}>25</option>
                                        <option value={50}>50</option>
                                    </select>
                                    <ChevronDown size={14} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Templates Starter Modal */}
            {showTemplatesModal && (
                <ProposalTemplatesModal
                    onClose={() => setShowTemplatesModal(false)}
                    onSelectTemplate={(tmpl) => {
                        setShowTemplatesModal(false);
                        setEditorModal({
                            open: true,
                            mode: "create",
                            proposalId: null,
                            initialTemplate: tmpl,
                            initialSourceType: "template",
                        });
                    }}
                />
            )}

            {/* Enhanced Proposal Editor (Create / Edit 10-section Workflow) */}
            {editorModal.open && (
                <ProposalEditorModal
                    mode={editorModal.mode}
                    proposalId={editorModal.proposalId}
                    initialTemplate={editorModal.initialTemplate}
                    initialSourceType={editorModal.initialSourceType}
                    initialBoqId={editorModal.initialBoqId}
                    onClose={() => setEditorModal(DEFAULT_EDITOR_STATE)}
                    onSaved={(saved) => {
                        void loadProposals();
                        void loadSummary();
                        showToast(
                            editorModal.mode === "edit"
                                ? `Saved ${saved.quotationNumber || saved.proposalCode}`
                                : `Created ${saved.quotationNumber || saved.proposalCode}`
                        );
                        if (editorModal.mode === "edit") {
                            setEditorModal(DEFAULT_EDITOR_STATE);
                        }
                    }}
                    onPreviewPdf={(draftQuotation, savedProposal) => {
                        if (savedProposal?.id) {
                            setEditorModal(DEFAULT_EDITOR_STATE);
                            setPreviewModal({
                                open: true,
                                proposalId: savedProposal.id,
                                draftQuotation: null,
                            });
                        } else {
                            setPreviewModal({
                                open: true,
                                proposalId: editorModal.proposalId,
                                draftQuotation,
                            });
                        }
                    }}
                />
            )}

            {/* Reference-Faithful PDF Preview Modal */}
            {previewModal.open && (
                <ProposalPreviewModal
                    proposalId={previewModal.proposalId}
                    draftQuotation={previewModal.draftQuotation}
                    onClose={() => setPreviewModal(DEFAULT_PREVIEW_STATE)}
                    onBackToEdit={
                        editorModal.open
                            ? () => setPreviewModal(DEFAULT_PREVIEW_STATE)
                            : previewModal.proposalId
                                ? (prop) => {
                                    const targetId = prop?.id || previewModal.proposalId;
                                    setPreviewModal(DEFAULT_PREVIEW_STATE);
                                    if (targetId) {
                                        setEditorModal({
                                            open: true,
                                            mode: "edit",
                                            proposalId: targetId,
                                            initialTemplate: null,
                                        });
                                    }
                                }
                                : undefined
                    }
                    onRefresh={() => {
                        void loadProposals();
                        void loadSummary();
                    }}
                    onRevisionCreated={(rev) => {
                        void loadProposals();
                        void loadSummary();
                        showToast(`Created revision ${rev.quotationNumber || rev.proposalCode}`);
                        setPreviewModal({
                            open: true,
                            proposalId: rev.id,
                            draftQuotation: null,
                        });
                    }}
                />
            )}

            {/* Delete Confirmation Modal */}
            {deleteTarget && (
                <div
                    className="proposal-modal-overlay"
                    onClick={() => !deleting && setDeleteTarget(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Delete Quotation Confirmation"
                >
                    <div
                        className="proposal-modal-card"
                        style={{ maxWidth: 460 }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="proposal-modal-header">
                            <div className="proposal-modal-title-group">
                                <h2 className="proposal-modal-title">Delete Proposal?</h2>
                                <p className="proposal-modal-subtitle">
                                    Archive {deleteTarget.quotationNumber || deleteTarget.proposalCode} (
                                    {deleteTarget.clientName})
                                </p>
                            </div>
                            <button
                                type="button"
                                className="proposal-modal-close-btn"
                                disabled={deleting}
                                onClick={() => setDeleteTarget(null)}
                                aria-label="Close delete confirmation"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="proposal-modal-inner-card" style={{ padding: 16 }}>
                            <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                                This proposal will be removed from your active list while preserving linked BOQ and
                                project records.
                            </p>
                        </div>
                        <div className="proposal-modal-footer" style={{ marginTop: 12 }}>
                            <button
                                type="button"
                                className="proposal-btn-cancel"
                                disabled={deleting}
                                onClick={() => setDeleteTarget(null)}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="proposal-btn-danger"
                                disabled={deleting}
                                onClick={() => void confirmDeleteProposal()}
                            >
                                {deleting ? "Deleting..." : "Delete Proposal"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}

function ProposalTemplatesModal({
    onClose,
    onSelectTemplate,
}: {
    onClose: () => void;
    onSelectTemplate: (tmpl: ProposalTemplatePreset) => void;
}) {
    const [templates, setTemplates] = useState<ProposalTemplatePreset[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        async function fetchTemplates() {
            setLoading(true);
            setLoadError(null);
            try {
                const res = await apiRequest<{ items?: Array<Record<string, unknown>> }>("/api/v1/project-templates");
                if (!active) return;
                const mapped = (res?.items || []).map((item): ProposalTemplatePreset => {
                    const snapshot = (item.snapshot as Record<string, unknown> | undefined) || {};
                    const rooms = Array.isArray(item.rooms)
                        ? item.rooms
                        : Array.isArray(snapshot.rooms)
                        ? snapshot.rooms
                        : [];
                    const scopeItems = rooms
                        .map((room) => (room && typeof room === "object" ? String((room as Record<string, unknown>).name || "") : ""))
                        .filter(Boolean);
                    return {
                        id: String(item.id || ""),
                        name: String(item.name || "Untitled Template"),
                        category: String(item.projectType || item.category || "Interior"),
                        description: String(item.description || "Workspace quotation template"),
                        estimatedValue: Number(item.estimatedBudget ?? item.estimatedValue ?? 0) || 0,
                        defaultScopeItems: scopeItems,
                    };
                });
                setTemplates(mapped);
            } catch (err) {
                if (active) setLoadError(getApiErrorMessage(err));
            } finally {
                if (active) setLoading(false);
            }
        }
        void fetchTemplates();
        return () => {
            active = false;
        };
    }, []);

    return (
        <div
            className="proposal-modal-overlay"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label="Quotation Templates"
        >
            <div className="proposal-modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
                <div className="proposal-modal-header">
                    <div className="proposal-modal-title-group">
                        <h2 className="proposal-modal-title">Quotation Templates</h2>
                        <p className="proposal-modal-subtitle">
                            Start with a workspace template scope and commercial defaults.
                        </p>
                    </div>
                    <button type="button" className="proposal-modal-close-btn" onClick={onClose} aria-label="Close">
                        <X size={20} />
                    </button>
                </div>

                <div className="proposal-modal-inner-card">
                    {loading ? (
                        <div style={{ padding: 24, display: "flex", justifyContent: "center", width: "100%", fontSize: 13.5, color: "var(--text-tertiary)" }}>
                            {/* Figma #143: the spinner alone, no message */}
                            <InlineLoader />
                        </div>
                    ) : loadError ? (
                        <div style={{ padding: 16, fontSize: 13.5, color: "var(--danger-fg)" }}>{loadError}</div>
                    ) : templates.length === 0 ? (
                        <div style={{ padding: 24, textAlign: "center", fontSize: 13.5, color: "var(--text-tertiary)" }}>
                            No published project templates found yet. Create a project template or start a proposal from a BOQ.
                        </div>
                    ) : (
                        <div className="proposal-options-grid">
                            {templates.map((tmpl) => (
                                <button
                                    key={tmpl.id}
                                    type="button"
                                    className="proposal-option-card"
                                    onClick={() => onSelectTemplate(tmpl)}
                                >
                                    <div className="proposal-option-icon">
                                        <FileText size={20} color="var(--link)" />
                                    </div>
                                    <div className="proposal-option-text">
                                        <h3 className="proposal-option-title">{tmpl.name}</h3>
                                        <p className="proposal-option-desc">{tmpl.description}</p>
                                        <div className="proposal-template-meta">
                                            <span>{tmpl.category}</span>
                                            {tmpl.estimatedValue > 0 && (
                                                <span>Est. {formatIndianRupee(tmpl.estimatedValue, false)}</span>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="proposal-modal-footer" style={{ marginTop: 12 }}>
                    <button type="button" className="proposal-btn-cancel" onClick={onClose}>
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}
