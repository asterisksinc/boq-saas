import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("Features marketing page", () => {
  const page = read("app/features/page.tsx");

  it("uses the Features copy from the Nov website doc", () => {
    for (const text of [
      "Built for Design Businesses",
      "One platform to run your interior design business.",
      "Trusted by interior design businesses",
      "The complete operating system for interior design businesses",
      "Relationship &amp; Projects".replace("&amp;", "&"),
      "Design & Estimation",
      "Sales & Finance",
      "Administration",
      "Connect the tools your business already uses.",
      "Capture Every Enquiry",
      "Create Accurate BOQs",
      "Present Design Direction",
      "Get Paid Faster",
      "Control Project Costs",
      "Run every project in one connected flow.",
      "Create Invoice",
      "Run your interior design business with confidence.",
    ]) {
      expect(page).toContain(text);
    }
  });

  it("is public and linked from the marketing nav", () => {
    expect(read("middleware.ts")).toContain('"/features"');
    expect(read("components/home/HomeNav.tsx")).toContain('href: "/features"');
  });
});
