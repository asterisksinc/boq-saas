import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FEATURE_DETAILS, FEATURE_LINKS, featureHref } from "../lib/marketing/features";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("Feature detail pages (Nov website copy)", () => {
  it("has a page for every feature tab in the copy doc", () => {
    expect(Object.keys(FEATURE_DETAILS)).toEqual([
      "boq-creation",
      "excel-import",
      "boq-templates",
      "client-approvals",
      "documents",
      "costing-library",
      "project-management",
      "lead-management",
      "project-activities",
      "invoicing",
      "proposals",
      "expense-management",
      "payments-tracking",
      "margins-tracking",
      "reporting",
    ]);
  });

  it("gives every page the full Feature Detail structure", () => {
    for (const d of Object.values(FEATURE_DETAILS)) {
      expect(d.hero.primary).toBe("Start Free");
      expect(d.hero.secondary).toBe("See How It Works");
      expect(d.summary.paragraphs).toHaveLength(3);
      expect(d.workflow.steps).toHaveLength(5);
      expect(d.faq.items).toHaveLength(8);
      expect(d.cta.secondary).toBe("Book a Demo");
    }
    expect(FEATURE_DETAILS["boq-creation"].workflow.steps.map((s) => s.title)).toEqual([
      "Project & Room Information",
      "Add Categories & Sub Categories",
      "Calculate BOQ Value",
      "Version Tracking",
      "Approve BOQ & Create Proposals",
    ]);
  });

  it("is public and linked from the footer", () => {
    expect(read("middleware.ts")).toContain('pathname.startsWith("/features/")');
    expect(featureHref(FEATURE_LINKS["BOQ Creation"])).toBe("/features/boq-creation");
    expect(read("components/home/MarketingBlocks.tsx")).toContain("FEATURE_LINKS");
    // Footer "Features" column (Figma): every item with a detail page links to it.
    for (const item of ["BOQ Creation", "Excel Import", "BOQ Templates", "Client Approvals", "Documents", "Costing Library", "Project Management", "Lead Management", "Project Activities", "Invoicing", "Proposals", "Expense Management", "Payments Tracking", "Margin Tracking", "Reporting"]) {
      expect(FEATURE_LINKS[item]).toBeTruthy();
    }
  });
});
