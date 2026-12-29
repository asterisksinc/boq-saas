import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as XLSX from "xlsx";
import {
    EMPTY_PAYMENT_FILTERS,
    exportPaymentsToExcel,
    filterPayments,
    formatCompactINR,
    formatFullINR,
    formatPaymentDate,
    loadPaymentsWorkspace,
    parsePaymentImportSheet,
    recordNewPayment,
    sortPayments,
    updatePaymentRecord,
    deletePaymentRecord,
    validatePaymentInput,
    validateReceiptFile,
} from "../lib/payments/paymentService";
import type {
    PaymentInvoiceOption,
    PaymentProjectOption,
    PaymentRecord,
} from "../lib/payments/types";

const TEST_PROJECTS: PaymentProjectOption[] = [
    { id: "prj-214", name: "Parkview Residence", projectCode: "PRJ-2026-214", clientName: "Mehta Developers", boqRef: "BOQ-0029" },
    { id: "prj-215", name: "Skyline Penthouse", projectCode: "PRJ-2026-215", clientName: "Sharma Developers", boqRef: "BOQ-0034" },
];

const TEST_INVOICES: PaymentInvoiceOption[] = [
    {
        id: "inv-291",
        invoiceNumber: "INV-00291",
        systemCode: "INV-00291",
        projectId: "prj-214",
        projectName: "Parkview Residence",
        projectCode: "PRJ-2026-214",
        boqRef: "BOQ-0029",
        clientName: "Mehta Developers",
        milestone: "Advance",
        totalAmount: 3250000,
        totalPaid: 120000,
        outstanding: 3130000,
        status: "partial",
        currency: "INR",
        dueDate: "2026-12-15",
    },
    {
        id: "inv-309",
        invoiceNumber: "INV-00309",
        systemCode: "INV-00309",
        projectId: "prj-214",
        projectName: "Parkview Residence",
        projectCode: "PRJ-2026-214",
        boqRef: "BOQ-0029",
        clientName: "Mehta Developers",
        milestone: "Kitchen",
        totalAmount: 1000000,
        totalPaid: 150000,
        outstanding: 850000,
        status: "partial",
        currency: "INR",
        dueDate: "2026-12-20",
    },
];

const TEST_PAYMENTS: PaymentRecord[] = [
    {
        id: "pay-192",
        paymentCode: "PAY-00192",
        purpose: "Advance Payment",
        boqRef: "BOQ-0029",
        projectId: "prj-214",
        projectName: "Parkview Residence",
        projectCode: "PRJ-2026-214",
        invoiceId: "inv-291",
        invoiceNumber: "INV-00291",
        clientName: "Mehta Developers",
        invoiceAmount: 3250000,
        paidAmount: 120000,
        invoiceBalance: 3130000,
        currency: "INR",
        paymentDate: "2026-11-30",
        paidAtIso: "2026-11-30T10:00:00.000Z",
        method: "upi",
        status: "partial",
        reference: "UPI-192",
        notes: null,
        receipt: { name: "receipt-192.pdf", type: "application/pdf", size: 2048, url: "https://example.com/r192.pdf" },
        createdAt: "2026-11-30T10:00:00.000Z",
        updatedAt: "2026-11-30T10:00:00.000Z",
        isMock: false,
    },
    {
        id: "pay-191",
        paymentCode: "PAY-00191",
        purpose: "Modular Kitchen Token",
        boqRef: "BOQ-0029",
        projectId: "prj-214",
        projectName: "Parkview Residence",
        projectCode: "PRJ-2026-214",
        invoiceId: "inv-291",
        invoiceNumber: "INV-00291",
        clientName: "Mehta Developers",
        invoiceAmount: 3250000,
        paidAmount: 250000,
        invoiceBalance: 2880000,
        currency: "INR",
        paymentDate: "2026-11-27",
        paidAtIso: "2026-11-27T10:00:00.000Z",
        method: "bank_transfer",
        status: "partial",
        reference: "NEFT-191",
        notes: null,
        receipt: null,
        createdAt: "2026-11-27T10:00:00.000Z",
        updatedAt: "2026-11-27T10:00:00.000Z",
        isMock: false,
    },
    {
        id: "pay-190",
        paymentCode: "PAY-00190",
        purpose: "Civil Handover Settlement",
        boqRef: "BOQ-0034",
        projectId: "prj-215",
        projectName: "Skyline Penthouse",
        projectCode: "PRJ-2026-215",
        invoiceId: "inv-309",
        invoiceNumber: "INV-00309",
        clientName: "Sharma Developers",
        invoiceAmount: 1000000,
        paidAmount: 1000000,
        invoiceBalance: 0,
        currency: "INR",
        paymentDate: "2026-11-24",
        paidAtIso: "2026-11-24T10:00:00.000Z",
        method: "cheque",
        status: "paid",
        reference: "CHQ-190",
        notes: null,
        receipt: null,
        createdAt: "2026-11-24T10:00:00.000Z",
        updatedAt: "2026-11-24T10:00:00.000Z",
        isMock: false,
    },
];

describe("Payments Module — Sidebar, Domain Logic, UI Parity & Export/Import", () => {
    const root = process.cwd();

    beforeEach(() => {
        vi.restoreAllMocks();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    describe("1. Sidebar Navigation Integration", () => {
        it("adds Payments under Sales & Finance without altering existing sidebar items", () => {
            const rail = readFileSync(join(root, "components", "DashboardRail.tsx"), "utf8");
            const salesIdx = rail.indexOf('title: "Sales & Finance"');
            const insightsIdx = rail.indexOf('title: "Insights"');
            const paymentsIdx = rail.indexOf('route: "/payments"');

            expect(salesIdx).toBeGreaterThan(-1);
            expect(insightsIdx).toBeGreaterThan(salesIdx);
            expect(paymentsIdx).toBeGreaterThan(salesIdx);
            expect(paymentsIdx).toBeLessThan(insightsIdx);
            expect(rail).toContain('{ route: "/payments", icon: "nav-payments", label: "Payments" }');
            // Preserves Invoices -> Expenses ordering checked by expenses.test.ts
            expect(rail).toMatch(/"\/invoices"[^\n]*\n\s*\{ route: "\/expenses", icon: "nav-expenses", label: "Expenses" \}/);
        });

        it("includes nav-payments.svg matching dashboard icon dimensions and stroke style", () => {
            const svgPath = join(root, "public", "assets", "dashboard", "nav-payments.svg");
            expect(existsSync(svgPath)).toBe(true);
            const svg = readFileSync(svgPath, "utf8");
            expect(svg).toContain('width="20"');
            expect(svg).toContain('height="20"');
            expect(svg).toContain("#475569");
        });
    });

    describe("2. Domain Integrity & Formatting Helpers", () => {
        it("formats compact INR, full INR, and payment dates accurately", () => {
            expect(formatCompactINR(3250000)).toBe("₹32.5L");
            expect(formatCompactINR(120000)).toBe("₹1.2L");
            expect(formatCompactINR(3130000)).toBe("₹31.3L");
            expect(formatFullINR(120000)).toBe("₹1,20,000");
            expect(formatPaymentDate("2026-11-30")).toBe("30th Nov, 2026");
        });

        it("loads live workspace data from /api/v1/payments and never imports mock fallback modules", async () => {
            const serviceCode = readFileSync(join(root, "lib", "payments", "paymentService.ts"), "utf8");
            expect(serviceCode).not.toContain("paymentMockData");
            expect(serviceCode).not.toContain("getMockPaymentsSnapshot");

            vi.stubGlobal(
                "fetch",
                vi.fn(async (url: string | URL | Request) => {
                    expect(String(url)).toBe("/api/v1/payments");
                    return new Response(
                        JSON.stringify({
                            data: {
                                payments: TEST_PAYMENTS,
                                projects: TEST_PROJECTS,
                                invoices: TEST_INVOICES,
                                currency: "INR",
                            },
                        }),
                        { status: 200, headers: { "Content-Type": "application/json" } }
                    );
                })
            );
            const ws = await loadPaymentsWorkspace();
            expect(ws.backendAvailable).toBe(true);
            expect(ws.usingMockData).toBe(false);
            expect(ws.payments.length).toBe(3);
            expect(ws.invoices.length).toBe(2);
        });
    });

    describe("3. Search, Filtering & Sorting", () => {
        it("searches by payment ID, purpose, project name, invoice ID, and amount", () => {
            expect(filterPayments(TEST_PAYMENTS, "PAY-00192", EMPTY_PAYMENT_FILTERS).map((p) => p.paymentCode)).toEqual(["PAY-00192"]);
            expect(filterPayments(TEST_PAYMENTS, "Advance Payment", EMPTY_PAYMENT_FILTERS).map((p) => p.paymentCode)).toContain("PAY-00192");
            expect(filterPayments(TEST_PAYMENTS, "Parkview", EMPTY_PAYMENT_FILTERS).length).toBe(2);
            expect(filterPayments(TEST_PAYMENTS, "INV-00291", EMPTY_PAYMENT_FILTERS).length).toBe(2);
            expect(filterPayments(TEST_PAYMENTS, "1.2L", EMPTY_PAYMENT_FILTERS).map((p) => p.paymentCode)).toContain("PAY-00192");
            expect(filterPayments(TEST_PAYMENTS, "120000", EMPTY_PAYMENT_FILTERS).map((p) => p.paymentCode)).toContain("PAY-00192");
        });

        it("filters by date range, project, invoice, status, and payment method", () => {
            const byDate = filterPayments(TEST_PAYMENTS, "", {
                ...EMPTY_PAYMENT_FILTERS,
                dateFrom: "2026-11-24",
                dateTo: "2026-11-30",
            });
            expect(byDate.map((p) => p.paymentCode)).toEqual(["PAY-00192", "PAY-00191", "PAY-00190"]);

            const byMethod = filterPayments(TEST_PAYMENTS, "", {
                ...EMPTY_PAYMENT_FILTERS,
                method: "upi",
            });
            expect(byMethod.every((p) => p.method === "upi")).toBe(true);
            expect(byMethod.length).toBeGreaterThan(0);

            const byStatus = filterPayments(TEST_PAYMENTS, "", {
                ...EMPTY_PAYMENT_FILTERS,
                status: "paid",
            });
            expect(byStatus.every((p) => p.status === "paid")).toBe(true);
        });

        it("sorts payments ascending and descending by numeric and string fields", () => {
            const ascAmount = sortPayments(TEST_PAYMENTS, "paidAmount", "asc");
            expect(ascAmount[0].paidAmount).toBeLessThanOrEqual(ascAmount[ascAmount.length - 1].paidAmount);

            const descDate = sortPayments(TEST_PAYMENTS, "paymentDate", "desc");
            expect(descDate[0].paymentDate >= descDate[descDate.length - 1].paymentDate).toBe(true);
        });
    });

    describe("4. Form Validation & Backend Payment CRUD", () => {
        it("validates required fields and blocks overpayments", () => {
            const openInv = TEST_INVOICES.find((i) => i.id === "inv-309")!;
            const missingErrors = validatePaymentInput(
                { purpose: "", projectId: "", invoiceId: "", amount: 0, paymentDate: "", method: undefined },
                openInv
            );
            expect(Object.keys(missingErrors).sort()).toEqual([
                "amount",
                "invoiceId",
                "method",
                "paymentDate",
                "projectId",
                "purpose",
            ]);

            const overpayErrors = validatePaymentInput(
                {
                    purpose: "Kitchen Booking",
                    projectId: "prj-214",
                    invoiceId: openInv.id,
                    amount: openInv.outstanding + 500,
                    paymentDate: "2026-11-30",
                    method: "upi",
                },
                openInv
            );
            expect(overpayErrors.amount).toMatch(/exceed remaining invoice balance/i);
        });

        it("validates uploaded receipt file format and size", () => {
            const badFile = new File(["hello"], "notes.txt", { type: "text/plain" });
            expect(validateReceiptFile(badFile)).toMatch(/Supported receipt formats/);

            const validPdf = new File(["%PDF-1.4"], "receipt.pdf", { type: "application/pdf" });
            expect(validateReceiptFile(validPdf)).toBeNull();
        });

        it("records, updates, and deletes payments via /api/v1/payments endpoints", async () => {
            const openInv = TEST_INVOICES.find((i) => i.id === "inv-309")!;
            const createdRecord: PaymentRecord = {
                ...TEST_PAYMENTS[0],
                id: "pay-created-99",
                paymentCode: "PAY-00193",
                purpose: "Modular Kitchen Booking",
                invoiceId: openInv.id,
                invoiceNumber: openInv.invoiceNumber,
                invoiceAmount: openInv.totalAmount,
                paidAmount: 250000,
                invoiceBalance: 600000,
                method: "bank_transfer",
            };
            const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
                const u = String(url);
                if (u === "/api/v1/payments" && init?.method === "POST") {
                    const body = JSON.parse(String(init.body));
                    expect(body.invoiceId).toBe(openInv.id);
                    expect(body.amount).toBe(250000);
                    return new Response(JSON.stringify({ data: createdRecord }), {
                        status: 201,
                        headers: { "Content-Type": "application/json" },
                    });
                }
                if (u === "/api/v1/payments/pay-created-99" && init?.method === "PATCH") {
                    return new Response(
                        JSON.stringify({
                            data: { ...createdRecord, paidAmount: 850000, invoiceBalance: 0, status: "paid", method: "upi" },
                        }),
                        { status: 200, headers: { "Content-Type": "application/json" } }
                    );
                }
                if (u === "/api/v1/payments/pay-created-99" && init?.method === "DELETE") {
                    return new Response(JSON.stringify({ data: { deleted: true } }), {
                        status: 200,
                        headers: { "Content-Type": "application/json" },
                    });
                }
                return new Response(JSON.stringify({ error: { message: "Unexpected endpoint" } }), { status: 404 });
            });
            vi.stubGlobal("fetch", fetchMock);

            const { paymentId } = await recordNewPayment(
                {
                    purpose: "Modular Kitchen Booking",
                    projectId: "prj-214",
                    invoiceId: openInv.id,
                    amount: 250000,
                    paymentDate: "2026-11-30",
                    method: "bank_transfer",
                    reference: "UTR-TEST-99",
                    notes: "Test payment",
                },
                { invoices: TEST_INVOICES, projects: TEST_PROJECTS }
            );
            expect(paymentId).toBe("pay-created-99");

            const updated = await updatePaymentRecord(paymentId!, {
                purpose: "Modular Kitchen Final",
                projectId: "prj-214",
                invoiceId: openInv.id,
                amount: 850000,
                paymentDate: "2026-11-30",
                method: "upi",
                reference: "UTR-TEST-99",
                notes: "Settled in full",
            });
            expect(updated.invoiceBalance).toBe(0);
            expect(updated.status).toBe("paid");

            await deletePaymentRecord(paymentId!);
            expect(fetchMock).toHaveBeenCalledWith("/api/v1/payments/pay-created-99", expect.objectContaining({ method: "DELETE" }));
        });
    });

    describe("5. Excel Export & Import Parsing", () => {
        it("exports filtered payments to an Excel workbook with expected headers", async () => {
            const blob = exportPaymentsToExcel(TEST_PAYMENTS.slice(0, 3));
            expect(blob.size).toBeGreaterThan(1000);
            const buf = await blob.arrayBuffer();
            const wb = XLSX.read(buf, { type: "array" });
            expect(wb.SheetNames).toContain("Payments");
            const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["Payments"]);
            expect(rows.length).toBe(3);
            expect(rows[0]["Payment ID"]).toBe("PAY-00192");
            expect(rows[0]["Linked Project"]).toBe("Parkview Residence");
            expect(rows[0]["Paid (INR)"]).toBe(120000);
        });

        it("parses and validates import rows including unknown invoices and cumulative overpayments", () => {
            const parsed = parsePaymentImportSheet(
                [
                    {
                        Purpose: "Kitchen Milestone",
                        "Linked Invoice": "INV-00309",
                        Amount: 500000,
                        Date: "2026-11-30",
                        "Payment Method": "UPI",
                    },
                    {
                        Purpose: "Excess Second Payment",
                        "Linked Invoice": "INV-00309",
                        Amount: 500000,
                        Date: "2026-11-30",
                        "Payment Method": "Bank Transfer",
                    },
                    {
                        Purpose: "Unknown Invoice",
                        "Linked Invoice": "INV-99999",
                        Amount: 10000,
                        Date: "2026-11-30",
                        "Payment Method": "Cash",
                    },
                ],
                TEST_INVOICES
            );

            expect(parsed[0].valid).toBe(true);
            expect(parsed[0].matchedInvoiceId).toBe("inv-309");
            expect(parsed[1].valid).toBe(false);
            expect(parsed[1].errors[0]).toMatch(/Exceeds remaining balance/i);
            expect(parsed[2].valid).toBe(false);
            expect(parsed[2].errors[0]).toMatch(/not found/i);
        });
    });

    describe("6. UI Parity & Scope Guardrails", () => {
        it("implements the Payments page inside User Dashboard with Figma CSS tokens", () => {
            const page = readFileSync(join(root, "app", "payments", "page.tsx"), "utf8");
            const css = readFileSync(join(root, "app", "payments", "payments.css"), "utf8");
            const toolbar = readFileSync(join(root, "components", "payments", "PaymentsToolbar.tsx"), "utf8");
            const table = readFileSync(join(root, "components", "payments", "PaymentsTable.tsx"), "utf8");
            const importModal = readFileSync(join(root, "components", "payments", "PaymentImportModal.tsx"), "utf8");

            expect(page).toContain('<DashboardRail current="/payments" />');
            expect(page).toContain("<DashboardHeader");
            expect(toolbar).toContain("Record, manage &amp; track your payments.");
            expect(toolbar).toContain("Search payment by amount, project...");
            expect(toolbar).toContain("Export Excel");
            expect(toolbar).toContain("Import Excel");
            expect(toolbar).toContain("New Payment");

            for (const col of [
                "PAYMENT ID",
                "PURPOSE",
                "LINKED PROJECT",
                "LINKED INVOICE",
                "PAID",
                "INVOICE BALANCE",
                "RECEIPT",
                "DATE",
            ]) {
                expect(table).toContain(col);
            }

            expect(css).toContain("--pay-blue: var(--link);");
            expect(css).toContain("--pay-head: var(--tint-blue-3);");
            expect(css).toContain("--pay-divider: var(--border-neutral);");
            expect(css).toContain("height: 56px;");
            expect(css).toContain("height: 36px;");
            expect(importModal).toContain("Unable to reach the workspace backend.");
        });
    });
});
