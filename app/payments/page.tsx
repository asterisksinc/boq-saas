"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Info, RefreshCw } from "lucide-react";
import DashboardHeader from "@/components/DashboardHeader";
import DashboardRail from "@/components/DashboardRail";
import { usePermissions } from "@/components/PermissionsProvider";
import DeletePaymentDialog from "@/components/payments/DeletePaymentDialog";
import NewPaymentModal from "@/components/payments/NewPaymentModal";
import PaymentDetailsModal from "@/components/payments/PaymentDetailsModal";
import PaymentImportModal from "@/components/payments/PaymentImportModal";
import PaymentsTable from "@/components/payments/PaymentsTable";
import PaymentsToolbar from "@/components/payments/PaymentsToolbar";
import {
    EMPTY_PAYMENT_FILTERS,
    deleteMockPayment,
    downloadLinkedInvoicePdf,
    exportPaymentsToExcel,
    filterPayments,
    loadPaymentsWorkspace,
    openReceiptInNewTab,
    sortPayments,
} from "@/lib/payments/paymentService";
import type {
    PaymentFilterState,
    PaymentRecord,
    PaymentSortDirection,
    PaymentSortField,
    PaymentWorkspaceData,
} from "@/lib/payments/types";
import "./payments.css";

function triggerBlobDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function PaymentsPageInner() {
    const searchParams = useSearchParams();
    const { can, loading: permsLoading, permissions } = usePermissions();

    const [workspace, setWorkspace] = useState<PaymentWorkspaceData>({
        payments: [],
        projects: [],
        invoices: [],
        backendAvailable: false,
        usingMockData: false,
        currency: "INR",
    });
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [preferSample, setPreferSample] = useState(false);

    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState<PaymentFilterState>(EMPTY_PAYMENT_FILTERS);
    const [sortField, setSortField] = useState<PaymentSortField>("paymentDate");
    const [sortDirection, setSortDirection] = useState<PaymentSortDirection>("desc");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const [newModalOpen, setNewModalOpen] = useState(false);
    const [editingPayment, setEditingPayment] = useState<PaymentRecord | null>(null);
    const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(null);
    const [importOpen, setImportOpen] = useState(false);
    const [deletingPayment, setDeletingPayment] = useState<PaymentRecord | null>(null);
    const [exporting, setExporting] = useState(false);
    const [toast, setToast] = useState<{ message: string; tone: "success" | "error" } | null>(null);

    const notify = useCallback((message: string, tone: "success" | "error" = "success") => {
        setToast({ message, tone });
    }, []);

    useEffect(() => {
        if (!toast) return;
        const timer = window.setTimeout(() => setToast(null), 3500);
        return () => window.clearTimeout(timer);
    }, [toast]);

    useEffect(() => {
        if (searchParams.get("create") === "true" || searchParams.get("new") === "true") {
            setEditingPayment(null);
            setNewModalOpen(true);
        }
    }, [searchParams]);

    const loadData = useCallback(async (sampleOverride?: boolean) => {
        setLoading(true);
        setLoadError(null);
        try {
            const next = await loadPaymentsWorkspace({
                preferSample: sampleOverride ?? preferSample,
            });
            setWorkspace(next);
        } catch (err) {
            setLoadError(err instanceof Error ? err.message : "Could not load payment records.");
        } finally {
            setLoading(false);
        }
    }, [preferSample]);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const hasLoadedPermissions = Object.keys(permissions).length > 0;
    const canRecordPayment =
        !workspace.backendAvailable ||
        permsLoading ||
        !hasLoadedPermissions ||
        can("canRecordPayment");

    const filteredPayments = useMemo(
        () => filterPayments(workspace.payments, search, filters),
        [workspace.payments, search, filters]
    );

    const sortedPayments = useMemo(
        () => sortPayments(filteredPayments, sortField, sortDirection),
        [filteredPayments, sortField, sortDirection]
    );

    const totalCount = sortedPayments.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const safePage = Math.min(page, totalPages);

    const pagedPayments = useMemo(() => {
        const start = (safePage - 1) * pageSize;
        return sortedPayments.slice(start, start + pageSize);
    }, [sortedPayments, safePage, pageSize]);

    const hasActiveFilterOrSearch = Boolean(
        search.trim() || Object.values(filters).some(Boolean)
    );

    const handleSort = (field: PaymentSortField) => {
        if (sortField === field) {
            setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
        } else {
            setSortField(field);
            setSortDirection(field === "paymentDate" || field === "paidAmount" ? "desc" : "asc");
        }
        setPage(1);
    };

    const handleExportExcel = () => {
        if (sortedPayments.length === 0) return;
        setExporting(true);
        try {
            const blob = exportPaymentsToExcel(sortedPayments);
            const filename = `payments-${new Date().toISOString().slice(0, 10)}.xlsx`;
            triggerBlobDownload(blob, filename);
            notify(`Exported ${sortedPayments.length} payment record${sortedPayments.length === 1 ? "" : "s"}.`);
        } catch (err) {
            notify(err instanceof Error ? err.message : "Failed to export payments.", "error");
        } finally {
            setExporting(false);
        }
    };

    const handleViewReceipt = (payment: PaymentRecord) => {
        if (!payment.receipt) {
            notify("No receipt attached to this payment.", "error");
            return;
        }
        openReceiptInNewTab(payment.receipt);
    };

    const handleDownloadInvoicePdf = async (payment: PaymentRecord) => {
        try {
            await downloadLinkedInvoicePdf(payment.invoiceId, payment.invoiceNumber);
            notify(`Downloaded PDF for ${payment.invoiceNumber}.`);
        } catch (err) {
            notify(err instanceof Error ? err.message : "Could not download invoice PDF.", "error");
        }
    };

    const handleConfirmDelete = (payment: PaymentRecord) => {
        try {
            deleteMockPayment(payment.id);
            setDeletingPayment(null);
            if (selectedPayment?.id === payment.id) setSelectedPayment(null);
            notify(`${payment.paymentCode} deleted.`);
            void loadData();
        } catch (err) {
            notify(err instanceof Error ? err.message : "Could not delete payment.", "error");
        }
    };

    const openNewModal = () => {
        if (!canRecordPayment) {
            notify("Your workspace role does not allow recording payments.", "error");
            return;
        }
        setEditingPayment(null);
        setNewModalOpen(true);
    };

    return (
        <main className="fig-dashboard payments-page">
            <div className="fig-dashboard-glow" />
            <DashboardRail current="/payments" />

            <div className="fig-dashboard-main">
                <DashboardHeader
                    title="Payments"
                    onNew={openNewModal}
                />

                {loadError ? (
                    <div className="pay-error-banner" role="alert">
                        <span>{loadError}</span>
                        <button type="button" onClick={() => void loadData()}>
                            Try again
                        </button>
                    </div>
                ) : null}

                {workspace.usingMockData ? (
                    <div className="pay-sample-banner" role="status">
                        <div className="pay-sample-banner-text">
                            <Info size={16} aria-hidden="true" />
                            <span>
                                <strong>Sample Mode (Mock Data):</strong>{" "}
                                {workspace.backendAvailable
                                    ? "Displaying mock payment records for preview. These are not actual customer transactions."
                                    : "Backend payment data is currently unavailable. Displaying sample mock payment records."}
                            </span>
                        </div>
                        {workspace.backendAvailable ? (
                            <button
                                type="button"
                                className="pay-sample-switch"
                                onClick={() => {
                                    setPreferSample(false);
                                    void loadData(false);
                                }}
                            >
                                <RefreshCw size={14} aria-hidden="true" />
                                <span>Return to Live Workspace</span>
                            </button>
                        ) : null}
                    </div>
                ) : null}

                <PaymentsToolbar
                    search={search}
                    onSearchChange={(val) => {
                        setSearch(val);
                        setPage(1);
                    }}
                    filters={filters}
                    projects={workspace.projects}
                    invoices={workspace.invoices}
                    onApplyFilters={(next) => {
                        setFilters(next);
                        setPage(1);
                    }}
                    onResetFilters={() => {
                        setFilters(EMPTY_PAYMENT_FILTERS);
                        setPage(1);
                    }}
                    onExportExcel={handleExportExcel}
                    onImportExcel={() => setImportOpen(true)}
                    onNewPayment={openNewModal}
                    exportDisabled={sortedPayments.length === 0}
                    exporting={exporting}
                    canRecordPayment={canRecordPayment}
                />

                <PaymentsTable
                    payments={pagedPayments}
                    totalCount={totalCount}
                    page={safePage}
                    pageSize={pageSize}
                    loading={loading}
                    hasActiveFilterOrSearch={hasActiveFilterOrSearch}
                    sortField={sortField}
                    sortDirection={sortDirection}
                    onSort={handleSort}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                    onSelectPayment={setSelectedPayment}
                    onViewReceipt={handleViewReceipt}
                    onDownloadInvoicePdf={(p) => void handleDownloadInvoicePdf(p)}
                    onEditPayment={(p) => {
                        setEditingPayment(p);
                        setNewModalOpen(true);
                    }}
                    onDeletePayment={setDeletingPayment}
                    onClearFilters={() => {
                        setSearch("");
                        setFilters(EMPTY_PAYMENT_FILTERS);
                        setPage(1);
                    }}
                    onNewPayment={openNewModal}
                    onLoadSampleData={
                        workspace.backendAvailable && !workspace.usingMockData
                            ? () => {
                                setPreferSample(true);
                                void loadData(true);
                            }
                            : undefined
                    }
                    canRecordPayment={canRecordPayment}
                />
            </div>

            <NewPaymentModal
                open={newModalOpen}
                editingPayment={editingPayment}
                projects={workspace.projects}
                invoices={workspace.invoices}
                useBackend={workspace.backendAvailable && !workspace.usingMockData && !editingPayment}
                onClose={() => {
                    setNewModalOpen(false);
                    setEditingPayment(null);
                }}
                onSuccess={(message) => {
                    setNewModalOpen(false);
                    setEditingPayment(null);
                    notify(message);
                    void loadData();
                }}
            />

            <PaymentDetailsModal
                payment={selectedPayment}
                onClose={() => setSelectedPayment(null)}
                onEdit={(p) => {
                    setEditingPayment(p);
                    setNewModalOpen(true);
                }}
                onDownloadInvoicePdf={(p) => void handleDownloadInvoicePdf(p)}
            />

            <PaymentImportModal
                open={importOpen}
                backendAvailable={workspace.backendAvailable && !workspace.usingMockData}
                invoices={workspace.invoices}
                onClose={() => setImportOpen(false)}
                onSuccess={(importedCount) => {
                    notify(`Imported ${importedCount} payment${importedCount === 1 ? "" : "s"}.`);
                    void loadData();
                }}
            />

            <DeletePaymentDialog
                payment={deletingPayment}
                onCancel={() => setDeletingPayment(null)}
                onConfirm={handleConfirmDelete}
            />

            {toast ? (
                <div className={`pay-toast${toast.tone === "error" ? " is-error" : ""}`} role="status">
                    {toast.message}
                </div>
            ) : null}
        </main>
    );
}

export default function PaymentsPage() {
    return (
        <Suspense fallback={null}>
            <PaymentsPageInner />
        </Suspense>
    );
}
