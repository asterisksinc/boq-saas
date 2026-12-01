"use client";

import "@/app/proposals/proposals-redesign.css";
import { useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    Download,
    Eye,
    Loader2,
    Plus,
    RotateCcw,
    Trash2,
    X,
} from "lucide-react";
import type { BoqListItem } from "@/lib/domain/boq-data";
import { getApiErrorMessage, parseApiResponse } from "@/lib/api/auth";
import { getProposalDefaults, getProposalPdf } from "@/lib/api/proposals";
import ProposalPreviewModal from "@/components/proposals/ProposalPreviewModal";
import {
    buildCompleteQuotationData,
    calculateQuotationFinancials,
    DEFAULT_PAYMENT_STAGES,
    DEFAULT_SCOPE_NOTES,
    DEFAULT_TERMS_AND_CONDITIONS,
    formatIndianRupee,
    mapBoqRoomsToQuotationSummary,
    recalculateRoomRowFromItems,
    reconcilePaymentSchedule,
} from "@/lib/proposals/calculations";
import type {
    QuotationCategoryBucket,
    QuotationData,
    QuotationDiscountScope,
    QuotationDiscountType,
    QuotationRoomSummaryRow,
} from "@/lib/proposals/types";

interface BoqGenerateProposalModalProps {
    isOpen: boolean;
    onClose: () => void;
    boq: BoqListItem;
    boqData?: any;
    rooms: any[];
    grandTotal: number;
    onSuccess?: (createdProposal: {
        id: string;
        proposalCode: string;
        projectName: string;
        clientName: string;
    }) => void;
}

type ModalTab = "details" | "rooms" | "payment" | "terms";

function normalizeRoomsForMapping(rawRooms: any[]): Array<Record<string, unknown>> {
    if (!Array.isArray(rawRooms)) return [];
    return rawRooms.map((r, idx) => {
        const categories = Array.isArray(r?.categories)
            ? r.categories
            : Array.isArray(r?.boq_categories)
            ? r.boq_categories
            : Array.isArray(r?.items)
            ? [{ name: "General", items: r.items }]
            : [];
        return {
            id: r?.id || `room-${idx + 1}`,
            name: r?.name || r?.roomName || `Area ${idx + 1}`,
            categories: categories.map((c: any) => ({
                id: c?.id,
                name: c?.name || c?.categoryName || "General",
                items: Array.isArray(c?.items)
                    ? c.items
                    : Array.isArray(c?.boq_items)
                    ? c.boq_items
                    : [],
            })),
        };
    });
}

export default function BoqGenerateProposalModal({
    isOpen,
    onClose,
    boq,
    boqData,
    rooms,
    grandTotal,
    onSuccess,
}: BoqGenerateProposalModalProps) {
    const [activeTab, setActiveTab] = useState<ModalTab>("details");
    const [initializing, setInitializing] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [downloadingPdf, setDownloadingPdf] = useState(false);
    const [error, setError] = useState("");
    const [expandedRoomIds, setExpandedRoomIds] = useState<Record<string, boolean>>({});
    const [newTermText, setNewTermText] = useState("");
    const [internalNotes, setInternalNotes] = useState("");

    // Multi-BOQ selection within same project
    const [siblingBoqs, setSiblingBoqs] = useState<
        Array<{ id: string; boqNumber?: string; name: string; grandTotal?: number }>
    >([]);
    const [loadingExtraBoqId, setLoadingExtraBoqId] = useState<string | null>(null);

    // Core quotation state
    const [quotation, setQuotation] = useState<QuotationData>(() =>
        buildCompleteQuotationData({
            proposal: {
                projectName: boq.projectName || boq.boqNumber || "",
                clientName: "",
                proposedValue: grandTotal || boq.estimatedValue || 0,
            },
        })
    );
    const [projectName, setProjectName] = useState(boq.projectName || "");

    // Preview / Success state
    const [previewOpen, setPreviewOpen] = useState(false);
    const [step, setStep] = useState<"edit" | "success">("edit");
    const [createdProposal, setCreatedProposal] = useState<{
        id: string;
        proposalCode: string;
        quotationNumber?: string | null;
        projectName: string;
        clientName: string;
        proposedValue?: number;
    } | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        let active = true;

        async function hydrate() {
            setStep("edit");
            setActiveTab("details");
            setCreatedProposal(null);
            setError("");
            setInitializing(true);
            setExpandedRoomIds({});

            const baseBoqLabel = boq.boqNumber
                ? `${boq.boqNumber}${boq.version ? ` (${boq.version})` : ""}`
                : "Primary BOQ";
            const initialRooms = mapBoqRoomsToQuotationSummary(
                normalizeRoomsForMapping(rooms),
                boq.id,
                baseBoqLabel
            );
            const roomsSum = initialRooms.reduce(
                (acc, r) => acc + r.woodwork + r.accessories + r.services,
                0
            );

            try {
                const [defaultsRes, projectRes, boqsRes] = await Promise.all([
                    getProposalDefaults().catch(() => null),
                    boq.projectId
                        ? fetch(`/api/v1/projects/${boq.projectId}`, { credentials: "include" })
                              .then((r) => (r.ok ? r.json() : null))
                              .catch(() => null)
                        : Promise.resolve(null),
                    boq.projectId
                        ? fetch(`/api/v1/boqs?projectId=${boq.projectId}&pageSize=50`, {
                              credentials: "include",
                          })
                              .then((r) => (r.ok ? r.json() : null))
                              .catch(() => null)
                        : Promise.resolve(null),
                ]);

                if (!active) return;

                const projDetail =
                    (projectRes ? parseApiResponse<any>(projectRes) : null) ||
                    boqData?.projectDetails ||
                    null;

                const boqList = boqsRes ? parseApiResponse<{ items?: any[] }>(boqsRes).items || [] : [];
                setSiblingBoqs(
                    boqList.map((b: any) => ({
                        id: b.id,
                        boqNumber: b.boqNumber || b.boq_number || undefined,
                        name: b.name || "BOQ",
                        grandTotal: Number(b.grandTotal ?? b.grand_total ?? 0),
                    }))
                );

                const resolvedProjectName =
                    projDetail?.name || boq.projectName || boq.boqNumber || "Interior Project";
                const resolvedClientName =
                    projDetail?.clientName || projDetail?.client_name || "";
                setProjectName(resolvedProjectName);

                const baseQuotation = buildCompleteQuotationData({
                    existing: {
                        rooms: initialRooms,
                        quote: {
                            quotationNumber: defaultsRes?.nextQuotationNumber || "QT-001",
                            quotationDate: new Date().toISOString().slice(0, 10),
                            validTill: new Date(
                                Date.now() + (defaultsRes?.defaults?.defaultValidityDays ?? 30) * 86400000
                            )
                                .toISOString()
                                .slice(0, 10),
                            priceVersion: defaultsRes?.defaults?.defaultPriceVersion || "",
                            preparedBy: defaultsRes?.preparedBy || "",
                            revisionNumber: "R0",
                            proposalTitle: boq.boqNumber
                                ? `${resolvedProjectName} — ${boq.boqNumber}`
                                : `${resolvedProjectName} Quotation`,
                        },
                    },
                    quotationDefaults: defaultsRes?.defaults,
                    companyDefaults: defaultsRes?.company,
                    bankDefaults: defaultsRes?.bankDetails,
                    preparedBy: defaultsRes?.preparedBy,
                    signatureUrl: defaultsRes?.signatureUrl,
                    clientDefaults: {
                        clientName: resolvedClientName,
                        contactNumber: projDetail?.clientContact || projDetail?.client_contact || "",
                        email: projDetail?.clientEmail || projDetail?.client_email || "",
                        propertyName: projDetail?.propertyName || resolvedProjectName,
                        configuration: projDetail?.projectType || projDetail?.project_type || "",
                        siteLocation: projDetail?.location || projDetail?.address || "",
                    },
                    proposal: {
                        projectName: resolvedProjectName,
                        clientName: resolvedClientName,
                        proposedValue: roomsSum > 0 ? roomsSum : grandTotal || boq.estimatedValue || 0,
                    },
                });

                baseQuotation.selectedBoqIds = [boq.id];
                if (roomsSum === 0 && (grandTotal || boq.estimatedValue)) {
                    baseQuotation.manualBaseValue = grandTotal || boq.estimatedValue || 0;
                }
                setQuotation(baseQuotation);
            } catch {
                if (!active) return;
                const fallback = buildCompleteQuotationData({
                    existing: {
                        rooms: initialRooms,
                        quote: {
                            quotationNumber: "QT-001",
                            quotationDate: new Date().toISOString().slice(0, 10),
                            validTill: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
                            priceVersion: "",
                            preparedBy: "",
                            revisionNumber: "R0",
                            proposalTitle: `${boq.projectName || boq.boqNumber || "Project"} Quotation`,
                        },
                    },
                    proposal: {
                        projectName: boq.projectName || boq.boqNumber || "",
                        clientName: "",
                        proposedValue: roomsSum > 0 ? roomsSum : grandTotal || boq.estimatedValue || 0,
                    },
                });
                fallback.selectedBoqIds = [boq.id];
                setQuotation(fallback);
            } finally {
                if (active) setInitializing(false);
            }
        }

        void hydrate();
        return () => {
            active = false;
        };
    }, [isOpen, boq.id, boq.projectId, boq.projectName, boq.boqNumber, boq.version, boq.estimatedValue, boqData, rooms, grandTotal]);

    const financials = useMemo(
        () =>
            calculateQuotationFinancials(
                quotation.rooms,
                quotation.discount,
                quotation.gstPercent,
                quotation.manualBaseValue
            ),
        [quotation.rooms, quotation.discount, quotation.gstPercent, quotation.manualBaseValue]
    );

    const paymentCalc = useMemo(
        () => reconcilePaymentSchedule(quotation.paymentSchedule, financials.grandTotal),
        [quotation.paymentSchedule, financials.grandTotal]
    );

    if (!isOpen) return null;

    const handleToggleExtraBoq = async (targetBoqId: string) => {
        if (targetBoqId === boq.id) return;
        const selected = quotation.selectedBoqIds || [boq.id];
        if (selected.includes(targetBoqId)) {
            setQuotation((prev) => ({
                ...prev,
                selectedBoqIds: (prev.selectedBoqIds || []).filter((id) => id !== targetBoqId),
                rooms: prev.rooms.filter((r) => r.sourceBoqId !== targetBoqId),
            }));
            return;
        }
        setLoadingExtraBoqId(targetBoqId);
        try {
            const res = await fetch(`/api/v1/boqs/${targetBoqId}`, { credentials: "include" });
            if (!res.ok) throw new Error("Could not load selected BOQ");
            const payload = parseApiResponse<{ boq?: any; rooms?: any[] }>(await res.json());
            const label = payload.boq?.boqNumber || payload.boq?.name || targetBoqId;
            const mapped = mapBoqRoomsToQuotationSummary(
                normalizeRoomsForMapping(payload.rooms || []),
                targetBoqId,
                label
            ).map((r) => ({ ...r, id: `${targetBoqId}:${r.id}` }));
            setQuotation((prev) => ({
                ...prev,
                selectedBoqIds: [...(prev.selectedBoqIds || [boq.id]), targetBoqId],
                rooms: [...prev.rooms, ...mapped],
            }));
        } catch (err) {
            setError(getApiErrorMessage(err));
        } finally {
            setLoadingExtraBoqId(null);
        }
    };

    const updateRoom = (roomId: string, updater: (r: QuotationRoomSummaryRow) => QuotationRoomSummaryRow) => {
        setQuotation((prev) => ({
            ...prev,
            rooms: prev.rooms.map((r) => (r.id === roomId ? updater(r) : r)),
        }));
    };

    const handleAddCustomRoom = () => {
        setQuotation((prev) => ({
            ...prev,
            rooms: [
                ...prev.rooms,
                {
                    id: `custom-${Date.now()}`,
                    roomName: "Additional Area",
                    woodwork: 0,
                    accessories: 0,
                    services: 0,
                    included: true,
                    items: [],
                },
            ],
        }));
    };

    const buildPayloadQuotation = (): QuotationData => ({
        ...quotation,
        client: {
            ...quotation.client,
            clientName: quotation.client.clientName.trim(),
        },
        introGreeting: `Dear ${quotation.client.clientName.trim() || "Client"},`,
        paymentSchedule: paymentCalc.stages,
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        const trimmedProject = projectName.trim() || boq.projectName || boq.boqNumber || "Project Quotation";
        const trimmedClient = quotation.client.clientName.trim();
        if (!trimmedClient) {
            setActiveTab("details");
            setError("Client Name is required before generating the quotation.");
            return;
        }
        if (!paymentCalc.isValidPercent && quotation.paymentSchedule.length > 0) {
            setActiveTab("payment");
            setError(`Payment schedule must total 100% (currently ${paymentCalc.totalPercent}%).`);
            return;
        }

        const finalQuotation = buildPayloadQuotation();
        const scopeItems = finalQuotation.rooms
            .filter((r) => r.included)
            .map((r) => {
                const amt = r.woodwork + r.accessories + r.services;
                return `${r.roomName}: ${formatIndianRupee(amt, false)}`;
            });

        const sourceLabelText = boq.boqNumber
            ? `${boq.boqNumber}${boq.version ? ` · ${boq.version}` : ""}`
            : "BOQ";

        setSubmitting(true);
        try {
            const response = await fetch("/api/v1/proposals", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    sourceType: "boq",
                    sourceId: boq.id,
                    sourceLabel: sourceLabelText,
                    projectId: boq.projectId || null,
                    projectName: trimmedProject,
                    clientName: trimmedClient,
                    proposedValue: financials.grandTotal,
                    expiryDate: finalQuotation.quote.validTill || null,
                    internalNotes: internalNotes.trim() || null,
                    scopeItems,
                    proposalTitle: finalQuotation.quote.proposalTitle || `${trimmedProject} Quotation`,
                    quotationNumber: finalQuotation.quote.quotationNumber || null,
                    quotationDate: finalQuotation.quote.quotationDate || null,
                    validTill: finalQuotation.quote.validTill || null,
                    priceVersion: finalQuotation.quote.priceVersion || null,
                    preparedBy: finalQuotation.quote.preparedBy || null,
                    revisionNumber: finalQuotation.quote.revisionNumber || "R0",
                    clientContact: finalQuotation.client.contactNumber || null,
                    clientEmail: finalQuotation.client.email || null,
                    propertyName: finalQuotation.client.propertyName || null,
                    configuration: finalQuotation.client.configuration || null,
                    siteLocation: finalQuotation.client.siteLocation || null,
                    subtotal: financials.totalQuoteValue,
                    discountAmount: financials.totalDiscount,
                    taxPercent: financials.gstPercent,
                    taxAmount: financials.gstAmount,
                    boqIds: finalQuotation.selectedBoqIds || [boq.id],
                    quotationData: finalQuotation,
                }),
            });

            const payload = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(getApiErrorMessage(payload));
            }
            const saved = parseApiResponse<any>(payload);
            const resultObj = {
                id: saved.id,
                proposalCode: saved.quotationNumber || saved.proposalCode,
                quotationNumber: saved.quotationNumber || saved.proposalCode,
                projectName: saved.projectName || trimmedProject,
                clientName: saved.clientName || trimmedClient,
                proposedValue: Number(saved.proposedValue ?? financials.grandTotal),
            };
            setCreatedProposal(resultObj);
            setStep("success");
            onSuccess?.({
                id: resultObj.id,
                proposalCode: resultObj.proposalCode,
                projectName: resultObj.projectName,
                clientName: resultObj.clientName,
            });
        } catch (err) {
            setError(getApiErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDownloadCreatedPdf = async () => {
        if (!createdProposal) return;
        setDownloadingPdf(true);
        try {
            const blob = await getProposalPdf(createdProposal.id);
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            const ref = (createdProposal.quotationNumber || createdProposal.proposalCode || "Quotation").replace(
                /[^A-Za-z0-9._-]+/g,
                "-"
            );
            a.download = `${ref}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
        } catch (err) {
            setError(getApiErrorMessage(err));
        } finally {
            setDownloadingPdf(false);
        }
    };

    return (
        <>
            <div
                className="proposal-modal-overlay"
                onClick={onClose}
                role="dialog"
                aria-modal="true"
                aria-label="Generate Quotation from BOQ"
            >
                <div
                    className={`proposal-modal-card ${step === "edit" ? "proposal-editor-wide-modal" : ""}`}
                    onClick={(e) => e.stopPropagation()}
                >
                    {step === "edit" ? (
                        <>
                            <div className="proposal-modal-header">
                                <div className="proposal-modal-title-group">
                                    <h2 className="proposal-modal-title">Generate Quotation from BOQ</h2>
                                    <p className="proposal-modal-subtitle">
                                        {boq.boqNumber || boq.projectName || "BOQ"} • Customize quotation details
                                        without altering the source BOQ
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    className="proposal-modal-close-btn"
                                    onClick={onClose}
                                    aria-label="Close modal"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            {/* Section Tabs */}
                            <div className="proposal-editor-tabs-bar">
                                <div className="proposal-editor-tabs-list">
                                    <button
                                        type="button"
                                        className={`proposal-editor-tab-btn ${activeTab === "details" ? "active" : ""}`}
                                        onClick={() => setActiveTab("details")}
                                    >
                                        1. Client, Quote &amp; Company
                                    </button>
                                    <button
                                        type="button"
                                        className={`proposal-editor-tab-btn ${activeTab === "rooms" ? "active" : ""}`}
                                        onClick={() => setActiveTab("rooms")}
                                    >
                                        2. Room-Wise BOQ &amp; Tax ({quotation.rooms.filter((r) => r.included).length})
                                    </button>
                                    <button
                                        type="button"
                                        className={`proposal-editor-tab-btn ${activeTab === "payment" ? "active" : ""}`}
                                        onClick={() => setActiveTab("payment")}
                                    >
                                        3. Payment &amp; Bank
                                    </button>
                                    <button
                                        type="button"
                                        className={`proposal-editor-tab-btn ${activeTab === "terms" ? "active" : ""}`}
                                        onClick={() => setActiveTab("terms")}
                                    >
                                        4. Scope, Terms &amp; Signatures
                                    </button>
                                </div>
                                <span style={{ fontSize: 12.5, fontWeight: 700, color: "#1D4ED8" }}>
                                    Grand Total: {formatIndianRupee(financials.grandTotal, false)}
                                </span>
                            </div>

                            {error && (
                                <div className="proposals-error-banner" role="alert" style={{ marginBottom: 10 }}>
                                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                                        <AlertCircle size={15} />
                                        <span>{error}</span>
                                    </span>
                                    <button type="button" onClick={() => setError("")}>
                                        Dismiss
                                    </button>
                                </div>
                            )}

                            <form
                                id="boq-generate-proposal-form"
                                className="proposal-create-form"
                                onSubmit={handleSubmit}
                            >
                                <div className="proposal-editor-scroll-area">
                                    {initializing ? (
                                        <div className="proposal-pdf-loading-state" style={{ padding: 48 }}>
                                            <Loader2 size={26} className="spin" color="#2563EB" />
                                            <span>Mapping BOQ rooms and loading company defaults...</span>
                                        </div>
                                    ) : (
                                        <div className="proposal-editor-sections-stack">
                                            {activeTab === "details" && (
                                                <>
                                                    <div className="proposal-section-card">
                                                        <div className="proposal-section-header">
                                                            <div className="proposal-section-title-wrap">
                                                                <span className="proposal-section-num">1</span>
                                                                <div>
                                                                    <h3>Client &amp; Project Information</h3>
                                                                    <p>Populated from project records; editable for this quotation.</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="proposal-grid-3">
                                                            <div className="proposal-field">
                                                                <label>
                                                                    Client Name <span className="req">*</span>
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.client.clientName}
                                                                    onChange={(e) => {
                                                                        const name = e.target.value;
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            client: { ...prev.client, clientName: name },
                                                                            introGreeting: `Dear ${name || "Client"},`,
                                                                        }));
                                                                    }}
                                                                    placeholder="e.g., Arjun Mehta"
                                                                    required
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Contact Number</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.client.contactNumber}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            client: {
                                                                                ...prev.client,
                                                                                contactNumber: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                    placeholder="+91 98XXXXXXXX"
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Client Email</label>
                                                                <input
                                                                    type="email"
                                                                    value={quotation.client.email}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            client: { ...prev.client, email: e.target.value },
                                                                        }))
                                                                    }
                                                                    placeholder="client@example.com"
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Project Name</label>
                                                                <input
                                                                    type="text"
                                                                    value={projectName}
                                                                    onChange={(e) => setProjectName(e.target.value)}
                                                                    required
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Property Name</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.client.propertyName}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            client: {
                                                                                ...prev.client,
                                                                                propertyName: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                    placeholder="e.g., Prestige Sanctuary, Villa 14"
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Configuration</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.client.configuration}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            client: {
                                                                                ...prev.client,
                                                                                configuration: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                    placeholder="e.g., 4 BHK Villa"
                                                                />
                                                            </div>
                                                        </div>
                                                        <div className="proposal-grid-2" style={{ marginTop: 12 }}>
                                                            <div className="proposal-field">
                                                                <label>Site Location</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.client.siteLocation}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            client: {
                                                                                ...prev.client,
                                                                                siteLocation: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                    placeholder="e.g., Whitefield, Bengaluru"
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Client Introduction</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.introBody}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            introBody: e.target.value,
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="proposal-section-card">
                                                        <div className="proposal-section-header">
                                                            <div className="proposal-section-title-wrap">
                                                                <span className="proposal-section-num">2</span>
                                                                <div>
                                                                    <h3>Quotation Metadata</h3>
                                                                    <p>Quote reference, validity dates, and version.</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="proposal-grid-3">
                                                            <div className="proposal-field">
                                                                <label>Proposal Title</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.quote.proposalTitle}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            quote: {
                                                                                ...prev.quote,
                                                                                proposalTitle: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Quotation Number</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.quote.quotationNumber}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            quote: {
                                                                                ...prev.quote,
                                                                                quotationNumber: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Revision Number</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.quote.revisionNumber}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            quote: {
                                                                                ...prev.quote,
                                                                                revisionNumber: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Quotation Date</label>
                                                                <input
                                                                    type="date"
                                                                    value={quotation.quote.quotationDate}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            quote: {
                                                                                ...prev.quote,
                                                                                quotationDate: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Valid Till</label>
                                                                <input
                                                                    type="date"
                                                                    value={quotation.quote.validTill}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            quote: {
                                                                                ...prev.quote,
                                                                                validTill: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Price Version</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.quote.priceVersion}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            quote: {
                                                                                ...prev.quote,
                                                                                priceVersion: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </>
                                            )}

                                            {activeTab === "rooms" && (
                                                <>
                                                    <div className="proposal-section-card">
                                                        <div className="proposal-section-header">
                                                            <div className="proposal-section-title-wrap">
                                                                <span className="proposal-section-num">3</span>
                                                                <div>
                                                                    <h3>Room-Wise BOQ Summary</h3>
                                                                    <p>
                                                                        BOQ rooms grouped into Woodwork, Accessories &amp; Services.
                                                                    </p>
                                                                </div>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                className="proposal-btn-sync-boq"
                                                                onClick={handleAddCustomRoom}
                                                            >
                                                                <Plus size={14} />
                                                                <span>Add Room Row</span>
                                                            </button>
                                                        </div>

                                                        {siblingBoqs.length > 1 && (
                                                            <div className="proposal-boq-picker-bar">
                                                                <div className="proposal-boq-picker-label">
                                                                    <span>Combine additional BOQs from this project:</span>
                                                                </div>
                                                                <div className="proposal-boq-chips">
                                                                    {siblingBoqs.map((b) => {
                                                                        const isSelected = (
                                                                            quotation.selectedBoqIds || []
                                                                        ).includes(b.id);
                                                                        return (
                                                                            <button
                                                                                key={b.id}
                                                                                type="button"
                                                                                disabled={
                                                                                    b.id === boq.id ||
                                                                                    loadingExtraBoqId === b.id
                                                                                }
                                                                                className={`proposal-boq-chip ${
                                                                                    isSelected ? "active" : ""
                                                                                }`}
                                                                                onClick={() => void handleToggleExtraBoq(b.id)}
                                                                            >
                                                                                <span>
                                                                                    {b.boqNumber || b.name}
                                                                                </span>
                                                                                {b.id === boq.id && <span>(Primary)</span>}
                                                                            </button>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        )}

                                                        <div className="proposal-room-table-wrap">
                                                            <table className="proposal-room-editor-table">
                                                                <thead>
                                                                    <tr>
                                                                        <th style={{ width: 42 }}>Inc.</th>
                                                                        <th>Room / Area</th>
                                                                        <th style={{ textAlign: "right" }}>Woodwork (₹)</th>
                                                                        <th style={{ textAlign: "right" }}>Accessories (₹)</th>
                                                                        <th style={{ textAlign: "right" }}>Services (₹)</th>
                                                                        <th style={{ textAlign: "right" }}>Total (₹)</th>
                                                                        <th style={{ width: 70 }}>Items</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {quotation.rooms.length === 0 ? (
                                                                        <tr>
                                                                            <td colSpan={7} className="proposal-room-empty-cell">
                                                                                No BOQ rooms detected; quotation uses base BOQ value (
                                                                                {formatIndianRupee(financials.totalQuoteValue, false)}).
                                                                            </td>
                                                                        </tr>
                                                                    ) : (
                                                                        quotation.rooms.map((row) => {
                                                                            const rowTotal =
                                                                                row.woodwork +
                                                                                row.accessories +
                                                                                row.services;
                                                                            const isExpanded = Boolean(expandedRoomIds[row.id]);
                                                                            return (
                                                                                <tr
                                                                                    key={row.id}
                                                                                    className={row.included ? "" : "is-excluded"}
                                                                                >
                                                                                    <td>
                                                                                        <input
                                                                                            type="checkbox"
                                                                                            checked={row.included}
                                                                                            aria-label={`Include ${row.roomName}`}
                                                                                            onChange={(e) =>
                                                                                                updateRoom(row.id, (r) => ({
                                                                                                    ...r,
                                                                                                    included: e.target.checked,
                                                                                                }))
                                                                                            }
                                                                                        />
                                                                                    </td>
                                                                                    <td>
                                                                                        <input
                                                                                            type="text"
                                                                                            className="proposal-table-input"
                                                                                            value={row.roomName}
                                                                                            onChange={(e) =>
                                                                                                updateRoom(row.id, (r) => ({
                                                                                                    ...r,
                                                                                                    roomName: e.target.value,
                                                                                                }))
                                                                                            }
                                                                                        />
                                                                                    </td>
                                                                                    <td>
                                                                                        <input
                                                                                            type="number"
                                                                                            min={0}
                                                                                            className="proposal-table-input num"
                                                                                            value={row.woodwork}
                                                                                            onChange={(e) =>
                                                                                                updateRoom(row.id, (r) => ({
                                                                                                    ...r,
                                                                                                    woodwork: Number(e.target.value) || 0,
                                                                                                }))
                                                                                            }
                                                                                        />
                                                                                    </td>
                                                                                    <td>
                                                                                        <input
                                                                                            type="number"
                                                                                            min={0}
                                                                                            className="proposal-table-input num"
                                                                                            value={row.accessories}
                                                                                            onChange={(e) =>
                                                                                                updateRoom(row.id, (r) => ({
                                                                                                    ...r,
                                                                                                    accessories: Number(e.target.value) || 0,
                                                                                                }))
                                                                                            }
                                                                                        />
                                                                                    </td>
                                                                                    <td>
                                                                                        <input
                                                                                            type="number"
                                                                                            min={0}
                                                                                            className="proposal-table-input num"
                                                                                            value={row.services}
                                                                                            onChange={(e) =>
                                                                                                updateRoom(row.id, (r) => ({
                                                                                                    ...r,
                                                                                                    services: Number(e.target.value) || 0,
                                                                                                }))
                                                                                            }
                                                                                        />
                                                                                    </td>
                                                                                    <td className="proposal-room-total-cell">
                                                                                        {formatIndianRupee(rowTotal, true)}
                                                                                    </td>
                                                                                    <td>
                                                                                        {row.items && row.items.length > 0 ? (
                                                                                            <button
                                                                                                type="button"
                                                                                                className="proposal-collapse-toggle"
                                                                                                onClick={() =>
                                                                                                    setExpandedRoomIds((prev) => ({
                                                                                                        ...prev,
                                                                                                        [row.id]: !isExpanded,
                                                                                                    }))
                                                                                                }
                                                                                            >
                                                                                                {isExpanded ? (
                                                                                                    <ChevronDown size={13} />
                                                                                                ) : (
                                                                                                    <ChevronRight size={13} />
                                                                                                )}
                                                                                                <span>{row.items.length}</span>
                                                                                            </button>
                                                                                        ) : (
                                                                                            <span style={{ color: "#94A3B8" }}>—</span>
                                                                                        )}
                                                                                    </td>
                                                                                </tr>
                                                                            );
                                                                        })
                                                                    )}
                                                                </tbody>
                                                                <tfoot>
                                                                    <tr className="proposal-room-totals-row">
                                                                        <td colSpan={2}>Total</td>
                                                                        <td style={{ textAlign: "right" }}>
                                                                            {formatIndianRupee(financials.woodworkTotal, true)}
                                                                        </td>
                                                                        <td style={{ textAlign: "right" }}>
                                                                            {formatIndianRupee(financials.accessoriesTotal, true)}
                                                                        </td>
                                                                        <td style={{ textAlign: "right" }}>
                                                                            {formatIndianRupee(financials.servicesTotal, true)}
                                                                        </td>
                                                                        <td style={{ textAlign: "right" }}>
                                                                            {formatIndianRupee(financials.totalQuoteValue, false)}
                                                                        </td>
                                                                        <td />
                                                                    </tr>
                                                                </tfoot>
                                                            </table>
                                                        </div>

                                                        {/* Optional expanded BOQ item picker for any opened room */}
                                                        {quotation.rooms
                                                            .filter((r) => expandedRoomIds[r.id] && r.items && r.items.length > 0)
                                                            .map((room) => (
                                                                <div key={`items-${room.id}`} className="proposal-company-subpanel">
                                                                    <div className="proposal-room-items-heading">
                                                                        {room.roomName} — BOQ Line Items
                                                                    </div>
                                                                    <div className="proposal-room-items-list">
                                                                        {room.items!.map((item, idx) => (
                                                                            <div key={item.id || idx} className="proposal-room-item-chip">
                                                                                <label
                                                                                    style={{
                                                                                        display: "inline-flex",
                                                                                        alignItems: "center",
                                                                                        gap: 8,
                                                                                        fontSize: 12.5,
                                                                                    }}
                                                                                >
                                                                                    <input
                                                                                        type="checkbox"
                                                                                        checked={item.included}
                                                                                        onChange={(e) =>
                                                                                            updateRoom(room.id, (r) => {
                                                                                                const nextItems = (r.items || []).map((it, i) =>
                                                                                                    i === idx
                                                                                                        ? { ...it, included: e.target.checked }
                                                                                                        : it
                                                                                                );
                                                                                                return recalculateRoomRowFromItems({
                                                                                                    ...r,
                                                                                                    items: nextItems,
                                                                                                });
                                                                                            })
                                                                                        }
                                                                                    />
                                                                                    <span>
                                                                                        {item.name} ({item.category})
                                                                                    </span>
                                                                                </label>
                                                                                <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                                                                                    <select
                                                                                        className="proposal-bucket-select"
                                                                                        value={item.mappedBucket}
                                                                                        onChange={(e) =>
                                                                                            updateRoom(room.id, (r) => {
                                                                                                const nextItems = (r.items || []).map((it, i) =>
                                                                                                    i === idx
                                                                                                        ? {
                                                                                                              ...it,
                                                                                                              mappedBucket: e.target
                                                                                                                  .value as QuotationCategoryBucket,
                                                                                                          }
                                                                                                        : it
                                                                                                );
                                                                                                return recalculateRoomRowFromItems({
                                                                                                    ...r,
                                                                                                    items: nextItems,
                                                                                                });
                                                                                            })
                                                                                        }
                                                                                    >
                                                                                        <option value="woodwork">Woodwork</option>
                                                                                        <option value="accessories">Accessories</option>
                                                                                        <option value="services">Services</option>
                                                                                    </select>
                                                                                    <strong style={{ fontSize: 12.5 }}>
                                                                                        {formatIndianRupee(item.amount, false)}
                                                                                    </strong>
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                    </div>

                                                    <div className="proposal-section-card">
                                                        <div className="proposal-section-header">
                                                            <div className="proposal-section-title-wrap">
                                                                <span className="proposal-section-num">4</span>
                                                                <div>
                                                                    <h3>Discounts &amp; GST Summary</h3>
                                                                    <p>Configure percentage, fixed, or category-specific discounts and GST.</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="proposal-financial-grid">
                                                            <div className="proposal-financial-controls">
                                                                <div className="proposal-discount-mode-pills">
                                                                    <button
                                                                        type="button"
                                                                        className={
                                                                            quotation.discount.mode === "single" ? "active" : ""
                                                                        }
                                                                        onClick={() =>
                                                                            setQuotation((prev) => ({
                                                                                ...prev,
                                                                                discount: { ...prev.discount, mode: "single" },
                                                                            }))
                                                                        }
                                                                    >
                                                                        Single Discount
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        className={
                                                                            quotation.discount.mode === "category" ? "active" : ""
                                                                        }
                                                                        onClick={() =>
                                                                            setQuotation((prev) => ({
                                                                                ...prev,
                                                                                discount: { ...prev.discount, mode: "category" },
                                                                            }))
                                                                        }
                                                                    >
                                                                        Category-Wise Discounts
                                                                    </button>
                                                                </div>

                                                                {quotation.discount.mode === "single" ? (
                                                                    <div className="proposal-grid-3">
                                                                        <div className="proposal-field">
                                                                            <label>Apply On</label>
                                                                            <select
                                                                                value={quotation.discount.scope}
                                                                                onChange={(e) =>
                                                                                    setQuotation((prev) => ({
                                                                                        ...prev,
                                                                                        discount: {
                                                                                            ...prev.discount,
                                                                                            scope: e.target
                                                                                                .value as QuotationDiscountScope,
                                                                                        },
                                                                                    }))
                                                                                }
                                                                            >
                                                                                <option value="overall">Overall Quote Value</option>
                                                                                <option value="woodwork">Woodwork Only</option>
                                                                                <option value="accessories">Accessories Only</option>
                                                                                <option value="services">Services Only</option>
                                                                            </select>
                                                                        </div>
                                                                        <div className="proposal-field">
                                                                            <label>Discount Type</label>
                                                                            <select
                                                                                value={quotation.discount.type}
                                                                                onChange={(e) =>
                                                                                    setQuotation((prev) => ({
                                                                                        ...prev,
                                                                                        discount: {
                                                                                            ...prev.discount,
                                                                                            type: e.target
                                                                                                .value as QuotationDiscountType,
                                                                                        },
                                                                                    }))
                                                                                }
                                                                            >
                                                                                <option value="percentage">Percentage (%)</option>
                                                                                <option value="fixed">Fixed Amount (₹)</option>
                                                                            </select>
                                                                        </div>
                                                                        <div className="proposal-field">
                                                                            <label>Value</label>
                                                                            <input
                                                                                type="number"
                                                                                min={0}
                                                                                step="0.5"
                                                                                value={quotation.discount.value}
                                                                                onChange={(e) =>
                                                                                    setQuotation((prev) => ({
                                                                                        ...prev,
                                                                                        discount: {
                                                                                            ...prev.discount,
                                                                                            value: Number(e.target.value) || 0,
                                                                                        },
                                                                                    }))
                                                                                }
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                                                        {(["woodwork", "accessories", "services"] as const).map(
                                                                            (catKey) => {
                                                                                const cur = quotation.discount.categoryDiscounts?.[
                                                                                    catKey
                                                                                ] || { type: "percentage", value: 0 };
                                                                                return (
                                                                                    <div
                                                                                        key={catKey}
                                                                                        className="proposal-cat-discount-row"
                                                                                    >
                                                                                        <span style={{ textTransform: "capitalize" }}>
                                                                                            {catKey}
                                                                                        </span>
                                                                                        <select
                                                                                            value={cur.type}
                                                                                            onChange={(e) =>
                                                                                                setQuotation((prev) => ({
                                                                                                    ...prev,
                                                                                                    discount: {
                                                                                                        ...prev.discount,
                                                                                                        categoryDiscounts: {
                                                                                                            ...(prev.discount
                                                                                                                .categoryDiscounts || {}),
                                                                                                            [catKey]: {
                                                                                                                ...cur,
                                                                                                                type: e.target
                                                                                                                    .value as QuotationDiscountType,
                                                                                                            },
                                                                                                        },
                                                                                                    },
                                                                                                }))
                                                                                            }
                                                                                        >
                                                                                            <option value="percentage">% Off</option>
                                                                                            <option value="fixed">Fixed ₹</option>
                                                                                        </select>
                                                                                        <input
                                                                                            type="number"
                                                                                            min={0}
                                                                                            step="0.5"
                                                                                            value={cur.value}
                                                                                            onChange={(e) =>
                                                                                                setQuotation((prev) => ({
                                                                                                    ...prev,
                                                                                                    discount: {
                                                                                                        ...prev.discount,
                                                                                                        categoryDiscounts: {
                                                                                                            ...(prev.discount
                                                                                                                .categoryDiscounts || {}),
                                                                                                            [catKey]: {
                                                                                                                ...cur,
                                                                                                                value:
                                                                                                                    Number(
                                                                                                                        e.target.value
                                                                                                                    ) || 0,
                                                                                                            },
                                                                                                        },
                                                                                                    },
                                                                                                }))
                                                                                            }
                                                                                        />
                                                                                    </div>
                                                                                );
                                                                            }
                                                                        )}
                                                                    </div>
                                                                )}

                                                                <div className="proposal-grid-2">
                                                                    <div className="proposal-field">
                                                                        <label>GST Percentage (%)</label>
                                                                        <div className="proposal-presets-row" style={{ marginTop: 0 }}>
                                                                            {[0, 5, 12, 18].map((pct) => (
                                                                                <button
                                                                                    key={pct}
                                                                                    type="button"
                                                                                    className={`proposal-gst-chip ${
                                                                                        quotation.gstPercent === pct ? "active" : ""
                                                                                    }`}
                                                                                    onClick={() =>
                                                                                        setQuotation((prev) => ({
                                                                                            ...prev,
                                                                                            gstPercent: pct,
                                                                                        }))
                                                                                    }
                                                                                >
                                                                                    {pct}%
                                                                                </button>
                                                                            ))}
                                                                            <input
                                                                                type="number"
                                                                                min={0}
                                                                                max={50}
                                                                                style={{ width: 72 }}
                                                                                value={quotation.gstPercent}
                                                                                onChange={(e) =>
                                                                                    setQuotation((prev) => ({
                                                                                        ...prev,
                                                                                        gstPercent: Number(e.target.value) || 0,
                                                                                    }))
                                                                                }
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div className="proposal-financial-summary-card">
                                                                <div className="pfs-row">
                                                                    <span>Total Quote Value</span>
                                                                    <strong>
                                                                        {formatIndianRupee(financials.totalQuoteValue, false)}
                                                                    </strong>
                                                                </div>
                                                                {financials.discountLines.map((dl, i) => (
                                                                    <div key={i} className="pfs-row muted">
                                                                        <span>{dl.label}</span>
                                                                        <span>-{formatIndianRupee(dl.amount, false)}</span>
                                                                    </div>
                                                                ))}
                                                                <div className="pfs-divider" />
                                                                <div className="pfs-row bold">
                                                                    <span>Final Quote Value (Excl. GST)</span>
                                                                    <span>{formatIndianRupee(financials.finalQuoteValue, false)}</span>
                                                                </div>
                                                                <div className="pfs-row">
                                                                    <span>GST ({financials.gstPercent}%)</span>
                                                                    <span>{formatIndianRupee(financials.gstAmount, false)}</span>
                                                                </div>
                                                                <div className="pfs-grand-box">
                                                                    <span>Grand Total (Incl. GST)</span>
                                                                    <span className="grand">
                                                                        {formatIndianRupee(financials.grandTotal, false)}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </>
                                            )}

                                            {activeTab === "payment" && (
                                                <>
                                                    <div className="proposal-section-card">
                                                        <div className="proposal-section-header">
                                                            <div className="proposal-section-title-wrap">
                                                                <span className="proposal-section-num">5</span>
                                                                <div>
                                                                    <h3>Payment Schedule</h3>
                                                                    <p>Define stage percentages totaling 100%.</p>
                                                                </div>
                                                            </div>
                                                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                                                <span
                                                                    className={`proposal-pct-badge ${
                                                                        paymentCalc.isValidPercent ? "ok" : "warn"
                                                                    }`}
                                                                >
                                                                    Total: {paymentCalc.totalPercent}%
                                                                </span>
                                                                <button
                                                                    type="button"
                                                                    className="proposal-btn-sync-boq"
                                                                    onClick={() =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            paymentSchedule: [
                                                                                ...prev.paymentSchedule,
                                                                                {
                                                                                    id: `stage-${Date.now()}`,
                                                                                    stage: "Milestone Payment",
                                                                                    duePercent: 0,
                                                                                    amount: 0,
                                                                                },
                                                                            ],
                                                                        }))
                                                                    }
                                                                >
                                                                    <Plus size={14} />
                                                                    <span>Add Stage</span>
                                                                </button>
                                                            </div>
                                                        </div>

                                                        <div className="proposal-room-table-wrap">
                                                            <table className="proposal-room-editor-table">
                                                                <thead>
                                                                    <tr>
                                                                        <th>Payment Stage</th>
                                                                        <th style={{ width: 120, textAlign: "right" }}>Due %</th>
                                                                        <th style={{ width: 160, textAlign: "right" }}>Amount (₹)</th>
                                                                        <th style={{ width: 52 }} />
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {paymentCalc.stages.map((st, idx) => (
                                                                        <tr key={st.id}>
                                                                            <td>
                                                                                <input
                                                                                    type="text"
                                                                                    className="proposal-table-input"
                                                                                    value={st.stage}
                                                                                    onChange={(e) =>
                                                                                        setQuotation((prev) => ({
                                                                                            ...prev,
                                                                                            paymentSchedule:
                                                                                                prev.paymentSchedule.map((p, i) =>
                                                                                                    i === idx
                                                                                                        ? { ...p, stage: e.target.value }
                                                                                                        : p
                                                                                                ),
                                                                                        }))
                                                                                    }
                                                                                />
                                                                            </td>
                                                                            <td>
                                                                                <input
                                                                                    type="number"
                                                                                    min={0}
                                                                                    max={100}
                                                                                    className="proposal-table-input num"
                                                                                    value={st.duePercent}
                                                                                    onChange={(e) =>
                                                                                        setQuotation((prev) => ({
                                                                                            ...prev,
                                                                                            paymentSchedule:
                                                                                                prev.paymentSchedule.map((p, i) =>
                                                                                                    i === idx
                                                                                                        ? {
                                                                                                              ...p,
                                                                                                              duePercent:
                                                                                                                  Number(
                                                                                                                      e.target.value
                                                                                                                  ) || 0,
                                                                                                          }
                                                                                                        : p
                                                                                                ),
                                                                                        }))
                                                                                    }
                                                                                />
                                                                            </td>
                                                                            <td className="proposal-room-total-cell">
                                                                                {formatIndianRupee(st.amount, false)}
                                                                            </td>
                                                                            <td>
                                                                                <button
                                                                                    type="button"
                                                                                    className="proposal-icon-mini-btn danger"
                                                                                    onClick={() =>
                                                                                        setQuotation((prev) => ({
                                                                                            ...prev,
                                                                                            paymentSchedule:
                                                                                                prev.paymentSchedule.filter(
                                                                                                    (_, i) => i !== idx
                                                                                                ),
                                                                                        }))
                                                                                    }
                                                                                    aria-label="Remove stage"
                                                                                >
                                                                                    <Trash2 size={13} />
                                                                                </button>
                                                                            </td>
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </table>
                                                        </div>

                                                        <div className="proposal-presets-row">
                                                            <button
                                                                type="button"
                                                                className="proposal-collapse-toggle"
                                                                onClick={() =>
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        paymentSchedule: DEFAULT_PAYMENT_STAGES.map(
                                                                            (s, i) => ({
                                                                                id: `def-${i + 1}`,
                                                                                stage: s.stage,
                                                                                duePercent: s.duePercent,
                                                                                amount: 0,
                                                                            })
                                                                        ),
                                                                    }))
                                                                }
                                                            >
                                                                <RotateCcw size={13} />
                                                                <span>Reset 50% / 25% / 25%</span>
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className="proposal-section-card">
                                                        <div className="proposal-section-header">
                                                            <div className="proposal-section-title-wrap">
                                                                <span className="proposal-section-num">6</span>
                                                                <div>
                                                                    <h3>Bank Details</h3>
                                                                    <p>Account details printed on Page 2 beside Payment Schedule.</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="proposal-grid-3">
                                                            <div className="proposal-field">
                                                                <label>Account Name</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.bankDetails.accountName}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            bankDetails: {
                                                                                ...prev.bankDetails,
                                                                                accountName: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Bank Name</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.bankDetails.bankName}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            bankDetails: {
                                                                                ...prev.bankDetails,
                                                                                bankName: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Branch</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.bankDetails.branch}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            bankDetails: {
                                                                                ...prev.bankDetails,
                                                                                branch: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Account Number</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.bankDetails.accountNumber}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            bankDetails: {
                                                                                ...prev.bankDetails,
                                                                                accountNumber: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>IFSC Code</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.bankDetails.ifsc}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            bankDetails: {
                                                                                ...prev.bankDetails,
                                                                                ifsc: e.target.value.toUpperCase(),
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>UPI ID</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.bankDetails.upiId}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            bankDetails: {
                                                                                ...prev.bankDetails,
                                                                                upiId: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </>
                                            )}

                                            {activeTab === "terms" && (
                                                <>
                                                    <div className="proposal-section-card">
                                                        <div className="proposal-section-header">
                                                            <div className="proposal-section-title-wrap">
                                                                <span className="proposal-section-num">7</span>
                                                                <div>
                                                                    <h3>Scope Notes &amp; Internal Notes</h3>
                                                                    <p>Inclusions and exclusions printed under Payment Schedule.</p>
                                                                </div>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                className="proposal-collapse-toggle"
                                                                onClick={() =>
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        scopeNotes: DEFAULT_SCOPE_NOTES,
                                                                    }))
                                                                }
                                                            >
                                                                <RotateCcw size={13} />
                                                                <span>Reset Default</span>
                                                            </button>
                                                        </div>
                                                        <div className="proposal-field">
                                                            <label>Scope Notes</label>
                                                            <textarea
                                                                rows={3}
                                                                value={quotation.scopeNotes}
                                                                onChange={(e) =>
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        scopeNotes: e.target.value,
                                                                    }))
                                                                }
                                                            />
                                                        </div>
                                                        <div className="proposal-field" style={{ marginTop: 10 }}>
                                                            <label>Internal Notes (Not printed on PDF)</label>
                                                            <textarea
                                                                rows={2}
                                                                value={internalNotes}
                                                                onChange={(e) => setInternalNotes(e.target.value)}
                                                                placeholder="Internal margin or negotiation notes..."
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className="proposal-section-card">
                                                        <div className="proposal-section-header">
                                                            <div className="proposal-section-title-wrap">
                                                                <span className="proposal-section-num">8</span>
                                                                <div>
                                                                    <h3>Terms &amp; Conditions</h3>
                                                                    <p>Add, edit, reorder, or remove numbered quotation clauses.</p>
                                                                </div>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                className="proposal-collapse-toggle"
                                                                onClick={() =>
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        termsAndConditions: [
                                                                            ...DEFAULT_TERMS_AND_CONDITIONS,
                                                                        ],
                                                                    }))
                                                                }
                                                            >
                                                                <RotateCcw size={13} />
                                                                <span>Reset 9 Defaults</span>
                                                            </button>
                                                        </div>
                                                        <div className="proposal-terms-editor-list">
                                                            {quotation.termsAndConditions.map((term, idx) => (
                                                                <div key={idx} className="proposal-term-editor-row">
                                                                    <span className="proposal-term-num">{idx + 1}.</span>
                                                                    <textarea
                                                                        rows={2}
                                                                        value={term}
                                                                        onChange={(e) =>
                                                                            setQuotation((prev) => ({
                                                                                ...prev,
                                                                                termsAndConditions:
                                                                                    prev.termsAndConditions.map((t, i) =>
                                                                                        i === idx ? e.target.value : t
                                                                                    ),
                                                                            }))
                                                                        }
                                                                    />
                                                                    <div className="proposal-term-actions">
                                                                        <button
                                                                            type="button"
                                                                            className="proposal-icon-mini-btn"
                                                                            disabled={idx === 0}
                                                                            onClick={() =>
                                                                                setQuotation((prev) => {
                                                                                    const next = [
                                                                                        ...prev.termsAndConditions,
                                                                                    ];
                                                                                    const tmp = next[idx - 1];
                                                                                    next[idx - 1] = next[idx];
                                                                                    next[idx] = tmp;
                                                                                    return {
                                                                                        ...prev,
                                                                                        termsAndConditions: next,
                                                                                    };
                                                                                })
                                                                            }
                                                                            aria-label="Move up"
                                                                        >
                                                                            <ArrowUp size={13} />
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            className="proposal-icon-mini-btn"
                                                                            disabled={
                                                                                idx ===
                                                                                quotation.termsAndConditions.length - 1
                                                                            }
                                                                            onClick={() =>
                                                                                setQuotation((prev) => {
                                                                                    const next = [
                                                                                        ...prev.termsAndConditions,
                                                                                    ];
                                                                                    const tmp = next[idx + 1];
                                                                                    next[idx + 1] = next[idx];
                                                                                    next[idx] = tmp;
                                                                                    return {
                                                                                        ...prev,
                                                                                        termsAndConditions: next,
                                                                                    };
                                                                                })
                                                                            }
                                                                            aria-label="Move down"
                                                                        >
                                                                            <ArrowDown size={13} />
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            className="proposal-icon-mini-btn danger"
                                                                            onClick={() =>
                                                                                setQuotation((prev) => ({
                                                                                    ...prev,
                                                                                    termsAndConditions:
                                                                                        prev.termsAndConditions.filter(
                                                                                            (_, i) => i !== idx
                                                                                        ),
                                                                                }))
                                                                            }
                                                                            aria-label="Delete clause"
                                                                        >
                                                                            <Trash2 size={13} />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                        <div className="proposal-presets-row">
                                                            <input
                                                                type="text"
                                                                className="proposal-add-term-input"
                                                                style={{ flex: 1 }}
                                                                placeholder="Add a custom term or condition..."
                                                                value={newTermText}
                                                                onChange={(e) => setNewTermText(e.target.value)}
                                                            />
                                                            <button
                                                                type="button"
                                                                className="proposal-btn-sync-boq"
                                                                onClick={() => {
                                                                    const val = newTermText.trim();
                                                                    if (!val) return;
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        termsAndConditions: [
                                                                            ...prev.termsAndConditions,
                                                                            val,
                                                                        ],
                                                                    }));
                                                                    setNewTermText("");
                                                                }}
                                                            >
                                                                <Plus size={14} />
                                                                <span>Add Clause</span>
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className="proposal-section-card">
                                                        <div className="proposal-section-header">
                                                            <div className="proposal-section-title-wrap">
                                                                <span className="proposal-section-num">9</span>
                                                                <div>
                                                                    <h3>Signature Details</h3>
                                                                    <p>Signatory blocks at the bottom of the quotation.</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="proposal-grid-2">
                                                            <div className="proposal-field">
                                                                <label>Company Signatory Name</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.signature.companySignatoryName}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            signature: {
                                                                                ...prev.signature,
                                                                                companySignatoryName: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>Client Acceptance Caption</label>
                                                                <input
                                                                    type="text"
                                                                    value={quotation.signature.clientSignatoryCaption}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            signature: {
                                                                                ...prev.signature,
                                                                                clientSignatoryCaption: e.target.value,
                                                                            },
                                                                        }))
                                                                    }
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="proposal-editor-sticky-footer">
                                    <div className="proposal-editor-live-totals">
                                        <strong>
                                            Grand Total: {formatIndianRupee(financials.grandTotal, false)}
                                        </strong>
                                        <span>
                                            Base {formatIndianRupee(financials.totalQuoteValue, false)} • Discount{" "}
                                            {formatIndianRupee(financials.totalDiscount, false)} • GST (
                                            {financials.gstPercent}%) {formatIndianRupee(financials.gstAmount, false)}
                                        </span>
                                    </div>
                                    <div className="proposal-footer-right-group">
                                        <button type="button" className="proposal-btn-cancel" onClick={onClose}>
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            className="proposal-btn-secondary-outline"
                                            disabled={initializing}
                                            onClick={() => setPreviewOpen(true)}
                                        >
                                            <Eye size={15} />
                                            <span>Preview PDF</span>
                                        </button>
                                        <button
                                            type="submit"
                                            className="proposal-btn-create"
                                            disabled={submitting || initializing}
                                        >
                                            {submitting ? "Generating Quotation..." : "Create Proposal"}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </>
                    ) : (
                        <>
                            <div className="proposal-modal-header">
                                <div className="proposal-modal-title-group">
                                    <h2 className="proposal-modal-title">Proposal Generated Successfully!</h2>
                                    <p className="proposal-modal-subtitle">
                                        Linked directly to {boq.boqNumber || boq.projectName || "BOQ"}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    className="proposal-modal-close-btn"
                                    onClick={onClose}
                                    aria-label="Close modal"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="proposal-modal-inner-card proposal-success-card">
                                <div className="proposal-success-icon-badge">
                                    <CheckCircle2 size={34} color="#16A34A" />
                                </div>
                                <h3 className="proposal-success-title">
                                    {createdProposal?.quotationNumber || createdProposal?.proposalCode}
                                </h3>
                                <p className="proposal-success-subtitle">
                                    {createdProposal?.projectName} for {createdProposal?.clientName} •{" "}
                                    {formatIndianRupee(createdProposal?.proposedValue ?? financials.grandTotal, false)}
                                </p>
                                <div className="proposal-success-detail-box">
                                    Your quotation has been saved with all room summaries, financial calculations,
                                    payment schedule, and terms.
                                </div>
                            </div>

                            <div
                                className="proposal-modal-footer"
                                style={{ marginTop: 12, justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}
                            >
                                <button
                                    type="button"
                                    className="proposal-btn-secondary-outline"
                                    onClick={() => setPreviewOpen(true)}
                                >
                                    <Eye size={15} />
                                    <span>Preview Quotation PDF</span>
                                </button>
                                <button
                                    type="button"
                                    className="proposal-btn-download-pdf"
                                    style={{ width: "auto", padding: "12px 18px" }}
                                    disabled={downloadingPdf}
                                    onClick={() => void handleDownloadCreatedPdf()}
                                >
                                    <Download size={15} />
                                    <span>{downloadingPdf ? "Downloading..." : "Download Proposal PDF"}</span>
                                </button>
                                <button type="button" className="proposal-btn-create" onClick={onClose}>
                                    Done
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {previewOpen && (
                <ProposalPreviewModal
                    proposalId={step === "success" ? createdProposal?.id || null : null}
                    draftQuotation={step === "edit" ? buildPayloadQuotation() : null}
                    onClose={() => setPreviewOpen(false)}
                    onBackToEdit={step === "edit" ? () => setPreviewOpen(false) : undefined}
                />
            )}
        </>
    );
}
