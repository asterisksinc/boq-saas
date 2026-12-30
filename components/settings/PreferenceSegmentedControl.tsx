"use client";

import React, { useEffect, useRef } from "react";

export interface SegmentedOption<T extends string> {
    value: T;
    label: string;
}

interface PreferenceSegmentedControlProps<T extends string> {
    options: SegmentedOption<T>[];
    value: T;
    onChange: (value: T) => void;
    disabled?: boolean;
    name?: string;
}

export default function PreferenceSegmentedControl<T extends string>({
    options,
    value,
    onChange,
    disabled = false,
    name,
}: PreferenceSegmentedControlProps<T>) {
    // Saving disables the buttons, which drops focus, so give it back after an arrow-key change.
    const group = useRef<HTMLDivElement>(null);
    const refocus = useRef<number | null>(null);
    useEffect(() => {
        if (disabled || refocus.current === null) return;
        (group.current?.children[refocus.current] as HTMLElement | undefined)?.focus();
        refocus.current = null;
    }, [disabled, value]);

    return (
        <div ref={group} className="pref-segmented-group" role="radiogroup" aria-label={name}>
            {options.map((opt, index) => {
                const isSelected = opt.value === value;
                return (
                    <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        tabIndex={isSelected ? 0 : -1}
                        onKeyDown={(event) => {
                            const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
                            if (!step) return;
                            event.preventDefault();
                            const next = (index + step + options.length) % options.length;
                            refocus.current = next;
                            onChange(options[next].value);
                        }}
                        disabled={disabled}
                        className={`pref-segmented-btn ${isSelected ? "selected" : ""}`}
                        onClick={() => onChange(opt.value)}
                    >
                        <span className={`pref-radio-indicator ${isSelected ? "selected" : ""}`}>
                            {isSelected && <span className="pref-radio-dot" />}
                        </span>
                        <span className="pref-btn-label">{opt.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
