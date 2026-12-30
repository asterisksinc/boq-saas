"use client";

import { useEffect, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { getCostingItems } from "@/lib/api/costing";
import { formatFullIndianCurrency } from "@/lib/domain/boq-data";
import { sellingRate, type PickerItem } from "@/lib/boq/pickers";
import { Spinner } from "@/components/Preloader";

interface PickItemsDrawerProps {
    /** Costing categories to list; empty when none has this name */
    categoryIds: string[];
    context: string;
    saving: boolean;
    error: string;
    onClose: () => void;
    onNewItem: () => void;
    onSubmit: (items: PickerItem[]) => void;
}

/** Figma #115 (frame 642:10022): tick library items and add them together. */
export default function PickItemsDrawer({ categoryIds, context, saving, error, onClose, onNewItem, onSubmit }: PickItemsDrawerProps) {
    const [items, setItems] = useState<PickerItem[] | null>(null);
    const [loadError, setLoadError] = useState("");
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<string[]>([]);
    const ids = categoryIds.join(",");

    useEffect(() => {
        let cancelled = false;
        const load = async (categoryId: string) => {
            const found: PickerItem[] = [];
            for (let page = 1; ; page += 1) {
                const res = await getCostingItems({ categoryId, page, pageSize: 100 });
                found.push(...((res.items ?? []) as PickerItem[]));
                if ((res.items ?? []).length < 100) return found;
            }
        };
        Promise.all(ids ? ids.split(",").map(load) : [])
            .then((lists) => { if (!cancelled) setItems(lists.flat()); })
            .catch(() => { if (!cancelled) { setItems([]); setLoadError("The item library could not be loaded."); } });
        return () => { cancelled = true; };
    }, [ids]);

    const q = query.trim().toLowerCase();
    const shown = (items ?? []).filter((item) => !q || `${item.name} ${item.spec ?? ""} ${item.preferred_vendor ?? ""}`.toLowerCase().includes(q));
    const toggle = (id: string) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

    return (
        <div className="boq-picker-backdrop" onClick={saving ? undefined : onClose}>
            <aside className="boq-picker-drawer dialog-panel" role="dialog" aria-label="Select Items" onClick={(e) => e.stopPropagation()}>
                <div className="boq-picker-header">
                    <div>
                        <h3>Select Items</h3>
                        <p>{items === null ? context : `${items.length} item${items.length === 1 ? "" : "s"} · ${context}`}</p>
                    </div>
                    <button type="button" className="boq-close-button" aria-label="Close" onClick={onClose} disabled={saving}>
                        <X size={18} />
                    </button>
                </div>
                {(error || loadError) && <p className="boq-addcat-error" role="alert">{error || loadError}</p>}
                <div className="boq-picker-body">
                    <div className="boq-picker-toolbar">
                        <label className="boq-picker-search">
                            <Search size={16} aria-hidden="true" />
                            <input placeholder="Select item..." value={query} onChange={(e) => setQuery(e.target.value)} />
                        </label>
                        <button type="button" className="boq-picker-new" onClick={onNewItem} disabled={saving}>
                            New Item <Plus size={16} />
                        </button>
                    </div>
                    <div className="boq-picker-list">
                        {items === null ? (
                            <div className="boq-picker-empty"><Spinner size={24} /></div>
                        ) : shown.length === 0 ? (
                            <p className="boq-picker-empty">{items.length === 0 ? "No library items for this category yet. Use New Item." : "No items match your search."}</p>
                        ) : shown.map((item) => (
                            <label key={item.id} className={`boq-picker-row ${selected.includes(item.id) ? "checked" : ""}`}>
                                <input type="checkbox" checked={selected.includes(item.id)} disabled={saving} onChange={() => toggle(item.id)} />
                                <span className="boq-picker-name">
                                    {item.name}
                                    <small>{[item.spec, item.preferred_vendor].filter(Boolean).join(" | ")}</small>
                                </span>
                                <span>{formatFullIndianCurrency(sellingRate(item))}/{item.unit || "Nos"}</span>
                            </label>
                        ))}
                    </div>
                </div>
                <div className="boq-picker-footer">
                    <button type="button" className="project-create-cancel-btn" onClick={onClose} disabled={saving}>Back</button>
                    <button
                        type="button"
                        className="project-create-continue-btn"
                        disabled={saving || selected.length === 0}
                        onClick={() => onSubmit((items ?? []).filter((item) => selected.includes(item.id)))}
                    >
                        {saving ? <span className="boq-addcat-saving"><Spinner size={16} /> Adding...</span> : "Add Items"}
                    </button>
                </div>
            </aside>
        </div>
    );
}
