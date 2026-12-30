"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

interface BoqMultiSelectProps {
    options: { id: string; name: string }[];
    selected: string[];
    disabled?: boolean;
    emptyText: string;
    onChange: (ids: string[]) => void;
}

/** Figma #134: one dropdown to tick the BOQs to bring into a proposal. */
export default function BoqMultiSelect({ options, selected, disabled, emptyText, onChange }: BoqMultiSelectProps) {
    const [open, setOpen] = useState(false);
    const wrap = useRef<HTMLDivElement>(null);
    const chosen = options.filter((o) => selected.includes(o.id));

    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent) => {
            if (!wrap.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", close);
        return () => document.removeEventListener("mousedown", close);
    }, [open]);

    if (options.length === 0) return <p className="proposal-boq-empty">{emptyText}</p>;

    return (
        <div className="proposal-boq-select" ref={wrap} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
            <button type="button" className="proposal-boq-select-button" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
                <span>{chosen.length === 0 ? "Select BOQs" : chosen.length === 1 ? chosen[0].name : `${chosen.length} BOQs selected`}</span>
                <ChevronDown size={16} />
            </button>
            {open && (
                <div className="proposal-boq-select-list">
                    {options.map((o) => (
                        <label key={o.id}>
                            <input
                                type="checkbox"
                                checked={selected.includes(o.id)}
                                disabled={disabled}
                                onChange={(e) => onChange(e.target.checked ? [...selected, o.id] : selected.filter((id) => id !== o.id))}
                            />
                            <span>{o.name}</span>
                        </label>
                    ))}
                </div>
            )}
        </div>
    );
}
