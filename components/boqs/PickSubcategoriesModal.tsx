"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Spinner } from "@/components/Preloader";

interface PickSubcategoriesModalProps {
    categoryName: string;
    options: string[];
    saving: boolean;
    error: string;
    onClose: () => void;
    /** Type a sub-category that is not on the list */
    onCustom: () => void;
    onSubmit: (names: string[]) => void;
}

/** Figma #114: tick the category's sub-categories and add them together. */
export default function PickSubcategoriesModal({ categoryName, options, saving, error, onClose, onCustom, onSubmit }: PickSubcategoriesModalProps) {
    const [selected, setSelected] = useState<string[]>([]);
    const toggle = (name: string) => setSelected((prev) => (prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]));

    return (
        <div className="boq-modal-backdrop" onClick={saving ? undefined : onClose}>
            <div className="boq-create-modal boq-addcat-modal" onClick={(e) => e.stopPropagation()}>
                <div className="boq-addcat-header">
                    <div>
                        <h3>Add Sub-categories</h3>
                        <p>Choose sub-categories for <strong>{categoryName}</strong></p>
                    </div>
                    <button type="button" className="boq-close-button" aria-label="Close" onClick={onClose} disabled={saving}>
                        <X size={18} />
                    </button>
                </div>
                {error && <p className="boq-addcat-error" role="alert">{error}</p>}
                <form onSubmit={(e) => { e.preventDefault(); onSubmit(selected); }}>
                    <fieldset className="boq-addcat-field">
                        <legend>Choose Sub-categories to Add *</legend>
                        <div className="boq-addcat-grid">
                            {options.map((name) => (
                                <label key={name} className={`boq-addcat-card ${selected.includes(name) ? "checked" : ""}`}>
                                    <input type="checkbox" checked={selected.includes(name)} disabled={saving} onChange={() => toggle(name)} />
                                    <span>{name}</span>
                                </label>
                            ))}
                            <button type="button" className="boq-addcat-card boq-addcat-new" onClick={onCustom} disabled={saving}>
                                <Plus size={18} />
                                <span>Sub-category</span>
                            </button>
                        </div>
                    </fieldset>
                    <div className="boq-addcat-footer">
                        <button type="button" className="project-create-cancel-btn" onClick={onClose} disabled={saving}>Cancel</button>
                        <button type="submit" className="project-create-continue-btn" disabled={saving || selected.length === 0}>
                            {saving ? <span className="boq-addcat-saving"><Spinner size={16} /> Adding...</span>
                                : selected.length > 1 ? `Add ${selected.length} Sub-categories` : "Add Sub-category"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
