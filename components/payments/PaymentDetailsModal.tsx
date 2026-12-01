"use client";

import { useEffect } from "react";
import { Download, Edit3, Eye, FileText, X } from "lucide-react";
import {
    formatFullINR,
    formatPaymentDate,
    openReceiptInNewTab,
    paymentMethodLabel,
    paymentStatusLabel,
} from "@/lib/payments/paymentService";
import type { PaymentRecord } from "@/lib/payments/types";

interface PaymentDetailsModalProps {
    payment: PaymentRecord | null;
    onClose: () => void;
    onEdit: (payment: PaymentRecord) => void;
    onDownloadInvoicePdf: (payment: PaymentRecord) => void;
}

function formatTimestamp(iso: string | null | undefined): string {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return `${d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}

export default function PaymentDetailsModal({
    payment,
    onClose,
    onEdit,
    onDownloadInvoicePdf,
}: PaymentDetailsModalProps) {
    useEffect(() => {
        if (!payment) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = prevOverflow;
        };
    }, [payment, onClose]);

    if (!payment) return null;

    const isImageReceipt =
        payment.receipt &&
        (payment.receipt.type.startsWith("image/") ||
            payment.receipt.url.startsWith("data:image/"));

    const metadata: Array<[string, string]> = [
        ["Payment ID", payment.paymentCode],
        ["Payment Purpose", payment.purpose],
        ["Linked Project", `${payment.projectName} (${payment.projectCode})`],
        ["Linked Invoice", `${payment.invoiceNumber} · ${payment.clientName}`],
        ["BOQ Reference", payment.boqRef || "—"],
        ["Payment Date", formatPaymentDate(payment.paymentDate)],
        ["Payment Method", paymentMethodLabel(payment.method)],
        ["Transaction Reference", payment.reference || "Not specified"],
        ["Created", formatTimestamp(payment.createdAt)],
        ["Last Updated", formatTimestamp(payment.updatedAt)],
    ];

    return (
        <div
            className="pay-drawer-backdrop"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <aside
                className="pay-drawer pay-drawer--details"
                role="dialog"
                aria-modal="true"
                aria-label={`${payment.paymentCode} Payment Details`}
            >
                <header className="pay-drawer-head">
                    <div>
                        <h2>{payment.paymentCode} — Payment Details</h2>
                        <p>{payment.projectName}</p>
                    </div>
                    <button
                        type="button"
                        className="pay-icon-close"
                        aria-label="Close payment details"
                        onClick={onClose}
                    >
                        <X size={20} />
                    </button>
                </header>

                <div className="pay-drawer-body">
                    <div className="pay-details-badges">
                        <span className={`pay-status-pill is-${payment.status}`}>
                            {paymentStatusLabel(payment.status)}
                        </span>
                        <span className="pay-method-pill">
                            {paymentMethodLabel(payment.method)}
                        </span>
                        {payment.isMock ? (
                            <span className="pay-mock-pill">Sample Record (Mock)</span>
                        ) : null}
                    </div>

                    <section className="pay-details-summary">
                        <div className="pay-details-summary-main">
                            <span>Amount Paid</span>
                            <strong>+{formatFullINR(payment.paidAmount, payment.currency)}</strong>
                        </div>
                        <div className="pay-details-summary-sub">
                            <div>
                                <span>Invoice Amount</span>
                                <strong>{formatFullINR(payment.invoiceAmount, payment.currency)}</strong>
                            </div>
                            <div>
                                <span>Remaining Balance</span>
                                <strong>{formatFullINR(payment.invoiceBalance, payment.currency)}</strong>
                            </div>
                        </div>
                    </section>

                    <dl className="pay-details-grid">
                        {metadata.map(([key, value]) => (
                            <div key={key}>
                                <dt>{key}</dt>
                                <dd>{value}</dd>
                            </div>
                        ))}
                    </dl>

                    <section className="pay-details-section">
                        <h4>Payment Notes</h4>
                        <p className="pay-details-notes">
                            {payment.notes || "No additional payment notes recorded."}
                        </p>
                    </section>

                    <section className="pay-details-section">
                        <h4>Receipt Attachment</h4>
                        {payment.receipt ? (
                            <div className="pay-details-receipt-wrap">
                                <div className="pay-details-file">
                                    <span className="pay-details-file-icon">
                                        <FileText size={20} aria-hidden="true" />
                                    </span>
                                    <div className="pay-details-file-text">
                                        <strong>{payment.receipt.name}</strong>
                                        <small>
                                            {payment.receipt.type || "Document"} ·{" "}
                                            {Math.max(1, Math.round(payment.receipt.size / 1024))} KB
                                        </small>
                                    </div>
                                    <button
                                        type="button"
                                        className="pay-icon-close"
                                        onClick={() => openReceiptInNewTab(payment.receipt!)}
                                        aria-label={`View ${payment.receipt.name}`}
                                        title="View Receipt"
                                    >
                                        <Eye size={18} />
                                    </button>
                                    <a
                                        href={payment.receipt.url}
                                        download={payment.receipt.name}
                                        aria-label={`Download ${payment.receipt.name}`}
                                        title="Download Receipt"
                                    >
                                        <Download size={18} />
                                    </a>
                                </div>
                                {isImageReceipt ? (
                                    <div className="pay-details-receipt-preview">
                                        <img src={payment.receipt.url} alt={`Receipt for ${payment.paymentCode}`} />
                                    </div>
                                ) : null}
                            </div>
                        ) : (
                            <p className="pay-details-empty">No receipt attached to this payment.</p>
                        )}
                    </section>
                </div>

                <footer className="pay-drawer-foot">
                    <button type="button" className="pay-btn" onClick={onClose}>
                        Close
                    </button>
                    <div className="pay-details-foot-right">
                        {!payment.isMock ? (
                            <button
                                type="button"
                                className="pay-btn"
                                onClick={() => onDownloadInvoicePdf(payment)}
                            >
                                <Download size={15} aria-hidden="true" />
                                <span>Invoice PDF</span>
                            </button>
                        ) : null}
                        {payment.isMock ? (
                            <button
                                type="button"
                                className="pay-btn pay-btn--primary"
                                onClick={() => {
                                    onClose();
                                    onEdit(payment);
                                }}
                            >
                                <Edit3 size={15} aria-hidden="true" />
                                <span>Edit Payment</span>
                            </button>
                        ) : null}
                    </div>
                </footer>
            </aside>
        </div>
    );
}
