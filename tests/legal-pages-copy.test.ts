import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { LEGAL_POLICIES } from "../lib/legal/policies";
import { fillLegalDetails } from "../lib/legal/details";

const SLUGS = ["privacy-policy", "terms-of-service", "cookie-policy", "refund-policy", "data-processing", "security", "acceptable-use-policy"] as const;
const all = JSON.stringify(LEGAL_POLICIES);

describe("Legal pages (website copy, Nov)", () => {
    it("has all seven policies, each with numbered sections", () => {
        expect(Object.keys(LEGAL_POLICIES)).toEqual([...SLUGS]);
        for (const slug of SLUGS) {
            const h2 = LEGAL_POLICIES[slug].blocks.filter((b) => b.t === "h2");
            expect(h2.length, slug).toBeGreaterThanOrEqual(10);
            expect((h2[0] as { text: string }).text, slug).toMatch(/^1\. /);
            expect(readFileSync(`app/${slug}/page.tsx`, "utf8")).toContain(`slug="${slug}"`);
        }
    });

    it("leaves out drafting notes, citation tags and the old product name", () => {
        expect(all).not.toMatch(/lawyer|Important Legal Note|commercial template|BOQ Builder|boqbuilder/i);
        expect(all).not.toMatch(/\[[a-z0-9][a-z0-9.-]*\]/); // [treelife] style tags
    });

    it("keeps the tables (cookie categories, refund cases, data categories)", () => {
        const tables = SLUGS.flatMap((s) => LEGAL_POLICIES[s].blocks.filter((b) => b.t === "table"));
        expect(tables.length).toBe(5);
        expect(JSON.stringify(LEGAL_POLICIES["refund-policy"])).toContain("Duplicate charge");
    });

    it("fills known placeholders and leaves unknown ones visible", () => {
        expect(fillLegalDetails("Effective Date: [Insert Date]")).toBe("Effective Date: 01 December 2026");
        expect(fillLegalDetails("[Insert Legal Entity Name]")).toBe("[Insert Legal Entity Name]");
    });

    it("every legal page is public, including /security", () => {
        const mw = readFileSync("middleware.ts", "utf8");
        for (const slug of SLUGS) expect(mw).toContain(`"/${slug}"`);
    });
});
