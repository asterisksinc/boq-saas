import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { marketingSolutions } from "../lib/marketing-solutions";
import { FEATURE_LINKS } from "../lib/marketing/features";
import { SOLUTION_DETAILS, SOLUTION_SLUGS } from "../lib/marketing/solutions";

const page = readFileSync(join(process.cwd(), "app/solutions/[slug]/page.tsx"), "utf8");

describe("Solutions detail pages", () => {
  it("has a detail page for every solution in the nav and footer", () => {
    expect([...SOLUTION_SLUGS].sort()).toEqual(marketingSolutions.map((s) => s.slug).sort());
    for (const slug of SOLUTION_SLUGS) expect(SOLUTION_DETAILS[slug].slug).toBe(slug);
  });

  it("keeps the copy structure from the doc", () => {
    for (const s of Object.values(SOLUTION_DETAILS)) {
      expect(s.problem.cards).toHaveLength(3);
      expect(s.overview.cards).toHaveLength(5);
      expect(s.workflow.steps).toHaveLength(5);
      for (const step of s.workflow.steps) expect(step.points).toHaveLength(3);
      expect(s.showcase.cards).toHaveLength(3);
      expect(s.tasks.items).toHaveLength(10);
      expect(s.related.cards).toHaveLength(6);
      expect(s.faq.items).toHaveLength(8);
    }
  });

  it("links every related feature card to a feature page", () => {
    for (const s of Object.values(SOLUTION_DETAILS)) {
      for (const [tag] of s.related.cards) expect(FEATURE_LINKS[tag], tag).toBeTruthy();
    }
  });

  it("uses the shared CTAs and leaves testimonials out", () => {
    expect(page).toContain("DEMO_HREF");
    expect(page).toContain("CONTACT_HREF");
    expect(page).toContain('href: "/product"');
    expect(page).not.toMatch(/Testimonials/);
  });
});
