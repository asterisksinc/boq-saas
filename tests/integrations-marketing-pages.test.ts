import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { INTEGRATION_DETAILS, INTEGRATIONS, INTEGRATIONS_FAQS, slugForIntegrationName } from "../lib/marketing/integrations";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("Public integration pages (Nov website copy)", () => {
  it("lists the six integrations with their Integrations-page one-liners", () => {
    expect(INTEGRATIONS.map((i) => i.slug)).toEqual(["razorpay", "meta-ads", "google-ads", "whatsapp", "email", "custom-website"]);
    expect(INTEGRATIONS_FAQS).toHaveLength(7);
  });

  it("has a full detail page for every integration", () => {
    for (const entry of INTEGRATIONS) {
      const d = INTEGRATION_DETAILS[entry.slug];
      expect(d.cta).toBe("Connect in Minutes");
      expect(d.setupTitle).toBe("Live in three steps");
      expect(d.steps).toHaveLength(3);
      expect(d.cards).toHaveLength(3);
      expect(d.faqs).toHaveLength(7);
      expect(d.helpCta).toBe("Talk to Our Team");
      for (const card of d.cards) expect(slugForIntegrationName(card.name)).toBeTruthy();
    }
    expect(INTEGRATION_DETAILS.razorpay.steps.map((s) => s.title)).toEqual(["Open Integrations", "Connect Razorpay", "Start Collecting"]);
    expect(INTEGRATION_DETAILS["custom-website"].name).toBe("Custom Website Forms");
  });

  it("is public and linked from the marketing pages", () => {
    const middleware = read("middleware.ts");
    expect(middleware).toContain('pathname === "/connect"');
    expect(middleware).toContain('pathname.startsWith("/connect/")');
    expect(read("components/home/MarketingBlocks.tsx")).toContain('href="/connect"');
  });
});
