import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FEATURE_DETAILS } from "../lib/marketing/features";
import { DEEP_DIVES, PLATFORM_MAP, PRODUCT_FAQS, PRODUCT_INTEGRATIONS } from "../lib/marketing/product-overview";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("Product Overview page", () => {
  const page = read("app/product/page.tsx");

  it("uses the copy from the website doc", () => {
    for (const text of [
      "RYVO is the operating platform for interior design and build businesses.",
      "Your business runs on ten tools. Your profit leaks between them.",
      "Every module you need, connected from the start.",
      "From first enquiry to final profit, in one continuous flow.",
      "See what each part of RYVO does for your business.",
      "Start every day knowing exactly what needs your attention.",
      "Connect the channels that bring in clients and payments.",
      "One platform instead.",
      "Run your entire business on one platform.",
    ]) {
      expect(page).toContain(text);
    }
  });

  it("maps all fifteen feature pages in five groups", () => {
    expect(PLATFORM_MAP).toHaveLength(5);
    const slugs = PLATFORM_MAP.flatMap((g) => g.modules.map((m) => m.slug));
    expect(slugs.sort()).toEqual(Object.keys(FEATURE_DETAILS).sort());
    expect(DEEP_DIVES).toHaveLength(5);
  });

  it("has six integrations and eight FAQs", () => {
    expect(PRODUCT_INTEGRATIONS).toHaveLength(6);
    expect(PRODUCT_FAQS).toHaveLength(8);
  });

  it("is public and linked from the nav and footer", () => {
    expect(read("middleware.ts")).toContain('"/product"');
    expect(read("components/home/HomeNav.tsx")).toContain('href: "/product"');
    expect(read("components/home/MarketingBlocks.tsx")).toContain('return "/product"');
  });
});
