"use client";

import { InlineLoader } from "@/components/Preloader";
import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import {
    ArrowLeft,
    ChevronRight,
    Search,
    FileSpreadsheet,
    FileText,
    Plus,
    MoreHorizontal,
    Edit2,
    Copy,
    Trash2,
    X,
    AlertCircle,
    Download,
    Eye,
    History,
    MoreVertical,
    GitBranch,
    Save,
} from "lucide-react";
import ActionMenu from "@/components/ui/ActionMenu";
import {
    type BoqListItem,
    formatFullIndianCurrency,
} from "@/lib/domain/boq-data";
import { apiDownloadBlob, apiRequest, getApiErrorMessage } from "@/lib/api/client";
import { createBoqRevision, uploadBoqImport } from "@/lib/api/boqs";
import BoqRoomCategoryView from "@/components/boqs/BoqRoomCategoryView";
import BoqGenerateProposalModal from "@/components/boqs/BoqGenerateProposalModal";
import BoqVersionHistoryModal from "@/components/boqs/BoqVersionHistoryModal";
import BoqPreviewModal from "@/components/boqs/BoqPreviewModal";
import { dimensionsFromDescription, formatDimensions } from "@/lib/boq/roomDimensions";
import AddRoomDrawer, { type NewRoom } from "@/components/boqs/AddRoomDrawer";
import BoqTemplatesDrawer from "@/components/boqs/BoqTemplatesDrawer";
import { toast } from "@/components/ui/Toast";

/** Hidden until saving a version is reliable. Set to true to bring the Generate BOQ button back. */
const SHOW_GENERATE_BOQ: boolean = false;

interface BoqDetailViewProps {
    activeBoq: BoqListItem;
    onBack: () => void;
    onMutated?: () => void;
}

// Helper to extract display presentation for each room in the table
function getRoomPresentation(room: any) {
    const categories = room.categories || [];
    const categoryCount = categories.length > 0 ? categories.length : 1;
    const allItems = categories.flatMap((c: any) => c.items || []);
    const itemCount = allItems.length;

    const roomAmount = allItems.reduce((acc: number, item: any) => {
        const amt = Number(item.amount);
        if (!isNaN(amt) && amt > 0) return acc + amt;
        const q = Number(item.quantity) || 0;
        const r = Number(item.rate) || 0;
        const w = Number(item.wastePercent ?? item.waste_percent ?? 0);
        const t = Number(item.taxPercent ?? item.tax_percent ?? 18);
        return acc + Math.round(q * r * (1 + w / 100) * (1 + t / 100));
    }, 0);

    const firstItem = allItems[0];
    const spec = firstItem?.description || (itemCount > 0 ? "Standard Spec" : "-");
    const unit = firstItem?.unit || (itemCount > 0 ? "No" : "-");

    // Rooms without items show their own description, such as the dimensions
    let displayDesc = room.description || "-";
    let fullTooltip = room.description || "";
    if (allItems.length > 0) {
        const itemNames = allItems.map((i: any) => i.name).filter(Boolean);
        displayDesc = itemNames.slice(0, 2).join(", ");
        if (itemNames.length > 2) displayDesc += ` +${itemNames.length - 2} more`;
        fullTooltip = itemNames.join(", ");
    }

    return {
        categoryCount,
        itemCount,
        roomAmount,
        spec,
        unit,
        displayDesc,
        fullTooltip,
    };
}

export default function BoqDetailView({ activeBoq, onBack, onMutated }: BoqDetailViewProps) {
    const [loading, setLoading] = useState(true);
    const [rooms, setRooms] = useState<any[]>([]);
    const [boqData, setBoqData] = useState<any>(null);
    const [actionError, setActionError] = useState("");
    const [searchQuery, setSearchQuery] = useState("");

    // The breadcrumb takes the place of the page title in the header
    const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null);
    useEffect(() => { setHeaderSlot(document.getElementById("boq-header-breadcrumb")); }, []);

    // Navigation & Drilldown
    const [moreOpen, setMoreOpen] = useState(false);
    const moreRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!moreOpen) return;
        const close = (event: MouseEvent) => {
            if (!moreRef.current?.contains(event.target as Node)) setMoreOpen(false);
        };
        document.addEventListener("mousedown", close);
        return () => document.removeEventListener("mousedown", close);
    }, [moreOpen]);
    const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

    // Modals
    const [showProposalModal, setShowProposalModal] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [showTemplateModal, setShowTemplateModal] = useState(false);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [projectDimensions, setProjectDimensions] = useState<Record<string, string>>({});
    const [addingRoom, setAddingRoom] = useState(false);
    const [generatingBoq, setGeneratingBoq] = useState(false);
    const generatingRef = useRef(false);
    const [selectedRoomForItems, setSelectedRoomForItems] = useState<any | null>(null);
    const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
    const [rowMenuPosition, setRowMenuPosition] = useState({
        top: 0,
        left: 0,
        maxHeight: 0,
        placement: "bottom" as "top" | "bottom",
    });
    const rowMenuTriggerRef = useRef<HTMLButtonElement>(null);
    const rowMenuRef = useRef<HTMLDivElement>(null);
    const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
    const [editRoomName, setEditRoomName] = useState("");

    // Add item form state inside Manage Items Modal
    const [itemName, setItemName] = useState("");
    const [itemSpec, setItemSpec] = useState("");
    const [itemUnit, setItemUnit] = useState("No");
    const [itemQty, setItemQty] = useState("1");
    const [itemRate, setItemRate] = useState("1000");

    // Excel import state
    const [importingExcel, setImportingExcel] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Templates state for Use Template drawer
    const [templatesList, setTemplatesList] = useState<any[]>([]);

    useEffect(() => {
        const fetchTemplates = async () => {
            try {
                const data = await apiRequest<{ items?: any[] }>("/api/v1/boq-templates?includeSnapshot=true");
                if (data?.items) {
                    setTemplatesList(data.items);
                }
            } catch {
                // Ignore background fetch failure
            }
        };
        void fetchTemplates();
    }, []);

    // Read room param from URL if present
    useEffect(() => {
        if (typeof window !== "undefined") {
            const sp = new URLSearchParams(window.location.search);
            const rId = sp.get("roomId");
            if (rId) {
                setSelectedRoomId(rId);
            }
        }
    }, []);

    // Dynamically position the room action menu within the viewport.
    useEffect(() => {
        if (!openRowMenuId) return;

        const updatePosition = () => {
            const trigger = rowMenuTriggerRef.current;
            if (!trigger) return;

            const rect = trigger.getBoundingClientRect();
            const menu = rowMenuRef.current;
            const viewportWidth = window.innerWidth;
            const viewportHeight = window.innerHeight;
            const viewportMargin = 12;
            const menuGap = 6;
            const menuWidth = menu ? Math.round(menu.getBoundingClientRect().width) : 166;
            const naturalMenuHeight = menu ? Math.ceil(menu.scrollHeight) : 232;

            let left = rect.right - menuWidth;
            left = Math.max(viewportMargin, Math.min(left, viewportWidth - menuWidth - viewportMargin));

            const availableBelow = viewportHeight - rect.bottom - menuGap - viewportMargin;
            const availableAbove = rect.top - menuGap - viewportMargin;
            let top = rect.bottom + menuGap;
            let placement: "top" | "bottom" = "bottom";
            let maxHeight = naturalMenuHeight;

            if (availableBelow >= naturalMenuHeight) {
                top = rect.bottom + menuGap;
                maxHeight = naturalMenuHeight;
            } else if (availableAbove >= naturalMenuHeight) {
                top = rect.top - naturalMenuHeight - menuGap;
                placement = "top";
            } else if (availableAbove >= availableBelow) {
                maxHeight = Math.max(80, Math.floor(availableAbove));
                top = rect.top - maxHeight - menuGap;
                placement = "top";
            } else {
                maxHeight = Math.max(80, Math.floor(availableBelow));
                top = rect.bottom + menuGap;
            }

            top = Math.max(viewportMargin, Math.min(top, viewportHeight - maxHeight - viewportMargin));
            setRowMenuPosition({ top, left, maxHeight, placement });
        };

        updatePosition();

        const handleOutsideClick = (event: MouseEvent) => {
            const target = event.target as Node;
            if (
                !rowMenuRef.current?.contains(target) &&
                !rowMenuTriggerRef.current?.contains(target)
            ) {
                setOpenRowMenuId(null);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpenRowMenuId(null);
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleKeyDown);
        window.addEventListener("resize", updatePosition);
        window.addEventListener("scroll", updatePosition, true);
        const resizeObserver = typeof ResizeObserver !== "undefined" && rowMenuRef.current
            ? new ResizeObserver(updatePosition)
            : null;
        resizeObserver?.observe(rowMenuRef.current as Element);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("resize", updatePosition);
            window.removeEventListener("scroll", updatePosition, true);
            resizeObserver?.disconnect();
        };
    }, [openRowMenuId]);

    const loadDetail = async () => {
        setLoading(true);
        setActionError("");
        try {
            const boq = await apiRequest<any>(`/api/v1/boqs/${activeBoq.id}`);
            setBoqData(boq);
            const loadedRooms = boq?.rooms && Array.isArray(boq.rooms) ? boq.rooms : [];
            const uniqueRooms = Array.from(new Map(loadedRooms.map((r: any) => [r.id, r])).values());
            setRooms(uniqueRooms);
            if (selectedRoomForItems) {
                const refreshed = uniqueRooms.find((r: any) => r.id === selectedRoomForItems.id);
                if (refreshed) setSelectedRoomForItems(refreshed);
            }
        } catch (err) {
            setActionError(getApiErrorMessage(err) || "Failed to load BOQ details");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadDetail();
    }, [activeBoq.id]);

    // Figma #97: a BOQ copies its project's rooms by name but not their dimensions, so those are read from the project
    const projectId = boqData?.projectId || activeBoq.projectId;
    useEffect(() => {
        setProjectDimensions({});
        if (!projectId) return;
        let cancelled = false;
        apiRequest<{ items?: any[] }>(`/api/v1/projects/${projectId}/rooms`)
            .then((res) => {
                if (cancelled) return;
                setProjectDimensions(Object.fromEntries((res?.items || []).map((r) => [String(r.name).trim(), formatDimensions(r.length, r.width, r.height, r.unit)])));
            })
            .catch(() => undefined); // The BOQ still works without them; the column shows "-"
        return () => { cancelled = true; };
    }, [projectId]);

    // Dimensions typed in this BOQ's Add Room form come first
    const dimensionsOf = (room: any): string =>
        dimensionsFromDescription(room.description) || projectDimensions[String(room.name).trim()] || "";

    const handleDuplicateRoom = async (roomId: string) => {
        try {
            await apiRequest(`/api/v1/boqs/${activeBoq.id}/rooms/${roomId}/duplicate`, {
                method: "POST",
            });
            toast.success("Room duplicated successfully");
            void loadDetail();
        } catch (err) {
            toast.error(getApiErrorMessage(err) || "Failed to duplicate room");
        }
    };

    const handleDuplicate = async () => {
        try {
            await apiRequest(`/api/v1/boqs/${activeBoq.id}/duplicate`, {
                method: "POST",
            });
            onBack();
        } catch (err) {
            toast.error(getApiErrorMessage(err) || "Failed to duplicate");
        }
    };

    const handleStatusChange = async (status: string) => {
        try {
            await apiRequest(`/api/v1/boqs/${activeBoq.id}/status`, {
                method: "POST",
                body: JSON.stringify({ status }),
            });
            toast.success(`BOQ status updated to ${status.replace(/_/g, " ").toUpperCase()}`);
            void loadDetail();
        } catch (err) {
            toast.error(getApiErrorMessage(err) || "Failed to change status");
        }
    };

    const handleAddRoom = async (input: NewRoom): Promise<string | null> => {
        let room: { id?: string };
        try {
            room = await apiRequest<{ id?: string }>(`/api/v1/boqs/${activeBoq.id}/rooms`, {
                method: "POST",
                body: JSON.stringify({ name: input.name, ...(input.description ? { description: input.description } : {}) }),
            });
        } catch (err) {
            return getApiErrorMessage(err) || "Failed to add room";
        }
        // The room is saved from here on, so a category failure must not invite a second Add
        try {
            if (input.category) {
                await apiRequest(`/api/v1/boqs/${activeBoq.id}/rooms/${room.id}/categories/bulk`, {
                    method: "POST",
                    body: JSON.stringify({ names: [input.category] }),
                });
            }
            toast.success(`Room "${input.name}" added successfully`);
        } catch {
            toast.error(`Room "${input.name}" was added, but its category was not. Open the room to add it.`);
        }
        setAddingRoom(false);
        void loadDetail();
        return null;
    };

    // Figma #92, #194: saves the BOQ as its next version; the one on screen stays open and unchanged
    const handleGenerateBoq = async () => {
        // A ref, because two fast clicks can both run before the button is disabled
        if (generatingRef.current) return;
        generatingRef.current = true;
        setGeneratingBoq(true);
        try {
            const saved = await createBoqRevision(activeBoq.id);
            toast.success(`BOQ generated. Version ${saved.version} saved.`);
        } catch (err) {
            toast.error(getApiErrorMessage(err) || "BOQ could not be generated.");
        } finally {
            generatingRef.current = false;
            setGeneratingBoq(false);
        }
    };

    const handleEditRoom = async (roomId: string) => {
        if (!editRoomName.trim()) return;
        try {
            await apiRequest(`/api/v1/boqs/${activeBoq.id}/rooms/${roomId}`, {
                method: "PATCH",
                body: JSON.stringify({ name: editRoomName.trim() }),
            });
            setEditingRoomId(null);
            setEditRoomName("");
            toast.success("Room updated successfully");
            void loadDetail();
        } catch (err) {
            toast.error(getApiErrorMessage(err) || "Failed to edit room");
        }
    };

    const handleDeleteRoom = async (roomId: string) => {
        if (!confirm("Are you sure you want to delete this room?")) return;
        try {
            await apiRequest(`/api/v1/boqs/${activeBoq.id}/rooms/${roomId}`, {
                method: "DELETE",
            });
            if (selectedRoomForItems?.id === roomId) setSelectedRoomForItems(null);
            toast.success("Room deleted successfully");
            void loadDetail();
        } catch (err) {
            toast.error(getApiErrorMessage(err) || "Failed to delete room");
        }
    };

    const handleAddItem = async (roomId: string) => {
        if (!itemName.trim() || Number(itemQty) <= 0 || Number(itemRate) < 0) return;
        try {
            const currentRoom = rooms.find((r) => r.id === roomId);
            let categoryId = currentRoom?.categories?.[0]?.id;

            if (!categoryId) {
                const catData = await apiRequest<{ id?: string }>(`/api/v1/boqs/${activeBoq.id}/rooms/${roomId}/categories`, {
                    method: "POST",
                    body: JSON.stringify({ name: "General" }),
                });
                categoryId = catData?.id;
            }

            await apiRequest(`/api/v1/boqs/${activeBoq.id}/categories/${categoryId}/items`, {
                method: "POST",
                body: JSON.stringify({
                    name: itemName.trim(),
                    description: itemSpec.trim() || undefined,
                    unit: itemUnit,
                    quantity: Number(itemQty),
                    rate: Number(itemRate),
                }),
            });

            setItemName("");
            setItemSpec("");
            setItemQty("1");
            setItemRate("1000");
            void loadDetail();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to add item");
        }
    };

    const handleDeleteItem = async (itemId: string) => {
        try {
            await apiRequest(`/api/v1/boqs/${activeBoq.id}/items/${itemId}`, {
                method: "DELETE",
            });
            void loadDetail();
        } catch (err) {
            toast.error(getApiErrorMessage(err) || "Failed to delete item");
        }
    };

    // Load sample design data (8 rooms) matching reference design perfectly
    const handleLoadSampleDesignData = async () => {
        setImportingExcel(true);
        setActionError("");
        try {
            const sampleData = [
                { room: "Master Bedroom", spec: "Custom, 6×6.5ft", unit: "No", qty: 8, rate: 23125, name: "King Size Platform Bed with Upholstered Headboard Walnut Veneer" },
                { room: "Bedroom 02", spec: "Custom, 18×24in", unit: "Set", qty: 15, rate: 2800, name: "Bedside Tables - Pair, with Soft-Close Drawers" },
                { room: "Bedroom 03", spec: "Custom, 18×24in", unit: "Set", qty: 20, rate: 2100, name: "Bedside Tables - Pair, with Soft-Close Drawers" },
                { room: "Living Room", spec: "MDF + PU Lacquer", unit: "RFt", qty: 10, rate: 12500, name: "Sliding Wardrobe 3-Panel Mirror Finish, 10ft Width" },
                { room: "Dinning Room", spec: "18mm thick, honed", unit: "Sqft", qty: 320, rate: 480, name: "Italian Marble 600×600mm -Bianco Carrara" },
                { room: "Kitchen", spec: "Double layer GRP", unit: "No", qty: 24, rate: 3300, name: "False Ceiling - Gypsum Board with Cove Lighting" },
                { room: "Study Room", spec: "Double layer GRP", unit: "No", qty: 24, rate: 3300, name: "False Ceiling - Gypsum Board with Cove Lighting" },
                { room: "Guest Bedroom", spec: "Double layer GRP", unit: "No", qty: 24, rate: 3300, name: "False Ceiling - Gypsum Board with Cove Lighting" },
            ];

            for (const sample of sampleData) {
                let targetRoom = rooms.find((r) => r.name.toLowerCase() === sample.room.toLowerCase());
                if (!targetRoom) {
                    try {
                        targetRoom = await apiRequest<any>(`/api/v1/boqs/${activeBoq.id}/rooms`, {
                            method: "POST",
                            body: JSON.stringify({ name: sample.room }),
                        });
                    } catch { }
                }

                if (targetRoom) {
                    const cData = await apiRequest<{ id?: string }>(`/api/v1/boqs/${activeBoq.id}/rooms/${targetRoom.id}/categories`, {
                        method: "POST",
                        body: JSON.stringify({ name: "Primary Fitout" }),
                    });
                    const catId = cData?.id;

                    if (catId) {
                        await apiRequest(`/api/v1/boqs/${activeBoq.id}/categories/${catId}/items`, {
                            method: "POST",
                            body: JSON.stringify({
                                name: sample.name,
                                description: sample.spec,
                                unit: sample.unit,
                                quantity: sample.qty,
                                rate: sample.rate,
                            }),
                        });
                    }
                }
            }

            toast.success("Successfully loaded 8-room reference interior package!");
            setShowImportModal(false);
            setShowTemplateModal(false);
            void loadDetail();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Failed to load sample data");
        } finally {
            setImportingExcel(false);
        }
    };

    // Apply template data to active BOQ
    const handleApplyTemplate = async (templateId: string) => {
        setImportingExcel(true);
        setActionError("");
        try {
            let template = templatesList.find((t) => t.id === templateId);
            if (!template?.rooms || template.rooms.length === 0) {
                try {
                    template = await apiRequest<any>(`/api/v1/boq-templates/${templateId}`);
                } catch { }
            }

            const sourceRooms = template?.rooms || template?.snapshot?.rooms || [];

            if (Array.isArray(sourceRooms) && sourceRooms.length > 0) {
                for (const sRoom of sourceRooms) {
                    let targetRoom = rooms.find((r) => r.name.toLowerCase() === (sRoom.name || "").toLowerCase());
                    if (!targetRoom) {
                        try {
                            targetRoom = await apiRequest<any>(`/api/v1/boqs/${activeBoq.id}/rooms`, {
                                method: "POST",
                                body: JSON.stringify({ name: sRoom.name, description: sRoom.description }),
                            });
                        } catch { }
                    }

                    if (targetRoom && Array.isArray(sRoom.categories)) {
                        for (const sCat of sRoom.categories) {
                            try {
                                const cData = await apiRequest<{ id?: string }>(`/api/v1/boqs/${activeBoq.id}/rooms/${targetRoom.id}/categories`, {
                                    method: "POST",
                                    body: JSON.stringify({ name: sCat.name || "General", description: sCat.description }),
                                });
                                const catId = cData?.id;
                                if (catId && Array.isArray(sCat.items)) {
                                    for (const sItem of sCat.items) {
                                        await apiRequest(`/api/v1/boqs/${activeBoq.id}/categories/${catId}/items`, {
                                            method: "POST",
                                            body: JSON.stringify({
                                                name: sItem.name,
                                                description: sItem.description,
                                                unit: sItem.unit || "Nos",
                                                quantity: sItem.quantity || 1,
                                                rate: sItem.rate || 0,
                                            }),
                                        });
                                    }
                                }
                            } catch { }
                        }
                    }
                }
            } else {
                await handleLoadSampleDesignData();
                return;
            }

            toast.success(`Successfully applied ${template?.name || "template"} to BOQ!`);
            setShowTemplateModal(false);
            void loadDetail();
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Failed to apply template");
        } finally {
            setImportingExcel(false);
        }
    };

    // Handle Excel file upload (server-side multipart parsing)
    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setImportingExcel(true);
        setActionError("");

        try {
            const uploaded = await uploadBoqImport(file, activeBoq.projectId || undefined, {
                boqId: activeBoq.id,
            });
            const count = Number(uploaded.importedCount ?? uploaded.row_count ?? 0);
            toast.success(`Successfully imported ${count} items from ${file.name}`);
            setShowImportModal(false);
            await loadDetail();
            onMutated?.();
            if (typeof window !== "undefined") {
                window.dispatchEvent(new Event("boqs:invalidate"));
            }
        } catch (err) {
            toast.error(getApiErrorMessage(err));
        } finally {
            setImportingExcel(false);
        }
    };

    // Item aggregations with stable deduplication
    const allUniqueItems = useMemo(() => {
        const itemsMap = new Map<string, any>();
        for (const room of rooms) {
            for (const cat of (room.categories || [])) {
                for (const it of (cat.items || [])) {
                    if (it.id && !itemsMap.has(it.id)) {
                        itemsMap.set(it.id, it);
                    }
                }
            }
        }
        return Array.from(itemsMap.values());
    }, [rooms]);

    const totalItemCount = allUniqueItems.length;

    // Financial calculations matching design (18% markup and 18% GST)
    const computedItemsSubtotal = allUniqueItems.reduce((s: number, i: any) => {
        const amt = Number(i.amount);
        if (!isNaN(amt) && amt > 0) return s + amt;
        const q = Number(i.quantity) || 0;
        const r = Number(i.rate) || 0;
        return s + (q * r);
    }, 0);

    const computedSubtotal = computedItemsSubtotal > 0 ? computedItemsSubtotal : (boqData?.subtotal ?? activeBoq.estimatedValue ?? 0);
    const effectiveMarkupPercent = boqData?.markupPercent > 0 ? boqData.markupPercent : 18;
    const effectiveTaxPercent = boqData?.taxPercent > 0 ? boqData.taxPercent : 18;
    const computedMarkup = Math.round(computedSubtotal * (effectiveMarkupPercent / 100));
    const computedTax = Math.round((computedSubtotal + computedMarkup) * (effectiveTaxPercent / 100) * 100) / 100;
    const computedGrandTotal = computedSubtotal + computedMarkup + computedTax;

    const currentStatus = boqData?.status
        ? boqData.status.toUpperCase().replace(/_/g, " ")
        : activeBoq.status;

    // Filtered rooms
    const filteredRooms = useMemo(() => {
        if (!searchQuery.trim()) return rooms;
        const q = searchQuery.toLowerCase();
        return rooms.filter((r: any) => {
            const roomMatch = r.name.toLowerCase().includes(q);
            const itemMatch = (r.categories || []).some((c: any) =>
                (c.items || []).some((i: any) =>
                    i.name.toLowerCase().includes(q) ||
                    (i.description && i.description.toLowerCase().includes(q)) ||
                    (i.unit && i.unit.toLowerCase().includes(q))
                )
            );
            return roomMatch || itemMatch;
        });
    }, [rooms, searchQuery]);

    // Drill down into room categories view
    const selectedRoom = rooms.find((r: any) => r.id === selectedRoomId);
    if (selectedRoom) {
        return (
            <BoqRoomCategoryView
                key={selectedRoom.id}
                activeBoq={activeBoq}
                room={selectedRoom}
                rooms={rooms}
                onSelectRoom={setSelectedRoomId}
                onBackToBoq={() => setSelectedRoomId(null)}
                onBackToList={onBack}
                onRefreshBoq={loadDetail}
                headerSlot={headerSlot}
            />
        );
    }

    return (
        <section className="boq-detail-shell-redesign">
            {/* Breadcrumb (Frame 240), shown in the page header */}
            {headerSlot && createPortal(
            <nav className="boq-detail-breadcrumb-redesign" aria-label="Breadcrumb">
                <button
                    type="button"
                    onClick={onBack}
                    className="boq-breadcrumb-parent-link"
                >
                    Bill of Quantities
                </button>
                <div className="boq-breadcrumb-chevron">
                    <ChevronRight size={18} />
                </div>
                <span className="boq-breadcrumb-current-id">{activeBoq.boqNumber}</span>
            </nav>,
            headerSlot)}

            {/* Header Row: Identity (Left) & Actions (Right) (Frame 2147225066) */}
            <div className="boq-detail-identity-row-redesign">
                <div className="boq-detail-identity-left">
                    <button
                        type="button"
                        className="boq-detail-back-arrow-btn"
                        onClick={onBack}
                        aria-label="Back to BOQ list"
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <div className="boq-detail-identity-stack">
                        <div className="boq-detail-identity-top-line">
                            <h1 className="boq-detail-heading-boq-id">{activeBoq.boqNumber}</h1>
                            <span
                                className={`boq-detail-status-pill-redesign ${currentStatus.toLowerCase().replace(/\s/g, "-")}`}
                            >
                                {currentStatus}
                            </span>
                        </div>
                        <p className="boq-detail-project-version-sub">
                            {boqData?.projectName || activeBoq.projectName} — {activeBoq.version}
                        </p>
                    </div>
                </div>

                {/* Right Actions: History, Create Revision, Duplicate, Export PDF, Send for Review, Save Draft (Frame 2147225069) */}
                <div className="boq-detail-actions-right">
                    <div className="boq-detail-more" ref={moreRef}>
                        <button
                            type="button"
                            className="boq-detail-btn-action-ghost boq-detail-btn-more"
                            aria-label="More actions"
                            aria-haspopup="menu"
                            aria-expanded={moreOpen}
                            onClick={() => setMoreOpen((open) => !open)}
                        >
                            <MoreVertical size={18} />
                        </button>
                        {moreOpen && (
                            <ActionMenu>
                                <div role="menu" className="boq-action-dropdown-menu boq-detail-more-menu" onClick={() => setMoreOpen(false)}>
                            <button
                                type="button"
                                role="menuitem"
                                className="boq-action-dropdown-item"
                                onClick={() => setShowHistoryModal(true)}
                                title="View revision history and immutable snapshots"
                            >
                                <History size={15} />
                                <span>History ({activeBoq.version || "v1"})</span>
                            </button>
                            <button
                                type="button"
                                role="menuitem"
                                className="boq-action-dropdown-item"
                                onClick={async () => {
                                    try {
                                        const data = await apiRequest<{ version?: string }>(`/api/v1/boqs/${activeBoq.id}/revisions`, {
                                            method: "POST",
                                        });
                                        toast.success(`Revision ${data?.version || "created"} saved!`);
                                        void loadDetail();
                                    } catch (err) {
                                        toast.error(getApiErrorMessage(err) || "Failed to create revision");
                                    }
                                }}
                                title="Create a new minor revision (e.g. v1.1) from this BOQ without mutating current version"
                            >
                                <GitBranch size={15} />
                                <span>Create Revision</span>
                            </button>
                            <button
                                type="button"
                                role="menuitem"
                                className="boq-action-dropdown-item"
                                onClick={handleDuplicate}
                            >
                                <Copy size={15} />
                                <span>Duplicate</span>
                            </button>
                                    <button
                                        type="button"
                                        role="menuitem"
                                        className="boq-action-dropdown-item"
                                        onClick={() => setShowTemplateModal(true)}
                                    >
                                        <FileText size={15} />
                                        <span>Use Template</span>
                                    </button>
                                </div>
                            </ActionMenu>
                        )}
                    </div>
                    <button
                        type="button"
                        className="boq-detail-btn-action-ghost"
                        onClick={() => setShowPreview(true)}
                        disabled={loading || !boqData}
                    >
                        <Eye size={15} />
                        Preview BOQ
                    </button>
                    <button
                        type="button"
                        className="boq-detail-btn-action-ghost"
                        onClick={async () => {
                            try {
                                const blob = await apiDownloadBlob(`/api/v1/boqs/${activeBoq.id}/pdf`);
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement("a");
                                a.href = url;
                                a.download = `${activeBoq.boqNumber || "boq"}.pdf`;
                                document.body.appendChild(a);
                                a.click();
                                a.remove();
                                URL.revokeObjectURL(url);
                            } catch (err) {
                                toast.error(getApiErrorMessage(err));
                            }
                        }}
                    >
                        <Download size={15} />
                        Export PDF
                    </button>
                    <button
                        type="button"
                        className="boq-detail-btn-action-ghost"
                        onClick={() => handleStatusChange("in_review")}
                    >
                        Send for Review
                    </button>
                    <button
                        type="button"
                        className="boq-detail-btn-action-save"
                        onClick={() => handleStatusChange("draft")}
                    >
                        <Save size={15} />
                        Save Draft
                    </button>
                </div>
            </div>

            {/* Feedback Banners */}
            {actionError && (
                <div className="boq-alert-redesign">
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <AlertCircle size={18} />
                        <span>{actionError}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setActionError("")}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}
                    >
                        <X size={16} />
                    </button>
                </div>
            )}


            {/* Main Two-Column Layout (Frame 2147225084) */}
            <div className="boq-detail-two-column-layout">
                {/* Left Column: Rooms & Items (Frame 2147225085) */}
                <div className="boq-detail-left-content">
                    {/* Rooms Toolbar (Frame 2147225066) */}
                    <div className="boq-rooms-toolbar-row">
                        <span className="boq-room-count-title-tag">{rooms.length} Rooms</span>

                        <div className="boq-rooms-controls-right">
                            {/* Search Box (Frame 76) */}
                            <label className="boq-rooms-search-box">
                                <div className="boq-rooms-search-icon-tile">
                                    <Search size={16} />
                                </div>
                                <input
                                    type="text"
                                    className="boq-rooms-search-input"
                                    placeholder="Search…"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    aria-label="Search rooms and items"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery("")}
                                        style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
                                    >
                                        <X size={14} />
                                    </button>
                                )}
                            </label>

                            <button
                                type="button"
                                className="boq-btn-toolbar-import"
                                onClick={() => setShowImportModal(true)}
                            >
                                <FileSpreadsheet size={16} />
                                <span>Import Excel</span>
                            </button>

                            <button
                                type="button"
                                className="boq-btn-toolbar-add-room"
                                onClick={() => setAddingRoom(true)}
                            >
                                <span>Add Room</span>
                                <Plus size={18} />
                            </button>
                        </div>
                    </div>

                    {addingRoom && (
                        <AddRoomDrawer
                            existingNames={rooms.map((r) => r.name)}
                            onClose={() => setAddingRoom(false)}
                            onSubmit={handleAddRoom}
                        />
                    )}

                    {/* Rooms Table Surface (Frame 2147225072) */}
                    <div className="boq-rooms-table-surface">
                        <div className="boq-rooms-table-scrollable" tabIndex={0} role="region" aria-label="Rooms table">
                            <div className="boq-rooms-table-inner">
                                {/* Table Header (Frame 57) */}
                                <div className="boq-rooms-thead-row">
                                    <div className="boq-rooms-th-cell boq-room-col-idx">#</div>
                                    <div className="boq-rooms-th-cell boq-room-col-name">ROOM</div>
                                    <div className="boq-rooms-th-cell boq-room-col-dim">DIMENSIONS</div>
                                    <div className="boq-rooms-th-cell boq-room-col-category">CATEGORY</div>
                                    <div className="boq-rooms-th-cell boq-room-col-spec">SPEC</div>
                                    <div className="boq-rooms-th-cell boq-room-col-unit">UNIT</div>
                                    <div className="boq-rooms-th-cell boq-room-col-items">ITEMS</div>
                                    <div className="boq-rooms-th-cell boq-room-col-amount">AMOUNT (₹)</div>
                                    <div className="boq-rooms-th-cell boq-room-col-desc">DESCRIPTION</div>
                                    <div className="boq-rooms-th-cell boq-room-col-actions"></div>
                                </div>

                                {/* Table Body Rows */}
                                {loading ? (
                                    <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--text-tertiary)" }}>
                                        <InlineLoader label="Loading rooms & items…" />
                                    </div>
                                ) : filteredRooms.length === 0 ? (
                                    <div style={{ textAlign: "center", padding: "48px 20px" }}>
                                        <p style={{ color: "var(--text-primary)", fontWeight: 600, fontSize: "16px", margin: "0 0 6px" }}>
                                            {rooms.length === 0 ? "No rooms in this BOQ yet." : "No rooms match your search query."}
                                        </p>
                                        <p style={{ color: "var(--text-tertiary)", fontSize: "14px", margin: "0 0 16px" }}>
                                            {rooms.length === 0
                                                ? "Click 'Add Room' or 'Import Excel' to start populating rooms and quantities."
                                                : "Try searching with a different room name or line item."}
                                        </p>
                                        {rooms.length === 0 ? (
                                            <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
                                                <button
                                                    type="button"
                                                    className="boq-btn-toolbar-add-room"
                                                    onClick={() => setAddingRoom(true)}
                                                >
                                                    Add Room +
                                                </button>
                                                <button
                                                    type="button"
                                                    className="boq-btn-toolbar-import"
                                                    onClick={() => handleLoadSampleDesignData()}
                                                >
                                                    Load 8-Room Interior Package
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                className="boq-btn-toolbar-import"
                                                onClick={() => setSearchQuery("")}
                                            >
                                                Clear Search
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    filteredRooms.map((room, idx) => {
                                        const pres = getRoomPresentation(room);
                                        const dimensions = dimensionsOf(room);

                                        return (
                                            <div
                                                key={room.id}
                                                className="boq-rooms-tr-row"
                                                onClick={() => setSelectedRoomId(room.id)}
                                            >
                                                <div className="boq-rooms-td-cell boq-room-col-idx">
                                                    {idx + 1}
                                                </div>
                                                <div className="boq-rooms-td-cell boq-room-col-name room-name">
                                                    {room.name}
                                                </div>
                                                <div className="boq-rooms-td-cell boq-room-col-dim" title={dimensions ? `Length × width × height: ${dimensions}` : undefined}>{dimensions || "-"}</div>
                                                <div className="boq-rooms-td-cell boq-room-col-category category-count">
                                                    {pres.categoryCount}
                                                </div>
                                                <div className="boq-rooms-td-cell boq-room-col-spec">
                                                    {pres.spec}
                                                </div>
                                                <div className="boq-rooms-td-cell boq-room-col-unit">
                                                    {pres.unit}
                                                </div>
                                                <div className="boq-rooms-td-cell boq-room-col-items items-count">
                                                    {pres.itemCount > 0 ? pres.itemCount : "-"}
                                                </div>
                                                <div className="boq-rooms-td-cell boq-room-col-amount amount">
                                                    {pres.roomAmount > 0
                                                        ? formatFullIndianCurrency(pres.roomAmount)
                                                        : (pres.itemCount > 0 ? "₹0" : "-")}
                                                </div>
                                                <div
                                                    className="boq-rooms-td-cell boq-room-col-desc description-cell"
                                                    title={pres.fullTooltip}
                                                >
                                                    {pres.displayDesc}
                                                </div>
                                                <div
                                                    className="boq-rooms-td-cell boq-room-col-actions"
                                                    style={{ position: "relative" }}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <button
                                                        ref={openRowMenuId === room.id ? rowMenuTriggerRef : undefined}
                                                        type="button"
                                                        className="boq-room-row-action-btn"
                                                        aria-label="Room actions"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            rowMenuTriggerRef.current = e.currentTarget;
                                                            setOpenRowMenuId(openRowMenuId === room.id ? null : room.id);
                                                        }}
                                                    >
                                                        <MoreHorizontal size={18} />
                                                    </button>
                                                    {openRowMenuId === room.id &&
                                                        typeof document !== "undefined" &&
                                                        createPortal(
                                                        <div
                                                            ref={rowMenuRef}
                                                            role="menu"
                                                            className="boq-action-dropdown-menu"
                                                            style={{
                                                                position: "fixed",
                                                                top: `${rowMenuPosition.top}px`,
                                                                left: `${rowMenuPosition.left}px`,
                                                                right: "auto",
                                                                zIndex: 99999,
                                                                maxHeight: rowMenuPosition.maxHeight > 0
                                                                    ? `${rowMenuPosition.maxHeight}px`
                                                                    : undefined,
                                                                overflowY: "auto",
                                                            }}
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <button
                                                                type="button"
                                                                className="boq-action-dropdown-item"
                                                                onClick={() => {
                                                                    setOpenRowMenuId(null);
                                                                    setSelectedRoomId(room.id);
                                                                }}
                                                            >
                                                                <Eye size={15} />
                                                                <span>View Room</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="boq-action-dropdown-item"
                                                                onClick={() => {
                                                                    setOpenRowMenuId(null);
                                                                    setSelectedRoomForItems(room);
                                                                }}
                                                            >
                                                                <Plus size={15} />
                                                                <span>Manage Items</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="boq-action-dropdown-item"
                                                                onClick={() => {
                                                                    setOpenRowMenuId(null);
                                                                    setEditingRoomId(room.id);
                                                                    setEditRoomName(room.name);
                                                                }}
                                                            >
                                                                <Edit2 size={15} />
                                                                <span>Rename Room</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="boq-action-dropdown-item"
                                                                onClick={() => {
                                                                    setOpenRowMenuId(null);
                                                                    void handleDuplicateRoom(room.id);
                                                                }}
                                                            >
                                                                <Copy size={15} />
                                                                <span>Duplicate Room</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className="boq-action-dropdown-item"
                                                                style={{ color: "var(--danger-solid)" }}
                                                                onClick={() => {
                                                                    setOpenRowMenuId(null);
                                                                    void handleDeleteRoom(room.id);
                                                                }}
                                                            >
                                                                <Trash2 size={15} />
                                                                <span>Delete Room</span>
                                                            </button>
                                                        </div>,
                                                        document.body
                                                        )}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Summary Panel (Frame 2147225071) */}
                <aside className="boq-detail-summary-panel-redesign">
                    <h3 className="boq-summary-heading-label">SUMMARY</h3>
                    <div className="boq-summary-horizontal-divider" />

                    {/* Financial Breakdown (Frame 2147225075) */}
                    <div className="boq-summary-breakdown-box">
                        <div className="boq-summary-financial-row">
                            <span className="label">Subtotal</span>
                            <span className="val">{formatFullIndianCurrency(computedSubtotal)}</span>
                        </div>
                        <div className="boq-summary-financial-row">
                            <span className="label">Markup ({effectiveMarkupPercent}%)</span>
                            <span className="val">{formatFullIndianCurrency(computedMarkup)}</span>
                        </div>
                        <div className="boq-summary-financial-row">
                            <span className="label">GST ({effectiveTaxPercent}%)</span>
                            <span className="val">{formatFullIndianCurrency(computedTax, true)}</span>
                        </div>
                        <div className="boq-summary-horizontal-divider" style={{ margin: "4px 0" }} />
                        <div className="boq-summary-financial-row grand-total">
                            <span className="label">Grand Total</span>
                            <span className="val">{formatFullIndianCurrency(computedGrandTotal, true)}</span>
                        </div>
                    </div>

                    {/* Stat Cards (Frame 2147225090) */}
                    <div className="boq-summary-stat-cards-wrap">
                        {/* Rooms Covered Card (Frame 2147225089) */}
                        <div className="boq-summary-stat-box">
                            <span className="boq-summary-stat-box-label">Rooms Covered</span>
                            <span className="boq-summary-stat-box-value">{rooms.length}</span>
                        </div>

                        {/* Items Card (Frame 2147225087) */}
                        <div className="boq-summary-stat-box">
                            <span className="boq-summary-stat-box-label">Items</span>
                            <span className="boq-summary-stat-box-value">{totalItemCount > 0 ? totalItemCount : "-"}</span>
                        </div>
                    </div>

                    <div className="boq-summary-actions">
                        {/* Generate Proposal CTA Button */}
                        <button
                            type="button"
                            className="boq-btn-generate-proposal-primary"
                            onClick={() => setShowProposalModal(true)}
                        >
                            Generate Proposal
                        </button>
                        {SHOW_GENERATE_BOQ && (
                            <button
                                type="button"
                                className="boq-btn-generate-boq"
                                onClick={() => void handleGenerateBoq()}
                                disabled={loading || generatingBoq}
                            >
                                {generatingBoq ? "Generating…" : "Generate BOQ"}
                            </button>
                        )}
                    </div>

                    {/* Compare Vendors (Figma: display none) */}
                    <button type="button" className="boq-btn-compare-vendors-secondary">
                        Compare Vendors
                    </button>
                </aside>
            </div>

            {showPreview && (
                <BoqPreviewModal
                    boqNumber={activeBoq.boqNumber}
                    projectName={boqData?.projectName || activeBoq.projectName || ""}
                    version={boqData?.version || activeBoq.version || "v1"}
                    status={currentStatus}
                    rooms={rooms}
                    dimensionsOf={dimensionsOf}
                    totals={{
                        subtotal: computedSubtotal,
                        markupPercent: effectiveMarkupPercent,
                        markup: computedMarkup,
                        taxPercent: effectiveTaxPercent,
                        tax: computedTax,
                        grandTotal: computedGrandTotal,
                    }}
                    onClose={() => setShowPreview(false)}
                />
            )}

            {/* In-Context Generate Proposal Modal (Does NOT redirect to proposals menu!) */}
            {showProposalModal && (
                <BoqGenerateProposalModal
                    isOpen={showProposalModal}
                    onClose={() => setShowProposalModal(false)}
                    boq={activeBoq}
                    boqData={boqData}
                    rooms={rooms}
                    grandTotal={computedGrandTotal}
                    onSuccess={(created) => {
                        toast.success(`Proposal ${created.proposalCode} generated successfully for ${created.clientName}!`);
                    }}
                />
            )}

            {/* Manage Room Items Modal */}
            {selectedRoomForItems && (
                <div className="boq-modal-backdrop" onClick={() => setSelectedRoomForItems(null)}>
                    <div
                        className="boq-items-modal"
                        onClick={(e) => e.stopPropagation()}
                        style={{ maxWidth: "680px", width: "95%", background: "var(--surface-1)", borderRadius: "10px", padding: "20px" }}
                    >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                            <div>
                                <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>
                                    {selectedRoomForItems.name} — Items & Specs
                                </h3>
                                <p style={{ color: "var(--text-tertiary)", fontSize: "13px", margin: "4px 0 0" }}>
                                    Manage line items, specifications, units, quantities, and rates for this room.
                                </p>
                            </div>
                            <button
                                type="button"
                                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-tertiary)" }}
                                onClick={() => setSelectedRoomForItems(null)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Existing items table */}
                        <div style={{ maxHeight: "260px", overflowY: "auto", border: "1px solid var(--border-default)", borderRadius: "8px", marginBottom: "18px" }}>
                            {((selectedRoomForItems.categories || []).flatMap((c: any) => c.items || [])).length === 0 ? (
                                <div style={{ padding: "24px", textAlign: "center", color: "var(--text-muted)" }}>
                                    No items in this room yet. Add your first item below.
                                </div>
                            ) : (
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                                    <thead>
                                        <tr style={{ background: "var(--surface-2)", textAlign: "left", borderBottom: "1px solid var(--border-default)" }}>
                                            <th style={{ padding: "8px 12px", color: "var(--text-secondary)" }}>Item Name</th>
                                            <th style={{ padding: "8px 12px", color: "var(--text-secondary)" }}>Specification</th>
                                            <th style={{ padding: "8px 12px", color: "var(--text-secondary)" }}>Unit</th>
                                            <th style={{ padding: "8px 12px", color: "var(--text-secondary)" }}>Qty</th>
                                            <th style={{ padding: "8px 12px", color: "var(--text-secondary)" }}>Rate</th>
                                            <th style={{ padding: "8px 12px", color: "var(--text-secondary)" }}>Amount</th>
                                            <th style={{ padding: "8px 12px", textAlign: "center" }}>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(selectedRoomForItems.categories || []).flatMap((c: any) => c.items || []).map((it: any) => (
                                            <tr key={it.id} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                                                <td style={{ padding: "8px 12px", fontWeight: 600 }}>{it.name}</td>
                                                <td style={{ padding: "8px 12px", color: "var(--text-tertiary)" }}>{it.description || "-"}</td>
                                                <td style={{ padding: "8px 12px" }}>{it.unit}</td>
                                                <td style={{ padding: "8px 12px" }}>{it.quantity}</td>
                                                <td style={{ padding: "8px 12px" }}>{formatFullIndianCurrency(it.rate)}</td>
                                                <td style={{ padding: "8px 12px", fontWeight: 600 }}>{formatFullIndianCurrency(it.amount)}</td>
                                                <td style={{ padding: "8px 12px", textAlign: "center" }}>
                                                    <button
                                                        type="button"
                                                        style={{ background: "transparent", border: "none", color: "var(--danger-bright)", cursor: "pointer", padding: "4px" }}
                                                        onClick={() => handleDeleteItem(it.id)}
                                                        title="Delete item"
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        {/* Add new item form */}
                        <div style={{ background: "var(--surface-2)", padding: "16px", borderRadius: "8px", border: "1px solid var(--border-default)" }}>
                            <strong style={{ fontSize: "14px", color: "var(--text-primary)", display: "block", marginBottom: "12px" }}>
                                + Add New Item to {selectedRoomForItems.name}
                            </strong>
                            <div style={{ display: "grid", gridTemplateColumns: "2fr 2fr 1fr 1fr 1.2fr", gap: "10px", marginBottom: "12px" }}>
                                <div>
                                    <label style={{ display: "block", fontSize: "12px", color: "var(--text-tertiary)", marginBottom: "4px" }}>Item Name</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. King Bed"
                                        value={itemName}
                                        onChange={(e) => setItemName(e.target.value)}
                                        style={{ width: "100%", padding: "7px 10px", border: "1px solid var(--border-strong)", borderRadius: "6px", fontSize: "13px" }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: "block", fontSize: "12px", color: "var(--text-tertiary)", marginBottom: "4px" }}>Specification</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Custom, 6×6.5ft"
                                        value={itemSpec}
                                        onChange={(e) => setItemSpec(e.target.value)}
                                        style={{ width: "100%", padding: "7px 10px", border: "1px solid var(--border-strong)", borderRadius: "6px", fontSize: "13px" }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: "block", fontSize: "12px", color: "var(--text-tertiary)", marginBottom: "4px" }}>Unit</label>
                                    <select
                                        value={itemUnit}
                                        onChange={(e) => setItemUnit(e.target.value)}
                                        style={{ width: "100%", padding: "7px 6px", border: "1px solid var(--border-strong)", borderRadius: "6px", fontSize: "13px" }}
                                    >
                                        <option value="No">No</option>
                                        <option value="Set">Set</option>
                                        <option value="Sqft">Sqft</option>
                                        <option value="RFt">RFt</option>
                                        <option value="L.S.">L.S.</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: "block", fontSize: "12px", color: "var(--text-tertiary)", marginBottom: "4px" }}>Qty</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={itemQty}
                                        onChange={(e) => setItemQty(e.target.value)}
                                        style={{ width: "100%", padding: "7px 6px", border: "1px solid var(--border-strong)", borderRadius: "6px", fontSize: "13px" }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: "block", fontSize: "12px", color: "var(--text-tertiary)", marginBottom: "4px" }}>Rate (₹)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={itemRate}
                                        onChange={(e) => setItemRate(e.target.value)}
                                        style={{ width: "100%", padding: "7px 8px", border: "1px solid var(--border-strong)", borderRadius: "6px", fontSize: "13px" }}
                                    />
                                </div>
                            </div>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                                <button
                                    type="button"
                                    className="boq-btn-toolbar-add-room"
                                    onClick={() => handleAddItem(selectedRoomForItems.id)}
                                    style={{ height: "36px", fontSize: "13px", padding: "6px 16px" }}
                                >
                                    Save Item
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Import Excel Modal */}
            {showImportModal && (
                <div className="boq-modal-backdrop" onClick={() => setShowImportModal(false)}>
                    <div
                        className="boq-items-modal"
                        onClick={(e) => e.stopPropagation()}
                        style={{ maxWidth: "560px", width: "95%", background: "var(--surface-1)", borderRadius: "10px", padding: "24px" }}
                    >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                            <div>
                                <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>Import Excel Spreadsheet</h3>
                                <p style={{ color: "var(--text-tertiary)", fontSize: "13px", margin: "4px 0 0" }}>
                                    Upload an Excel (.xlsx / .xls) file or load pre-configured design rooms.
                                </p>
                            </div>
                            <button
                                type="button"
                                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-tertiary)" }}
                                onClick={() => setShowImportModal(false)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* File Upload Box */}
                        <div
                            style={{
                                border: "2px dashed var(--border-strong)",
                                borderRadius: "12px",
                                padding: "28px 20px",
                                textAlign: "center",
                                background: "var(--surface-2)",
                                cursor: "pointer",
                                marginBottom: "16px",
                            }}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <FileSpreadsheet size={36} color="var(--link)" style={{ margin: "0 auto 10px" }} />
                            <strong style={{ display: "block", color: "var(--text-primary)", fontSize: "15px" }}>
                                {importingExcel ? "Processing spreadsheet…" : "Click to select Excel file"}
                            </strong>
                            <span style={{ color: "var(--text-tertiary)", fontSize: "13px" }}>Supports .xlsx, .xls, .csv with Room, Item, Qty, Rate</span>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".xlsx,.xls,.csv"
                                style={{ display: "none" }}
                                onChange={handleFileUpload}
                            />
                        </div>

                        <div style={{ textAlign: "center", margin: "16px 0 8px", position: "relative" }}>
                            <span style={{ background: "var(--surface-1)", padding: "0 10px", color: "var(--text-muted)", fontSize: "12px", fontWeight: 600 }}>
                                OR ONE-CLICK PRESET
                            </span>
                        </div>

                        <div style={{ background: "var(--info-bg)", border: "1px solid var(--info-border)", borderRadius: "10px", padding: "14px 16px", marginBottom: "16px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <div>
                                    <strong style={{ color: "var(--info-deep)", fontSize: "14px", display: "block" }}>
                                        8-Room Reference Interior Package
                                    </strong>
                                    <span style={{ color: "var(--x-text-3b82f6)", fontSize: "12px" }}>
                                        Includes Master Bed, Bed 2/3, Living, Dining, Kitchen, Study, Guest Bed
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    className="boq-btn-toolbar-add-room"
                                    onClick={handleLoadSampleDesignData}
                                    disabled={importingExcel}
                                    style={{ height: "36px", fontSize: "13px", padding: "6px 16px" }}
                                >
                                    {importingExcel ? "Loading…" : "Load 8 Rooms"}
                                </button>
                            </div>
                        </div>

                        <div style={{ display: "flex", justifyContent: "flex-end" }}>
                            <button
                                type="button"
                                className="boq-btn-toolbar-import"
                                onClick={() => setShowImportModal(false)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Use Template Drawer (Figma Frame 2147225093) */}
            <BoqTemplatesDrawer
                isOpen={showTemplateModal}
                onClose={() => setShowTemplateModal(false)}
                templates={templatesList}
                onSelectTemplate={handleApplyTemplate}
                onCreateNewTemplate={() => window.location.assign("/templates/new")}
            />

            {/* Rename Room Modal */}
            {editingRoomId && (
                <div className="boq-modal-backdrop" onClick={() => setEditingRoomId(null)}>
                    <div
                        className="boq-items-modal"
                        onClick={(e) => e.stopPropagation()}
                        style={{ maxWidth: "420px", width: "95%", background: "var(--surface-1)", borderRadius: "10px", padding: "20px" }}
                    >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                            <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>Rename Room</h3>
                            <button
                                type="button"
                                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-tertiary)" }}
                                onClick={() => setEditingRoomId(null)}
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <input
                            type="text"
                            value={editRoomName}
                            onChange={(e) => setEditRoomName(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && handleEditRoom(editingRoomId)}
                            style={{
                                width: "100%",
                                boxSizing: "border-box",
                                padding: "8px 12px",
                                border: "1px solid var(--border-strong)",
                                borderRadius: "6px",
                                fontSize: "14px",
                                marginBottom: "14px",
                                outline: "none",
                            }}
                            autoFocus
                        />
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                            <button
                                type="button"
                                className="boq-btn-toolbar-import"
                                onClick={() => setEditingRoomId(null)}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="boq-btn-toolbar-add-room"
                                onClick={() => handleEditRoom(editingRoomId)}
                            >
                                Save
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Version History Modal */}
            <BoqVersionHistoryModal
                isOpen={showHistoryModal}
                onClose={() => setShowHistoryModal(false)}
                boqId={activeBoq.id}
                boqNumber={activeBoq.boqNumber}
                currentVersion={activeBoq.version}
                onSelectVersion={(ver) => {
                    void loadDetail();
                }}
                onRevisionCreated={() => {
                    void loadDetail();
                }}
            />
        </section>
    );
}
