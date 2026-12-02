import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FEATURE_CARDS, FEATURE_DETAILS, FEATURE_GROUPS, FEATURES_FAQ } from "../lib/marketing/features";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("Features marketing page", () => {
  const page = read("app/features/page.tsx");

  it("keeps the hero and section copy from the Nov website doc", () => {
    for (const text of [
      "Built for Design Businesses",
      "One platform to run your interior design business.",
      "Trusted by interior design businesses",
      "The complete operating system for interior design businesses",
      "Connect the tools your business already uses.",
      "Run your interior design business with confidence.",
    ]) {
      expect(page).toContain(text);
    }
  });

  it("shows the capability grid with a card in every group", () => {
    expect(page).toContain("<FeatureGrid />");
    for (const group of FEATURE_GROUPS) expect(FEATURE_CARDS.some((c) => c.group === group)).toBe(true);
    expect(new Set(FEATURE_CARDS.map((c) => c.name)).size).toBe(FEATURE_CARDS.length);
  });

  it("links a card to every feature detail page", () => {
    const linked = FEATURE_CARDS.flatMap((c) => (c.slug ? [c.slug] : []));
    expect(linked.sort()).toEqual(Object.keys(FEATURE_DETAILS).sort());
  });

  it("has the FAQ", () => {
    expect(page).toContain("<FaqList");
    expect(FEATURES_FAQ.items).toHaveLength(6);
  });

  it("is public and linked from the marketing nav", () => {
    expect(read("middleware.ts")).toContain('"/features"');
    expect(read("components/home/HomeNav.tsx")).toContain('href: "/features"');
  });
});
