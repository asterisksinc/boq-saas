"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import * as XLSX from "xlsx";
import {
    AlertCircle,
    CheckCircle2,
    Download,
    FileSpreadsheet,
    Loader2,
    UploadCloud,
    X,
} from "lucide-react";
import {
    commitImportedPayments,
    formatFullINR,
    parsePaymentImportSheet,
    paymentMethodLabel,
} from "@/lib/payments/paymentService";
import type {
    ParsedPaymentImportRow,
    PaymentInvoiceOption,
} from "@/lib/payments/types";

interface PaymentImportModalProps {
    open: boolean;
    backendAvailable: boolean;
    invoices: PaymentInvoiceOption[];
    onClose: () => void;
    onSuccess: (importedCount: number) => void;
}

export default function PaymentImportModal({
    open,
    backendAvailable,
    invoices,
    onClose,
    onSuccess,
}: PaymentImportModalProps) {
    const [file, setFile] = useState<File | null>(null);
    const [sheetNames, setSheetNames] = useState<string[]>([]);
    const [selectedSheet, setSelectedSheet] = useState("");
    const [rows, setRows] = useState<ParsedPaymentImportRow[]>([]);
    const [columns, setColumns] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [importing, setImporting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<{ imported: number; failed: number; errors: string[] } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!open) return;
        setFile(null);
        setSheetNames([]);
        setSelectedSheet("");
        setRows([]);
        setColumns([]);
        setLoading(false);
        setImporting(false);
        setError(null);
        setResult(null);
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !importing) onClose();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [open, importing, onClose]);

    if (!open) return null;

    const parseSheet = (workbook: XLSX.WorkBook, sheetName: string) => {
        const sheet = workbook.Sheets[sheetName];
        if (!sheet) return;
        const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
        if (!raw.length) {
            setError("The selected worksheet contains no payment rows.");
            setRows([]);
            setColumns([]);
            return;
        }
        setColumns(Object.keys(raw[0]));
        setRows(parsePaymentImportSheet(raw, invoices));
    };

    const handleFile = async (selectedFile: File) => {
        setError(null);
        setResult(null);
        const ext = selectedFile.name.split(".").pop()?.toLowerCase();
        if (!ext || !["xlsx", "xls", "csv"].includes(ext)) {
            setError("Please select a valid Excel (.xlsx, .xls) or CSV (.csv) file.");
            return;
        }
        if (selectedFile.size > 10 * 1024 * 1024) {
            setError("Spreadsheet file size must not exceed 10 MB.");
            return;
        }

        try {
            setLoading(true);
            const buffer = await selectedFile.arrayBuffer();
            const workbook = XLSX.read(buffer, { type: "array" });
            if (!workbook.SheetNames.length) {
                throw new Error("No worksheets found in this file.");
            }
            const firstSheet = workbook.SheetNames[0];
            setFile(selectedFile);
            setSheetNames(workbook.SheetNames);
            setSelectedSheet(firstSheet);
            parseSheet(workbook, firstSheet);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not read spreadsheet.");
        } finally {
            setLoading(false);
        }
    };

    const handleSheetChange = async (e: ChangeEvent<HTMLSelectElement>) => {
        const nextSheet = e.target.value;
        setSelectedSheet(nextSheet);
        if (!file) return;
        setError(null);
        try {
            const buffer = await file.arrayBuffer();
            const workbook = XLSX.read(buffer, { type: "array" });
            parseSheet(workbook, nextSheet);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Could not switch worksheet.");
        }
    };

    const downloadTemplate = () => {
        const firstOpen = invoices.find((i) => i.outstanding > 0);
        const sample = [
            {
                Purpose: "Advance Payment",
                "Linked Project": firstOpen?.projectName || "Parkview Residence",
                "Linked Invoice": firstOpen?.invoiceNumber || "INV-00291",
                Amount: firstOpen ? Math.min(50000, firstOpen.outstanding) : 120000,
                Date: new Date().toISOString().slice(0, 10),
                "Payment Method": "Bank Transfer",
                Reference: "UTR-SAMPLE-001",
                Notes: "Imported via Excel template",
            },
        ];
        const sheet = XLSX.utils.json_to_sheet(sample);
        const book = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(book, sheet, "Payments_Template");
        XLSX.writeFile(book, "payments_import_template.xlsx");
    };

    const validRows = rows.filter((r) => r.valid);
    const invalidCount = rows.length - validRows.length;

    const handleImport = async () => {
        if (!backendAvailable || validRows.length === 0) return;
        setImporting(true);
        setError(null);
        try {
            const summary = await commitImportedPayments(rows);
            setResult(summary);
            if (summary.imported > 0) {
                onSuccess(summary.imported);
            } else if (summary.errors.length > 0) {
                setError(summary.errors[0]);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : "Payment import failed.");
        } finally {
            setImporting(false);
        }
    };

    return (
        <div
            className="pay-modal-backdrop"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !importing) onClose();
            }}
        >
            <div className="pay-modal-card" role="dialog" aria-modal="true" aria-label="Import Payments">
                <header className="pay-modal-head">
                    <div>
                        <h2>Import Payments</h2>
                        <p>Upload an Excel (.xlsx, .xls) or CSV spreadsheet to validate and import payment records.</p>
                    </div>
                    <button
                        type="button"
                        className="pay-icon-close"
                        aria-label="Close import modal"
                        onClick={onClose}
                        disabled={importing}
                    >
                        <X size={20} />
                    </button>
                </header>

                <div className="pay-modal-body">
                    <div className="pay-import-template-box">
                        <div className="pay-import-template-info">
                            <FileSpreadsheet size={18} aria-hidden="true" />
                            <span>Need the supported columns? Download the sample template.</span>
                        </div>
                        <button type="button" className="pay-btn pay-btn--sm" onClick={downloadTemplate}>
                            <Download size={14} aria-hidden="true" />
                            <span>Download Template</span>
                        </button>
                    </div>

                    {!backendAvailable ? (
                        <div className="pay-import-warning" role="status">
                            <AlertCircle size={18} aria-hidden="true" />
                            <span>
                                Backend integration is unavailable in demo/offline mode. You can upload and preview
                                validation below, but records will not be imported until connected to a live workspace.
                            </span>
                        </div>
                    ) : null}

                    {!file ? (
                        <div
                            className="pay-dropzone"
                            role="button"
                            tabIndex={0}
                            onClick={() => fileInputRef.current?.click()}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    fileInputRef.current?.click();
                                }
                            }}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                if (e.dataTransfer.files?.[0]) {
                                    void handleFile(e.dataTransfer.files[0]);
                                }
                            }}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".xlsx,.xls,.csv"
                                hidden
                                onChange={(e) => {
                                    if (e.target.files?.[0]) void handleFile(e.target.files[0]);
                                    e.target.value = "";
                                }}
                            />
                            <span className="pay-dropzone-icon">
                                <UploadCloud size={26} aria-hidden="true" />
                            </span>
                            <span className="pay-dropzone-text">Click to upload or drag &amp; drop spreadsheet</span>
                            <span className="pay-dropzone-hint">Supports .XLSX, .XLS, or .CSV (max 10 MB)</span>
                        </div>
                    ) : (
                        <div className="pay-import-file-bar">
                            <div className="pay-import-file-meta">
                                <FileSpreadsheet size={22} aria-hidden="true" />
                                <div>
                                    <strong>{file.name}</strong>
                                    <span>
                                        {rows.length} rows detected · {columns.length} columns
                                    </span>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="pay-btn pay-btn--sm"
                                onClick={() => {
                                    setFile(null);
                                    setRows([]);
                                    setColumns([]);
                                    setError(null);
                                    setResult(null);
                                }}
                            >
                                Change File
                            </button>
                        </div>
                    )}

                    {sheetNames.length > 1 ? (
                        <label className="pay-import-sheet-row">
                            <span>Worksheet:</span>
                            <select value={selectedSheet} onChange={(e) => void handleSheetChange(e)}>
                                {sheetNames.map((s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ))}
                            </select>
                        </label>
                    ) : null}

                    {error ? (
                        <div className="pay-import-error" role="alert">
                            <AlertCircle size={18} aria-hidden="true" />
                            <span>{error}</span>
                        </div>
                    ) : null}

                    {result ? (
                        <div
                            className={result.imported > 0 ? "pay-import-success" : "pay-import-error"}
                            role="status"
                        >
                            {result.imported > 0 ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                            <span>
                                {result.imported > 0
                                    ? `Imported ${result.imported} payment${result.imported === 1 ? "" : "s"} to the workspace.`
                                    : "No payments were imported."}
                                {result.failed > 0 ? ` ${result.failed} row(s) skipped.` : ""}
                            </span>
                        </div>
                    ) : null}

                    {rows.length > 0 ? (
                        <div className="pay-import-preview">
                            <div className="pay-import-preview-head">
                                <span>
                                    Preview ({Math.min(8, rows.length)} of {rows.length} rows)
                                </span>
                                <div className="pay-import-counts">
                                    <span className="is-valid">{validRows.length} valid</span>
                                    {invalidCount > 0 ? (
                                        <span className="is-invalid">{invalidCount} invalid</span>
                                    ) : null}
                                </div>
                            </div>

                            <div className="pay-import-table-scroll">
                                <table className="pay-import-table">
                                    <thead>
                                        <tr>
                                            <th>Row</th>
                                            <th>Purpose</th>
                                            <th>Invoice</th>
                                            <th>Amount</th>
                                            <th>Method</th>
                                            <th>Date</th>
                                            <th>Validation</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.slice(0, 8).map((r) => (
                                            <tr key={r.rowNumber}>
                                                <td>#{r.rowNumber}</td>
                                                <td>{r.purpose}</td>
                                                <td>{r.invoiceNumber}</td>
                                                <td>{r.amount > 0 ? formatFullINR(r.amount) : "—"}</td>
                                                <td>{paymentMethodLabel(r.method)}</td>
                                                <td>{r.paymentDate || "—"}</td>
                                                <td>
                                                    {r.valid ? (
                                                        <span className="pay-import-badge is-ok">Ready</span>
                                                    ) : (
                                                        <span className="pay-import-badge is-err" title={r.errors.join("; ")}>
                                                            {r.errors[0]}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : null}
                </div>

                <footer className="pay-modal-foot">
                    <button type="button" className="pay-btn" onClick={onClose} disabled={importing}>
                        {result ? "Close" : "Cancel"}
                    </button>
                    {!result ? (
                        <button
                            type="button"
                            className="pay-btn pay-btn--primary"
                            disabled={!backendAvailable || validRows.length === 0 || importing || loading}
                            onClick={() => void handleImport()}
                            title={
                                !backendAvailable
                                    ? "Import unavailable without backend connection"
                                    : validRows.length === 0
                                        ? "No valid rows matched open workspace invoices"
                                        : "Import valid payments"
                            }
                        >
                            {importing ? (
                                <>
                                    <Loader2 size={16} className="pay-spin" aria-hidden="true" />
                                    <span>Importing...</span>
                                </>
                            ) : (
                                <span>
                                    {backendAvailable
                                        ? `Import ${validRows.length ? `${validRows.length} Payment${validRows.length === 1 ? "" : "s"}` : ""}`
                                        : "Import Unavailable (Offline)"}
                                </span>
                            )}
                        </button>
                    ) : (
                        <button type="button" className="pay-btn pay-btn--primary" onClick={onClose}>
                            Done
                        </button>
                    )}
                </footer>
            </div>
        </div>
    );
}
