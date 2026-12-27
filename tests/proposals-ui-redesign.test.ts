import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

function norm(s: string): string {
  return s.replace(/\r\n/g, "\n");
}

describe("Redesigned Proposals & Quotations Module UI", () => {
  const pageSrc = norm(readFileSync(resolve(__dirname, "../app/proposals/page.tsx"), "utf8"));
  const editorSrc = norm(
    readFileSync(resolve(__dirname, "../components/proposals/ProposalEditorModal.tsx"), "utf8")
  );
  const previewSrc = norm(
    readFileSync(resolve(__dirname, "../components/proposals/ProposalPreviewModal.tsx"), "utf8")
  );
  const boqModalSrc = norm(
    readFileSync(resolve(__dirname, "../components/boqs/BoqGenerateProposalModal.tsx"), "utf8")
  );
  const cssSrc = norm(
    readFileSync(resolve(__dirname, "../app/proposals/proposals-redesign.css"), "utf8")
  );

  it("keeps the existing dashboard shell (DashboardRail & DashboardHeader) while rendering the Proposals & Quotations page", () => {
    expect(pageSrc).toContain('DashboardRail current="/proposals"');
    expect(pageSrc).toContain("<DashboardHeader");
    expect(pageSrc).toContain("Proposals &amp; Quotations");
    expect(pageSrc).toContain("Create Proposal");
  });

  it("provides KPI summary cards, search, status/client/project/date filters, sorting, and all 9 table columns", () => {
    for (const kpi of ["Total Sent", "Win Rate", "Avg. Value", "Pending Response"]) {
      expect(pageSrc).toContain(kpi);
    }
    for (const col of [
      "Quote Number",
      "Proposal Name",
      "Client",
      "Project",
      "Created Date",
      "Valid Until",
      "Total Amount",
      "Status",
      "Actions",
    ]) {
      expect(pageSrc).toContain(col);
    }
    for (const filterAria of [
      "Search proposals",
      "Filter by status",
      "Filter by client",
      "Filter by project",
      "From date",
      "To date",
      "Sort proposals",
    ]) {
      expect(pageSrc).toContain(filterAria);
    }
    for (const statusOpt of ["Draft", "Sent", "Viewed", "Accepted", "Rejected", "Expired"]) {
      expect(pageSrc).toContain(statusOpt);
    }
    for (const action of [
      "Preview PDF",
      "Edit Proposal",
      "Download PDF",
      "Duplicate",
      "Create Revision",
      "Delete Proposal",
    ]) {
      expect(pageSrc).toContain(action);
    }
  });

  it("organizes ProposalEditorModal into the 10 required sections with BOQ mapping, discounts, 100% payment schedule validation, and company defaults", () => {
    expect(editorSrc).toContain("From Scratch");
    expect(editorSrc).toContain("getProposalDefaults");
    expect(editorSrc).toContain("updateProposalDefaults");
    expect(editorSrc).toContain("mapBoqRoomsToQuotationSummary");
    expect(editorSrc).toContain("calculateQuotationFinancials");
    expect(editorSrc).toContain("reconcilePaymentSchedule");
    expect(editorSrc).toContain("Preview PDF");
    expect(editorSrc).toContain("Woodwork");
    expect(editorSrc).toContain("Accessories");
    expect(editorSrc).toContain("Services");
    expect(editorSrc).toContain("Terms &");
    expect(editorSrc).toContain("Bank Details");
    expect(editorSrc).toContain("Payment Schedule");
    expect(editorSrc).toContain("GST");
  });

  it("renders real PDF preview inside ProposalPreviewModal using the backend generator endpoints", () => {
    expect(previewSrc).toContain("previewProposalPdf");
    expect(previewSrc).toContain("getProposalPdf");
    expect(previewSrc).toContain("createProposalRevision");
    expect(previewSrc).toContain("<iframe");
    expect(previewSrc).toContain("Back to Edit");
    expect(previewSrc).toContain("Download PDF");
  });

  it("preserves Figma design tokens and adds responsive styles for filters, editor sections, and PDF preview", () => {
    expect(cssSrc).toContain("'Urbanist'");
    expect(cssSrc).toContain("#2563EB");
    expect(cssSrc).toContain("#EBEBEB");
    expect(cssSrc).toContain(".proposals-filter-bar");
    expect(cssSrc).toContain(".proposal-editor-wide-modal");
    expect(cssSrc).toContain(".proposal-room-editor-table");
    expect(cssSrc).toContain(".proposal-financial-summary-card");
    expect(cssSrc).toContain(".proposal-pdf-preview-modal");
    expect(cssSrc).toContain(".proposal-pdf-iframe");
    expect(cssSrc).toContain("@media (max-width: 1024px)");
    expect(cssSrc).toContain("@media (max-width: 640px)");
  });

  it("never hardcodes reference PDF sample client or studio values inside UI files", () => {
    for (const src of [pageSrc, editorSrc, previewSrc, boqModalSrc]) {
      for (const forbidden of ["Studio Vastu", "Rohan Kapoor", "VastuVilla", "QT-2026-0142"]) {
        expect(src).not.toContain(forbidden);
      }
    }
  });
});
