"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
    AlertCircle,
    ArrowLeft,
    Download,
    ExternalLink,
    FileText,
    GitBranch,
    Loader2,
    Send,
    X,
} from "lucide-react";
import {
    changeProposalStatus,
    createProposalRevision,
    getProposal,
    getProposalPdf,
    previewProposalPdf,
    recordProposalView,
} from "@/lib/api/proposals";
import { getApiErrorMessage } from "@/lib/api/auth";
import type { Proposal } from "@/lib/types";
import type { QuotationData } from "@/lib/proposals/types";
import { formatIndianRupee } from "@/lib/proposals/calculations";

interface ProposalPreviewModalProps {
    proposalId?: string | null;
    draftQuotation?: QuotationData | null;
    onClose: () => void;
    onBackToEdit?: (proposal?: Proposal) => void;
    onRefresh?: () => void;
    onViewRecorded?: (proposalId: string, viewCount: number) => void;
    onRevisionCreated?: (revision: Proposal) => void;
}

export default function ProposalPreviewModal({
    proposalId,
    draftQuotation,
    onClose,
    onBackToEdit,
    onRefresh,
    onViewRecorded,
    onRevisionCreated,
}: ProposalPreviewModalProps) {
    const [proposal, setProposal] = useState<Proposal | null>(null);
    const [pdfUrl, setPdfUrl] = useState<string | null>(null);
    const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const activeBlobUrlRef = useRef<string | null>(null);
    const onRefreshRef = useRef(onRefresh);
    const onViewRecordedRef = useRef(onViewRecorded);
    const recordedViewIdsRef = useRef(new Set<string>());

    useEffect(() => {
        onRefreshRef.current = onRefresh;
        onViewRecordedRef.current = onViewRecorded;
    }, [onRefresh, onViewRecorded]);

    const revokeCurrentUrl = () => {
        if (activeBlobUrlRef.current) {
            URL.revokeObjectURL(activeBlobUrlRef.current);
            activeBlobUrlRef.current = null;
        }
    };

    const loadPdfAndMeta = useCallback(async () => {
        setLoading(true);
        setError("");
        revokeCurrentUrl();

        try {
            if (draftQuotation) {
                const blob = await previewProposalPdf(draftQuotation);
                const url = URL.createObjectURL(blob);
                activeBlobUrlRef.current = url;
                setPdfBlob(blob);
                setPdfUrl(url);
                setProposal(null);
            } else if (proposalId) {
                const [propData, blob] = await Promise.all([
                    getProposal(proposalId),
                    getProposalPdf(proposalId),
                ]);
                setProposal(propData);
                const url = URL.createObjectURL(blob);
                activeBlobUrlRef.current = url;
                setPdfBlob(blob);
                setPdfUrl(url);
                if (!recordedViewIdsRef.current.has(proposalId)) {
                    recordedViewIdsRef.current.add(proposalId);
                    void recordProposalView(proposalId)
                        .then(({ viewCount }) => onViewRecordedRef.current?.(proposalId, Number(viewCount) || 0))
                        .catch(() => recordedViewIdsRef.current.delete(proposalId));
                }
            } else {
                setError("No proposal or quotation draft selected.");
            }
        } catch (err) {
            setError(getApiErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [proposalId, draftQuotation]);

    useEffect(() => {
        void loadPdfAndMeta();
        return () => {
            revokeCurrentUrl();
        };
    }, [loadPdfAndMeta]);

    const displayQuoteNumber =
        draftQuotation?.quote?.quotationNumber ||
        proposal?.quotationNumber ||
        proposal?.proposalCode ||
        "Quotation";

    const displayRevision =
        draftQuotation?.quote?.revisionNumber || proposal?.revisionNumber || "R0";

    const displayTitle =
        draftQuotation?.quote?.proposalTitle ||
        proposal?.proposalTitle ||
        proposal?.projectName ||
        "";

    const handleDownload = async () => {
        setActionLoading(true);
        setError("");
        try {
            const blob =
                pdfBlob ||
                (draftQuotation
                    ? await previewProposalPdf(draftQuotation)
                    : proposalId
                    ? await getProposalPdf(proposalId)
                    : null);
            if (!blob) throw new Error("PDF could not be generated.");
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `${displayQuoteNumber}_${displayRevision}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            setToast("PDF downloaded.");
            setTimeout(() => setToast(null), 3000);
        } catch (err) {
            setError(getApiErrorMessage(err));
        } finally {
            setActionLoading(false);
        }
    };

    const handleSendToClient = async () => {
        if (!proposal) return;
        setActionLoading(true);
        setError("");
        try {
            const updated = await changeProposalStatus(proposal.id, "sent");
            setProposal((prev) => (prev ? { ...prev, ...updated, status: "sent" } : updated));
            setToast("Quotation sent to client.");
            onRefresh?.();
        } catch (err) {
            setError(getApiErrorMessage(err));
        } finally {
            setActionLoading(false);
        }
    };

    const handleCreateRevision = async () => {
        if (!proposal) return;
        setActionLoading(true);
        setError("");
        try {
            const rev = await createProposalRevision(proposal.id);
            setToast(`Created revision ${rev.revisionNumber || "R1"}.`);
            onRefresh?.();
            onRevisionCreated?.(rev);
        } catch (err) {
            setError(getApiErrorMessage(err));
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <div className="proposal-modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Proposal PDF Preview">
            <div className="proposal-modal-card proposal-pdf-preview-modal" onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className="proposal-modal-header">
                    <div className="proposal-modal-title-group">
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                            <h2 className="proposal-modal-title">
                                {displayQuoteNumber} — Proposal PDF Preview
                            </h2>
                            <span className="proposal-rev-pill">{displayRevision}</span>
                            {proposal?.status && (
                                <span className={`status-badge ${proposal.status.toLowerCase()}-status`}>
                                    {proposal.status.toUpperCase()}
                                </span>
                            )}
                            {draftQuotation && (
                                <span className="proposal-draft-preview-badge">Unsaved Draft Preview</span>
                            )}
                        </div>
                        <p className="proposal-modal-subtitle" style={{ fontSize: 13 }}>
                            {displayTitle}
                            {proposal?.proposedValue !== undefined ? ` • Grand Total: ${formatIndianRupee(proposal.proposedValue)}` : ""}
                            {" • Exact downloadable PDF rendering"}
                        </p>
                    </div>
                    <button
                        type="button"
                        className="proposal-modal-close-btn"
                        onClick={onClose}
                        aria-label="Close PDF preview"
                    >
                        <X size={20} />
                    </button>
                </div>

                {toast && (
                    <div className="proposals-inline-toast" role="status">
                        {toast}
                    </div>
                )}

                {error && (
                    <div className="proposals-error-banner" role="alert">
                        <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <AlertCircle size={16} />
                            {error}
                        </span>
                        <button type="button" onClick={() => void loadPdfAndMeta()}>
                            Retry
                        </button>
                    </div>
                )}

                {/* Actual PDF Rendering Viewport */}
                <div className="proposal-pdf-viewport-card">
                    {loading ? (
                        <div className="proposal-pdf-loading-state">
                            <Loader2 size={28} className="spin" color="#2563EB" />
                            <span>Generating quotation PDF preview...</span>
                        </div>
                    ) : pdfUrl ? (
                        <div className="proposal-pdf-frame-wrap">
                            <iframe
                                src={`${pdfUrl}#toolbar=1&navpanes=0&view=Fit`}
                                title={`${displayQuoteNumber} Quotation PDF`}
                                className="proposal-pdf-iframe"
                            />
                            <div className="proposal-pdf-helper-bar">
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                                    <FileText size={14} />
                                    Scroll inside the PDF viewer above to inspect Page 1, Page 2, and any additional pages.
                                </span>
                                <a
                                    href={pdfUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="proposal-pdf-open-link"
                                >
                                    <span>Open PDF in New Tab</span>
                                    <ExternalLink size={13} />
                                </a>
                            </div>
                        </div>
                    ) : null}
                </div>

                {/* Footer Actions */}
                <div className="proposal-modal-footer-details" style={{ height: "auto", flexWrap: "wrap", gap: 10 }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        {onBackToEdit ? (
                            <button
                                type="button"
                                className="proposal-btn-back-edit"
                                onClick={() => onBackToEdit(proposal ?? undefined)}
                            >
                                <ArrowLeft size={15} />
                                <span>Back to Edit</span>
                            </button>
                        ) : (
                            <button type="button" className="proposal-btn-cancel" onClick={onClose}>
                                Close
                            </button>
                        )}
                    </div>

                    <div className="proposal-footer-right-group" style={{ height: "auto", flexWrap: "wrap", gap: 10 }}>
                        {proposal && !draftQuotation && (
                            <button
                                type="button"
                                className="proposal-btn-secondary-outline"
                                disabled={actionLoading}
                                onClick={() => void handleCreateRevision()}
                            >
                                <GitBranch size={15} />
                                <span>New Revision</span>
                            </button>
                        )}
                        {proposal && proposal.status?.toLowerCase() === "draft" && !draftQuotation && (
                            <button
                                type="button"
                                className="proposal-btn-secondary-outline"
                                disabled={actionLoading}
                                onClick={() => void handleSendToClient()}
                            >
                                <Send size={15} />
                                <span>Send to Client</span>
                            </button>
                        )}
                        <button
                            type="button"
                            className="proposal-btn-download-pdf"
                            style={{ width: "auto", padding: "12px 18px" }}
                            disabled={actionLoading || loading}
                            onClick={() => void handleDownload()}
                        >
                            <Download size={15} />
                            <span>{actionLoading ? "Preparing..." : "Download PDF"}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
