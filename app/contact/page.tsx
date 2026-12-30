import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { FaqSection } from "@/components/home/IntegrationBlocks";
import LeadForm from "@/components/home/LeadForm";
import { SectionHead } from "@/components/home/SectionBlocks";
import DashboardView from "@/components/illustrations/DashboardView";
import { Tag } from "@/components/home/MarketingBlocks";
import SiteShell from "@/components/site/SiteShell";
import { DEMO_HREF } from "@/lib/marketing/lead-form";
import { PRODUCT_FAQS } from "@/lib/marketing/product-overview";
import "../connect/connect.css";
import "../lead-page.css";
import "../module-page.css";

// Figma "BOQ DESIGN ARENA" › Contact: hero with the form card, FAQ with the help card, integrations.
// Hero copy is a draft (the doc has no Contact tab yet); the FAQ reuses the approved Product Overview FAQ.

export const metadata: Metadata = pageMeta({
  path: "/contact",
  title: "Contact | RYVO",
  description: "Questions about RYVO, pricing, or moving your data? Send us a message and our team will get back to you.",
});

export default function ContactPage() {
  return (
    <SiteShell className="lp-page">
      <section className="lp-hero">
        <div className="lp-hero-copy rv-container">
          <Tag arrow>Contact</Tag>
          <h1>Talk to the RYVO team.</h1>
          <p className="rv-lead">Questions about features, pricing, or moving your data? Send us a message and our team will get back to you.</p>
        </div>
        <div className="lp-card">
          <LeadForm kind="contact" />
        </div>
      </section>

      <FaqSection
        tag="FAQs"
        title="Everything you need to know about RYVO."
        faqs={PRODUCT_FAQS}
        help={{
          title: "Want to see it in action?",
          text: "Book a demo and our team will walk you through RYVO and show you how it fits your business.",
          cta: "Book a Demo",
          href: DEMO_HREF,
        }}
      />

      <section className="mp-section" id="integrations">
        <div className="rv-container">
          <SectionHead
            tag="Smart Integrations"
            title="Connect the tools your business already uses."
            text="RYVO connects with the platforms you rely on to capture leads, communicate with clients, collect payments, and run your design business."
            cta={{ label: "Explore Integrations", href: "/connect", brand: true }}
          />
          <div className="mp-shot">
            <DashboardView />
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
