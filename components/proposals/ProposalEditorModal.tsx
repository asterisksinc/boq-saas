"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    Building2,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    Eye,
    FileText,
    Landmark,
    Loader2,
    Percent,
    Plus,
    RotateCcw,
    Save,
    ScrollText,
    ShieldCheck,
    Trash2,
    User,
    Wallet,
    X,
} from "lucide-react";
import ContextualAddAction from "@/components/shared/ContextualAddAction";
import { getApiErrorMessage, parseApiResponse } from "@/lib/api/auth";
import {
    createProposal,
    getProposal,
    getProposalDefaults,
    updateProposal,
    updateProposalDefaults,
} from "@/lib/api/proposals";
import type { Proposal } from "@/lib/types";
import type {
    QuotationCategoryBucket,
    QuotationData,
    QuotationDiscountScope,
    QuotationDiscountType,
    QuotationRoomSummaryRow,
} from "@/lib/proposals/types";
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

type SourceType = "scratch" | "boq" | "duplicate" | "template";
type EditorTab = "info" | "boq" | "payment" | "terms";

interface ProposalEditorModalProps {
    mode: "create" | "edit";
    proposalId?: string | null;
    initialTemplate?: any;
    initialSourceType?: SourceType;
    initialBoqId?: string | null;
    onClose: () => void;
    onSaved: (proposal: Proposal) => void;
    onPreviewPdf: (draftQuotation: QuotationData, savedProposal?: Proposal) => void;
}

export default function ProposalEditorModal({
    mode,
    proposalId,
    initialTemplate,
    initialSourceType,
    initialBoqId,
    onClose,
    onSaved,
    onPreviewPdf,
}: ProposalEditorModalProps) {
    const router = useRouter();
    const skipSelect = mode === "edit" || Boolean(initialTemplate) || Boolean(initialBoqId);
    const [step, setStep] = useState<"select" | "editor" | "success">(skipSelect ? "editor" : "select");
    const [selectedType, setSelectedType] = useState<SourceType>(
        initialTemplate ? "template" : initialSourceType || "scratch"
    );
    const [sourceType, setSourceType] = useState<SourceType>(
        initialTemplate ? "template" : initialSourceType || "scratch"
    );
    const [activeTab, setActiveTab] = useState<EditorTab>("info");
    const [showAllSections, setShowAllSections] = useState(false);

    // Loading / submission state
    const [initializing, setInitializing] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [savingDefaults, setSavingDefaults] = useState(false);
    const [loadingBoqRooms, setLoadingBoqRooms] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    // Reference lookup data
    const [projects, setProjects] = useState<
        Array<{
            id: string;
            name: string;
            clientName?: string;
            clientContact?: string | null;
            clientEmail?: string | null;
            location?: string | null;
            projectType?: string | null;
            projectValue?: number | null;
        }>
    >([]);
    const [boqs, setBoqs] = useState<
        Array<{
            id: string;
            boqNumber?: string;
            version?: string;
            name: string;
            projectId?: string;
            projectName?: string;
            subtotal?: number;
            grandTotal?: number;
            status?: string;
        }>
    >([]);
    const [templates, setTemplates] = useState<Array<{ id: string; name: string; description?: string | null }>>([]);
    const [duplicateProposals, setDuplicateProposals] = useState<
        Array<{ id: string; reference: string; projectName: string; clientName?: string; proposedValue?: number }>
    >([]);

    // Core relational fields
    const [isCustomProject, setIsCustomProject] = useState(false);
    const [projectId, setProjectId] = useState("");
    const [projectName, setProjectName] = useState(initialTemplate ? `${initialTemplate.name} Proposal` : "");
    const [sourceId, setSourceId] = useState(initialTemplate?.id || initialBoqId || "");
    const [sourceLabel, setSourceLabel] = useState("");
    const [internalNotes, setInternalNotes] = useState(
        initialTemplate ? `Generated from template: ${initialTemplate.name}` : ""
    );
    const [scopeItems, setScopeItems] = useState<string[]>([]);
    const [createdProposal, setCreatedProposal] = useState<Proposal | null>(null);

    // Expanded room item editor state
    const [expandedRoomIds, setExpandedRoomIds] = useState<Record<string, boolean>>({});
    const [companyExpanded, setCompanyExpanded] = useState(false);
    const [newTermText, setNewTermText] = useState("");

    // Full QuotationData state
    const [quotation, setQuotation] = useState<QuotationData>(() =>
        buildCompleteQuotationData({
            proposal: {
                projectName: initialTemplate ? `${initialTemplate.name} Proposal` : "",
                clientName: "",
                proposedValue: initialTemplate ? 2500000 : 0,
            },
        })
    );

    // Derived financial & payment calculations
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

    // Hydrate workspace defaults, lookups, and existing proposal (in edit mode)
    useEffect(() => {
        let active = true;
        async function hydrate() {
            setInitializing(true);
            setError("");
            try {
                const [defaultsRes, projectsRes, boqsRes, templatesRes, listPropRes] = await Promise.all([
                    getProposalDefaults().catch(() => null),
                    fetch("/api/v1/projects?pageSize=100", { credentials: "include" })
                        .then((r) => (r.ok ? r.json() : null))
                        .catch(() => null),
                    fetch("/api/v1/boqs?pageSize=100", { credentials: "include" })
                        .then((r) => (r.ok ? r.json() : null))
                        .catch(() => null),
                    fetch("/api/v1/project-templates", { credentials: "include" })
                        .then((r) => (r.ok ? r.json() : null))
                        .catch(() => null),
                    fetch("/api/v1/proposals?pageSize=100", { credentials: "include" })
                        .then((r) => (r.ok ? r.json() : null))
                        .catch(() => null),
                ]);

                if (!active) return;

                const projItems = projectsRes ? parseApiResponse<{ items?: any[] }>(projectsRes).items || [] : [];
                const mappedProjects = projItems.map((p: any) => ({
                    id: p.id,
                    name: p.name,
                    clientName: p.clientName || p.client_name || "",
                    clientContact: p.clientContact || p.client_contact || "",
                    clientEmail: p.clientEmail || p.client_email || "",
                    location: p.location || p.address || "",
                    projectType: p.projectType || p.project_type || "",
                    projectValue: p.projectValue || p.project_value || null,
                }));
                setProjects(mappedProjects);

                const boqItems = boqsRes ? parseApiResponse<{ items?: any[] }>(boqsRes).items || [] : [];
                setBoqs(
                    boqItems.map((b: any) => ({
                        id: b.id,
                        boqNumber: b.boqNumber,
                        version: b.version,
                        name: b.projectName
                            ? `${b.projectName} — ${b.boqNumber || "BOQ"} (${b.version || "v1"})`
                            : `${b.boqNumber || `BOQ #${String(b.id).slice(0, 6)}`}`,
                        projectId: b.projectId || b.project_id || "",
                        projectName: b.projectName || "",
                        subtotal: Number(b.subtotal || 0),
                        grandTotal: Number(b.grandTotal || b.subtotal || 0),
                        status: b.status || "",
                    }))
                );

                const tmplItems = templatesRes ? parseApiResponse<{ items?: any[] }>(templatesRes).items || [] : [];
                setTemplates(tmplItems.map((t: any) => ({ id: t.id, name: t.name, description: t.description })));

                const propItems = listPropRes ? parseApiResponse<{ items?: any[] }>(listPropRes).items || [] : [];
                setDuplicateProposals(
                    propItems.map((p: any) => ({
                        id: p.id,
                        reference: p.quotationNumber || p.proposalCode,
                        projectName: p.projectName,
                        clientName: p.clientName,
                        proposedValue: p.proposedValue,
                    }))
                );

                if (mode === "edit" && proposalId) {
                    const existing = await getProposal(proposalId);
                    if (!active) return;
                    setProjectId(existing.projectId || "");
                    setProjectName(existing.projectName || "");
                    setIsCustomProject(!existing.projectId && Boolean(existing.projectName));
                    setSourceType((existing.sourceType as SourceType) || "scratch");
                    setSourceId(existing.sourceId || "");
                    setSourceLabel(existing.sourceLabel || "");
                    setInternalNotes(existing.internalNotes || "");
                    setScopeItems(existing.scopeItems || []);

                    if (existing.quotationData) {
                        setQuotation(existing.quotationData);
                    } else {
                        setQuotation(
                            buildCompleteQuotationData({
                                proposal: {
                                    proposalCode: existing.quotationNumber || existing.proposalCode,
                                    projectName: existing.projectName,
                                    clientName: existing.clientName,
                                    proposedValue: existing.proposedValue,
                                    expiryDate: existing.expiryDate,
                                    scopeItems: existing.scopeItems,
                                    internalNotes: existing.internalNotes,
                                    createdAt: existing.createdAt,
                                },
                                companyDefaults: defaultsRes?.company,
                                bankDefaults: defaultsRes?.bankDetails,
                                quotationDefaults: defaultsRes?.defaults,
                                preparedBy: defaultsRes?.preparedBy,
                                signatureUrl: defaultsRes?.signatureUrl,
                            })
                        );
                    }
                } else {
                    // Create mode: prefill defaults
                    const baseData = buildCompleteQuotationData({
                        proposal: {
                            proposalCode: defaultsRes?.nextQuotationNumber || "QT-001",
                            projectName: initialTemplate ? `${initialTemplate.name} Proposal` : "",
                            clientName: "",
                            proposedValue: initialTemplate ? 2500000 : 0,
                        },
                        companyDefaults: defaultsRes?.company,
                        bankDefaults: defaultsRes?.bankDetails,
                        quotationDefaults: defaultsRes?.defaults,
                        preparedBy: defaultsRes?.preparedBy,
                        signatureUrl: defaultsRes?.signatureUrl,
                    });
                    setQuotation(baseData);

                    if (initialBoqId) {
                        await loadRoomsFromBoqIds([initialBoqId], mappedProjects, baseData);
                    }
                }
            } catch (err) {
                if (active) setError(getApiErrorMessage(err));
            } finally {
                if (active) setInitializing(false);
            }
        }

        void hydrate();
        return () => {
            active = false;
        };
    }, [mode, proposalId, initialBoqId, initialTemplate]);

    const loadRoomsFromBoqIds = async (
        boqIdsToLoad: string[],
        projectList = projects,
        baseQuotation = quotation
    ) => {
        const cleanIds = Array.from(new Set(boqIdsToLoad.filter(Boolean)));
        if (cleanIds.length === 0) return;

        setLoadingBoqRooms(true);
        setError("");
        try {
            const fetchedDetails = await Promise.all(
                cleanIds.map(async (bId) => {
                    const res = await fetch(`/api/v1/boqs/${bId}`, { credentials: "include" });
                    if (!res.ok) throw new Error("Failed to load BOQ details.");
                    return parseApiResponse<any>(await res.json());
                })
            );

            const combinedRooms: QuotationRoomSummaryRow[] = [];
            for (const boqDetail of fetchedDetails) {
                const mapped = mapBoqRoomsToQuotationSummary(
                    boqDetail.rooms || [],
                    boqDetail.id,
                    boqDetail.boqNumber
                );
                if (fetchedDetails.length > 1 && boqDetail.boqNumber) {
                    for (const rm of mapped) {
                        rm.roomName = `${rm.roomName} (${boqDetail.boqNumber})`;
                    }
                }
                combinedRooms.push(...mapped);
            }

            const primary = fetchedDetails[0];
            const matchingProj = projectList.find(
                (p) => p.id === primary?.projectId || p.name === primary?.projectName
            );
            const pd = primary?.projectDetails || {};
            const resolvedClientName = pd.clientName || matchingProj?.clientName || baseQuotation.client.clientName;
            const resolvedProjName = primary?.projectName || matchingProj?.name || projectName;

            if (primary?.projectId && !isCustomProject) {
                setProjectId(primary.projectId);
            }
            if (resolvedProjName) {
                setProjectName(resolvedProjName);
            }
            setSourceId(cleanIds[0]);
            setSourceLabel(
                fetchedDetails.map((b) => `${b.boqNumber || "BOQ"} - ${b.version || "v1"}`).join(", ")
            );

            setQuotation((prev) => ({
                ...prev,
                selectedBoqIds: cleanIds,
                rooms: combinedRooms,
                manualBaseValue: null,
                gstPercent:
                    typeof primary?.taxPercent === "number" && primary.taxPercent >= 0
                        ? primary.taxPercent
                        : prev.gstPercent,
                client: {
                    ...prev.client,
                    clientName: resolvedClientName || prev.client.clientName,
                    contactNumber: pd.contactNumber || pd.clientContact || matchingProj?.clientContact || prev.client.contactNumber,
                    email: pd.email || pd.clientEmail || matchingProj?.clientEmail || prev.client.email,
                    propertyName: prev.client.propertyName || resolvedProjName || prev.client.propertyName,
                    configuration: pd.projectType || matchingProj?.projectType || prev.client.configuration,
                    siteLocation: pd.location || matchingProj?.location || prev.client.siteLocation,
                },
                quote: {
                    ...prev.quote,
                    proposalTitle:
                        prev.quote.proposalTitle && prev.quote.proposalTitle !== "Interior Works Quotation"
                            ? prev.quote.proposalTitle
                            : resolvedProjName
                            ? `Interior Works - ${resolvedProjName}`
                            : prev.quote.proposalTitle,
                },
                introGreeting: resolvedClientName ? `Dear ${resolvedClientName},` : prev.introGreeting,
            }));
        } catch (err) {
            setError(getApiErrorMessage(err));
        } finally {
            setLoadingBoqRooms(false);
        }
    };

    const handleProjectSelect = (val: string) => {
        if (val === "__custom__") {
            setIsCustomProject(true);
            setProjectId("");
            setProjectName("");
            return;
        }
        setIsCustomProject(false);
        const proj = projects.find((p) => p.id === val);
        if (!proj) {
            setProjectId("");
            setProjectName("");
            return;
        }
        setProjectId(proj.id);
        setProjectName(proj.name);

        setQuotation((prev) => ({
            ...prev,
            client: {
                ...prev.client,
                clientName: proj.clientName || prev.client.clientName,
                contactNumber: proj.clientContact || prev.client.contactNumber,
                email: proj.clientEmail || prev.client.email,
                propertyName: proj.name || prev.client.propertyName,
                configuration: proj.projectType || prev.client.configuration,
                siteLocation: proj.location || prev.client.siteLocation,
            },
            quote: {
                ...prev.quote,
                proposalTitle: `Interior Works - ${proj.name}`,
            },
            introGreeting: proj.clientName ? `Dear ${proj.clientName},` : prev.introGreeting,
            manualBaseValue:
                prev.rooms.length === 0 && proj.projectValue && !prev.manualBaseValue
                    ? Number(proj.projectValue)
                    : prev.manualBaseValue,
        }));

        if (sourceType === "boq") {
            const matchingBoq = boqs.find((b) => b.projectId === proj.id || b.projectName === proj.name);
            if (matchingBoq) {
                void loadRoomsFromBoqIds([matchingBoq.id]);
            }
        }
    };

    const handleDuplicateSelect = async (dupId: string) => {
        setSourceId(dupId);
        if (!dupId) return;
        try {
            const full = await getProposal(dupId);
            setProjectId(full.projectId || "");
            setProjectName(full.projectName || "");
            setSourceLabel(`Copied from ${full.quotationNumber || full.proposalCode}`);
            if (full.quotationData) {
                setQuotation((prev) => ({
                    ...full.quotationData!,
                    quote: {
                        ...full.quotationData!.quote,
                        quotationNumber: prev.quote.quotationNumber,
                        quotationDate: new Date().toISOString().slice(0, 10),
                        revisionNumber: "R0",
                    },
                }));
            }
        } catch (err) {
            setError(getApiErrorMessage(err));
        }
    };

    const updateRoom = (idx: number, patch: Partial<QuotationRoomSummaryRow>) => {
        setQuotation((prev) => {
            const next = [...prev.rooms];
            next[idx] = { ...next[idx], ...patch };
            return { ...prev, rooms: next };
        });
    };

    const toggleRoomItem = (roomIdx: number, itemIdx: number) => {
        setQuotation((prev) => {
            const nextRooms = [...prev.rooms];
            const room = { ...nextRooms[roomIdx] };
            const items = [...(room.items || [])];
            items[itemIdx] = { ...items[itemIdx], included: !items[itemIdx].included };
            room.items = items;
            nextRooms[roomIdx] = recalculateRoomRowFromItems(room);
            return { ...prev, rooms: nextRooms };
        });
    };

    const changeRoomItemBucket = (roomIdx: number, itemIdx: number, bucket: QuotationCategoryBucket) => {
        setQuotation((prev) => {
            const nextRooms = [...prev.rooms];
            const room = { ...nextRooms[roomIdx] };
            const items = [...(room.items || [])];
            items[itemIdx] = { ...items[itemIdx], mappedBucket: bucket };
            room.items = items;
            nextRooms[roomIdx] = recalculateRoomRowFromItems(room);
            return { ...prev, rooms: nextRooms };
        });
    };

    const addRoomRow = () => {
        setQuotation((prev) => ({
            ...prev,
            rooms: [
                ...prev.rooms,
                {
                    id: `custom-room-${Date.now()}`,
                    roomName: `Area ${prev.rooms.length + 1}`,
                    woodwork: 0,
                    accessories: 0,
                    services: 0,
                    included: true,
                },
            ],
        }));
    };

    const removeRoomRow = (idx: number) => {
        setQuotation((prev) => ({
            ...prev,
            rooms: prev.rooms.filter((_, i) => i !== idx),
        }));
    };

    const addPaymentStage = () => {
        setQuotation((prev) => ({
            ...prev,
            paymentSchedule: [
                ...prev.paymentSchedule,
                {
                    id: `stage-${Date.now()}`,
                    stage: "Milestone payment",
                    duePercent: 0,
                    amount: 0,
                },
            ],
        }));
    };

    const applyPaymentPreset = (stages: Array<{ stage: string; duePercent: number }>) => {
        setQuotation((prev) => ({
            ...prev,
            paymentSchedule: stages.map((s, i) => ({
                id: `stage-${Date.now()}-${i}`,
                stage: s.stage,
                duePercent: s.duePercent,
                amount: 0,
            })),
        }));
    };

    const addTerm = () => {
        if (!newTermText.trim()) return;
        setQuotation((prev) => ({
            ...prev,
            termsAndConditions: [...prev.termsAndConditions, newTermText.trim()],
        }));
        setNewTermText("");
    };

    const moveTerm = (idx: number, dir: -1 | 1) => {
        const target = idx + dir;
        setQuotation((prev) => {
            if (target < 0 || target >= prev.termsAndConditions.length) return prev;
            const copy = [...prev.termsAndConditions];
            const [item] = copy.splice(idx, 1);
            copy.splice(target, 0, item);
            return { ...prev, termsAndConditions: copy };
        });
    };

    const buildFinalQuotationPayload = (): QuotationData => ({
        ...quotation,
        paymentSchedule: paymentCalc.stages,
    });

    const handleSaveDefaults = async () => {
        setSavingDefaults(true);
        setError("");
        try {
            await updateProposalDefaults({
                tagline: quotation.company.tagline,
                upiId: quotation.bankDetails.upiId,
                defaultGstPercent: quotation.gstPercent,
                defaultPriceVersion: quotation.quote.priceVersion,
                defaultScopeNotes: quotation.scopeNotes,
                defaultTermsAndConditions: quotation.termsAndConditions,
                defaultPaymentSchedule: quotation.paymentSchedule.map((s) => ({
                    stage: s.stage,
                    duePercent: s.duePercent,
                })),
                defaultSignatoryName: quotation.signature.companySignatoryName,
                defaultFooterNote: quotation.footerNote,
                bankDetails: quotation.bankDetails,
            });
            setNotice("Company quotation defaults saved successfully.");
            setTimeout(() => setNotice(""), 3500);
        } catch (err) {
            setError(getApiErrorMessage(err));
        } finally {
            setSavingDefaults(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        const finalClientName = quotation.client.clientName.trim();
        const finalProjectName = projectName.trim() || quotation.client.propertyName.trim();

        if (!finalProjectName) {
            setError("Project Name is required.");
            setActiveTab("info");
            return;
        }
        if (!finalClientName) {
            setError("Client Name is required.");
            setActiveTab("info");
            return;
        }
        if (sourceType !== "scratch" && mode === "create" && !sourceId) {
            setError(`Please select a ${sourceType.toUpperCase()} source.`);
            setActiveTab("info");
            return;
        }
        if (quotation.paymentSchedule.length > 0 && !paymentCalc.isValidPercent) {
            setError(
                `Payment schedule percentages must total 100% (currently ${paymentCalc.totalPercent}%).`
            );
            setActiveTab("payment");
            return;
        }

        setIsSubmitting(true);
        try {
            const finalQuotation = buildFinalQuotationPayload();
            const roomScopeSummary =
                scopeItems.length > 0
                    ? scopeItems
                    : finalQuotation.rooms
                          .filter((r) => r.included !== false)
                          .map(
                              (r) =>
                                  `${r.roomName} (${formatIndianRupee(
                                      (Number(r.woodwork) || 0) +
                                          (Number(r.accessories) || 0) +
                                          (Number(r.services) || 0)
                                  )})`
                          );

            const payloadData = {
                projectId: projectId || null,
                projectName: finalProjectName,
                clientName: finalClientName,
                proposedValue: financials.grandTotal,
                expiryDate: finalQuotation.quote.validTill || null,
                internalNotes: internalNotes.trim() || null,
                scopeItems: roomScopeSummary,
                proposalTitle: finalQuotation.quote.proposalTitle || null,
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
                boqIds: finalQuotation.selectedBoqIds || [],
                quotationData: finalQuotation,
            };

            let saved: Proposal;
            if (mode === "edit" && proposalId) {
                saved = await updateProposal(proposalId, payloadData);
                onSaved(saved);
            } else {
                saved = await createProposal({
                    ...payloadData,
                    sourceType,
                    sourceId: sourceType !== "scratch" ? sourceId || null : null,
                    sourceLabel: sourceLabel || null,
                });
                setCreatedProposal(saved);
                setStep("success");
                onSaved(saved);
            }
        } catch (err) {
            setError(getApiErrorMessage(err));
        } finally {
            setIsSubmitting(false);
        }
    };

    const isSectionVisible = (tab: EditorTab) => showAllSections || activeTab === tab;

    return (
        <div className="proposal-modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Proposal Editor">
            <div
                className={`proposal-modal-card ${step === "editor" ? "proposal-editor-wide-modal" : ""}`}
                onClick={(e) => e.stopPropagation()}
            >
                {step === "select" && (
                    <>
                        <div className="proposal-modal-header">
                            <div className="proposal-modal-title-group">
                                <h2 className="proposal-modal-title">New Proposal</h2>
                                <p className="proposal-modal-subtitle">How would you like to start?</p>
                            </div>
                            <button type="button" className="proposal-modal-close-btn" onClick={onClose} aria-label="Close modal">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="proposal-modal-inner-card">
                            <div className="proposal-options-grid">
                                <button
                                    type="button"
                                    className={`proposal-option-card ${selectedType === "scratch" ? "selected" : ""}`}
                                    onClick={() => setSelectedType("scratch")}
                                    onDoubleClick={() => {
                                        setSourceType("scratch");
                                        setStep("editor");
                                    }}
                                >
                                    <div className="proposal-option-icon">
                                        <img src="/assets/proposal-from-scratch.svg" alt="" width={20} height={20} />
                                    </div>
                                    <div className="proposal-option-text">
                                        <h3 className="proposal-option-title">From Scratch</h3>
                                        <p className="proposal-option-desc">Create a custom quotation with room-wise breakdown</p>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    className={`proposal-option-card ${selectedType === "boq" ? "selected" : ""}`}
                                    onClick={() => setSelectedType("boq")}
                                    onDoubleClick={() => {
                                        setSourceType("boq");
                                        setStep("editor");
                                        setActiveTab("boq");
                                    }}
                                >
                                    <div className="proposal-option-icon">
                                        <img src="/assets/proposal-from-boq.svg" alt="" width={20} height={20} />
                                    </div>
                                    <div className="proposal-option-text">
                                        <h3 className="proposal-option-title">From BOQ</h3>
                                        <p className="proposal-option-desc">Auto-populate rooms & pricing from BOQs</p>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    className={`proposal-option-card ${selectedType === "duplicate" ? "selected" : ""}`}
                                    onClick={() => setSelectedType("duplicate")}
                                    onDoubleClick={() => {
                                        setSourceType("duplicate");
                                        setStep("editor");
                                    }}
                                >
                                    <div className="proposal-option-icon">
                                        <img src="/assets/proposal-duplicate.svg" alt="" width={20} height={20} />
                                    </div>
                                    <div className="proposal-option-text">
                                        <h3 className="proposal-option-title">Duplicate Existing</h3>
                                        <p className="proposal-option-desc">Copy a previous quotation and customize it</p>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    className={`proposal-option-card ${selectedType === "template" ? "selected" : ""}`}
                                    onClick={() => setSelectedType("template")}
                                    onDoubleClick={() => {
                                        setSourceType("template");
                                        setStep("editor");
                                    }}
                                >
                                    <div className="proposal-option-icon">
                                        <img src="/assets/proposal-from-template.svg" alt="" width={20} height={20} />
                                    </div>
                                    <div className="proposal-option-text">
                                        <h3 className="proposal-option-title">From Template</h3>
                                        <p className="proposal-option-desc">Use a saved project template</p>
                                    </div>
                                </button>
                            </div>
                        </div>

                        <div className="proposal-modal-footer">
                            <button type="button" className="proposal-btn-cancel" onClick={onClose}>
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="proposal-btn-continue"
                                disabled={!selectedType}
                                onClick={() => {
                                    setSourceType(selectedType);
                                    setStep("editor");
                                }}
                            >
                                Continue
                            </button>
                        </div>
                    </>
                )}

                {step === "editor" && (
                    <>
                        {/* Modal Header */}
                        <div className="proposal-modal-header">
                            <div className="proposal-modal-title-group">
                                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                                    <h2 className="proposal-modal-title">
                                        {mode === "edit"
                                            ? `Edit Proposal — ${quotation.quote.quotationNumber || ""}`
                                            : "Create Proposal"}
                                    </h2>
                                    <span className="proposal-rev-pill">{quotation.quote.revisionNumber || "R0"}</span>
                                </div>
                                <p className="proposal-modal-subtitle" style={{ fontSize: 13 }}>
                                    {mode === "edit"
                                        ? "Update client details, BOQ room summary, discounts, payment stages, or terms"
                                        : `Source: ${
                                              sourceType === "boq"
                                                  ? "BOQ Integration"
                                                  : sourceType === "duplicate"
                                                  ? "Duplicate Quotation"
                                                  : sourceType === "template"
                                                  ? "Project Template"
                                                  : "From Scratch"
                                          }`}
                                </p>
                            </div>
                            <button type="button" className="proposal-modal-close-btn" onClick={onClose} aria-label="Close modal">
                                <X size={20} />
                            </button>
                        </div>

                        {/* Section Tabs Bar */}
                        <div className="proposal-editor-tabs-bar">
                            <div className="proposal-editor-tabs-list" role="tablist">
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={!showAllSections && activeTab === "info"}
                                    className={`proposal-editor-tab-btn ${!showAllSections && activeTab === "info" ? "is-active" : ""}`}
                                    onClick={() => {
                                        setShowAllSections(false);
                                        setActiveTab("info");
                                    }}
                                >
                                    <User size={14} />
                                    <span>1–3. Client, Project & Quote</span>
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={!showAllSections && activeTab === "boq"}
                                    className={`proposal-editor-tab-btn ${!showAllSections && activeTab === "boq" ? "is-active" : ""}`}
                                    onClick={() => {
                                        setShowAllSections(false);
                                        setActiveTab("boq");
                                    }}
                                >
                                    <Percent size={14} />
                                    <span>4–5. BOQ Rooms & Pricing</span>
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={!showAllSections && activeTab === "payment"}
                                    className={`proposal-editor-tab-btn ${!showAllSections && activeTab === "payment" ? "is-active" : ""}`}
                                    onClick={() => {
                                        setShowAllSections(false);
                                        setActiveTab("payment");
                                    }}
                                >
                                    <Wallet size={14} />
                                    <span>6–7. Payment & Bank</span>
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={!showAllSections && activeTab === "terms"}
                                    className={`proposal-editor-tab-btn ${!showAllSections && activeTab === "terms" ? "is-active" : ""}`}
                                    onClick={() => {
                                        setShowAllSections(false);
                                        setActiveTab("terms");
                                    }}
                                >
                                    <ScrollText size={14} />
                                    <span>8–10. Scope, Terms & Sign</span>
                                </button>
                            </div>
                            <button
                                type="button"
                                className={`proposal-editor-expand-btn ${showAllSections ? "is-active" : ""}`}
                                onClick={() => setShowAllSections((v) => !v)}
                            >
                                {showAllSections ? "Tabbed View" : "Expand All 10 Sections"}
                            </button>
                        </div>

                        {notice && (
                            <div className="proposals-inline-toast" role="status">
                                {notice}
                            </div>
                        )}
                        {error && (
                            <div className="proposals-error-banner" role="alert">
                                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                    <AlertCircle size={16} />
                                    {error}
                                </span>
                                <button type="button" onClick={() => setError("")}>
                                    Dismiss
                                </button>
                            </div>
                        )}

                        {initializing ? (
                            <div className="proposal-modal-inner-card" style={{ alignItems: "center", padding: 48 }}>
                                <Loader2 size={28} className="spin" color="#2563EB" />
                                <p style={{ margin: 0, color: "#64748B", fontSize: 14 }}>
                                    Loading quotation data, projects, BOQs, and company defaults...
                                </p>
                            </div>
                        ) : (
                            <form id="proposal-create-form" onSubmit={handleSubmit} className="proposal-editor-scroll-area">
                                {/* ============== TAB 1: SECTIONS 1-3 ============== */}
                                {isSectionVisible("info") && (
                                    <div className="proposal-editor-sections-stack">
                                        {/* SECTION 2 (Project & Source) + SECTION 1 (Client Info) */}
                                        <section className="proposal-section-card">
                                            <div className="proposal-section-header">
                                                <div className="proposal-section-title-wrap">
                                                    <span className="proposal-section-num">1</span>
                                                    <div>
                                                        <h3>Client Information</h3>
                                                        <p>Auto-populated from selected project or BOQ; editable per quotation</p>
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
                                                        required
                                                        placeholder="e.g. Adv. Abhilash"
                                                        value={quotation.client.clientName}
                                                        onChange={(e) => {
                                                            const val = e.target.value;
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                client: { ...prev.client, clientName: val },
                                                                introGreeting:
                                                                    prev.introGreeting.startsWith("Dear ") || !prev.introGreeting
                                                                        ? `Dear ${val || "Client"},`
                                                                        : prev.introGreeting,
                                                            }));
                                                        }}
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>Contact Number</label>
                                                    <input
                                                        type="text"
                                                        placeholder="+91 98200 00000"
                                                        value={quotation.client.contactNumber}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                client: { ...prev.client, contactNumber: e.target.value },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>Client Email</label>
                                                    <input
                                                        type="email"
                                                        placeholder="client@example.com"
                                                        value={quotation.client.email}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                client: { ...prev.client, email: e.target.value },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>Property Name</label>
                                                    <input
                                                        type="text"
                                                        placeholder="e.g. Advocate Office"
                                                        value={quotation.client.propertyName}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                client: { ...prev.client, propertyName: e.target.value },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>Configuration</label>
                                                    <input
                                                        type="text"
                                                        placeholder="e.g. Commercial / 3 BHK"
                                                        value={quotation.client.configuration}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                client: { ...prev.client, configuration: e.target.value },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>Site Location</label>
                                                    <input
                                                        type="text"
                                                        placeholder="City, Area / Site Address"
                                                        value={quotation.client.siteLocation}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                client: { ...prev.client, siteLocation: e.target.value },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                            </div>
                                        </section>

                                        {/* SECTION 2: Project Information & Introduction */}
                                        <section className="proposal-section-card">
                                            <div className="proposal-section-header">
                                                <div className="proposal-section-title-wrap">
                                                    <span className="proposal-section-num">2</span>
                                                    <div>
                                                        <h3>Project Information & Introduction</h3>
                                                        <p>Link project or BOQ/template source and customize the client greeting</p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="proposal-grid-2">
                                                <div className="proposal-field">
                                                    <label>
                                                        Project <span className="req">*</span>
                                                    </label>
                                                    {!isCustomProject ? (
                                                        <div>
                                                            <select
                                                                value={projectId}
                                                                onChange={(e) => handleProjectSelect(e.target.value)}
                                                            >
                                                                <option value="">Select project...</option>
                                                                {projects.map((p) => (
                                                                    <option key={p.id} value={p.id}>
                                                                        {p.name} {p.clientName ? `— ${p.clientName}` : ""}
                                                                    </option>
                                                                ))}
                                                                <option value="__custom__">+ Enter Custom Project Name...</option>
                                                            </select>
                                                            <ContextualAddAction
                                                                entity="Project"
                                                                onClick={() => router.push("/projects?create=true&returnTo=%2Fproposals")}
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div style={{ display: "flex", gap: 8 }}>
                                                            <input
                                                                type="text"
                                                                required
                                                                placeholder="Enter custom project name"
                                                                value={projectName}
                                                                onChange={(e) => setProjectName(e.target.value)}
                                                            />
                                                            <button
                                                                type="button"
                                                                className="proposal-btn-secondary-outline"
                                                                onClick={() => setIsCustomProject(false)}
                                                            >
                                                                List
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="proposal-field">
                                                    <label>Proposal Title (Subtitle on PDF)</label>
                                                    <input
                                                        type="text"
                                                        placeholder="e.g. Interior Works - Advocate Office"
                                                        value={quotation.quote.proposalTitle}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                quote: { ...prev.quote, proposalTitle: e.target.value },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            {mode === "create" && sourceType === "boq" && (
                                                <div className="proposal-field" style={{ marginTop: 12 }}>
                                                    <label>
                                                        Primary BOQ <span className="req">*</span>
                                                    </label>
                                                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                                        <select
                                                            style={{ flex: 1 }}
                                                            value={sourceId}
                                                            onChange={(e) => {
                                                                const bId = e.target.value;
                                                                setSourceId(bId);
                                                                if (bId) void loadRoomsFromBoqIds([bId]);
                                                            }}
                                                        >
                                                            <option value="">Select BOQ...</option>
                                                            {boqs.map((b) => (
                                                                <option key={b.id} value={b.id}>
                                                                    {b.name} {b.grandTotal ? `(${formatIndianRupee(b.grandTotal)})` : ""}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        {loadingBoqRooms && <Loader2 size={16} className="spin" color="#2563EB" />}
                                                    </div>
                                                </div>
                                            )}

                                            {mode === "create" && sourceType === "duplicate" && (
                                                <div className="proposal-field" style={{ marginTop: 12 }}>
                                                    <label>
                                                        Duplicate From Proposal <span className="req">*</span>
                                                    </label>
                                                    <select
                                                        value={sourceId}
                                                        onChange={(e) => void handleDuplicateSelect(e.target.value)}
                                                    >
                                                        <option value="">Select existing quotation...</option>
                                                        {duplicateProposals.map((p) => (
                                                            <option key={p.id} value={p.id}>
                                                                {p.reference} — {p.projectName} ({p.clientName})
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            )}

                                            {mode === "create" && sourceType === "template" && (
                                                <div className="proposal-field" style={{ marginTop: 12 }}>
                                                    <label>
                                                        Project Template <span className="req">*</span>
                                                    </label>
                                                    <select
                                                        value={sourceId}
                                                        onChange={(e) => {
                                                            const tid = e.target.value;
                                                            setSourceId(tid);
                                                            const tmpl = templates.find((t) => t.id === tid);
                                                            if (tmpl) {
                                                                setSourceLabel(tmpl.name);
                                                                if (!projectName) setProjectName(`${tmpl.name} Proposal`);
                                                            }
                                                        }}
                                                    >
                                                        <option value="">Select template...</option>
                                                        {templates.map((t) => (
                                                            <option key={t.id} value={t.id}>
                                                                {t.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            )}

                                            <div className="proposal-grid-2" style={{ marginTop: 12 }}>
                                                <div className="proposal-field">
                                                    <label>Client Greeting</label>
                                                    <input
                                                        type="text"
                                                        value={quotation.introGreeting}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({ ...prev, introGreeting: e.target.value }))
                                                        }
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>Introduction Line</label>
                                                    <input
                                                        type="text"
                                                        value={quotation.introBody}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({ ...prev, introBody: e.target.value }))
                                                        }
                                                    />
                                                </div>
                                            </div>
                                        </section>

                                        {/* SECTION 3: Proposal Information & Company Settings */}
                                        <section className="proposal-section-card">
                                            <div className="proposal-section-header">
                                                <div className="proposal-section-title-wrap">
                                                    <span className="proposal-section-num">3</span>
                                                    <div>
                                                        <h3>Proposal Information</h3>
                                                        <p>Quote number, dates, price version, author, and revision</p>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="proposal-collapse-toggle"
                                                    onClick={() => setCompanyExpanded((v) => !v)}
                                                >
                                                    <Building2 size={14} />
                                                    <span>{companyExpanded ? "Hide Company Info" : "Company Info"}</span>
                                                    {companyExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                                </button>
                                            </div>

                                            <div className="proposal-grid-3">
                                                <div className="proposal-field">
                                                    <label>Quotation Number</label>
                                                    <input
                                                        type="text"
                                                        placeholder="QT-001"
                                                        value={quotation.quote.quotationNumber}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                quote: { ...prev.quote, quotationNumber: e.target.value },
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
                                                                quote: { ...prev.quote, quotationDate: e.target.value },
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
                                                                quote: { ...prev.quote, validTill: e.target.value },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>Price Version</label>
                                                    <input
                                                        type="text"
                                                        placeholder="e.g. February, 2026"
                                                        value={quotation.quote.priceVersion}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                quote: { ...prev.quote, priceVersion: e.target.value },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>Prepared By</label>
                                                    <input
                                                        type="text"
                                                        placeholder="Estimator / Designer name"
                                                        value={quotation.quote.preparedBy}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                quote: { ...prev.quote, preparedBy: e.target.value },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>Revision Number</label>
                                                    <input
                                                        type="text"
                                                        placeholder="R0"
                                                        value={quotation.quote.revisionNumber}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                quote: { ...prev.quote, revisionNumber: e.target.value },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                            </div>

                                            {companyExpanded && (
                                                <div className="proposal-company-subpanel">
                                                    <div className="proposal-company-subpanel-top">
                                                        <strong>Company Header Details (Synced from Organization & Branding Settings)</strong>
                                                        {quotation.company.logoUrl && (
                                                            <img
                                                                src={quotation.company.logoUrl}
                                                                alt="Company Logo"
                                                                style={{ maxHeight: 32, maxWidth: 120, objectFit: "contain" }}
                                                            />
                                                        )}
                                                    </div>
                                                    <div className="proposal-grid-3">
                                                        <div className="proposal-field">
                                                            <label>Company Name</label>
                                                            <input
                                                                type="text"
                                                                value={quotation.company.companyName}
                                                                onChange={(e) =>
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        company: { ...prev.company, companyName: e.target.value },
                                                                    }))
                                                                }
                                                            />
                                                        </div>
                                                        <div className="proposal-field">
                                                            <label>Tagline / Services Line</label>
                                                            <input
                                                                type="text"
                                                                value={quotation.company.tagline}
                                                                onChange={(e) =>
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        company: { ...prev.company, tagline: e.target.value },
                                                                    }))
                                                                }
                                                            />
                                                        </div>
                                                        <div className="proposal-field">
                                                            <label>GSTIN</label>
                                                            <input
                                                                type="text"
                                                                value={quotation.company.gstin}
                                                                onChange={(e) =>
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        company: { ...prev.company, gstin: e.target.value },
                                                                    }))
                                                                }
                                                            />
                                                        </div>
                                                        <div className="proposal-field">
                                                            <label>Contact Number</label>
                                                            <input
                                                                type="text"
                                                                value={quotation.company.phone}
                                                                onChange={(e) =>
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        company: { ...prev.company, phone: e.target.value },
                                                                    }))
                                                                }
                                                            />
                                                        </div>
                                                        <div className="proposal-field">
                                                            <label>Company Email</label>
                                                            <input
                                                                type="email"
                                                                value={quotation.company.email}
                                                                onChange={(e) =>
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        company: { ...prev.company, email: e.target.value },
                                                                    }))
                                                                }
                                                            />
                                                        </div>
                                                        <div className="proposal-field">
                                                            <label>Website</label>
                                                            <input
                                                                type="text"
                                                                value={quotation.company.website}
                                                                onChange={(e) =>
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        company: { ...prev.company, website: e.target.value },
                                                                    }))
                                                                }
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="proposal-field" style={{ marginTop: 10 }}>
                                                        <label>Address</label>
                                                        <input
                                                            type="text"
                                                            value={quotation.company.address}
                                                            onChange={(e) =>
                                                                setQuotation((prev) => ({
                                                                    ...prev,
                                                                    company: { ...prev.company, address: e.target.value },
                                                                }))
                                                            }
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </section>
                                    </div>
                                )}

                                {/* ============== TAB 2: SECTIONS 4-5 ============== */}
                                {isSectionVisible("boq") && (
                                    <div className="proposal-editor-sections-stack">
                                        {/* SECTION 4: BOQ / Room-Wise Summary */}
                                        <section className="proposal-section-card">
                                            <div className="proposal-section-header">
                                                <div className="proposal-section-title-wrap">
                                                    <span className="proposal-section-num">4</span>
                                                    <div>
                                                        <h3>BOQ / Room-Wise Summary</h3>
                                                        <p>Import rooms from one or multiple BOQs, customize category totals, or add rows</p>
                                                    </div>
                                                </div>
                                                <button type="button" className="proposal-btn-secondary-outline" onClick={addRoomRow}>
                                                    <Plus size={14} />
                                                    <span>Add Room / Area</span>
                                                </button>
                                            </div>

                                            {/* BOQ Multi-Select Import Bar */}
                                            {boqs.length > 0 && (
                                                <div className="proposal-boq-picker-bar">
                                                    <div className="proposal-boq-picker-label">
                                                        <FileText size={15} color="#2563EB" />
                                                        <span>Import / Combine BOQs (snapshot only — original BOQ stays unchanged):</span>
                                                    </div>
                                                    <div className="proposal-boq-chips">
                                                        {boqs.slice(0, 12).map((b) => {
                                                            const checked = (quotation.selectedBoqIds || []).includes(b.id);
                                                            return (
                                                                <label
                                                                    key={b.id}
                                                                    className={`proposal-boq-chip ${checked ? "is-selected" : ""}`}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={checked}
                                                                        onChange={(e) => {
                                                                            const cur = quotation.selectedBoqIds || [];
                                                                            const next = e.target.checked
                                                                                ? [...cur, b.id]
                                                                                : cur.filter((x) => x !== b.id);
                                                                            setQuotation((prev) => ({
                                                                                ...prev,
                                                                                selectedBoqIds: next,
                                                                            }));
                                                                        }}
                                                                    />
                                                                    <span>{b.name}</span>
                                                                </label>
                                                            );
                                                        })}
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className="proposal-btn-sync-boq"
                                                        disabled={loadingBoqRooms || (quotation.selectedBoqIds || []).length === 0}
                                                        onClick={() => void loadRoomsFromBoqIds(quotation.selectedBoqIds || [])}
                                                    >
                                                        {loadingBoqRooms ? (
                                                            <>
                                                                <Loader2 size={14} className="spin" />
                                                                <span>Syncing...</span>
                                                            </>
                                                        ) : (
                                                            <span>Populate Room Summary from Selected BOQ(s)</span>
                                                        )}
                                                    </button>
                                                </div>
                                            )}

                                            {/* Dynamic Room Table */}
                                            <div className="proposal-room-table-wrap">
                                                <table className="proposal-room-editor-table">
                                                    <thead>
                                                        <tr>
                                                            <th style={{ width: 34 }}>Inc.</th>
                                                            <th>Room / Area</th>
                                                            <th style={{ width: 130, textAlign: "right" }}>Woodwork (₹)</th>
                                                            <th style={{ width: 130, textAlign: "right" }}>Accessories (₹)</th>
                                                            <th style={{ width: 130, textAlign: "right" }}>Services (₹)</th>
                                                            <th style={{ width: 130, textAlign: "right" }}>Total (₹)</th>
                                                            <th style={{ width: 92, textAlign: "right" }}>Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {quotation.rooms.length === 0 ? (
                                                            <tr>
                                                                <td colSpan={7} className="proposal-room-empty-cell">
                                                                    No rooms added yet. Select a BOQ above to auto-populate, click &ldquo;Add Room / Area&rdquo;, or enter a base quote amount below.
                                                                </td>
                                                            </tr>
                                                        ) : (
                                                            quotation.rooms.map((room, rIdx) => {
                                                                const rowTotal =
                                                                    (Number(room.woodwork) || 0) +
                                                                    (Number(room.accessories) || 0) +
                                                                    (Number(room.services) || 0);
                                                                const hasItems = Boolean(room.items && room.items.length > 0);
                                                                const isExpanded = Boolean(expandedRoomIds[room.id]);

                                                                return (
                                                                    <>
                                                                        <tr
                                                                            key={room.id}
                                                                            className={room.included === false ? "is-excluded" : ""}
                                                                        >
                                                                            <td>
                                                                                <input
                                                                                    type="checkbox"
                                                                                    checked={room.included !== false}
                                                                                    onChange={(e) =>
                                                                                        updateRoom(rIdx, { included: e.target.checked })
                                                                                    }
                                                                                    aria-label={`Include ${room.roomName}`}
                                                                                />
                                                                            </td>
                                                                            <td>
                                                                                <input
                                                                                    type="text"
                                                                                    className="proposal-table-input"
                                                                                    value={room.roomName}
                                                                                    onChange={(e) =>
                                                                                        updateRoom(rIdx, { roomName: e.target.value })
                                                                                    }
                                                                                />
                                                                            </td>
                                                                            <td>
                                                                                <input
                                                                                    type="number"
                                                                                    min={0}
                                                                                    className="proposal-table-input num"
                                                                                    value={room.woodwork}
                                                                                    onChange={(e) =>
                                                                                        updateRoom(rIdx, {
                                                                                            woodwork: Number(e.target.value) || 0,
                                                                                        })
                                                                                    }
                                                                                />
                                                                            </td>
                                                                            <td>
                                                                                <input
                                                                                    type="number"
                                                                                    min={0}
                                                                                    className="proposal-table-input num"
                                                                                    value={room.accessories}
                                                                                    onChange={(e) =>
                                                                                        updateRoom(rIdx, {
                                                                                            accessories: Number(e.target.value) || 0,
                                                                                        })
                                                                                    }
                                                                                />
                                                                            </td>
                                                                            <td>
                                                                                <input
                                                                                    type="number"
                                                                                    min={0}
                                                                                    className="proposal-table-input num"
                                                                                    value={room.services}
                                                                                    onChange={(e) =>
                                                                                        updateRoom(rIdx, {
                                                                                            services: Number(e.target.value) || 0,
                                                                                        })
                                                                                    }
                                                                                />
                                                                            </td>
                                                                            <td className="proposal-room-total-cell">
                                                                                {formatIndianRupee(rowTotal)}
                                                                            </td>
                                                                            <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                                                                {hasItems && (
                                                                                    <button
                                                                                        type="button"
                                                                                        className="proposal-icon-mini-btn"
                                                                                        title="Toggle BOQ items in this room"
                                                                                        onClick={() =>
                                                                                            setExpandedRoomIds((prev) => ({
                                                                                                ...prev,
                                                                                                [room.id]: !prev[room.id],
                                                                                            }))
                                                                                        }
                                                                                    >
                                                                                        {isExpanded ? (
                                                                                            <ChevronDown size={14} />
                                                                                        ) : (
                                                                                            <ChevronRight size={14} />
                                                                                        )}
                                                                                    </button>
                                                                                )}
                                                                                <button
                                                                                    type="button"
                                                                                    className="proposal-icon-mini-btn danger"
                                                                                    title="Remove room"
                                                                                    onClick={() => removeRoomRow(rIdx)}
                                                                                >
                                                                                    <Trash2 size={14} />
                                                                                </button>
                                                                            </td>
                                                                        </tr>
                                                                        {hasItems && isExpanded && (
                                                                            <tr key={`${room.id}-items`} className="proposal-room-items-subrow">
                                                                                <td colSpan={7}>
                                                                                    <div className="proposal-room-items-list">
                                                                                        <div className="proposal-room-items-heading">
                                                                                            BOQ Items for {room.roomName} (toggle inclusion or remap category):
                                                                                        </div>
                                                                                        {room.items!.map((it, iIdx) => (
                                                                                            <div key={iIdx} className="proposal-room-item-chip">
                                                                                                <label style={{ display: "flex", alignItems: "center", gap: 6, flex: 1 }}>
                                                                                                    <input
                                                                                                        type="checkbox"
                                                                                                        checked={it.included}
                                                                                                        onChange={() => toggleRoomItem(rIdx, iIdx)}
                                                                                                    />
                                                                                                    <span>{it.name}</span>
                                                                                                    <small style={{ color: "#64748B" }}>
                                                                                                        ({it.category})
                                                                                                    </small>
                                                                                                </label>
                                                                                                <select
                                                                                                    value={it.mappedBucket}
                                                                                                    onChange={(e) =>
                                                                                                        changeRoomItemBucket(
                                                                                                            rIdx,
                                                                                                            iIdx,
                                                                                                            e.target.value as QuotationCategoryBucket
                                                                                                        )
                                                                                                    }
                                                                                                    className="proposal-bucket-select"
                                                                                                >
                                                                                                    <option value="woodwork">Woodwork</option>
                                                                                                    <option value="accessories">Accessories</option>
                                                                                                    <option value="services">Services</option>
                                                                                                </select>
                                                                                                <span style={{ fontWeight: 600, minWidth: 90, textAlign: "right" }}>
                                                                                                    {formatIndianRupee(it.amount)}
                                                                                                </span>
                                                                                            </div>
                                                                                        ))}
                                                                                    </div>
                                                                                </td>
                                                                            </tr>
                                                                        )}
                                                                    </>
                                                                );
                                                            })
                                                        )}
                                                    </tbody>
                                                    <tfoot>
                                                        <tr className="proposal-room-totals-row">
                                                            <td />
                                                            <td>Total</td>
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
                                                                {formatIndianRupee(financials.totalQuoteValue)}
                                                            </td>
                                                            <td />
                                                        </tr>
                                                    </tfoot>
                                                </table>
                                            </div>

                                            {quotation.rooms.length === 0 && (
                                                <div className="proposal-field" style={{ marginTop: 12, maxWidth: 280 }}>
                                                    <label>Manual Quote Base Value (before GST, ₹)</label>
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        value={quotation.manualBaseValue ?? 0}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                manualBaseValue: Number(e.target.value) || 0,
                                                            }))
                                                        }
                                                    />
                                                </div>
                                            )}
                                        </section>

                                        {/* SECTION 5: Discount and Tax */}
                                        <section className="proposal-section-card">
                                            <div className="proposal-section-header">
                                                <div className="proposal-section-title-wrap">
                                                    <span className="proposal-section-num">5</span>
                                                    <div>
                                                        <h3>Discount & Tax (Financial Summary)</h3>
                                                        <p>Apply percentage, fixed, category-specific, or overall discounts and configure GST</p>
                                                    </div>
                                                </div>
                                                <div className="proposal-discount-mode-pills">
                                                    <button
                                                        type="button"
                                                        className={quotation.discount.mode !== "category" ? "is-active" : ""}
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
                                                        className={quotation.discount.mode === "category" ? "is-active" : ""}
                                                        onClick={() =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                discount: {
                                                                    ...prev.discount,
                                                                    mode: "category",
                                                                    categoryDiscounts: prev.discount.categoryDiscounts || {
                                                                        woodwork: { type: "percentage", value: 0 },
                                                                        accessories: { type: "percentage", value: 0 },
                                                                        services: { type: "percentage", value: 0 },
                                                                        overall: { type: "percentage", value: 0 },
                                                                    },
                                                                },
                                                            }))
                                                        }
                                                    >
                                                        Category-Wise Discounts
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="proposal-financial-grid">
                                                <div className="proposal-financial-controls">
                                                    {quotation.discount.mode !== "category" ? (
                                                        <div className="proposal-grid-3">
                                                            <div className="proposal-field">
                                                                <label>Applies To</label>
                                                                <select
                                                                    value={quotation.discount.scope}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            discount: {
                                                                                ...prev.discount,
                                                                                scope: e.target.value as QuotationDiscountScope,
                                                                            },
                                                                        }))
                                                                    }
                                                                >
                                                                    <option value="overall">Overall Quote</option>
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
                                                                                type: e.target.value as QuotationDiscountType,
                                                                            },
                                                                        }))
                                                                    }
                                                                >
                                                                    <option value="percentage">Percentage (%)</option>
                                                                    <option value="fixed">Fixed Amount (₹)</option>
                                                                </select>
                                                            </div>
                                                            <div className="proposal-field">
                                                                <label>
                                                                    {quotation.discount.type === "percentage" ? "Discount (%)" : "Discount (₹)"}
                                                                </label>
                                                                <input
                                                                    type="number"
                                                                    min={0}
                                                                    max={quotation.discount.type === "percentage" ? 100 : undefined}
                                                                    step="any"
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
                                                        <div className="proposal-grid-2">
                                                            {(["woodwork", "accessories", "services", "overall"] as const).map((catKey) => {
                                                                const cfg = quotation.discount.categoryDiscounts?.[catKey] || {
                                                                    type: "percentage" as const,
                                                                    value: 0,
                                                                };
                                                                return (
                                                                    <div key={catKey} className="proposal-cat-discount-row">
                                                                        <span style={{ textTransform: "capitalize", fontWeight: 600, fontSize: 13 }}>
                                                                            {catKey === "overall" ? "Additional Overall" : catKey}
                                                                        </span>
                                                                        <div style={{ display: "flex", gap: 6 }}>
                                                                            <select
                                                                                value={cfg.type}
                                                                                onChange={(e) =>
                                                                                    setQuotation((prev) => ({
                                                                                        ...prev,
                                                                                        discount: {
                                                                                            ...prev.discount,
                                                                                            categoryDiscounts: {
                                                                                                ...(prev.discount.categoryDiscounts || {}),
                                                                                                [catKey]: {
                                                                                                    ...cfg,
                                                                                                    type: e.target.value as QuotationDiscountType,
                                                                                                },
                                                                                            },
                                                                                        },
                                                                                    }))
                                                                                }
                                                                            >
                                                                                <option value="percentage">%</option>
                                                                                <option value="fixed">₹</option>
                                                                            </select>
                                                                            <input
                                                                                type="number"
                                                                                min={0}
                                                                                step="any"
                                                                                value={cfg.value}
                                                                                onChange={(e) =>
                                                                                    setQuotation((prev) => ({
                                                                                        ...prev,
                                                                                        discount: {
                                                                                            ...prev.discount,
                                                                                            categoryDiscounts: {
                                                                                                ...(prev.discount.categoryDiscounts || {}),
                                                                                                [catKey]: {
                                                                                                    ...cfg,
                                                                                                    value: Number(e.target.value) || 0,
                                                                                                },
                                                                                            },
                                                                                        },
                                                                                    }))
                                                                                }
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}

                                                    <div className="proposal-grid-2" style={{ marginTop: 12 }}>
                                                        <div className="proposal-field">
                                                            <label>GST Percentage (%)</label>
                                                            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                                                <input
                                                                    type="number"
                                                                    min={0}
                                                                    max={100}
                                                                    step="any"
                                                                    value={quotation.gstPercent}
                                                                    onChange={(e) =>
                                                                        setQuotation((prev) => ({
                                                                            ...prev,
                                                                            gstPercent: Number(e.target.value) || 0,
                                                                        }))
                                                                    }
                                                                />
                                                                {[0, 5, 12, 18].map((rate) => (
                                                                    <button
                                                                        key={rate}
                                                                        type="button"
                                                                        className={`proposal-gst-chip ${
                                                                            quotation.gstPercent === rate ? "is-active" : ""
                                                                        }`}
                                                                        onClick={() =>
                                                                            setQuotation((prev) => ({ ...prev, gstPercent: rate }))
                                                                        }
                                                                    >
                                                                        {rate}%
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                        <div className="proposal-field">
                                                            <label>GST Footer Note</label>
                                                            <input
                                                                type="text"
                                                                value={quotation.gstNote}
                                                                onChange={(e) =>
                                                                    setQuotation((prev) => ({ ...prev, gstNote: e.target.value }))
                                                                }
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Live Financial Breakdown Box matching Reference */}
                                                <div className="proposal-financial-summary-card">
                                                    <div className="pfs-row">
                                                        <span>Total Quote Value</span>
                                                        <strong>{formatIndianRupee(financials.totalQuoteValue)}</strong>
                                                    </div>
                                                    {financials.discountLines.map((dl, idx) => (
                                                        <div key={idx} className="pfs-row muted">
                                                            <span>{dl.label}</span>
                                                            <strong>{formatIndianRupee(dl.amount)}</strong>
                                                        </div>
                                                    ))}
                                                    <div className="pfs-divider" />
                                                    <div className="pfs-row bold">
                                                        <span>Final Quote Value</span>
                                                        <strong>{formatIndianRupee(financials.finalQuoteValue)}</strong>
                                                    </div>
                                                    <div className="pfs-row muted">
                                                        <span>GST @ {financials.gstPercent}%</span>
                                                        <strong>{formatIndianRupee(financials.gstAmount)}</strong>
                                                    </div>
                                                    <div className="pfs-grand-box">
                                                        <span>Grand Total (incl. GST)</span>
                                                        <strong>{formatIndianRupee(financials.grandTotal)}</strong>
                                                    </div>
                                                </div>
                                            </div>
                                        </section>
                                    </div>
                                )}

                                {/* ============== TAB 3: SECTIONS 6-7 ============== */}
                                {isSectionVisible("payment") && (
                                    <div className="proposal-editor-sections-stack">
                                        {/* SECTION 6: Payment Schedule */}
                                        <section className="proposal-section-card">
                                            <div className="proposal-section-header">
                                                <div className="proposal-section-title-wrap">
                                                    <span className="proposal-section-num">6</span>
                                                    <div>
                                                        <h3>Payment Schedule</h3>
                                                        <p>Stages must total 100%; rupee amounts reconcile automatically to Grand Total</p>
                                                    </div>
                                                </div>
                                                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                                                    <span
                                                        className={`proposal-pct-badge ${
                                                            paymentCalc.isValidPercent ? "is-valid" : "is-invalid"
                                                        }`}
                                                    >
                                                        {paymentCalc.isValidPercent ? (
                                                            <>
                                                                <CheckCircle2 size={14} /> 100% Valid
                                                            </>
                                                        ) : (
                                                            <>
                                                                <AlertCircle size={14} /> Total: {paymentCalc.totalPercent}% (needs 100%)
                                                            </>
                                                        )}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="proposal-btn-secondary-outline"
                                                        onClick={addPaymentStage}
                                                    >
                                                        <Plus size={14} />
                                                        <span>Add Stage</span>
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="proposal-presets-row">
                                                <span>Quick presets:</span>
                                                <button type="button" onClick={() => applyPaymentPreset(DEFAULT_PAYMENT_STAGES)}>
                                                    50% / 25% / 25%
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        applyPaymentPreset([
                                                            { stage: "Advance on order confirmation", duePercent: 40 },
                                                            { stage: "On material dispatch", duePercent: 40 },
                                                            { stage: "On final handover", duePercent: 20 },
                                                        ])
                                                    }
                                                >
                                                    40% / 40% / 20%
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        applyPaymentPreset([{ stage: "100% Advance on confirmation", duePercent: 100 }])
                                                    }
                                                >
                                                    100% Advance
                                                </button>
                                            </div>

                                            <div className="proposal-room-table-wrap">
                                                <table className="proposal-room-editor-table">
                                                    <thead>
                                                        <tr>
                                                            <th>Payment Stage</th>
                                                            <th style={{ width: 120, textAlign: "right" }}>Due %</th>
                                                            <th style={{ width: 160, textAlign: "right" }}>Payment Amount (₹)</th>
                                                            <th style={{ width: 60, textAlign: "right" }}>Remove</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {paymentCalc.stages.map((st, sIdx) => (
                                                            <tr key={st.id}>
                                                                <td>
                                                                    <input
                                                                        type="text"
                                                                        className="proposal-table-input"
                                                                        value={st.stage}
                                                                        onChange={(e) =>
                                                                            setQuotation((prev) => {
                                                                                const next = [...prev.paymentSchedule];
                                                                                next[sIdx] = { ...next[sIdx], stage: e.target.value };
                                                                                return { ...prev, paymentSchedule: next };
                                                                            })
                                                                        }
                                                                    />
                                                                </td>
                                                                <td>
                                                                    <input
                                                                        type="number"
                                                                        min={0}
                                                                        max={100}
                                                                        step="any"
                                                                        className="proposal-table-input num"
                                                                        value={st.duePercent}
                                                                        onChange={(e) =>
                                                                            setQuotation((prev) => {
                                                                                const next = [...prev.paymentSchedule];
                                                                                next[sIdx] = {
                                                                                    ...next[sIdx],
                                                                                    duePercent: Number(e.target.value) || 0,
                                                                                };
                                                                                return { ...prev, paymentSchedule: next };
                                                                            })
                                                                        }
                                                                    />
                                                                </td>
                                                                <td className="proposal-room-total-cell">
                                                                    {formatIndianRupee(st.amount)}
                                                                </td>
                                                                <td style={{ textAlign: "right" }}>
                                                                    <button
                                                                        type="button"
                                                                        className="proposal-icon-mini-btn danger"
                                                                        onClick={() =>
                                                                            setQuotation((prev) => ({
                                                                                ...prev,
                                                                                paymentSchedule: prev.paymentSchedule.filter(
                                                                                    (_, i) => i !== sIdx
                                                                                ),
                                                                            }))
                                                                        }
                                                                    >
                                                                        <Trash2 size={14} />
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                    <tfoot>
                                                        <tr className="proposal-room-totals-row">
                                                            <td>Total</td>
                                                            <td style={{ textAlign: "right" }}>{paymentCalc.totalPercent}%</td>
                                                            <td style={{ textAlign: "right" }}>
                                                                {formatIndianRupee(paymentCalc.totalAmount)}
                                                            </td>
                                                            <td />
                                                        </tr>
                                                    </tfoot>
                                                </table>
                                            </div>
                                        </section>

                                        {/* SECTION 7: Bank Details */}
                                        <section className="proposal-section-card">
                                            <div className="proposal-section-header">
                                                <div className="proposal-section-title-wrap">
                                                    <span className="proposal-section-num">7</span>
                                                    <div>
                                                        <h3>Bank Details</h3>
                                                        <p>Reused from Organization settings; displayed alongside Payment Schedule on Page 2</p>
                                                    </div>
                                                </div>
                                                <Landmark size={18} color="#64748B" />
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
                                                                bankDetails: { ...prev.bankDetails, accountName: e.target.value },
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
                                                                bankDetails: { ...prev.bankDetails, bankName: e.target.value },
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
                                                                bankDetails: { ...prev.bankDetails, branch: e.target.value },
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
                                                                bankDetails: { ...prev.bankDetails, accountNumber: e.target.value },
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
                                                                bankDetails: { ...prev.bankDetails, ifsc: e.target.value.toUpperCase() },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>UPI ID</label>
                                                    <input
                                                        type="text"
                                                        placeholder="company@bank"
                                                        value={quotation.bankDetails.upiId}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                bankDetails: { ...prev.bankDetails, upiId: e.target.value },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                            </div>
                                        </section>
                                    </div>
                                )}

                                {/* ============== TAB 4: SECTIONS 8-10 ============== */}
                                {isSectionVisible("terms") && (
                                    <div className="proposal-editor-sections-stack">
                                        {/* SECTION 8: Scope of Work */}
                                        <section className="proposal-section-card">
                                            <div className="proposal-section-header">
                                                <div className="proposal-section-title-wrap">
                                                    <span className="proposal-section-num">8</span>
                                                    <div>
                                                        <h3>Scope of Work</h3>
                                                        <p>Scope notes printed on Page 2 plus internal quotation notes</p>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="proposal-btn-secondary-outline"
                                                    onClick={() =>
                                                        setQuotation((prev) => ({ ...prev, scopeNotes: DEFAULT_SCOPE_NOTES }))
                                                    }
                                                >
                                                    <RotateCcw size={13} />
                                                    <span>Default Scope Note</span>
                                                </button>
                                            </div>
                                            <div className="proposal-field">
                                                <label>Scope Notes (Printed on Quotation PDF)</label>
                                                <textarea
                                                    rows={3}
                                                    value={quotation.scopeNotes}
                                                    onChange={(e) =>
                                                        setQuotation((prev) => ({ ...prev, scopeNotes: e.target.value }))
                                                    }
                                                />
                                            </div>
                                            <div className="proposal-field" style={{ marginTop: 12 }}>
                                                <label>Internal Notes (Private — not printed on client PDF)</label>
                                                <textarea
                                                    rows={2}
                                                    placeholder="Internal estimator notes or reminder log..."
                                                    value={internalNotes}
                                                    onChange={(e) => setInternalNotes(e.target.value)}
                                                />
                                            </div>
                                        </section>

                                        {/* SECTION 9: Terms and Conditions */}
                                        <section className="proposal-section-card">
                                            <div className="proposal-section-header">
                                                <div className="proposal-section-title-wrap">
                                                    <span className="proposal-section-num">9</span>
                                                    <div>
                                                        <h3>Terms & Conditions</h3>
                                                        <p>Add, edit, delete, or reorder numbered quotation terms</p>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="proposal-btn-secondary-outline"
                                                    onClick={() =>
                                                        setQuotation((prev) => ({
                                                            ...prev,
                                                            termsAndConditions: [...DEFAULT_TERMS_AND_CONDITIONS],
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
                                                        <input
                                                            type="text"
                                                            value={term}
                                                            onChange={(e) =>
                                                                setQuotation((prev) => {
                                                                    const copy = [...prev.termsAndConditions];
                                                                    copy[idx] = e.target.value;
                                                                    return { ...prev, termsAndConditions: copy };
                                                                })
                                                            }
                                                        />
                                                        <div className="proposal-term-actions">
                                                            <button
                                                                type="button"
                                                                className="proposal-icon-mini-btn"
                                                                disabled={idx === 0}
                                                                title="Move up"
                                                                onClick={() => moveTerm(idx, -1)}
                                                            >
                                                                <ArrowUp size={13} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="proposal-icon-mini-btn"
                                                                disabled={idx === quotation.termsAndConditions.length - 1}
                                                                title="Move down"
                                                                onClick={() => moveTerm(idx, 1)}
                                                            >
                                                                <ArrowDown size={13} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="proposal-icon-mini-btn danger"
                                                                title="Remove term"
                                                                onClick={() =>
                                                                    setQuotation((prev) => ({
                                                                        ...prev,
                                                                        termsAndConditions: prev.termsAndConditions.filter(
                                                                            (_, i) => i !== idx
                                                                        ),
                                                                    }))
                                                                }
                                                            >
                                                                <Trash2 size={13} />
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                                                <input
                                                    type="text"
                                                    className="proposal-add-term-input"
                                                    placeholder="Add a new term or condition..."
                                                    value={newTermText}
                                                    onChange={(e) => setNewTermText(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter") {
                                                            e.preventDefault();
                                                            addTerm();
                                                        }
                                                    }}
                                                />
                                                <button type="button" className="proposal-btn-secondary-outline" onClick={addTerm}>
                                                    <Plus size={14} />
                                                    <span>Add Term</span>
                                                </button>
                                            </div>
                                        </section>

                                        {/* SECTION 10: Signature Details & Save Defaults */}
                                        <section className="proposal-section-card">
                                            <div className="proposal-section-header">
                                                <div className="proposal-section-title-wrap">
                                                    <span className="proposal-section-num">10</span>
                                                    <div>
                                                        <h3>Signature Details & Defaults</h3>
                                                        <p>Configure authorized signatory and client acceptance block</p>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="proposal-btn-secondary-outline"
                                                    disabled={savingDefaults}
                                                    onClick={() => void handleSaveDefaults()}
                                                >
                                                    {savingDefaults ? <Loader2 size={14} className="spin" /> : <Save size={14} />}
                                                    <span>Save as Company Defaults</span>
                                                </button>
                                            </div>

                                            <div className="proposal-grid-2">
                                                <div className="proposal-field">
                                                    <label>Company Signatory Label</label>
                                                    <input
                                                        type="text"
                                                        value={quotation.signature.companySignatoryLabel}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                signature: {
                                                                    ...prev.signature,
                                                                    companySignatoryLabel: e.target.value,
                                                                },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>Signatory Name (Optional)</label>
                                                    <input
                                                        type="text"
                                                        placeholder="e.g. Director / Principal Architect"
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
                                                    <label>Client Acceptance Heading</label>
                                                    <input
                                                        type="text"
                                                        value={quotation.signature.clientAcceptedLabel}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({
                                                                ...prev,
                                                                signature: {
                                                                    ...prev.signature,
                                                                    clientAcceptedLabel: e.target.value,
                                                                },
                                                            }))
                                                        }
                                                    />
                                                </div>
                                                <div className="proposal-field">
                                                    <label>Footer Closing Note</label>
                                                    <input
                                                        type="text"
                                                        value={quotation.footerNote}
                                                        onChange={(e) =>
                                                            setQuotation((prev) => ({ ...prev, footerNote: e.target.value }))
                                                        }
                                                    />
                                                </div>
                                            </div>
                                            {quotation.signature.companySignatureUrl && (
                                                <div className="proposal-sig-preview-chip">
                                                    <ShieldCheck size={14} color="#16A34A" />
                                                    <span>Company branding signature will be included automatically.</span>
                                                </div>
                                            )}
                                        </section>
                                    </div>
                                )}
                            </form>
                        )}

                        {/* Live Footer Summary + Actions */}
                        <div className="proposal-editor-sticky-footer">
                            <div className="proposal-editor-live-totals">
                                <div>
                                    <span>Subtotal</span>
                                    <strong>{formatIndianRupee(financials.totalQuoteValue)}</strong>
                                </div>
                                {financials.totalDiscount > 0 && (
                                    <div>
                                        <span>Discount</span>
                                        <strong>-{formatIndianRupee(financials.totalDiscount)}</strong>
                                    </div>
                                )}
                                <div>
                                    <span>GST ({financials.gstPercent}%)</span>
                                    <strong>{formatIndianRupee(financials.gstAmount)}</strong>
                                </div>
                                <div className="grand">
                                    <span>Grand Total</span>
                                    <strong>{formatIndianRupee(financials.grandTotal)}</strong>
                                </div>
                            </div>

                            <div className="proposal-footer-right-group" style={{ height: "auto", flexWrap: "wrap", gap: 10 }}>
                                {mode === "create" && !initialBoqId && !initialTemplate && (
                                    <button type="button" className="proposal-btn-back" onClick={() => setStep("select")}>
                                        Back
                                    </button>
                                )}
                                <button type="button" className="proposal-btn-cancel" onClick={onClose}>
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    className="proposal-btn-secondary-outline"
                                    disabled={initializing}
                                    onClick={() => onPreviewPdf(buildFinalQuotationPayload())}
                                >
                                    <Eye size={15} />
                                    <span>Preview PDF</span>
                                </button>
                                <button
                                    type="submit"
                                    form="proposal-create-form"
                                    className="proposal-btn-create"
                                    disabled={isSubmitting || initializing}
                                >
                                    {isSubmitting
                                        ? mode === "edit"
                                            ? "Saving..."
                                            : "Creating..."
                                        : mode === "edit"
                                        ? "Save Changes"
                                        : "Create Proposal"}
                                </button>
                            </div>
                        </div>
                    </>
                )}

                {step === "success" && createdProposal && (
                    <>
                        <div className="proposal-modal-header">
                            <div className="proposal-modal-title-group">
                                <h2 className="proposal-modal-title">Proposal Created</h2>
                                <p className="proposal-modal-subtitle">Your proposal is saved and ready</p>
                            </div>
                            <button type="button" className="proposal-modal-close-btn" onClick={onClose} aria-label="Close modal">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="proposal-modal-inner-card proposal-success-card">
                            <div className="proposal-success-icon-badge">
                                <img src="/assets/proposal-success-checkmark.svg" alt="Success" width={32} height={32} />
                            </div>
                            <h3 className="proposal-success-title">
                                {createdProposal.quotationNumber || createdProposal.proposalCode}
                            </h3>
                            <p className="proposal-success-subtitle">
                                {createdProposal.proposalTitle || createdProposal.projectName} for {createdProposal.clientName} —{" "}
                                {formatIndianRupee(createdProposal.proposedValue)}
                            </p>
                            <div className="proposal-success-detail-box">
                                You can preview the exact reference-formatted PDF, download it, or close to return to Proposals.
                            </div>
                        </div>

                        <div className="proposal-modal-footer" style={{ marginTop: 12, justifyContent: "flex-end", gap: 12 }}>
                            <button
                                type="button"
                                className="proposal-btn-secondary-outline"
                                onClick={() => onPreviewPdf(buildFinalQuotationPayload(), createdProposal)}
                            >
                                <Eye size={15} />
                                <span>Preview PDF</span>
                            </button>
                            <button type="button" className="proposal-btn-create" onClick={onClose}>
                                Done
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
