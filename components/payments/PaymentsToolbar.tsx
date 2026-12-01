"use client";

import { Plus, Search, X } from "lucide-react";
import type {
    PaymentFilterState,
    PaymentInvoiceOption,
    PaymentProjectOption,
} from "@/lib/payments/types";
import PaymentFilters from "./PaymentFilters";

interface PaymentsToolbarProps {
    search: string;
    onSearchChange: (value: string) => void;
    filters: PaymentFilterState;
    projects: PaymentProjectOption[];
    invoices: PaymentInvoiceOption[];
    onApplyFilters: (next: PaymentFilterState) => void;
    onResetFilters: () => void;
    onExportExcel: () => void;
    onImportExcel: () => void;
    onNewPayment: () => void;
    exportDisabled?: boolean;
    exporting?: boolean;
    canRecordPayment?: boolean;
}

export default function PaymentsToolbar({
    search,
    onSearchChange,
    filters,
    projects,
    invoices,
    onApplyFilters,
    onResetFilters,
    onExportExcel,
    onImportExcel,
    onNewPayment,
    exportDisabled = false,
    exporting = false,
    canRecordPayment = true,
}: PaymentsToolbarProps) {
    return (
        <section className="pay-page-head">
            <div className="pay-page-titles">
                <h2>Payments</h2>
                <p>Record, manage &amp; track your payments.</p>
            </div>

            <div className="pay-toolbar-actions">
                <label className="pay-search">
                    <span className="pay-search-icon" aria-hidden="true">
                        <Search size={16} />
                    </span>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search payment by amount, project..."
                        aria-label="Search payments"
                    />
                    {search ? (
                        <button
                            type="button"
                            className="pay-search-clear"
                            aria-label="Clear search"
                            onClick={() => onSearchChange("")}
                        >
                            <X size={14} />
                        </button>
                    ) : null}
                </label>

                <PaymentFilters
                    filters={filters}
                    projects={projects}
                    invoices={invoices}
                    onApply={onApplyFilters}
                    onReset={onResetFilters}
                />

                <button
                    type="button"
                    className="pay-btn"
                    onClick={onExportExcel}
                    disabled={exportDisabled || exporting}
                >
                    {exporting ? "Exporting..." : "Export Excel"}
                </button>

                <button
                    type="button"
                    className="pay-btn"
                    onClick={onImportExcel}
                    disabled={!canRecordPayment}
                    title={canRecordPayment ? "Import payments from Excel or CSV" : "Your role does not permit recording payments"}
                >
                    Import Excel
                </button>

                <button
                    type="button"
                    className="pay-btn pay-btn--primary"
                    onClick={onNewPayment}
                    disabled={!canRecordPayment}
                    title={canRecordPayment ? "Record a new payment" : "Your role does not permit recording payments"}
                >
                    <Plus size={18} aria-hidden="true" />
                    <span>New Payment</span>
                </button>
            </div>
        </section>
    );
}
