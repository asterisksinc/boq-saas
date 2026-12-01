"use client";

import { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import { formatFullINR } from "@/lib/payments/paymentService";
import type { PaymentRecord } from "@/lib/payments/types";

interface DeletePaymentDialogProps {
    payment: PaymentRecord | null;
    onCancel: () => void;
    onConfirm: (payment: PaymentRecord) => void;
}

export default function DeletePaymentDialog({
    payment,
    onCancel,
    onConfirm,
}: DeletePaymentDialogProps) {
    useEffect(() => {
        if (!payment) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onCancel();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [payment, onCancel]);

    if (!payment) return null;

    return (
        <div
            className="pay-modal-backdrop"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onCancel();
            }}
        >
            <div
                className="pay-confirm-card"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="delete-payment-title"
                aria-describedby="delete-payment-desc"
            >
                <div className="pay-confirm-head">
                    <span className="pay-confirm-icon">
                        <AlertTriangle size={20} aria-hidden="true" />
                    </span>
                    <button
                        type="button"
                        className="pay-icon-close"
                        aria-label="Cancel deletion"
                        onClick={onCancel}
                    >
                        <X size={18} />
                    </button>
                </div>

                <h3 id="delete-payment-title">Delete {payment.paymentCode}?</h3>
                <p id="delete-payment-desc">
                    This will remove the payment record of{" "}
                    <strong>{formatFullINR(payment.paidAmount, payment.currency)}</strong> for{" "}
                    <strong>{payment.projectName}</strong> ({payment.invoiceNumber}) and recalculate the
                    invoice balance. This action cannot be undone.
                </p>

                <div className="pay-confirm-actions">
                    <button type="button" className="pay-btn" onClick={onCancel}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="pay-btn pay-btn--danger"
                        onClick={() => onConfirm(payment)}
                    >
                        Delete Payment
                    </button>
                </div>
            </div>
        </div>
    );
}
