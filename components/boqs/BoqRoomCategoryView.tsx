"use client";

import { createPortal } from "react-dom";
import { Spinner } from "@/components/Preloader";
import React, { useState, useMemo, useEffect, useRef } from "react";
import {
    FolderPlus,
    ChevronRight,
    ChevronLeft,
    ChevronDown,
    Plus,
    Folder,
    Edit2,
    MoreVertical,
    MoreHorizontal,
    Trash2,
    X,
    GripVertical,
    Loader2,
    CheckCircle2,
    AlertCircle,
    ChevronUp,
    FolderOpen,
} from "lucide-react";
import { type BoqListItem, formatFullIndianCurrency } from "@/lib/domain/boq-data";
import { apiRequest, getApiErrorMessage } from "@/lib/api/client";
import type { BoqItem, BoqSubcategory, BoqCategory } from "@/lib/types";
import AddCategoriesModal from "@/components/boqs/AddCategoriesModal";
import PickItemsDrawer from "@/components/boqs/PickItemsDrawer";
import PickSubcategoriesModal from "@/components/boqs/PickSubcategoriesModal";
import { getCostingCategories } from "@/lib/api/costing";
import { itemCategories, pickedItemPayload, subcategoryOptions, type PickerCategory, type PickerItem } from "@/lib/boq/pickers";
import InlineNumberCell from "@/components/boqs/InlineNumberCell";
import ActionMenu from "@/components/ui/ActionMenu";

interface BoqRoom {
    id: string;
    name: string;
    description?: string | null;
    sort_order?: number | null;
    categories?: BoqCategory[];
}

interface BoqRoomCategoryViewProps {
    activeBoq: BoqListItem;
    room: BoqRoom;
    /** Every room in the BOQ, listed in the side panel */
    rooms?: BoqRoom[];
    onSelectRoom?: (roomId: string) => void;
    onBackToBoq: () => void;
    onBackToList: () => void;
    onRefreshBoq: () => Promise<void>;
    /** Where the page header shows the breadcrumb */
    headerSlot: HTMLElement | null;
}

// Calculate total item price based on rate, qty, waste %, tax %
function computeItemAmount(item: {
    amount?: number | null;
    quantity?: number | string;
    rate?: number | string;
    wastePercent?: number | string;
    waste_percent?: number | string;
    taxPercent?: number | string;
    tax_percent?: number | string;
}): number {
    const explicit = Number(item.amount);
    if (!isNaN(explicit) && explicit > 0) return explicit;
    const q = Number(item.quantity) || 0;
    const r = Number(item.rate) || 0;
    const w = Number(item.wastePercent ?? item.waste_percent ?? 0);
    const t = Number(item.taxPercent ?? item.tax_percent ?? 18);
    return Math.round(q * r * (1 + w / 100) * (1 + t / 100));
}

export default function BoqRoomCategoryView({
    activeBoq,
    room,
    rooms,
    onSelectRoom,
    onBackToBoq,
    onBackToList,
    onRefreshBoq,
    headerSlot,
}: BoqRoomCategoryViewProps) {
    const categories = useMemo(() => room.categories || [], [room.categories]);

    // Active Category Selection
    const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
        categories[0]?.id || ""
    );

    // Keep active category in sync if categories change or active category is removed
    useEffect(() => {
        if (!selectedCategoryId && categories.length > 0) {
            setSelectedCategoryId(categories[0].id);
        } else if (
            selectedCategoryId &&
            !categories.some((c) => c.id === selectedCategoryId) &&
            categories.length > 0
        ) {
            setSelectedCategoryId(categories[0].id);
        }
    }, [categories, selectedCategoryId]);

    const activeCategory = useMemo(() => {
        return categories.find((c) => c.id === selectedCategoryId) || categories[0] || null;
    }, [categories, selectedCategoryId]);

    // Subcategories under active category
    const subcategories = useMemo(() => {
        return activeCategory?.subcategories || [];
    }, [activeCategory]);

    // Items under active category
    const activeCategoryItems = useMemo(() => {
        return activeCategory?.items || [];
    }, [activeCategory]);

    // Collapsed state map for subcategories (defaults to all expanded)
    const [collapsedSubcats, setCollapsedSubcats] = useState<Record<string, boolean>>({});

    const toggleSubcatCollapse = (subcatId: string) => {
        setCollapsedSubcats((prev) => ({
            ...prev,
            [subcatId]: !prev[subcatId],
        }));
    };

    // Pagination for the active category
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const totalCategoryItems = activeCategoryItems.length;
    const totalPages = Math.max(1, Math.ceil(totalCategoryItems / pageSize));

    // Financial totals for active category
    const totalCategoryAmount = useMemo(() => {
        return activeCategoryItems.reduce((acc, it) => acc + computeItemAmount(it), 0);
    }, [activeCategoryItems]);

    const totalCategoryQty = useMemo(() => {
        return activeCategoryItems.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0);
    }, [activeCategoryItems]);

    // Side panel: the open room shows its categories and can be folded
    const navRooms = rooms?.length ? rooms : [room];
    const [roomFolded, setRoomFolded] = useState(false);

    // ── Modals State ──
    const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);

    const [showEditCategoryModal, setShowEditCategoryModal] = useState(false);
    const [editCategoryName, setEditCategoryName] = useState("");

    const [showAddSubcategoryModal, setShowAddSubcategoryModal] = useState(false);
    const [newSubcategoryName, setNewSubcategoryName] = useState("");
    const [newSubcategoryDesc, setNewSubcategoryDesc] = useState("");

    const [showEditSubcategoryModal, setShowEditSubcategoryModal] = useState(false);
    const [editingSubcategory, setEditingSubcategory] = useState<BoqSubcategory | null>(null);
    const [editSubcategoryName, setEditSubcategoryName] = useState("");

    const [showAddItemModal, setShowAddItemModal] = useState(false);
    const [targetSubcategoryForAdd, setTargetSubcategoryForAdd] = useState<BoqSubcategory | null>(null);
    const [addItemSubcatId, setAddItemSubcatId] = useState<string>("");

    const [showEditItemModal, setShowEditItemModal] = useState(false);
    const [editingItem, setEditingItem] = useState<BoqItem | null>(null);
    const [editItemSubcatId, setEditItemSubcatId] = useState<string>("");

    // Confirmation deletion state
    const [deleteTarget, setDeleteTarget] = useState<{
        type: "category" | "subcategory" | "item";
        id: string;
        name: string;
        count?: number;
    } | null>(null);

    // Item form fields
    const [itemName, setItemName] = useState("");
    const [itemSpec, setItemSpec] = useState("");
    const [itemUnit, setItemUnit] = useState("Sq.ft");
    const [itemQty, setItemQty] = useState("1");
    const [itemRate, setItemRate] = useState("1000");
    const [itemWaste, setItemWaste] = useState("5");
    const [itemTax, setItemTax] = useState("18");

    // Action menu dropdown anchors
    const [openCategoryMenu, setOpenCategoryMenu] = useState(false);
    const [categoryMenuPosition, setCategoryMenuPosition] = useState({ top: 0, left: 0 });
    const [activeItemMenuId, setActiveItemMenuId] = useState<string | null>(null);
    const [itemMenuPosition, setItemMenuPosition] = useState({ top: 0, left: 0 });
    const categoryMenuRef = useRef<HTMLDivElement>(null);

    // Loading & feedback state
    const [loadingAction, setLoadingAction] = useState(false);
    const [feedbackError, setFeedbackError] = useState("");
    const [feedbackSuccess, setFeedbackSuccess] = useState("");

    // Outside click listener for menus
    useEffect(() => {
        const handleOutsideClick = (e: MouseEvent) => {
            if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
                setOpenCategoryMenu(false);
            }
            if (!(e.target as HTMLElement).closest(".boq-item-action-trigger")) {
                setActiveItemMenuId(null);
            }
        };
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOpenCategoryMenu(false);
                setActiveItemMenuId(null);
            }
        };
        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    // ──────────────── Category Handlers ────────────────

    const openAddCategoryModal = () => {
        setFeedbackError("");
        setShowAddCategoryModal(true);
    };

    const handleAddCategories = async (names: string[]) => {
        setLoadingAction(true);
        setFeedbackError("");
        try {
            const data = await apiRequest<{ items?: { id: string; name: string }[] }>(`/api/v1/boqs/${activeBoq.id}/rooms/${room.id}/categories/bulk`, {
                method: "POST",
                body: JSON.stringify({ names }),
            });

            setShowAddCategoryModal(false);
            setFeedbackSuccess(names.length === 1 ? `Category "${names[0]}" added.` : `${names.length} categories added.`);
            setTimeout(() => setFeedbackSuccess(""), 4000);

            await onRefreshBoq();
            const first = data?.items?.find((c) => c.name === names[0]);
            if (first) {
                setSelectedCategoryId(first.id);
            }
        } catch (err) {
            setFeedbackError(getApiErrorMessage(err) || "Failed to add categories.");
        } finally {
            setLoadingAction(false);
        }
    };

    const handleUpdateCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeCategory) return;
        const trimmed = editCategoryName.trim();
        if (!trimmed) {
            setFeedbackError("Category name cannot be empty.");
            return;
        }

        setLoadingAction(true);
        setFeedbackError("");
        try {
            await apiRequest(`/api/v1/boqs/${activeBoq.id}/categories/${activeCategory.id}`, {
                method: "PATCH",
                body: JSON.stringify({ name: trimmed }),
            });

            setShowEditCategoryModal(false);
            setFeedbackSuccess("Category updated successfully.");
            setTimeout(() => setFeedbackSuccess(""), 4000);
            await onRefreshBoq();
        } catch (err) {
            setFeedbackError(getApiErrorMessage(err) || "Failed to update category.");
        } finally {
            setLoadingAction(false);
        }
    };

    const confirmDeleteCategory = () => {
        if (!activeCategory) return;
        setDeleteTarget({
            type: "category",
            id: activeCategory.id,
            name: activeCategory.name,
            count: activeCategoryItems.length,
        });
        setOpenCategoryMenu(false);
    };

    const handleDeleteCategoryExecution = async () => {
        if (!deleteTarget || deleteTarget.type !== "category") return;
        setLoadingAction(true);
        setFeedbackError("");
        try {
            await apiRequest(`/api/v1/boqs/${activeBoq.id}/categories/${deleteTarget.id}`, {
                method: "DELETE",
            });

            setDeleteTarget(null);
            setFeedbackSuccess("Category deleted successfully.");
            setTimeout(() => setFeedbackSuccess(""), 4000);
            await onRefreshBoq();
        } catch (err) {
            setFeedbackError(getApiErrorMessage(err) || "Failed to delete category.");
        } finally {
            setLoadingAction(false);
        }
    };

    // ──────────────── Library pickers (figma #114, #115) ────────────────
    const [costingCategories, setCostingCategories] = useState<PickerCategory[]>([]);
    const [showSubcategoryPicker, setShowSubcategoryPicker] = useState(false);
    /** null is closed; `sub` is the sub-category the items go under */
    const [itemPicker, setItemPicker] = useState<{ sub: BoqSubcategory | null } | null>(null);

    useEffect(() => {
        let cancelled = false;
        // seed: false, so opening a BOQ never writes default categories to the workspace
        getCostingCategories({ pageSize: 100, seed: false })
            .then((res) => { if (!cancelled) setCostingCategories((res?.items ?? []) as PickerCategory[]); })
            .catch(() => undefined);
        return () => { cancelled = true; };
    }, []);

    const subcategoryChoices = subcategoryOptions(costingCategories, activeCategory?.name ?? "", subcategories.map((s) => s.name));

    const openCustomSubcategory = () => {
        setShowSubcategoryPicker(false);
        setNewSubcategoryName("");
        setNewSubcategoryDesc("");
        setFeedbackError("");
        setShowAddSubcategoryModal(true);
    };

    // With nothing to tick, go straight to typing a name
    const openSubcategoryPicker = () => {
        if (!subcategoryChoices.length) return openCustomSubcategory();
        setFeedbackError("");
        setShowSubcategoryPicker(true);
    };

    const openAddItemModal = (sub: BoqSubcategory | null) => {
        setFeedbackError("");
        setItemPicker({ sub });
    };

    /** One request at a time through the existing endpoints; a failure says how many got in. */
    const addPicked = async (path: string, bodies: object[], noun: string, close: () => void) => {
        setLoadingAction(true);
        setFeedbackError("");
        let added = 0;
        try {
            for (const body of bodies) {
                await apiRequest(path, { method: "POST", body: JSON.stringify(body) });
                added += 1;
            }
            close();
            setFeedbackSuccess(`${added} ${added === 1 ? noun : noun.replace(/y$/, "ie") + "s"} added.`);
            setTimeout(() => setFeedbackSuccess(""), 4000);
        } catch (err) {
            // Close after a partial add, so retrying cannot add the same ones twice
            if (added) close();
            setFeedbackError(`${added} of ${bodies.length} ${noun.replace(/y$/, "ie")}s added. ${getApiErrorMessage(err) || ""}`.trim());
        } finally {
            setLoadingAction(false);
            if (added) await onRefreshBoq();
        }
    };

    // ──────────────── Subcategory Handlers ────────────────

    const handleCreateSubcategory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeCategory) return;
        const trimmed = newSubcategoryName.trim();
        if (!trimmed) {
            setFeedbackError("Subcategory name cannot be empty.");
            return;
        }

        if (subcategories.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
            setFeedbackError(`Subcategory "${trimmed}" already exists in ${activeCategory.name}.`);
            return;
        }

        setLoadingAction(true);
        setFeedbackError("");
        try {
            await apiRequest(`/api/v1/boqs/${activeBoq.id}/categories/${activeCategory.id}/subcategories`, {
                method: "POST",
                body: JSON.stringify({
                    name: trimmed,
                    description: newSubcategoryDesc.trim() || undefined,
                }),
            });

            setNewSubcategoryName("");
            setNewSubcategoryDesc("");
            setShowAddSubcategoryModal(false);
            setFeedbackSuccess(`Subcategory "${trimmed}" added to ${activeCategory.name}.`);
            setTimeout(() => setFeedbackSuccess(""), 4000);

            await onRefreshBoq();
        } catch (err) {
            setFeedbackError(getApiErrorMessage(err) || "Failed to create subcategory.");
        } finally {
            setLoadingAction(false);
        }
    };

    const handleUpdateSubcategory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeCategory || !editingSubcategory) return;
        const trimmed = editSubcategoryName.trim();
        if (!trimmed) {
            setFeedbackError("Subcategory name cannot be empty.");
            return;
        }

        setLoadingAction(true);
        setFeedbackError("");
        try {
            await apiRequest(
                `/api/v1/boqs/${activeBoq.id}/categories/${activeCategory.id}/subcategories/${editingSubcategory.id}`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ name: trimmed }),
                }
            );

            setShowEditSubcategoryModal(false);
            setEditingSubcategory(null);
            setFeedbackSuccess("Subcategory updated successfully.");
            setTimeout(() => setFeedbackSuccess(""), 4000);
            await onRefreshBoq();
        } catch (err) {
            setFeedbackError(getApiErrorMessage(err) || "Failed to update subcategory.");
        } finally {
            setLoadingAction(false);
        }
    };

    const confirmDeleteSubcategory = (subcat: BoqSubcategory) => {
        const count = subcat.items?.length || 0;
        setDeleteTarget({
            type: "subcategory",
            id: subcat.id,
            name: subcat.name,
            count,
        });
    };

    const handleDeleteSubcategoryExecution = async () => {
        if (!deleteTarget || deleteTarget.type !== "subcategory" || !activeCategory) return;
        setLoadingAction(true);
        setFeedbackError("");
        try {
            await apiRequest(
                `/api/v1/boqs/${activeBoq.id}/categories/${activeCategory.id}/subcategories/${deleteTarget.id}`,
                {
                    method: "DELETE",
                }
            );

            setDeleteTarget(null);
            setFeedbackSuccess("Subcategory removed.");
            setTimeout(() => setFeedbackSuccess(""), 4000);
            await onRefreshBoq();
        } catch (err) {
            setFeedbackError(getApiErrorMessage(err) || "Failed to delete subcategory.");
        } finally {
            setLoadingAction(false);
        }
    };

    // ──────────────── Item Handlers ────────────────

    const openNewItemForm = (subcat?: BoqSubcategory | null) => {
        setTargetSubcategoryForAdd(subcat || null);
        setAddItemSubcatId(subcat?.id || "");
        setItemName("");
        setItemSpec("");
        setItemUnit("Sq.ft");
        setItemQty("1");
        setItemRate("1000");
        setItemWaste("5");
        setItemTax("18");
        setFeedbackError("");
        setShowAddItemModal(true);
    };

    const openEditItemModal = (item: BoqItem) => {
        setEditingItem(item);
        setEditItemSubcatId(item.subcategoryId || "");
        setItemName(item.name || "");
        setItemSpec(item.description || "");
        setItemUnit(item.unit || "Nos");
        setItemQty(String(item.quantity || 1));
        setItemRate(String(item.rate || 0));
        setItemWaste(String(item.waste_percent ?? (item as any).wastePercent ?? 0));
        setItemTax(String(item.tax_percent ?? (item as any).taxPercent ?? 18));
        setFeedbackError("");
        setShowEditItemModal(true);
    };

    const handleSaveItem = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeCategory) return;
        if (!itemName.trim()) {
            setFeedbackError("Item name is required.");
            return;
        }

        const qtyNum = Number(itemQty);
        const rateNum = Number(itemRate);
        const wasteNum = Number(itemWaste) || 0;
        const taxNum = Number(itemTax) || 0;

        if (isNaN(qtyNum) || qtyNum <= 0) {
            setFeedbackError("Quantity must be a positive number.");
            return;
        }
        if (isNaN(rateNum) || rateNum < 0) {
            setFeedbackError("Rate must be a non-negative number.");
            return;
        }

        setLoadingAction(true);
        setFeedbackError("");
        try {
            const selectedSub = subcategories.find((s) => s.id === addItemSubcatId) || targetSubcategoryForAdd;
            const payload = {
                name: itemName.trim(),
                description: itemSpec.trim() || undefined,
                unit: itemUnit,
                quantity: qtyNum,
                rate: rateNum,
                wastePercent: wasteNum,
                taxPercent: taxNum,
                subcategoryId: selectedSub?.id || undefined,
                subcategoryName: selectedSub?.name || undefined,
            };

            await apiRequest(`/api/v1/boqs/${activeBoq.id}/categories/${activeCategory.id}/items`, {
                method: "POST",
                body: JSON.stringify(payload),
            });

            setShowAddItemModal(false);
            setFeedbackSuccess("Item added successfully.");
            setTimeout(() => setFeedbackSuccess(""), 4000);
            await onRefreshBoq();
        } catch (err) {
            setFeedbackError(getApiErrorMessage(err) || "Failed to add item.");
        } finally {
            setLoadingAction(false);
        }
    };

    const handleUpdateItem = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem) return;
        if (!itemName.trim()) {
            setFeedbackError("Item name is required.");
            return;
        }

        const qtyNum = Number(itemQty);
        const rateNum = Number(itemRate);
        const wasteNum = Number(itemWaste) || 0;
        const taxNum = Number(itemTax) || 0;

        setLoadingAction(true);
        setFeedbackError("");
        try {
            const selectedSub = subcategories.find((s) => s.id === editItemSubcatId);
            const payload = {
                name: itemName.trim(),
                description: itemSpec.trim() || undefined,
                unit: itemUnit,
                quantity: qtyNum,
                rate: rateNum,
                wastePercent: wasteNum,
                taxPercent: taxNum,
                subcategoryId: editItemSubcatId || undefined,
                subcategoryName: selectedSub?.name || undefined,
            };

            await apiRequest(`/api/v1/boqs/${activeBoq.id}/items/${editingItem.id}`, {
                method: "PATCH",
                body: JSON.stringify(payload),
            });

            setShowEditItemModal(false);
            setEditingItem(null);
            setFeedbackSuccess("Item updated successfully.");
            setTimeout(() => setFeedbackSuccess(""), 4000);
            await onRefreshBoq();
        } catch (err) {
            setFeedbackError(getApiErrorMessage(err) || "Failed to update item.");
        } finally {
            setLoadingAction(false);
        }
    };

    // Save one value typed straight into the table; the server leaves the rest alone
    const saveItemField = async (itemId: string, patch: { quantity: number } | { rate: number }) => {
        setFeedbackError("");
        try {
            await apiRequest(`/api/v1/boqs/${activeBoq.id}/items/${itemId}`, {
                method: "PATCH",
                body: JSON.stringify(patch),
            });
            await onRefreshBoq();
        } catch (err) {
            setFeedbackError(getApiErrorMessage(err) || "Failed to update item.");
        }
    };

    const quantityCell = (item: BoqItem) => (
        <InlineNumberCell
            value={Number(item.quantity) || 0}
            display={String(item.quantity)}
            label={`Quantity of ${item.name}`}
            onInvalid={setFeedbackError}
            onSave={(quantity) => saveItemField(item.id, { quantity })}
        />
    );

    const rateCell = (item: BoqItem) => (
        <InlineNumberCell
            value={Number(item.rate) || 0}
            display={new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(item.rate) || 0)}
            label={`Rate of ${item.name}`}
            allowZero
            onInvalid={setFeedbackError}
            onSave={(rate) => saveItemField(item.id, { rate })}
        />
    );

    const confirmDeleteItem = (item: BoqItem) => {
        setDeleteTarget({
            type: "item",
            id: item.id,
            name: item.name,
        });
        setActiveItemMenuId(null);
    };

    const handleDeleteItemExecution = async () => {
        if (!deleteTarget || deleteTarget.type !== "item") return;
        setLoadingAction(true);
        setFeedbackError("");
        try {
            await apiRequest(`/api/v1/boqs/${activeBoq.id}/items/${deleteTarget.id}`, {
                method: "DELETE",
            });

            setDeleteTarget(null);
            setFeedbackSuccess("Item removed.");
            setTimeout(() => setFeedbackSuccess(""), 4000);
            await onRefreshBoq();
        } catch (err) {
            setFeedbackError(getApiErrorMessage(err) || "Failed to delete item.");
        } finally {
            setLoadingAction(false);
        }
    };

    // Live amount calculation for item dialogs
    const liveItemAmount = useMemo(() => {
        const q = Number(itemQty) || 0;
        const r = Number(itemRate) || 0;
        const w = Number(itemWaste) || 0;
        const t = Number(itemTax) || 0;
        return Math.round(q * r * (1 + w / 100) * (1 + t / 100));
    }, [itemQty, itemRate, itemWaste, itemTax]);

    return (
        <section className="boq-room-detail-shell">
            {/* Ambient blue gradient matching Figma Rectangle 14 */}
            <div className="boq-room-gradient-ambient" aria-hidden="true" />

            {/* Breadcrumb Navigation (Frame 240), shown in the page header */}
            {headerSlot && createPortal(
            <nav className="boq-room-breadcrumb-redesign" aria-label="Breadcrumb">
                <button
                    type="button"
                    className="boq-room-breadcrumb-link"
                    onClick={onBackToList}
                >
                    Bill of Quantities
                </button>
                <ChevronRight size={18} className="boq-room-breadcrumb-sep" />
                <button
                    type="button"
                    className="boq-room-breadcrumb-link"
                    onClick={onBackToBoq}
                >
                    {activeBoq.boqNumber}
                </button>
                <ChevronRight size={18} className="boq-room-breadcrumb-sep" />
                <span className="boq-room-breadcrumb-active">{room.name}</span>
            </nav>,
            headerSlot)}

            {/* Notifications */}
            {feedbackError && (
                <div
                    style={{
                        padding: "10px 14px",
                        background: "var(--danger-bg)",
                        border: "1px solid var(--danger-border)",
                        borderRadius: "6px",
                        color: "var(--x-text-991b1b)",
                        fontSize: "14px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        zIndex: 1,
                    }}
                >
                    <AlertCircle size={16} />
                    <span>{feedbackError}</span>
                </div>
            )}
            {feedbackSuccess && (
                <div
                    style={{
                        padding: "10px 14px",
                        background: "var(--success-bg)",
                        border: "1px solid var(--success-border)",
                        borderRadius: "6px",
                        color: "var(--x-text-166534)",
                        fontSize: "14px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        zIndex: 1,
                    }}
                >
                    <CheckCircle2 size={16} />
                    <span>{feedbackSuccess}</span>
                </div>
            )}

            {/* Two-Column Layout (Frame 2147225085) */}
            <div className="boq-room-two-column-layout">
                {/* ── Left Category Panel (Frame 2147225071) ── */}
                <aside className="boq-room-category-panel">
                    <h3 className="boq-room-category-panel-title">{room.name}</h3>

                    {/* Prominent Add More Categories Button (46px, full width) */}
                    <button
                        type="button"
                        className="boq-btn-add-more-category"
                        onClick={openAddCategoryModal}
                    >
                        <span>{categories.length === 0 ? "Add Categories" : "Add More Categories"}</span>
                        <Plus size={18} />
                    </button>

                    {/* Divider */}
                    <div className="boq-room-panel-divider" />

                    {/* Rooms, with the open room's categories under it (figma #116, #120) */}
                    <nav className="boq-room-nav" aria-label="Rooms and categories">
                        {navRooms.map((navRoom) => {
                            const isOpenRoom = navRoom.id === room.id;
                            const expanded = isOpenRoom && !roomFolded;
                            const roomItemCount = (navRoom.categories || []).reduce((n, c) => n + (c.items?.length || 0), 0);
                            const RoomFolder = isOpenRoom ? FolderOpen : Folder;
                            return (
                                <div key={navRoom.id} className="boq-room-nav-group">
                                    <div className="boq-room-nav-row">
                                        <button
                                            type="button"
                                            className="boq-room-nav-toggle"
                                            aria-expanded={expanded}
                                            aria-current={isOpenRoom ? "true" : undefined}
                                            onClick={() => (isOpenRoom ? setRoomFolded((f) => !f) : onSelectRoom?.(navRoom.id))}
                                        >
                                            {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                            <RoomFolder size={20} />
                                            <span className="boq-room-nav-name">{navRoom.name}</span>
                                        </button>
                                        {isOpenRoom && (
                                            <button
                                                type="button"
                                                className="boq-room-nav-add"
                                                aria-label={`Add category to ${navRoom.name}`}
                                                onClick={openAddCategoryModal}
                                            >
                                                <Plus size={20} />
                                            </button>
                                        )}
                                        <span className="boq-room-category-item-badge">{roomItemCount}</span>
                                    </div>
                                    {expanded && (
                    <>
                    {/* Category List (Frame 2147225387) */}
                    <div className="boq-room-category-list">
                        {categories.length === 0 ? (
                            <div style={{ color: "var(--text-tertiary)", fontSize: "14px", padding: "12px 0" }}>
                                <p style={{ margin: "0 0 6px", fontWeight: 600 }}>No categories yet</p>
                                <span style={{ fontSize: "13px" }}>
                                    Click "Add Categories" to create one.
                                </span>
                            </div>
                        ) : (
                            categories.map((cat) => {
                                const isActive = cat.id === activeCategory?.id;
                                const itemCount = cat.items?.length || 0;
                                return (
                                    <div
                                        key={cat.id}
                                        role="button"
                                        tabIndex={0}
                                        className={`boq-room-category-item-row ${isActive ? "active" : ""}`}
                                        onClick={() => {
                                            setSelectedCategoryId(cat.id);
                                            setPage(1);
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" || e.key === " ") {
                                                setSelectedCategoryId(cat.id);
                                                setPage(1);
                                            }
                                        }}
                                    >
                                        <div className="boq-room-category-item-left">
                                            <Folder className="boq-room-category-item-icon" />
                                            <span className="boq-room-category-item-name">{cat.name}</span>
                                        </div>
                                        <span className="boq-room-category-item-badge">{itemCount}</span>
                                    </div>
                                );
                            })
                        )}
                    </div>
                    </>
                                    )}
                                </div>
                            );
                        })}
                    </nav>
                </aside>

                {/* ── Right Main Content Panel (Frame 2147225072) ── */}
                <main className="boq-room-main-panel">
                    {activeCategory ? (
                        <>
                            {/* Category Header Row (Frame 2147225198) */}
                            <div className="boq-room-category-header-row">
                                <div className="boq-room-category-title-block">
                                    <h2 className="boq-room-category-heading-title">
                                        {activeCategory.name}
                                    </h2>
                                </div>

                                {/* Category Actions: Edit, Add Subcategory, More */}
                                <div className="boq-room-category-actions-group">
                                    {/* Edit Category Button */}
                                    <button
                                        type="button"
                                        className="boq-room-square-btn"
                                        aria-label="Edit Category"
                                        title="Edit Category Name"
                                        onClick={() => {
                                            setEditCategoryName(activeCategory.name);
                                            setShowEditCategoryModal(true);
                                        }}
                                    >
                                        <Edit2 size={18} color="var(--x-text-1c1b1f)" />
                                    </button>

                                    {/* Prominent Add Subcategory Primary Button */}
                                    <button
                                        type="button"
                                        className="boq-btn-add-subcategory-primary project-create-continue-btn"
                                        onClick={openSubcategoryPicker}
                                    >
                                        <Plus size={18} />
                                        <span>Add Subcategory</span>
                                    </button>

                                    {/* More Options Dropdown */}
                                    <div style={{ position: "relative" }} ref={categoryMenuRef}>
                                        <button
                                            type="button"
                                            className="boq-room-square-btn"
                                            aria-label="More category options"
                                            onClick={(e) => {
                                                const rect = e.currentTarget.getBoundingClientRect();
                                                setCategoryMenuPosition({
                                                    top: rect.bottom + 6,
                                                    left: Math.max(8, rect.right - 160),
                                                });
                                                setOpenCategoryMenu(!openCategoryMenu);
                                            }}
                                        >
                                            <MoreVertical size={18} color="var(--x-text-1c1b1f)" />
                                        </button>

                                        {openCategoryMenu && (
                                            <ActionMenu>
                                              <div
                                                  style={{
                                                      position: "fixed",
                                                      right: "auto",
                                                      top: `${categoryMenuPosition.top}px`,
                                                      left: `${categoryMenuPosition.left}px`,
                                                      width: "160px",
                                                      background: "var(--surface-1)",
                                                      border: "1px solid var(--border-default)",
                                                      borderRadius: "8px",
                                                      boxShadow: "0 10px 25px -5px color-mix(in srgb, var(--shadow-black) 10%, transparent)",
                                                      padding: "6px",
                                                      zIndex: 100,
                                                      display: "flex",
                                                      flexDirection: "column",
                                                      gap: "2px",
                                                  }}
                                              >
                                                  <button
                                                      type="button"
                                                      style={{
                                                          display: "flex",
                                                          alignItems: "center",
                                                          gap: "8px",
                                                          width: "100%",
                                                          padding: "8px 10px",
                                                          background: "none",
                                                          border: "none",
                                                          borderRadius: "4px",
                                                          fontSize: "13px",
                                                          fontFamily: "Urbanist, sans-serif",
                                                          color: "var(--text-primary)",
                                                          cursor: "pointer",
                                                          textAlign: "left",
                                                      }}
                                                      onClick={() => {
                                                          setOpenCategoryMenu(false);
                                                          setEditCategoryName(activeCategory.name);
                                                          setShowEditCategoryModal(true);
                                                      }}
                                                  >
                                                      <Edit2 size={14} color="var(--text-tertiary)" />
                                                      <span>Rename Category</span>
                                                  </button>
                                                  <button
                                                      type="button"
                                                      style={{
                                                          display: "flex",
                                                          alignItems: "center",
                                                          gap: "8px",
                                                          width: "100%",
                                                          padding: "8px 10px",
                                                          background: "none",
                                                          border: "none",
                                                          borderRadius: "4px",
                                                          fontSize: "13px",
                                                          fontFamily: "Urbanist, sans-serif",
                                                          color: "var(--danger-solid)",
                                                          cursor: "pointer",
                                                          textAlign: "left",
                                                      }}
                                                      onClick={confirmDeleteCategory}
                                                  >
                                                      <Trash2 size={14} color="var(--danger-solid)" />
                                                      <span>Delete Category</span>
                                                  </button>
                                              </div>
                                            </ActionMenu>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Summary Stats Line */}
                            <div className="boq-room-category-stats-banner">
                                <span className="boq-subcategory-count-pill">
                                    {totalCategoryItems} {totalCategoryItems === 1 ? "Item" : "Items"}
                                </span>
                                <span className="boq-subcategory-subtotal-val">
                                    {formatFullIndianCurrency(totalCategoryAmount)}
                                </span>
                            </div>

                            {/* Divider */}
                            <div className="boq-room-panel-divider" />

                            {/* ── MANDATORY HIERARCHY: Category → Subcategory → Items ── */}
                            <div className="boq-subcategories-stack">
                                {subcategories.length === 0 && (!activeCategory.unassignedItems || activeCategory.unassignedItems.length === 0) ? (
                                    <div className="boq-empty-subcategories-box">
                                        <FolderPlus size={32} className="boq-empty-subcategories-icon" aria-hidden="true" />
                                        <p>No subcategories created in {activeCategory.name} yet</p>
                                        <span>
                                            Organize your items into subcategories (e.g., Wardrobes, Beds, Side Tables)
                                        </span>
                                        <button
                                            type="button"
                                            className="boq-btn-add-subcategory-primary project-create-continue-btn"
                                            style={{ marginTop: "8px" }}
                                            onClick={openSubcategoryPicker}
                                        >
                                            <Plus size={16} />
                                            <span>Add First Subcategory</span>
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        {/* Render Subcategories */}
                                        {subcategories.map((subcat) => {
                                            const subcatItems = subcat.items || [];
                                            const isCollapsed = !!collapsedSubcats[subcat.id];
                                            const subcatAmount = subcatItems.reduce(
                                                (acc, it) => acc + computeItemAmount(it),
                                                0
                                            );

                                            return (
                                                <div key={subcat.id} className="boq-subcategory-card">
                                                    {/* Subcategory Header */}
                                                    <div className="boq-subcategory-header-bar">
                                                        <div
                                                            className="boq-subcategory-header-left"
                                                            onClick={() => toggleSubcatCollapse(subcat.id)}
                                                        >
                                                            {isCollapsed ? (
                                                                <ChevronRight size={18} className="boq-subcategory-toggle-icon" />
                                                            ) : (
                                                                <ChevronDown size={18} className="boq-subcategory-toggle-icon" />
                                                            )}
                                                            <h4 className="boq-subcategory-title-text">{subcat.name}</h4>
                                                            <span className="boq-subcategory-count-pill">
                                                                {subcatItems.length} {subcatItems.length === 1 ? "Item" : "Items"}
                                                            </span>
                                                            <span className="boq-subcategory-subtotal-val">
                                                                {formatFullIndianCurrency(subcatAmount)}
                                                            </span>
                                                        </div>

                                                        {/* Subcategory Header Actions: Add Item, Edit, Delete */}
                                                        <div className="boq-subcategory-header-right">
                                                            {/* Contextual "+ Add Item" Button */}
                                                            <button
                                                                type="button"
                                                                className="boq-btn-add-item-subcategory"
                                                                title={`Add item to ${subcat.name}`}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    openAddItemModal(subcat);
                                                                }}
                                                            >
                                                                <Plus size={15} />
                                                                <span>Add Item</span>
                                                            </button>

                                                            {/* Edit Subcategory */}
                                                            <button
                                                                type="button"
                                                                className="boq-btn-subcat-icon"
                                                                title="Rename Subcategory"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setEditingSubcategory(subcat);
                                                                    setEditSubcategoryName(subcat.name);
                                                                    setShowEditSubcategoryModal(true);
                                                                }}
                                                            >
                                                                <Edit2 size={14} />
                                                            </button>

                                                            {/* Delete Subcategory */}
                                                            <button
                                                                type="button"
                                                                className="boq-btn-subcat-icon delete"
                                                                title="Delete Subcategory"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    confirmDeleteSubcategory(subcat);
                                                                }}
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {/* Subcategory Items Table */}
                                                    {!isCollapsed && (
                                                        <div className="boq-items-table-wrapper">
                                                            {subcatItems.length === 0 ? (
                                                                <div className="boq-empty-items-row">
                                                                    <p style={{ margin: "0 0 6px", fontWeight: 500, fontSize: "14px" }}>
                                                                        No items in {subcat.name} yet.
                                                                    </p>
                                                                    <button
                                                                        type="button"
                                                                        className="boq-btn-add-item-subcategory"
                                                                        onClick={() => openAddItemModal(subcat)}
                                                                    >
                                                                        <Plus size={14} />
                                                                        <span>Add Item</span>
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <table className="boq-items-table">
                                                                    <thead>
                                                                        <tr>
                                                                            <th className="col-num">#</th>
                                                                            <th className="col-item">ITEM</th>
                                                                            <th className="col-unit">UNIT</th>
                                                                            <th className="col-qty">QTY</th>
                                                                            <th className="col-rate">RATE (₹)</th>
                                                                            <th className="col-waste">WASTE (%)</th>
                                                                            <th className="col-tax">TAX (%)</th>
                                                                            <th className="col-amount">AMOUNT (₹)</th>
                                                                            <th className="col-actions"></th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {subcatItems.map((item, idx) => {
                                                                            const itemAmt = computeItemAmount(item);
                                                                            const isMenuOpen = activeItemMenuId === item.id;
                                                                            return (
                                                                                <tr key={item.id}>
                                                                                    <td className="col-num">
                                                                                        <div className="boq-item-num-wrap">
                                                                                            <GripVertical size={14} className="boq-item-drag-handle" />
                                                                                            <span>{idx + 1}</span>
                                                                                        </div>
                                                                                    </td>
                                                                                    <td className="col-item">
                                                                                        <div className="boq-item-identity-cell">
                                                                                            <span className="boq-item-title-text">{item.name}</span>
                                                                                            {item.description && (
                                                                                                <span className="boq-item-spec-text">
                                                                                                    {item.description}
                                                                                                </span>
                                                                                            )}
                                                                                        </div>
                                                                                    </td>
                                                                                    <td className="col-unit">{item.unit || "Nos"}</td>
                                                                                    <td className="col-qty">{quantityCell(item)}</td>
                                                                                    <td className="col-rate">{rateCell(item)}</td>
                                                                                    <td className="col-waste">{item.waste_percent ?? (item as any).wastePercent ?? 0}%</td>
                                                                                    <td className="col-tax">{item.tax_percent ?? (item as any).taxPercent ?? 18}%</td>
                                                                                    <td className="col-amount">
                                                                                        {new Intl.NumberFormat("en-IN").format(itemAmt)}
                                                                                    </td>
                                                                                    <td className="col-actions">
                                                                                        <button
                                                                                            type="button"
                                                                                            className="boq-item-action-trigger"
                                                                                            aria-label="Item actions"
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                const rect = e.currentTarget.getBoundingClientRect();
                                                                                                setItemMenuPosition({
                                                                                                    top: rect.bottom + 4,
                                                                                                    left: Math.max(8, rect.right - 140),
                                                                                                });
                                                                                                setActiveItemMenuId(isMenuOpen ? null : item.id);
                                                                                            }}
                                                                                        >
                                                                                            <MoreHorizontal size={18} />
                                                                                        </button>

                                                                                        {isMenuOpen && (
                                                                                            <ActionMenu>
                                                                                              <div
                                                                                                  style={{
                                                                                                      position: "fixed",
                                                                                                      right: "auto",
                                                                                                      top: `${itemMenuPosition.top}px`,
                                                                                                      left: `${itemMenuPosition.left}px`,
                                                                                                      width: "140px",
                                                                                                      background: "var(--surface-1)",
                                                                                                      border: "1px solid var(--border-default)",
                                                                                                      borderRadius: "8px",
                                                                                                      boxShadow: "0 10px 25px -5px color-mix(in srgb, var(--shadow-black) 10%, transparent)",
                                                                                                      padding: "6px",
                                                                                                      zIndex: 100,
                                                                                                      display: "flex",
                                                                                                      flexDirection: "column",
                                                                                                      gap: "2px",
                                                                                                      textAlign: "left",
                                                                                                  }}
                                                                                                  onClick={(e) => e.stopPropagation()}
                                                                                              >
                                                                                                  <button
                                                                                                      type="button"
                                                                                                      style={{
                                                                                                          display: "flex",
                                                                                                          alignItems: "center",
                                                                                                          gap: "8px",
                                                                                                          width: "100%",
                                                                                                          padding: "7px 10px",
                                                                                                          background: "none",
                                                                                                          border: "none",
                                                                                                          borderRadius: "4px",
                                                                                                          fontSize: "13px",
                                                                                                          fontFamily: "Urbanist, sans-serif",
                                                                                                          color: "var(--text-primary)",
                                                                                                          cursor: "pointer",
                                                                                                          textAlign: "left",
                                                                                                      }}
                                                                                                      onClick={() => {
                                                                                                          setActiveItemMenuId(null);
                                                                                                          openEditItemModal(item);
                                                                                                      }}
                                                                                                  >
                                                                                                      <Edit2 size={14} color="var(--text-tertiary)" />
                                                                                                      <span>Edit Item</span>
                                                                                                  </button>
                                                                                                  <button
                                                                                                      type="button"
                                                                                                      style={{
                                                                                                          display: "flex",
                                                                                                          alignItems: "center",
                                                                                                          gap: "8px",
                                                                                                          width: "100%",
                                                                                                          padding: "7px 10px",
                                                                                                          background: "none",
                                                                                                          border: "none",
                                                                                                          borderRadius: "4px",
                                                                                                          fontSize: "13px",
                                                                                                          fontFamily: "Urbanist, sans-serif",
                                                                                                          color: "var(--danger-solid)",
                                                                                                          cursor: "pointer",
                                                                                                          textAlign: "left",
                                                                                                      }}
                                                                                                      onClick={() => confirmDeleteItem(item)}
                                                                                                  >
                                                                                                      <Trash2 size={14} color="var(--danger-solid)" />
                                                                                                      <span>Remove Item</span>
                                                                                                  </button>
                                                                                              </div>
                                                                                            </ActionMenu>
                                                                                        )}
                                                                                    </td>
                                                                                </tr>
                                                                            );
                                                                        })}
                                                                    </tbody>
                                                                </table>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}

                                        {/* Backward compatibility: Direct category items without a subcategory */}
                                        {activeCategory.unassignedItems && activeCategory.unassignedItems.length > 0 && (
                                            <div className="boq-subcategory-card" style={{ borderColor: "var(--border-strong)" }}>
                                                <div className="boq-subcategory-header-bar" style={{ background: "var(--surface-3)" }}>
                                                    <div className="boq-subcategory-header-left">
                                                        <h4 className="boq-subcategory-title-text" style={{ color: "var(--text-secondary)" }}>
                                                            General / Direct Items
                                                        </h4>
                                                        <span className="boq-subcategory-count-pill" style={{ background: "var(--fill-strong)", color: "var(--text-secondary)" }}>
                                                            {activeCategory.unassignedItems.length} Items
                                                        </span>
                                                    </div>
                                                    <div className="boq-subcategory-header-right">
                                                        <button
                                                            type="button"
                                                            className="boq-btn-add-item-subcategory"
                                                            onClick={() => openAddItemModal(null)}
                                                        >
                                                            <Plus size={15} />
                                                            <span>Add Item</span>
                                                        </button>
                                                    </div>
                                                </div>
                                                <div className="boq-items-table-wrapper">
                                                    <table className="boq-items-table">
                                                        <thead>
                                                            <tr>
                                                                <th className="col-num">#</th>
                                                                <th className="col-item">ITEM</th>
                                                                <th className="col-unit">UNIT</th>
                                                                <th className="col-qty">QTY</th>
                                                                <th className="col-rate">RATE (₹)</th>
                                                                <th className="col-waste">WASTE (%)</th>
                                                                <th className="col-tax">TAX (%)</th>
                                                                <th className="col-amount">AMOUNT (₹)</th>
                                                                <th className="col-actions"></th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {activeCategory.unassignedItems.map((item, idx) => {
                                                                const itemAmt = computeItemAmount(item);
                                                                const isMenuOpen = activeItemMenuId === item.id;
                                                                return (
                                                                    <tr key={item.id}>
                                                                        <td className="col-num">{idx + 1}</td>
                                                                        <td className="col-item">
                                                                            <div className="boq-item-identity-cell">
                                                                                <span className="boq-item-title-text">{item.name}</span>
                                                                                {item.description && (
                                                                                    <span className="boq-item-spec-text">{item.description}</span>
                                                                                )}
                                                                            </div>
                                                                        </td>
                                                                        <td className="col-unit">{item.unit || "Nos"}</td>
                                                                        <td className="col-qty">{quantityCell(item)}</td>
                                                                        <td className="col-rate">{rateCell(item)}</td>
                                                                        <td className="col-waste">{item.waste_percent ?? (item as any).wastePercent ?? 0}%</td>
                                                                        <td className="col-tax">{item.tax_percent ?? (item as any).taxPercent ?? 18}%</td>
                                                                        <td className="col-amount">
                                                                            {new Intl.NumberFormat("en-IN").format(itemAmt)}
                                                                        </td>
                                                                        <td className="col-actions">
                                                                            <button
                                                                                type="button"
                                                                                className="boq-item-action-trigger"
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    const rect = e.currentTarget.getBoundingClientRect();
                                                                                    setItemMenuPosition({
                                                                                        top: rect.bottom + 4,
                                                                                        left: Math.max(8, rect.right - 140),
                                                                                    });
                                                                                    setActiveItemMenuId(isMenuOpen ? null : item.id);
                                                                                }}
                                                                            >
                                                                                <MoreHorizontal size={18} />
                                                                            </button>
                                                                            {isMenuOpen && (
                                                                                <ActionMenu>
                                                                                  <div
                                                                                      style={{
                                                                                          position: "fixed",
                                                                                          right: "auto",
                                                                                          top: `${itemMenuPosition.top}px`,
                                                                                          left: `${itemMenuPosition.left}px`,
                                                                                          width: "140px",
                                                                                          background: "var(--surface-1)",
                                                                                          border: "1px solid var(--border-default)",
                                                                                          borderRadius: "8px",
                                                                                          padding: "6px",
                                                                                          zIndex: 100,
                                                                                      }}
                                                                                  >
                                                                                      <button
                                                                                          type="button"
                                                                                          style={{ width: "100%", padding: "6px", border: "none", background: "none", textAlign: "left", cursor: "pointer" }}
                                                                                          onClick={() => {
                                                                                              setActiveItemMenuId(null);
                                                                                              openEditItemModal(item);
                                                                                          }}
                                                                                      >
                                                                                          Edit Item
                                                                                      </button>
                                                                                      <button
                                                                                          type="button"
                                                                                          style={{ width: "100%", padding: "6px", border: "none", background: "none", color: "var(--danger-solid)", textAlign: "left", cursor: "pointer" }}
                                                                                          onClick={() => confirmDeleteItem(item)}
                                                                                      >
                                                                                          Remove Item
                                                                                      </button>
                                                                                  </div>
                                                                                </ActionMenu>
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>

                            {totalCategoryItems > 0 && (
                            <>
                            {/* Category Subtotal / Summary Row (Figma Frame 63) */}
                            <div
                                style={{
                                    width: "100%",
                                    height: "36px",
                                    background: "var(--tint-blue-3)",
                                    borderRadius: "8px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    padding: "0 16px",
                                    boxSizing: "border-box",
                                    fontFamily: "Urbanist, sans-serif",
                                    fontWeight: 600,
                                    fontSize: "14px",
                                    color: "var(--text-primary)",
                                    marginTop: "8px",
                                }}
                            >
                                <span style={{ textTransform: "uppercase" }}>
                                    TOTAL ({totalCategoryItems} {totalCategoryItems === 1 ? "ITEM" : "ITEMS"})
                                </span>
                                <div style={{ display: "flex", gap: "24px", alignItems: "center" }}>
                                    <span>QTY: {totalCategoryQty}</span>
                                    <span>{formatFullIndianCurrency(totalCategoryAmount)}</span>
                                </div>
                            </div>

                            {/* Pagination Footer (Figma Frame 2147225166) */}
                            <div className="boq-room-pagination-bar">
                                <span className="boq-room-total-items-tag">
                                    Total Items: {totalCategoryItems}
                                </span>

                                <div className="boq-room-pagination-controls">
                                    <button
                                        type="button"
                                        className="boq-room-page-btn"
                                        disabled={page <= 1}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        aria-label="Previous Page"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>

                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                                        <button
                                            key={p}
                                            type="button"
                                            className={`boq-room-page-btn ${p === page ? "active" : ""}`}
                                            onClick={() => setPage(p)}
                                        >
                                            {p}
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        className="boq-room-page-btn"
                                        disabled={page >= totalPages}
                                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                        aria-label="Next Page"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>

                                <div className="boq-room-page-size-wrap">
                                    <span>Show per Page:</span>
                                    <select
                                        className="boq-room-page-size-select"
                                        value={pageSize}
                                        onChange={(e) => {
                                            setPageSize(Number(e.target.value));
                                            setPage(1);
                                        }}
                                    >
                                        <option value={10}>10</option>
                                        <option value={20}>20</option>
                                        <option value={50}>50</option>
                                    </select>
                                </div>
                            </div>
                            </>
                            )}
                        </>
                    ) : (
                        <div style={{ textAlign: "center", padding: "60px 20px", width: "100%", color: "var(--text-tertiary)" }}>
                            <p style={{ fontSize: "16px", fontWeight: 600, color: "var(--text-primary)" }}>
                                No category selected
                            </p>
                            <p style={{ fontSize: "14px", margin: "4px 0 16px" }}>
                                Select a category from the left panel or click "{categories.length === 0 ? "Add Categories" : "Add More Categories"}".
                            </p>
                            <button
                                type="button"
                                className="boq-btn-add-more-category"
                                style={{ maxWidth: "240px", margin: "0 auto" }}
                                onClick={openAddCategoryModal}
                            >
                                <Plus size={18} />
                                <span>Add Category</span>
                            </button>
                        </div>
                    )}
                </main>
            </div>

            {/* ── MODALS ── */}

            {/* 1. Add Categories */}
            {showAddCategoryModal && (
                <AddCategoriesModal
                    roomName={room.name}
                    existingNames={categories.map((c) => c.name)}
                    saving={loadingAction}
                    error={feedbackError}
                    onClose={() => setShowAddCategoryModal(false)}
                    onSubmit={handleAddCategories}
                />
            )}

            {/* 2. Edit Category Modal */}
            {showEditCategoryModal && (
                <div className="boq-modal-backdrop" onClick={() => setShowEditCategoryModal(false)}>
                    <div className="boq-create-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "440px" }}>
                        <div className="boq-create-header">
                            <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "var(--text-primary)" }}>
                                Rename Category
                            </h3>
                            <button
                                type="button"
                                className="boq-close-button"
                                onClick={() => setShowEditCategoryModal(false)}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleUpdateCategory} style={{ marginTop: "16px" }}>
                            <div className="boq-form-field" style={{ marginBottom: "20px" }}>
                                <label className="boq-form-label">Category Name *</label>
                                <input
                                    type="text"
                                    className="boq-form-input"
                                    value={editCategoryName}
                                    onChange={(e) => setEditCategoryName(e.target.value)}
                                    autoFocus
                                    required
                                />
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                                <button
                                    type="button"
                                    className="boq-btn-modal-cancel"
                                    onClick={() => setShowEditCategoryModal(false)}
                                    disabled={loadingAction}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="boq-btn-modal-submit"
                                    disabled={loadingAction || !editCategoryName.trim()}
                                >
                                    {loadingAction ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* 3. Add Subcategory Modal */}
            {showAddSubcategoryModal && activeCategory && (
                <div className="boq-modal-backdrop" onClick={() => setShowAddSubcategoryModal(false)}>
                    <div className="boq-create-modal boq-category-form-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "480px" }}>
                        <div className="boq-create-header">
                            <div>
                                <h3 className="boq-category-form-title" style={{ margin: 0 }}>
                                    Add Subcategory
                                </h3>
                                <p style={{ margin: "4px 0 0", color: "var(--text-tertiary)" }}>
                                    Parent: <strong>{room.name} → {activeCategory.name}</strong>
                                </p>
                            </div>
                            <button
                                type="button"
                                className="boq-close-button"
                                onClick={() => setShowAddSubcategoryModal(false)}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubcategory} className="boq-category-form" style={{ marginTop: "16px" }}>
                            <div className="boq-category-form-field" style={{ marginBottom: "14px" }}>
                                <label className="boq-category-form-label">Subcategory Name *</label>
                                <input
                                    type="text"
                                    className="boq-category-form-control"
                                    placeholder="e.g. Wardrobes, Beds, Side Tables, Lighting"
                                    value={newSubcategoryName}
                                    onChange={(e) => setNewSubcategoryName(e.target.value)}
                                    autoFocus
                                    required
                                />
                            </div>

                            <div className="boq-category-form-field" style={{ marginBottom: "20px" }}>
                                <label className="boq-category-form-label">Description (Optional)</label>
                                <input
                                    type="text"
                                    className="boq-category-form-control"
                                    placeholder="e.g. Storage units & closets"
                                    value={newSubcategoryDesc}
                                    onChange={(e) => setNewSubcategoryDesc(e.target.value)}
                                />
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                                <button
                                    type="button"
                                    className="project-create-cancel-btn"
                                    onClick={() => setShowAddSubcategoryModal(false)}
                                    disabled={loadingAction}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="project-create-continue-btn"
                                    disabled={loadingAction || !newSubcategoryName.trim()}
                                >
                                    {loadingAction ? (
                                        <span className="boq-addcat-saving"><Spinner size={16} /> Adding...</span>
                                    ) : "Add Subcategory"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* 4. Edit Subcategory Modal */}
            {showEditSubcategoryModal && editingSubcategory && (
                <div className="boq-modal-backdrop" onClick={() => setShowEditSubcategoryModal(false)}>
                    <div className="boq-create-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "440px" }}>
                        <div className="boq-create-header">
                            <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "var(--text-primary)" }}>
                                Rename Subcategory
                            </h3>
                            <button
                                type="button"
                                className="boq-close-button"
                                onClick={() => setShowEditSubcategoryModal(false)}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleUpdateSubcategory} style={{ marginTop: "16px" }}>
                            <div className="boq-form-field" style={{ marginBottom: "20px" }}>
                                <label className="boq-form-label">Subcategory Name *</label>
                                <input
                                    type="text"
                                    className="boq-form-input"
                                    value={editSubcategoryName}
                                    onChange={(e) => setEditSubcategoryName(e.target.value)}
                                    autoFocus
                                    required
                                />
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                                <button
                                    type="button"
                                    className="boq-btn-modal-cancel"
                                    onClick={() => setShowEditSubcategoryModal(false)}
                                    disabled={loadingAction}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="boq-btn-modal-submit"
                                    disabled={loadingAction || !editSubcategoryName.trim()}
                                >
                                    {loadingAction ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showSubcategoryPicker && activeCategory && (
                <PickSubcategoriesModal
                    categoryName={activeCategory.name}
                    options={subcategoryChoices}
                    saving={loadingAction}
                    error={feedbackError}
                    onClose={() => setShowSubcategoryPicker(false)}
                    onCustom={openCustomSubcategory}
                    onSubmit={(names) => void addPicked(
                        `/api/v1/boqs/${activeBoq.id}/categories/${activeCategory.id}/subcategories`,
                        names.map((name) => ({ name })),
                        "sub-category",
                        () => setShowSubcategoryPicker(false),
                    )}
                />
            )}

            {itemPicker && activeCategory && (
                <PickItemsDrawer
                    categoryIds={itemCategories(costingCategories, activeCategory.name, itemPicker.sub?.name).map((c) => c.id)}
                    context={`${activeCategory.name}${itemPicker.sub ? ` → ${itemPicker.sub.name}` : ""}`}
                    saving={loadingAction}
                    error={feedbackError}
                    onClose={() => setItemPicker(null)}
                    onNewItem={() => {
                        const { sub } = itemPicker;
                        setItemPicker(null);
                        openNewItemForm(sub);
                    }}
                    onSubmit={(picked: PickerItem[]) => void addPicked(
                        `/api/v1/boqs/${activeBoq.id}/categories/${activeCategory.id}/items`,
                        picked.map((item) => pickedItemPayload(item, costingCategories, itemPicker.sub)),
                        "item",
                        () => setItemPicker(null),
                    )}
                />
            )}

            {/* 5. Add Item Modal (Contextual to Selected Subcategory) */}
            {showAddItemModal && activeCategory && (
                <div className="boq-modal-backdrop boq-costing-form-backdrop" onClick={() => setShowAddItemModal(false)}>
                    <div className="boq-create-modal boq-costing-form-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "540px" }}>
                        <div className="boq-create-header">
                            <div>
                                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "var(--text-primary)" }}>
                                    Add New Item
                                </h3>
                                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "var(--text-tertiary)" }}>
                                    Context: <strong>{room.name} → {activeCategory.name}</strong>
                                    {targetSubcategoryForAdd ? ` → ${targetSubcategoryForAdd.name}` : ""}
                                </p>
                            </div>
                            <button
                                type="button"
                                className="boq-close-button"
                                onClick={() => setShowAddItemModal(false)}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveItem} style={{ marginTop: "16px" }}>
                            <div className="boq-form-field" style={{ marginBottom: "12px" }}>
                                <label className="boq-form-label">Item Name *</label>
                                <input
                                    type="text"
                                    className="boq-form-input"
                                    placeholder="e.g. Full Height Wardrobe, King Size Bed"
                                    value={itemName}
                                    onChange={(e) => setItemName(e.target.value)}
                                    autoFocus
                                    required
                                />
                            </div>

                            <div className="boq-form-field" style={{ marginBottom: "12px" }}>
                                <label className="boq-form-label">Specification / Description</label>
                                <input
                                    type="text"
                                    className="boq-form-input"
                                    placeholder="e.g. 19mm BWP ply. laminate finish"
                                    value={itemSpec}
                                    onChange={(e) => setItemSpec(e.target.value)}
                                />
                            </div>

                            {subcategories.length > 0 && (
                                <div className="boq-form-field" style={{ marginBottom: "12px" }}>
                                    <label className="boq-form-label">Subcategory</label>
                                    <select
                                        className="boq-form-input"
                                        value={addItemSubcatId}
                                        onChange={(e) => {
                                            setAddItemSubcatId(e.target.value);
                                            const sub = subcategories.find((s) => s.id === e.target.value);
                                            setTargetSubcategoryForAdd(sub || null);
                                        }}
                                    >
                                        <option value="">General / Direct (No Subcategory)</option>
                                        {subcategories.map((sub) => (
                                            <option key={sub.id} value={sub.id}>
                                                {sub.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                                <div className="boq-form-field">
                                    <label className="boq-form-label">Unit</label>
                                    <select
                                        className="boq-form-input"
                                        value={itemUnit}
                                        onChange={(e) => setItemUnit(e.target.value)}
                                    >
                                        <option value="Sq.ft">Sq.ft</option>
                                        <option value="Nos">Nos</option>
                                        <option value="Rft">Rft</option>
                                        <option value="Set">Set</option>
                                        <option value="L.S">L.S</option>
                                        <option value="Kg">Kg</option>
                                    </select>
                                </div>
                                <div className="boq-form-field">
                                    <label className="boq-form-label">Quantity *</label>
                                    <input
                                        type="number"
                                        className="boq-form-input"
                                        min="0.01"
                                        step="any"
                                        value={itemQty}
                                        onChange={(e) => setItemQty(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                                <div className="boq-form-field">
                                    <label className="boq-form-label">Rate (₹) *</label>
                                    <input
                                        type="number"
                                        className="boq-form-input"
                                        min="0"
                                        step="any"
                                        value={itemRate}
                                        onChange={(e) => setItemRate(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="boq-form-field">
                                    <label className="boq-form-label">Waste (%)</label>
                                    <input
                                        type="number"
                                        className="boq-form-input"
                                        min="0"
                                        max="100"
                                        value={itemWaste}
                                        onChange={(e) => setItemWaste(e.target.value)}
                                    />
                                </div>
                                <div className="boq-form-field">
                                    <label className="boq-form-label">Tax (%)</label>
                                    <input
                                        type="number"
                                        className="boq-form-input"
                                        min="0"
                                        max="100"
                                        value={itemTax}
                                        onChange={(e) => setItemTax(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Live Amount Calculation Preview */}
                            <div
                                style={{
                                    padding: "10px 14px",
                                    background: "var(--surface-2)",
                                    border: "1px solid var(--border-default)",
                                    borderRadius: "6px",
                                    marginBottom: "20px",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                }}
                            >
                                <span style={{ fontSize: "13px", color: "var(--text-tertiary)", fontWeight: 500 }}>
                                    Estimated Amount (Qty × Rate + Waste + Tax):
                                </span>
                                <strong style={{ fontSize: "16px", color: "var(--success-solid)" }}>
                                    {formatFullIndianCurrency(liveItemAmount)}
                                </strong>
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                                <button
                                    type="button"
                                    className="boq-btn-modal-cancel"
                                    onClick={() => setShowAddItemModal(false)}
                                    disabled={loadingAction}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="boq-btn-modal-submit"
                                    disabled={loadingAction || !itemName.trim()}
                                >
                                    {loadingAction ? "Adding..." : "Add Item"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* 6. Edit Item Modal */}
            {showEditItemModal && editingItem && (
                <div className="boq-modal-backdrop" onClick={() => setShowEditItemModal(false)}>
                    <div className="boq-create-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "540px" }}>
                        <div className="boq-create-header">
                            <div>
                                <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "var(--text-primary)" }}>
                                    Edit Item
                                </h3>
                                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "var(--text-tertiary)" }}>
                                    Update details for <strong>{editingItem.name}</strong>
                                </p>
                            </div>
                            <button
                                type="button"
                                className="boq-close-button"
                                onClick={() => setShowEditItemModal(false)}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleUpdateItem} style={{ marginTop: "16px" }}>
                            <div className="boq-form-field" style={{ marginBottom: "12px" }}>
                                <label className="boq-form-label">Item Name *</label>
                                <input
                                    type="text"
                                    className="boq-form-input"
                                    value={itemName}
                                    onChange={(e) => setItemName(e.target.value)}
                                    autoFocus
                                    required
                                />
                            </div>

                            <div className="boq-form-field" style={{ marginBottom: "12px" }}>
                                <label className="boq-form-label">Specification / Description</label>
                                <input
                                    type="text"
                                    className="boq-form-input"
                                    value={itemSpec}
                                    onChange={(e) => setItemSpec(e.target.value)}
                                />
                            </div>

                            {subcategories.length > 0 && (
                                <div className="boq-form-field" style={{ marginBottom: "12px" }}>
                                    <label className="boq-form-label">Subcategory</label>
                                    <select
                                        className="boq-form-input"
                                        value={editItemSubcatId}
                                        onChange={(e) => setEditItemSubcatId(e.target.value)}
                                    >
                                        <option value="">General / Direct (No Subcategory)</option>
                                        {subcategories.map((sub) => (
                                            <option key={sub.id} value={sub.id}>
                                                {sub.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                                <div className="boq-form-field">
                                    <label className="boq-form-label">Unit</label>
                                    <select
                                        className="boq-form-input"
                                        value={itemUnit}
                                        onChange={(e) => setItemUnit(e.target.value)}
                                    >
                                        <option value="Sq.ft">Sq.ft</option>
                                        <option value="Nos">Nos</option>
                                        <option value="Rft">Rft</option>
                                        <option value="Set">Set</option>
                                        <option value="L.S">L.S</option>
                                        <option value="Kg">Kg</option>
                                    </select>
                                </div>
                                <div className="boq-form-field">
                                    <label className="boq-form-label">Quantity *</label>
                                    <input
                                        type="number"
                                        className="boq-form-input"
                                        min="0.01"
                                        step="any"
                                        value={itemQty}
                                        onChange={(e) => setItemQty(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                                <div className="boq-form-field">
                                    <label className="boq-form-label">Rate (₹) *</label>
                                    <input
                                        type="number"
                                        className="boq-form-input"
                                        min="0"
                                        step="any"
                                        value={itemRate}
                                        onChange={(e) => setItemRate(e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="boq-form-field">
                                    <label className="boq-form-label">Waste (%)</label>
                                    <input
                                        type="number"
                                        className="boq-form-input"
                                        min="0"
                                        max="100"
                                        value={itemWaste}
                                        onChange={(e) => setItemWaste(e.target.value)}
                                    />
                                </div>
                                <div className="boq-form-field">
                                    <label className="boq-form-label">Tax (%)</label>
                                    <input
                                        type="number"
                                        className="boq-form-input"
                                        min="0"
                                        max="100"
                                        value={itemTax}
                                        onChange={(e) => setItemTax(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Live Amount Calculation Preview */}
                            <div
                                style={{
                                    padding: "10px 14px",
                                    background: "var(--surface-2)",
                                    border: "1px solid var(--border-default)",
                                    borderRadius: "6px",
                                    marginBottom: "20px",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                }}
                            >
                                <span style={{ fontSize: "13px", color: "var(--text-tertiary)", fontWeight: 500 }}>
                                    Estimated Amount (Qty × Rate + Waste + Tax):
                                </span>
                                <strong style={{ fontSize: "16px", color: "var(--success-solid)" }}>
                                    {formatFullIndianCurrency(liveItemAmount)}
                                </strong>
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                                <button
                                    type="button"
                                    className="boq-btn-modal-cancel"
                                    onClick={() => setShowEditItemModal(false)}
                                    disabled={loadingAction}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="boq-btn-modal-submit"
                                    disabled={loadingAction || !itemName.trim()}
                                >
                                    {loadingAction ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* 7. Delete Confirmation Modal */}
            {deleteTarget && (
                <div className="boq-modal-backdrop" onClick={() => setDeleteTarget(null)}>
                    <div className="boq-create-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "440px" }}>
                        <div className="boq-create-header">
                            <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "var(--danger-solid)" }}>
                                Delete {deleteTarget.type === "category" ? "Category" : deleteTarget.type === "subcategory" ? "Subcategory" : "Item"}
                            </h3>
                            <button
                                type="button"
                                className="boq-close-button"
                                onClick={() => setDeleteTarget(null)}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div style={{ marginTop: "14px", color: "var(--text-body)", fontSize: "14px", lineHeight: "150%" }}>
                            <p style={{ margin: "0 0 10px" }}>
                                Are you sure you want to delete <strong>"{deleteTarget.name}"</strong>?
                            </p>
                            {deleteTarget.count !== undefined && deleteTarget.count > 0 && (
                                <p style={{ margin: "0 0 10px", color: "var(--danger-fg)", background: "var(--danger-bg)", padding: "8px 12px", borderRadius: "6px" }}>
                                    Warning: This will also permanently delete all {deleteTarget.count} items contained inside it!
                                </p>
                            )}
                            <p style={{ margin: 0, color: "var(--text-tertiary)", fontSize: "13px" }}>
                                This action cannot be undone.
                            </p>
                        </div>

                        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
                            <button
                                type="button"
                                className="boq-btn-modal-cancel"
                                onClick={() => setDeleteTarget(null)}
                                disabled={loadingAction}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                style={{
                                    height: "38px",
                                    padding: "0 16px",
                                    background: "var(--danger-fill)",
                                    color: "var(--on-brand)",
                                    border: "none",
                                    borderRadius: "6px",
                                    fontWeight: 600,
                                    fontSize: "14px",
                                    cursor: "pointer",
                                }}
                                disabled={loadingAction}
                                onClick={() => {
                                    if (deleteTarget.type === "category") handleDeleteCategoryExecution();
                                    else if (deleteTarget.type === "subcategory") handleDeleteSubcategoryExecution();
                                    else handleDeleteItemExecution();
                                }}
                            >
                                {loadingAction ? "Deleting..." : "Delete Permanently"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
