"use client";

import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    FileText,
    Plus,
} from "lucide-react";
import TableEmptyState from "@/components/shared/TableEmptyState";
import {
    formatCompactINR,
    formatFullINR,
    formatPaymentDate,
    paymentMethodLabel,
} from "@/lib/payments/paymentService";
import type {
    PaymentRecord,
    PaymentSortDirection,
    PaymentSortField,
} from "@/lib/payments/types";
import PaymentRowActions from "./PaymentRowActions";

interface PaymentsTableProps {
    payments: PaymentRecord[];
    totalCount: number;
    page: number;
    pageSize: number;
    loading: boolean;
    hasActiveFilterOrSearch: boolean;
    sortField: PaymentSortField;
    sortDirection: PaymentSortDirection;
    onSort: (field: PaymentSortField) => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (pageSize: number) => void;
    onSelectPayment: (payment: PaymentRecord) => void;
    onViewReceipt: (payment: PaymentRecord) => void;
    onDownloadInvoicePdf: (payment: PaymentRecord) => void;
    onEditPayment: (payment: PaymentRecord) => void;
    onDeletePayment: (payment: PaymentRecord) => void;
    onClearFilters: () => void;
    onNewPayment: () => void;
    onLoadSampleData?: () => void;
    canRecordPayment?: boolean;
}

export default function PaymentsTable({
    payments,
    totalCount,
    page,
    pageSize,
    loading,
    hasActiveFilterOrSearch,
    sortField,
    sortDirection,
    onSort,
    onPageChange,
    onPageSizeChange,
    onSelectPayment,
    onViewReceipt,
    onDownloadInvoicePdf,
    onEditPayment,
    onDeletePayment,
    onClearFilters,
    onNewPayment,
    onLoadSampleData,
    canRecordPayment = true,
}: PaymentsTableProps) {
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const startPage = Math.max(1, Math.min(page - 2, totalPages - 4));
    const pageNumbers = Array.from(
        { length: Math.min(5, totalPages) },
        (_, i) => startPage + i
    );

    const renderSortIcon = (field: PaymentSortField) => {
        if (sortField !== field) {
            return <ArrowUpDown size={13} className="pay-sort-icon" aria-hidden="true" />;
        }
        return sortDirection === "asc" ? (
            <ArrowUp size={13} className="pay-sort-icon is-active" aria-hidden="true" />
        ) : (
            <ArrowDown size={13} className="pay-sort-icon is-active" aria-hidden="true" />
        );
    };

    const renderSortableHeader = (label: string, field: PaymentSortField, className = "") => (
        <th className={className}>
            <button
                type="button"
                className="pay-th-sort"
                onClick={() => onSort(field)}
            >
                <span>{label}</span>
                {renderSortIcon(field)}
            </button>
        </th>
    );

    return (
        <section className="pay-table-card">
            <div className="pay-table-scroll">
                <table className="pay-table">
                    <thead>
                        <tr>
                            {renderSortableHeader("PAYMENT ID", "paymentCode", "pay-col-id")}
                            {renderSortableHeader("PURPOSE", "purpose", "pay-col-purpose")}
                            {renderSortableHeader("LINKED PROJECT", "projectName", "pay-col-project")}
                            <th className="pay-col-invoice">LINKED INVOICE</th>
                            {renderSortableHeader("PAID", "paidAmount", "pay-col-paid")}
                            {renderSortableHeader("INVOICE BALANCE", "invoiceBalance", "pay-col-balance")}
                            <th className="pay-col-receipt">RECEIPT</th>
                            {renderSortableHeader("DATE", "paymentDate", "pay-col-date")}
                            <th className="pay-col-actions" aria-label="Actions" />
                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
                            Array.from({ length: 6 }, (_, idx) => (
                                <tr key={idx} className="pay-skeleton-row">
                                    <td colSpan={9}>
                                        <span />
                                    </td>
                                </tr>
                            ))
                        ) : payments.length > 0 ? (
                            payments.map((payment) => (
                                <tr
                                    key={payment.id}
                                    onClick={() => onSelectPayment(payment)}
                                    tabIndex={0}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            onSelectPayment(payment);
                                        }
                                    }}
                                >
                                    <td className="pay-cell-id">{payment.paymentCode}</td>

                                    <td>
                                        <div className="pay-two-line">
                                            <strong title={payment.purpose}>{payment.purpose}</strong>
                                            <span>{payment.boqRef || paymentMethodLabel(payment.method)}</span>
                                        </div>
                                    </td>

                                    <td>
                                        <div className="pay-two-line">
                                            <strong title={payment.projectName}>{payment.projectName}</strong>
                                            <span>{payment.projectCode}</span>
                                        </div>
                                    </td>

                                    <td>
                                        <div className="pay-two-line">
                                            <strong>{payment.invoiceNumber}</strong>
                                            <span title={formatFullINR(payment.invoiceAmount, payment.currency)}>
                                                {formatCompactINR(payment.invoiceAmount, payment.currency)}
                                            </span>
                                        </div>
                                    </td>

                                    <td>
                                        <span
                                            className="pay-amount-paid"
                                            title={formatFullINR(payment.paidAmount, payment.currency)}
                                        >
                                            +{formatCompactINR(payment.paidAmount, payment.currency)}
                                        </span>
                                    </td>

                                    <td>
                                        <span
                                            className={`pay-amount-balance${payment.invoiceBalance <= 0 ? " is-settled" : ""}`}
                                            title={formatFullINR(payment.invoiceBalance, payment.currency)}
                                        >
                                            {formatCompactINR(payment.invoiceBalance, payment.currency)}
                                        </span>
                                    </td>

                                    <td>
                                        {payment.receipt ? (
                                            <button
                                                type="button"
                                                className="pay-receipt-pill is-attached"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onViewReceipt(payment);
                                                }}
                                                title={`Open ${payment.receipt.name}`}
                                            >
                                                <FileText size={17} aria-hidden="true" />
                                                <span>Attached</span>
                                            </button>
                                        ) : (
                                            <span className="pay-receipt-pill is-missing">
                                                <AlertCircle size={16} aria-hidden="true" />
                                                <span>Missing</span>
                                            </span>
                                        )}
                                    </td>

                                    <td className="pay-cell-date">{formatPaymentDate(payment.paymentDate)}</td>

                                    <td className="pay-cell-actions">
                                        <PaymentRowActions
                                            payment={payment}
                                            onViewDetails={onSelectPayment}
                                            onViewReceipt={onViewReceipt}
                                            onDownloadInvoicePdf={onDownloadInvoicePdf}
                                            onEdit={onEditPayment}
                                            onDelete={onDeletePayment}
                                            canEdit={payment.isMock}
                                            canDelete={payment.isMock}
                                        />
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={9}>
                                    <TableEmptyState
                                        title="No Payments found"
                                        text={
                                            hasActiveFilterOrSearch
                                                ? "No payments match your search or filter criteria. Try adjusting or resetting your filters."
                                                : "Record your first client or project payment against an invoice to track collections and remaining balances."
                                        }
                                        action={
                                            hasActiveFilterOrSearch ? (
                                                <button type="button" className="pay-btn" onClick={onClearFilters}>
                                                    Reset Filters
                                                </button>
                                            ) : (
                                                <div className="pay-empty-actions">
                                                    {onLoadSampleData ? (
                                                        <button type="button" className="pay-btn" onClick={onLoadSampleData}>
                                                            Preview Sample Data
                                                        </button>
                                                    ) : null}
                                                    <button
                                                        type="button"
                                                        className="pay-btn pay-btn--primary"
                                                        onClick={onNewPayment}
                                                        disabled={!canRecordPayment}
                                                    >
                                                        <Plus size={18} aria-hidden="true" />
                                                        <span>New Payment</span>
                                                    </button>
                                                </div>
                                            )
                                        }
                                    />
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {totalCount > 0 ? (
                <div className="pay-pagination">
                    <span className="pay-pagination-total">Total Payments: {totalCount}</span>

                    <div className="pay-pagination-pages">
                        <button
                            type="button"
                            aria-label="Previous page"
                            disabled={page <= 1}
                            onClick={() => onPageChange(page - 1)}
                        >
                            <ChevronLeft size={16} />
                        </button>

                        {pageNumbers.map((num) => (
                            <button
                                key={num}
                                type="button"
                                className={num === page ? "is-current" : ""}
                                aria-current={num === page ? "page" : undefined}
                                onClick={() => onPageChange(num)}
                            >
                                {num}
                            </button>
                        ))}

                        <button
                            type="button"
                            aria-label="Next page"
                            disabled={page >= totalPages}
                            onClick={() => onPageChange(page + 1)}
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>

                    <label className="pay-pagination-size">
                        <span>Show per Page:</span>
                        <span className="pay-select-wrap pay-select-wrap--small">
                            <select
                                value={pageSize}
                                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                                aria-label="Rows per page"
                            >
                                {[10, 20, 50, 100].map((size) => (
                                    <option key={size} value={size}>
                                        {size}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown size={16} aria-hidden="true" />
                        </span>
                    </label>
                </div>
            ) : null}
        </section>
    );
}
