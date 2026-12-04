import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CONTACT_HREF, DEMO_HREF, validateLead } from "../lib/marketing/lead-form";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("Book a Demo and Contact forms", () => {
  it("accepts a complete demo request", () => {
    const result = validateLead({ kind: "demo", name: "Asha", email: "Asha@Studio.in", company: "Studio", businessType: "Interior Designer", teamSize: "2–10" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.lead.email).toBe("asha@studio.in");
  });

  it("requires name, a valid email, and company for demos", () => {
    const result = validateLead({ kind: "demo", name: "", email: "nope" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["company", "email", "name"]);
  });

  it("requires a message for contact", () => {
    const result = validateLead({ kind: "contact", name: "Asha", email: "asha@studio.in" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.message).toBeDefined();
  });

  it("rejects values outside the dropdown lists", () => {
    const result = validateLead({ kind: "demo", name: "A", email: "a@b.co", company: "C", teamSize: "lots" });
    expect(result.ok).toBe(false);
  });
});

describe("Book a Demo and Contact pages", () => {
  it("are public and use the form", () => {
    const middleware = read("middleware.ts");
    expect(middleware).toContain(`"${DEMO_HREF}"`);
    expect(middleware).toContain(`"${CONTACT_HREF}"`);
    expect(read("app/book-a-demo/page.tsx")).toContain('<LeadForm kind="demo" />');
    expect(read("app/contact/page.tsx")).toContain('<LeadForm kind="contact" />');
  });

  it("are linked from the footer and the CTA band", () => {
    const blocks = read("components/home/MarketingBlocks.tsx");
    expect(blocks).toContain('if (item === "Book a Demo") return DEMO_HREF;');
    expect(blocks).toContain('if (item === "Contact") return CONTACT_HREF;');
    expect(blocks).toContain('secondary = { label: "Book a Demo", href: DEMO_HREF }');
  });

  it("emails through the existing Gmail SMTP settings", () => {
    const route = read("app/api/marketing/lead/route.ts");
    expect(route).toContain("GMAIL_SMTP_USER");
    expect(route).toContain("SALES_INBOX_EMAIL");
    expect(route).toContain("replyTo");
  });
});
