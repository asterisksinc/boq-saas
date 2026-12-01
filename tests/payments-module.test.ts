import { beforeEach, describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as XLSX from "xlsx";
import { MOCK_INVOICES, MOCK_PAYMENTS, MOCK_PROJECTS } from "../lib/payments/paymentMockData";
import {
    EMPTY_PAYMENT_FILTERS,
    __resetMockPayments,
    deleteMockPayment,
    deriveMockInvoices,
    exportPaymentsToExcel,
    filterPayments,
    formatCompactINR,
    formatFullINR,
    formatPaymentDate,
    getMockPaymentsSnapshot,
    parsePaymentImportSheet,
    recordNewPayment,
    sortPayments,
    updateMockPayment,
    validatePaymentInput,
    validateReceiptFile,
} from "../lib/payments/paymentService";

describe("Payments Module — Sidebar, Domain Logic, UI Parity & Export/Import", () => {
    const root = process.cwd();

    beforeEach(() => {
        __resetMockPayments();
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

    describe("2. Mock Data & Formatting Helpers", () => {
        it("formats compact INR, full INR, and payment dates accurately", () => {
            expect(formatCompactINR(3250000)).toBe("₹32.5L");
            expect(formatCompactINR(120000)).toBe("₹1.2L");
            expect(formatCompactINR(3130000)).toBe("₹31.3L");
            expect(formatFullINR(120000)).toBe("₹1,20,000");
            expect(formatPaymentDate("2026-11-30")).toBe("30th Nov, 2026");
        });

        it("provides realistic sample records clearly flagged as mock data", () => {
            expect(MOCK_PAYMENTS.length).toBeGreaterThanOrEqual(10);
            expect(MOCK_PAYMENTS.every((p) => p.isMock === true)).toBe(true);
            const sample = MOCK_PAYMENTS.find((p) => p.paymentCode === "PAY-00192");
            expect(sample).toBeDefined();
            expect(sample?.purpose).toBe("Advance Payment");
            expect(sample?.projectName).toBe("Parkview Residence");
            expect(sample?.projectCode).toBe("PRJ-2026-214");
            expect(sample?.invoiceNumber).toBe("INV-00291");
            expect(sample?.invoiceAmount).toBe(3250000);
            expect(sample?.paidAmount).toBe(120000);
            expect(sample?.invoiceBalance).toBe(3130000);
            expect(sample?.receipt).not.toBeNull();
        });
    });

    describe("3. Search, Filtering & Sorting", () => {
        it("searches by payment ID, purpose, project name, invoice ID, and amount", () => {
            expect(filterPayments(MOCK_PAYMENTS, "PAY-00192", EMPTY_PAYMENT_FILTERS).map((p) => p.paymentCode)).toEqual(["PAY-00192"]);
            expect(filterPayments(MOCK_PAYMENTS, "Advance Payment", EMPTY_PAYMENT_FILTERS).map((p) => p.paymentCode)).toContain("PAY-00192");
            expect(filterPayments(MOCK_PAYMENTS, "Parkview", EMPTY_PAYMENT_FILTERS).length).toBe(2);
            expect(filterPayments(MOCK_PAYMENTS, "INV-00291", EMPTY_PAYMENT_FILTERS).length).toBe(2);
            expect(filterPayments(MOCK_PAYMENTS, "1.2L", EMPTY_PAYMENT_FILTERS).map((p) => p.paymentCode)).toContain("PAY-00192");
            expect(filterPayments(MOCK_PAYMENTS, "120000", EMPTY_PAYMENT_FILTERS).map((p) => p.paymentCode)).toContain("PAY-00192");
        });

        it("filters by date range, project, invoice, status, and payment method", () => {
            const byDate = filterPayments(MOCK_PAYMENTS, "", {
                ...EMPTY_PAYMENT_FILTERS,
                dateFrom: "2026-11-24",
                dateTo: "2026-11-30",
            });
            expect(byDate.map((p) => p.paymentCode)).toEqual(["PAY-00192", "PAY-00191", "PAY-00190"]);

            const byMethod = filterPayments(MOCK_PAYMENTS, "", {
                ...EMPTY_PAYMENT_FILTERS,
                method: "upi",
            });
            expect(byMethod.every((p) => p.method === "upi")).toBe(true);
            expect(byMethod.length).toBeGreaterThan(0);

            const byStatus = filterPayments(MOCK_PAYMENTS, "", {
                ...EMPTY_PAYMENT_FILTERS,
                status: "paid",
            });
            expect(byStatus.every((p) => p.status === "paid")).toBe(true);
        });

        it("sorts payments ascending and descending by numeric and string fields", () => {
            const ascAmount = sortPayments(MOCK_PAYMENTS, "paidAmount", "asc");
            expect(ascAmount[0].paidAmount).toBeLessThanOrEqual(ascAmount[ascAmount.length - 1].paidAmount);

            const descDate = sortPayments(MOCK_PAYMENTS, "paymentDate", "desc");
            expect(descDate[0].paymentDate >= descDate[descDate.length - 1].paymentDate).toBe(true);
        });
    });

    describe("4. Form Validation & Mock Payment CRUD", () => {
        it("validates required fields and blocks overpayments", () => {
            const openInv = MOCK_INVOICES.find((i) => i.id === "mock-inv-309")!;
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
                    projectId: "mock-prj-214",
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

        it("records, updates, and deletes mock payments while recalculating invoice balances", async () => {
            const openInv = MOCK_INVOICES.find((i) => i.id === "mock-inv-309")!;
            const { paymentId } = await recordNewPayment(
                {
                    purpose: "Modular Kitchen Booking",
                    projectId: "mock-prj-214",
                    invoiceId: openInv.id,
                    amount: 250000,
                    paymentDate: "2026-11-30",
                    method: "bank_transfer",
                    reference: "UTR-TEST-99",
                    notes: "Test payment",
                },
                { useBackend: false, invoices: deriveMockInvoices(MOCK_PAYMENTS), projects: MOCK_PROJECTS }
            );
            expect(paymentId).toBeDefined();

            const snapshotAfterCreate = getMockPaymentsSnapshot();
            const created = snapshotAfterCreate.find((p) => p.id === paymentId);
            expect(created).toBeDefined();
            expect(created?.paymentCode).toBe("PAY-00193");
            expect(created?.invoiceBalance).toBe(600000);

            const updated = updateMockPayment(
                paymentId!,
                {
                    purpose: "Modular Kitchen Final",
                    projectId: "mock-prj-214",
                    invoiceId: openInv.id,
                    amount: 850000,
                    paymentDate: "2026-11-30",
                    method: "upi",
                    reference: "UTR-TEST-99",
                    notes: "Settled in full",
                },
                deriveMockInvoices(snapshotAfterCreate),
                MOCK_PROJECTS
            );
            expect(updated.invoiceBalance).toBe(0);
            expect(updated.status).toBe("paid");

            deleteMockPayment(paymentId!);
            const afterDelete = getMockPaymentsSnapshot();
            expect(afterDelete.some((p) => p.id === paymentId)).toBe(false);
        });
    });

    describe("5. Excel Export & Import Parsing", () => {
        it("exports filtered payments to an Excel workbook with expected headers", async () => {
            const blob = exportPaymentsToExcel(MOCK_PAYMENTS.slice(0, 3));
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
                MOCK_INVOICES
            );

            expect(parsed[0].valid).toBe(true);
            expect(parsed[0].matchedInvoiceId).toBe("mock-inv-309");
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

            expect(css).toContain("--pay-blue: #2563eb;");
            expect(css).toContain("--pay-head: #e4ecfb;");
            expect(css).toContain("--pay-divider: #ebebeb;");
            expect(css).toContain("height: 56px;");
            expect(css).toContain("height: 36px;");
            expect(importModal).toContain("Backend integration is unavailable in demo/offline mode");
        });
    });
});
