"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { EMPTY_PAYMENT_FILTERS } from "@/lib/payments/paymentService";
import {
    PAYMENT_METHODS,
    PAYMENT_STATUSES,
    type PaymentFilterState,
    type PaymentInvoiceOption,
    type PaymentProjectOption,
} from "@/lib/payments/types";

interface PaymentFiltersProps {
    filters: PaymentFilterState;
    projects: PaymentProjectOption[];
    invoices: PaymentInvoiceOption[];
    onApply: (next: PaymentFilterState) => void;
    onReset: () => void;
}

export default function PaymentFilters({
    filters,
    projects,
    invoices,
    onApply,
    onReset,
}: PaymentFiltersProps) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState<PaymentFilterState>(filters);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (open) {
            setDraft(filters);
        }
    }, [open, filters]);

    useEffect(() => {
        if (!open) return;
        const onMouseDown = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        document.addEventListener("mousedown", onMouseDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("mousedown", onMouseDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    const activeCount = Object.values(filters).filter(Boolean).length;

    const handleApply = () => {
        onApply(draft);
        setOpen(false);
    };

    const handleReset = () => {
        setDraft(EMPTY_PAYMENT_FILTERS);
        onReset();
        setOpen(false);
    };

    return (
        <div className="pay-filter-wrap" ref={containerRef}>
            <button
                type="button"
                className={`pay-btn pay-btn--filter${activeCount > 0 ? " is-active" : ""}`}
                aria-expanded={open}
                aria-haspopup="dialog"
                onClick={() => setOpen((prev) => !prev)}
            >
                <SlidersHorizontal size={18} aria-hidden="true" />
                <span>Filter{activeCount > 0 ? ` (${activeCount})` : ""}</span>
            </button>

            {open ? (
                <div className="pay-filter-popover" role="dialog" aria-label="Filter payments">
                    <div className="pay-filter-head">
                        <h3>Filter Payments</h3>
                        <button
                            type="button"
                            className="pay-icon-close"
                            aria-label="Close filters"
                            onClick={() => setOpen(false)}
                        >
                            <X size={16} />
                        </button>
                    </div>

                    <div className="pay-filter-grid">
                        <label className="pay-filter-field">
                            <span>Date From</span>
                            <input
                                type="date"
                                value={draft.dateFrom}
                                max={draft.dateTo || undefined}
                                onChange={(e) => setDraft((d) => ({ ...d, dateFrom: e.target.value }))}
                            />
                        </label>
                        <label className="pay-filter-field">
                            <span>Date To</span>
                            <input
                                type="date"
                                value={draft.dateTo}
                                min={draft.dateFrom || undefined}
                                onChange={(e) => setDraft((d) => ({ ...d, dateTo: e.target.value }))}
                            />
                        </label>
                    </div>

                    <label className="pay-filter-field">
                        <span>Project</span>
                        <span className="pay-select-wrap">
                            <select
                                value={draft.projectId}
                                onChange={(e) => setDraft((d) => ({ ...d, projectId: e.target.value }))}
                            >
                                <option value="">All projects</option>
                                {projects.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name} ({p.projectCode})
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={16} aria-hidden="true" />
                        </span>
                    </label>

                    <label className="pay-filter-field">
                        <span>Invoice</span>
                        <span className="pay-select-wrap">
                            <select
                                value={draft.invoiceId}
                                onChange={(e) => setDraft((d) => ({ ...d, invoiceId: e.target.value }))}
                            >
                                <option value="">All invoices</option>
                                {invoices.map((inv) => (
                                    <option key={inv.id} value={inv.id}>
                                        {inv.invoiceNumber} — {inv.projectName}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={16} aria-hidden="true" />
                        </span>
                    </label>

                    <div className="pay-filter-grid">
                        <label className="pay-filter-field">
                            <span>Status</span>
                            <span className="pay-select-wrap">
                                <select
                                    value={draft.status}
                                    onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))}
                                >
                                    <option value="">All statuses</option>
                                    {PAYMENT_STATUSES.map((s) => (
                                        <option key={s.value} value={s.value}>
                                            {s.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown size={16} aria-hidden="true" />
                            </span>
                        </label>

                        <label className="pay-filter-field">
                            <span>Payment Method</span>
                            <span className="pay-select-wrap">
                                <select
                                    value={draft.method}
                                    onChange={(e) => setDraft((d) => ({ ...d, method: e.target.value }))}
                                >
                                    <option value="">All methods</option>
                                    {PAYMENT_METHODS.map((m) => (
                                        <option key={m.value} value={m.value}>
                                            {m.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown size={16} aria-hidden="true" />
                            </span>
                        </label>
                    </div>

                    <div className="pay-filter-actions">
                        <button type="button" className="pay-btn pay-btn--ghost" onClick={handleReset}>
                            Reset
                        </button>
                        <button type="button" className="pay-btn pay-btn--primary pay-btn--sm" onClick={handleApply}>
                            Apply
                        </button>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
