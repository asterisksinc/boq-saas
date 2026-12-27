"use client";

import { useRef, useState } from "react";

interface InlineNumberCellProps {
    value: number;
    /** What is being edited, for screen readers: "Quantity of Panel" */
    label: string;
    display: string;
    allowZero?: boolean;
    onSave: (next: number) => Promise<void>;
    onInvalid: (message: string) => void;
}

/** A table value that turns into a field on click (figma #117). */
export default function InlineNumberCell({ value, label, display, allowZero, onSave, onInvalid }: InlineNumberCellProps) {
    const [draft, setDraft] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const cancelled = useRef(false);

    // Enter, Escape and clicking away all end in blur, so there is one save path
    const commit = async () => {
        const text = draft?.trim() ?? "";
        setDraft(null);
        if (cancelled.current) return;
        const next = Number(text);
        if (!text || !Number.isFinite(next) || next < 0 || (!allowZero && next === 0)) {
            onInvalid(`${label} must be ${allowZero ? "zero or more" : "more than zero"}.`);
            return;
        }
        if (next === value) return;
        setSaving(true);
        try {
            await onSave(next);
        } finally {
            setSaving(false);
        }
    };

    if (draft !== null) {
        return (
            <input
                type="number"
                step="any"
                min="0"
                className="boq-inline-input"
                aria-label={label}
                value={draft}
                autoFocus
                onFocus={(e) => e.target.select()}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={() => void commit()}
                onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== "Escape") return;
                    e.preventDefault();
                    cancelled.current = e.key === "Escape";
                    e.currentTarget.blur();
                }}
            />
        );
    }

    return (
        <button
            type="button"
            className="boq-inline-value"
            aria-label={`Edit ${label}`}
            disabled={saving}
            onClick={() => {
                cancelled.current = false;
                setDraft(String(value));
            }}
        >
            {saving ? "Saving..." : display}
        </button>
    );
}
