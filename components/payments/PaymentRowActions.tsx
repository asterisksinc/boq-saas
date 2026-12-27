"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Edit3, Eye, FileText, MoreHorizontal, Trash2 } from "lucide-react";
import type { PaymentRecord } from "@/lib/payments/types";
import ActionMenu from "@/components/ui/ActionMenu";

interface PaymentRowActionsProps {
    payment: PaymentRecord;
    onViewDetails: (payment: PaymentRecord) => void;
    onViewReceipt: (payment: PaymentRecord) => void;
    onDownloadInvoicePdf?: (payment: PaymentRecord) => void;
    onEdit: (payment: PaymentRecord) => void;
    onDelete: (payment: PaymentRecord) => void;
    canEdit?: boolean;
    canDelete?: boolean;
}

export default function PaymentRowActions({
    payment,
    onViewDetails,
    onViewReceipt,
    onDownloadInvoicePdf,
    onEdit,
    onDelete,
    canEdit = payment.isMock,
    canDelete = payment.isMock,
}: PaymentRowActionsProps) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onMouseDown = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) {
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

    return (
        <div
            className="pay-row-menu"
            ref={ref}
            onClick={(e) => e.stopPropagation()}
        >
            <button
                type="button"
                className="pay-row-menu-btn"
                aria-label={`Actions for ${payment.paymentCode}`}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
            >
                <MoreHorizontal size={20} />
            </button>

            {open ? (
                <ActionMenu>
                  <div className="pay-row-menu-list" role="menu">
                      <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                              setOpen(false);
                              onViewDetails(payment);
                          }}
                      >
                          <Eye size={15} aria-hidden="true" />
                          <span>View Details</span>
                      </button>

                      <button
                          type="button"
                          role="menuitem"
                          disabled={!payment.receipt}
                          title={payment.receipt ? "Open or download payment receipt" : "No receipt attached"}
                          onClick={() => {
                              setOpen(false);
                              onViewReceipt(payment);
                          }}
                      >
                          <FileText size={15} aria-hidden="true" />
                          <span>{payment.receipt ? "View Receipt" : "No Receipt"}</span>
                      </button>

                      {!payment.isMock && onDownloadInvoicePdf ? (
                          <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                  setOpen(false);
                                  onDownloadInvoicePdf(payment);
                              }}
                          >
                              <Download size={15} aria-hidden="true" />
                              <span>Invoice PDF</span>
                          </button>
                      ) : null}

                      <button
                          type="button"
                          role="menuitem"
                          disabled={!canEdit}
                          title={
                              canEdit
                                  ? "Edit payment details"
                                  : "Recorded invoice payments are locked in the backend"
                          }
                          onClick={() => {
                              setOpen(false);
                              onEdit(payment);
                          }}
                      >
                          <Edit3 size={15} aria-hidden="true" />
                          <span>Edit Payment</span>
                      </button>

                      <button
                          type="button"
                          role="menuitem"
                          className="is-danger"
                          disabled={!canDelete}
                          title={
                              canDelete
                                  ? "Delete payment record"
                                  : "Recorded invoice payments cannot be deleted via API"
                          }
                          onClick={() => {
                              setOpen(false);
                              onDelete(payment);
                          }}
                      >
                          <Trash2 size={15} aria-hidden="true" />
                          <span>Delete Payment</span>
                      </button>
                  </div>
                </ActionMenu>
            ) : null}
        </div>
    );
}
