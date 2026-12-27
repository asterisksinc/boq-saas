"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Plus, X } from "lucide-react";
import { getCostingCategories } from "@/lib/api/costing";
import { categoryOptions } from "@/lib/boq/categoryChecklist";
import { Spinner } from "@/components/Preloader";

interface AddCategoriesModalProps {
    roomName: string;
    /** Categories the room already has; their cards cannot be picked again */
    existingNames: string[];
    saving: boolean;
    error: string;
    onClose: () => void;
    onSubmit: (names: string[]) => void;
}

const key = (name: string) => name.trim().toLowerCase();

/** Figma #99, #102, #103, #104: tick several categories, or type your own, then add them together. */
export default function AddCategoriesModal({ roomName, existingNames, saving, error, onClose, onSubmit }: AddCategoriesModalProps) {
    const [options, setOptions] = useState<string[]>(() => categoryOptions([]));
    const [custom, setCustom] = useState<string[]>([]);
    const [selected, setSelected] = useState<string[]>([]);
    /** null shows the cards; a string is the title being typed for a new one */
    const [draft, setDraft] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        // The system list shows at once; the workspace's own categories join it if they load
        getCostingCategories({ pageSize: 100, seed: false })
            .then((res) => {
                if (!cancelled) setOptions(categoryOptions(res.items));
            })
            .catch(() => undefined);
        return () => {
            cancelled = true;
        };
    }, []);

    const taken = new Set(existingNames.map(key));
    const cards = [...options, ...custom.filter((name) => !options.some((o) => key(o) === key(name)))];
    const toggle = (name: string) =>
        setSelected((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));

    const addDraft = (e: React.FormEvent) => {
        e.preventDefault();
        const title = draft?.trim();
        if (!title) return;
        // Typing the name of an existing card ticks that card
        const match = cards.find((c) => key(c) === key(title));
        const name = match ?? title;
        if (!match) setCustom((prev) => [...prev, name]);
        if (!taken.has(key(name))) setSelected((prev) => (prev.includes(name) ? prev : [...prev, name]));
        setDraft(null);
    };

    return (
        <div className="boq-modal-backdrop" onClick={onClose}>
            <div className="boq-create-modal boq-addcat-modal" onClick={(e) => e.stopPropagation()}>
                <div className="boq-addcat-header">
                    <div>
                        <h3>{draft === null ? "Add Categories" : "New Category"}</h3>
                        <p>
                            Create new category for <strong>{roomName}</strong>
                        </p>
                    </div>
                    <button type="button" className="boq-close-button" aria-label="Close" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                {error && <p className="boq-addcat-error" role="alert">{error}</p>}

                {draft === null ? (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            onSubmit(selected);
                        }}
                    >
                        <fieldset className="boq-addcat-field">
                            <legend>Choose Categories to Add *</legend>
                            <div className="boq-addcat-grid">
                                {cards.map((name) => {
                                    const added = taken.has(key(name));
                                    const checked = added || selected.includes(name);
                                    return (
                                        <label key={name} className={`boq-addcat-card ${checked ? "checked" : ""} ${added ? "added" : ""}`}>
                                            <input type="checkbox" checked={checked} disabled={added || saving} onChange={() => toggle(name)} />
                                            <span>{name}</span>
                                            {added && <small>Added</small>}
                                        </label>
                                    );
                                })}
                                <button type="button" className="boq-addcat-card boq-addcat-new" onClick={() => setDraft("")} disabled={saving}>
                                    <Plus size={18} />
                                    <span>Category</span>
                                </button>
                            </div>
                        </fieldset>
                        <div className="boq-addcat-footer">
                            <button type="button" className="project-create-cancel-btn" onClick={onClose} disabled={saving}>
                                Cancel
                            </button>
                            <button type="submit" className="project-create-continue-btn" disabled={saving || selected.length === 0}>
                                {saving ? (
                                    <span className="boq-addcat-saving"><Spinner size={16} /> Adding...</span>
                                ) : selected.length > 1 ? `Add ${selected.length} Categories` : "Add Category"}
                            </button>
                        </div>
                    </form>
                ) : (
                    <form onSubmit={addDraft}>
                        <label className="boq-category-form-label" htmlFor="boq-addcat-title">Category Title *</label>
                        {/* Figma #105 (frame 640:9481): suggestions behind a chevron, or type your own */}
                        <div className="boq-addcat-title-wrap">
                            <input
                                id="boq-addcat-title"
                                list="boq-addcat-titles"
                                className="boq-category-form-control"
                                placeholder="Enter Title"
                                maxLength={120}
                                value={draft}
                                autoFocus
                                required
                                onChange={(e) => setDraft(e.target.value)}
                            />
                            <ChevronDown size={18} aria-hidden="true" />
                        </div>
                        <datalist id="boq-addcat-titles">
                            {cards.filter((name) => !taken.has(key(name))).map((name) => <option key={name} value={name} />)}
                        </datalist>
                        <div className="boq-addcat-footer">
                            <button type="button" className="boq-addcat-back" onClick={() => setDraft(null)}>
                                Back
                            </button>
                            <button type="button" className="project-create-cancel-btn" onClick={onClose}>
                                Cancel
                            </button>
                            <button type="submit" className="project-create-continue-btn" disabled={!draft.trim()}>
                                Create Category
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
