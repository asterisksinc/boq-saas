"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import {
    CalendarDays,
    Check,
    ChevronDown,
    CloudUpload,
    FileText,
    Search,
    Trash2,
    X,
} from "lucide-react";
import {
    RECEIPT_ACCEPT_TYPES,
    formatFullINR,
    openReceiptInNewTab,
    recordNewPayment,
    updateMockPayment,
    validatePaymentInput,
    validateReceiptFile,
} from "@/lib/payments/paymentService";
import {
    PAYMENT_METHODS,
    type PaymentInvoiceOption,
    type PaymentMethod,
    type PaymentProjectOption,
    type PaymentReceipt,
    type PaymentRecord,
} from "@/lib/payments/types";

interface NewPaymentModalProps {
    open: boolean;
    editingPayment: PaymentRecord | null;
    projects: PaymentProjectOption[];
    invoices: PaymentInvoiceOption[];
    useBackend: boolean;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

interface SearchOption {
    value: string;
    label: string;
    subtitle?: string;
    disabled?: boolean;
}

function SearchableDropdown({
    value,
    options,
    placeholder,
    searchPlaceholder,
    emptyText,
    disabled,
    onChange,
}: {
    value: string;
    options: SearchOption[];
    placeholder: string;
    searchPlaceholder: string;
    emptyText: string;
    disabled?: boolean;
    onChange: (val: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const wrapRef = useRef<HTMLDivElement>(null);

    const selected = options.find((o) => o.value === value) ?? null;

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return options;
        return options.filter(
            (o) =>
                o.label.toLowerCase().includes(q) ||
                (o.subtitle && o.subtitle.toLowerCase().includes(q))
        );
    }, [options, query]);

    useEffect(() => {
        if (!open) return;
        const onMouseDown = (event: MouseEvent) => {
            if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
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
        <div className="pay-combo" ref={wrapRef}>
            <button
                type="button"
                className={`pay-combo-trigger${!selected ? " is-placeholder" : ""}`}
                disabled={disabled}
                aria-expanded={open}
                aria-haspopup="listbox"
                onClick={() => {
                    setQuery("");
                    setOpen((prev) => !prev);
                }}
            >
                <span className="pay-combo-text">
                    {selected ? (
                        <>
                            <strong>{selected.label}</strong>
                            {selected.subtitle ? <small>{selected.subtitle}</small> : null}
                        </>
                    ) : (
                        <span>{placeholder}</span>
                    )}
                </span>
                <ChevronDown size={17} aria-hidden="true" />
            </button>

            {open ? (
                <div className="pay-combo-menu" role="listbox">
                    <div className="pay-combo-search">
                        <Search size={14} aria-hidden="true" />
                        <input
                            type="text"
                            autoFocus
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={searchPlaceholder}
                        />
                    </div>
                    <div className="pay-combo-options">
                        {filtered.length === 0 ? (
                            <div className="pay-combo-empty">{emptyText}</div>
                        ) : (
                            filtered.map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    role="option"
                                    aria-selected={opt.value === value}
                                    disabled={opt.disabled}
                                    className={`pay-combo-option${opt.value === value ? " is-selected" : ""}`}
                                    onClick={() => {
                                        onChange(opt.value);
                                        setOpen(false);
                                    }}
                                >
                                    <span className="pay-combo-option-main">
                                        <strong>{opt.label}</strong>
                                        {opt.subtitle ? <small>{opt.subtitle}</small> : null}
                                    </span>
                                    {opt.value === value ? <Check size={15} aria-hidden="true" /> : null}
                                </button>
                            ))
                        )}
                    </div>
                </div>
            ) : null}
        </div>
    );
}

const todayIso = () => new Date().toISOString().slice(0, 10);

const readFileAsDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Could not read receipt file."));
        reader.readAsDataURL(file);
    });

export default function NewPaymentModal({
    open,
    editingPayment,
    projects,
    invoices,
    useBackend,
    onClose,
    onSuccess,
}: NewPaymentModalProps) {
    const [purpose, setPurpose] = useState("");
    const [projectId, setProjectId] = useState("");
    const [invoiceId, setInvoiceId] = useState("");
    const [amount, setAmount] = useState("");
    const [paymentDate, setPaymentDate] = useState(todayIso);
    const [method, setMethod] = useState<PaymentMethod>("bank_transfer");
    const [reference, setReference] = useState("");
    const [notes, setNotes] = useState("");
    const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [dragOver, setDragOver] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!open) return;
        if (editingPayment) {
            setPurpose(editingPayment.purpose);
            setProjectId(editingPayment.projectId || "");
            setInvoiceId(editingPayment.invoiceId);
            setAmount(String(editingPayment.paidAmount));
            setPaymentDate(editingPayment.paymentDate);
            setMethod(editingPayment.method);
            setReference(editingPayment.reference || "");
            setNotes(editingPayment.notes || "");
            setReceipt(editingPayment.receipt);
        } else {
            setPurpose("");
            setProjectId("");
            setInvoiceId("");
            setAmount("");
            setPaymentDate(todayIso());
            setMethod("bank_transfer");
            setReference("");
            setNotes("");
            setReceipt(null);
        }
        setErrors({});
        setSubmitError(null);
        setSaving(false);
    }, [open, editingPayment]);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !saving) onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = prevOverflow;
        };
    }, [open, saving, onClose]);

    const projectOptions: SearchOption[] = useMemo(
        () =>
            projects.map((p) => ({
                value: p.id,
                label: p.name,
                subtitle: `${p.projectCode} · ${p.clientName}`,
            })),
        [projects]
    );

    const selectedProject = useMemo(
        () => projects.find((p) => p.id === projectId) ?? null,
        [projects, projectId]
    );

    const matchingInvoices = useMemo(() => {
        if (!projectId) return invoices;
        const filtered = invoices.filter(
            (inv) =>
                inv.projectId === projectId ||
                (selectedProject &&
                    inv.projectName.toLowerCase() === selectedProject.name.toLowerCase())
        );
        return filtered.length > 0 ? filtered : invoices;
    }, [invoices, projectId, selectedProject]);

    const invoiceOptions: SearchOption[] = useMemo(
        () =>
            matchingInvoices.map((inv) => {
                const isCurrentEditing = editingPayment?.invoiceId === inv.id;
                const effectiveAvail =
                    inv.outstanding + (isCurrentEditing ? editingPayment.paidAmount : 0);
                const fullyPaid = effectiveAvail <= 0;
                return {
                    value: inv.id,
                    label: `${inv.invoiceNumber} — ${inv.projectName}`,
                    subtitle: fullyPaid
                        ? `Paid in full (${formatFullINR(inv.totalAmount, inv.currency)})`
                        : `Balance: ${formatFullINR(effectiveAvail, inv.currency)} of ${formatFullINR(inv.totalAmount, inv.currency)}`,
                    disabled: fullyPaid,
                };
            }),
        [matchingInvoices, editingPayment]
    );

    const selectedInvoice = useMemo(
        () => invoices.find((inv) => inv.id === invoiceId) ?? null,
        [invoices, invoiceId]
    );

    const editingPrevAmount =
        editingPayment && selectedInvoice && editingPayment.invoiceId === selectedInvoice.id
            ? editingPayment.paidAmount
            : 0;
    const availableBalance = selectedInvoice
        ? Math.max(0, selectedInvoice.outstanding + editingPrevAmount)
        : null;

    const handleProjectChange = (nextProjectId: string) => {
        setProjectId(nextProjectId);
        setErrors((e) => ({ ...e, projectId: "" }));
        if (selectedInvoice) {
            const proj = projects.find((p) => p.id === nextProjectId);
            const matches =
                selectedInvoice.projectId === nextProjectId ||
                (proj && selectedInvoice.projectName.toLowerCase() === proj.name.toLowerCase());
            if (!matches) {
                setInvoiceId("");
            }
        }
    };

    const handleInvoiceChange = (nextInvoiceId: string) => {
        setInvoiceId(nextInvoiceId);
        setErrors((e) => ({ ...e, invoiceId: "", amount: "" }));
        const inv = invoices.find((i) => i.id === nextInvoiceId);
        if (!inv) return;

        if (!projectId) {
            const matchedProj =
                projects.find((p) => p.id === inv.projectId) ??
                projects.find((p) => p.name.toLowerCase() === inv.projectName.toLowerCase());
            if (matchedProj) {
                setProjectId(matchedProj.id);
                setErrors((e) => ({ ...e, projectId: "" }));
            }
        }
        if (!purpose.trim() && inv.milestone) {
            setPurpose(inv.milestone);
            setErrors((e) => ({ ...e, purpose: "" }));
        }
        if (!amount.trim() && inv.outstanding > 0) {
            setAmount(String(inv.outstanding));
        }
    };

    const handleAttachFile = async (file: File | undefined) => {
        if (!file) return;
        const fileError = validateReceiptFile(file);
        if (fileError) {
            setErrors((e) => ({ ...e, receipt: fileError }));
            return;
        }
        try {
            const dataUrl = await readFileAsDataUrl(file);
            setReceipt({
                name: file.name,
                type: file.type || "application/octet-stream",
                size: file.size,
                url: dataUrl,
            });
            setErrors((e) => ({ ...e, receipt: "" }));
        } catch (err) {
            setErrors((e) => ({
                ...e,
                receipt: err instanceof Error ? err.message : "Could not attach receipt.",
            }));
        }
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragOver(false);
        void handleAttachFile(e.dataTransfer.files?.[0]);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitError(null);

        const parsedAmount = amount.trim() === "" ? NaN : Number(amount);
        const validationErrors = validatePaymentInput(
            {
                purpose,
                projectId,
                invoiceId,
                amount: parsedAmount,
                paymentDate,
                method,
                reference,
                notes,
                receipt,
            },
            selectedInvoice,
            editingPrevAmount
        );
        setErrors(validationErrors);
        if (Object.values(validationErrors).some(Boolean)) return;

        setSaving(true);
        try {
            if (editingPayment) {
                updateMockPayment(
                    editingPayment.id,
                    {
                        purpose,
                        projectId,
                        invoiceId,
                        amount: parsedAmount,
                        paymentDate,
                        method,
                        reference,
                        notes,
                        receipt,
                    },
                    invoices,
                    projects
                );
                onSuccess(`${editingPayment.paymentCode} updated successfully.`);
            } else {
                await recordNewPayment(
                    {
                        purpose,
                        projectId,
                        invoiceId,
                        amount: parsedAmount,
                        paymentDate,
                        method,
                        reference,
                        notes,
                        receipt,
                    },
                    { useBackend, invoices, projects }
                );
                onSuccess("Payment recorded successfully.");
            }
        } catch (err) {
            setSubmitError(err instanceof Error ? err.message : "Could not record payment.");
        } finally {
            setSaving(false);
        }
    };

    if (!open) return null;

    return (
        <div
            className="pay-drawer-backdrop"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !saving) onClose();
            }}
        >
            <aside
                className="pay-drawer"
                role="dialog"
                aria-modal="true"
                aria-label={editingPayment ? `Edit ${editingPayment.paymentCode}` : "New Payment"}
            >
                <header className="pay-drawer-head">
                    <div>
                        <h2>{editingPayment ? `Edit ${editingPayment.paymentCode}` : "New Payment"}</h2>
                        <p>
                            {editingPayment
                                ? "Update recorded sample payment details."
                                : "Record a client payment against an invoice."}
                        </p>
                    </div>
                    <button
                        type="button"
                        className="pay-icon-close"
                        aria-label="Close modal"
                        onClick={onClose}
                        disabled={saving}
                    >
                        <X size={20} />
                    </button>
                </header>

                <form className="pay-drawer-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
                    <div className="pay-drawer-body">
                        {submitError ? (
                            <p className="pay-form-error" role="alert">
                                {submitError}
                            </p>
                        ) : null}

                        <label className="pay-field">
                            <span className="pay-field-label">
                                Payment Purpose <em>*</em>
                            </span>
                            <input
                                type="text"
                                value={purpose}
                                onChange={(e) => {
                                    setPurpose(e.target.value);
                                    setErrors((err) => ({ ...err, purpose: "" }));
                                }}
                                placeholder="e.g. Advance Payment, Stage 2 Milestone"
                                maxLength={200}
                            />
                            {errors.purpose ? <span className="pay-field-error">{errors.purpose}</span> : null}
                        </label>

                        <div className="pay-field">
                            <span className="pay-field-label">
                                Linked Project <em>*</em>
                            </span>
                            <SearchableDropdown
                                value={projectId}
                                options={projectOptions}
                                placeholder="Select project..."
                                searchPlaceholder="Search by project name or ID..."
                                emptyText="No matching projects found"
                                onChange={handleProjectChange}
                            />
                            {errors.projectId ? <span className="pay-field-error">{errors.projectId}</span> : null}
                        </div>

                        <div className="pay-field">
                            <span className="pay-field-label">
                                Linked Invoice <em>*</em>
                            </span>
                            <SearchableDropdown
                                value={invoiceId}
                                options={invoiceOptions}
                                placeholder="Select invoice..."
                                searchPlaceholder="Search by invoice number or project..."
                                emptyText="No open invoices found"
                                onChange={handleInvoiceChange}
                            />
                            {invoices.length === 0 ? (
                                <span className="pay-field-hint">
                                    No open invoices available. Create an invoice first in Invoices to record a payment.
                                </span>
                            ) : null}
                            {errors.invoiceId ? <span className="pay-field-error">{errors.invoiceId}</span> : null}
                        </div>

                        <div className="pay-field-row">
                            <label className="pay-field">
                                <span className="pay-field-label">
                                    Payment Amount ({selectedInvoice?.currency || "INR"}) <em>*</em>
                                </span>
                                <div className="pay-currency-input">
                                    <span className="pay-currency-prefix">₹</span>
                                    <input
                                        type="text"
                                        inputMode="decimal"
                                        value={amount}
                                        onChange={(e) => {
                                            const sanitized = e.target.value
                                                .replace(/[^0-9.]/g, "")
                                                .replace(/(\..*)\./g, "$1");
                                            setAmount(sanitized);
                                            setErrors((err) => ({ ...err, amount: "" }));
                                        }}
                                        placeholder="0.00"
                                    />
                                </div>
                                {availableBalance !== null ? (
                                    <span className="pay-field-hint">
                                        Remaining balance: <strong>{formatFullINR(availableBalance, selectedInvoice?.currency)}</strong>
                                    </span>
                                ) : null}
                                {errors.amount ? <span className="pay-field-error">{errors.amount}</span> : null}
                            </label>

                            <label className="pay-field">
                                <span className="pay-field-label">
                                    Payment Date <em>*</em>
                                </span>
                                <span className="pay-date-wrap">
                                    <input
                                        type="date"
                                        value={paymentDate}
                                        onChange={(e) => {
                                            setPaymentDate(e.target.value);
                                            setErrors((err) => ({ ...err, paymentDate: "" }));
                                        }}
                                    />
                                    <CalendarDays size={18} aria-hidden="true" />
                                </span>
                                {errors.paymentDate ? <span className="pay-field-error">{errors.paymentDate}</span> : null}
                            </label>
                        </div>

                        <div className="pay-field-row">
                            <label className="pay-field">
                                <span className="pay-field-label">
                                    Payment Method <em>*</em>
                                </span>
                                <span className="pay-select-wrap">
                                    <select
                                        value={method}
                                        onChange={(e) => {
                                            setMethod(e.target.value as PaymentMethod);
                                            setErrors((err) => ({ ...err, method: "" }));
                                        }}
                                    >
                                        {PAYMENT_METHODS.map((m) => (
                                            <option key={m.value} value={m.value}>
                                                {m.label}
                                            </option>
                                        ))}
                                    </select>
                                    <ChevronDown size={16} aria-hidden="true" />
                                </span>
                                {errors.method ? <span className="pay-field-error">{errors.method}</span> : null}
                            </label>

                            <label className="pay-field">
                                <span className="pay-field-label">Transaction Reference</span>
                                <input
                                    type="text"
                                    value={reference}
                                    onChange={(e) => {
                                        setReference(e.target.value);
                                        setErrors((err) => ({ ...err, reference: "" }));
                                    }}
                                    placeholder="e.g. UTR / Cheque / Txn ID"
                                    maxLength={200}
                                />
                                {errors.reference ? <span className="pay-field-error">{errors.reference}</span> : null}
                            </label>
                        </div>

                        <label className="pay-field">
                            <span className="pay-field-label">Payment Notes</span>
                            <textarea
                                rows={3}
                                value={notes}
                                onChange={(e) => {
                                    setNotes(e.target.value);
                                    setErrors((err) => ({ ...err, notes: "" }));
                                }}
                                placeholder="Optional remarks or disbursement context..."
                                maxLength={1000}
                            />
                            {errors.notes ? <span className="pay-field-error">{errors.notes}</span> : null}
                        </label>

                        <div className="pay-field">
                            <span className="pay-field-label">Receipt Attachment</span>
                            {receipt ? (
                                <div className="pay-receipt-chip">
                                    <FileText size={18} aria-hidden="true" />
                                    <a
                                        href={receipt.url}
                                        download={receipt.name}
                                        onClick={(e) => {
                                            e.preventDefault();
                                            openReceiptInNewTab(receipt);
                                        }}
                                    >
                                        {receipt.name}
                                    </a>
                                    <span>{Math.max(1, Math.round(receipt.size / 1024))} KB</span>
                                    <button
                                        type="button"
                                        className="pay-icon-close"
                                        aria-label="Remove receipt"
                                        onClick={() => setReceipt(null)}
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            ) : (
                                <div
                                    className={`pay-dropzone${dragOver ? " is-over" : ""}`}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => fileInputRef.current?.click()}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            fileInputRef.current?.click();
                                        }
                                    }}
                                    onDragOver={(e) => {
                                        e.preventDefault();
                                        setDragOver(true);
                                    }}
                                    onDragLeave={() => setDragOver(false)}
                                    onDrop={handleDrop}
                                >
                                    <span className="pay-dropzone-icon">
                                        <CloudUpload size={22} aria-hidden="true" />
                                    </span>
                                    <span className="pay-dropzone-text">Drag &amp; Drop receipt here or click to browse</span>
                                    <span className="pay-dropzone-hint">PNG, JPG, WebP or PDF · max 2 MB</span>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept={RECEIPT_ACCEPT_TYPES.join(",")}
                                        hidden
                                        onChange={(e) => {
                                            void handleAttachFile(e.target.files?.[0]);
                                            e.target.value = "";
                                        }}
                                    />
                                </div>
                            )}
                            {errors.receipt ? <span className="pay-field-error">{errors.receipt}</span> : null}
                        </div>
                    </div>

                    <footer className="pay-drawer-foot">
                        <button type="button" className="pay-btn" onClick={onClose} disabled={saving}>
                            Cancel
                        </button>
                        <button type="submit" className="pay-btn pay-btn--primary" disabled={saving}>
                            {saving
                                ? "Saving..."
                                : editingPayment
                                    ? "Save Changes"
                                    : "Record Payment"}
                        </button>
                    </footer>
                </form>
            </aside>
        </div>
    );
}
