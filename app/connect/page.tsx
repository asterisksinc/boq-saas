import type { Metadata } from "next";
import HomeNav from "@/components/home/HomeNav";
import { FaqSection, IntegrationCard } from "@/components/home/IntegrationBlocks";
import { CtaBand, IntegrationsArt, SiteFooter, Tag, Testimonials, TrustedLogos } from "@/components/home/MarketingBlocks";
import { INTEGRATIONS, INTEGRATIONS_FAQS } from "@/lib/marketing/integrations";
import "../home.css";
import "./connect.css";

// Public Integrations page — Figma PUBLIC PAGES › Integrations (391:8180), copy from "RVYO — Integrations Page Copy".
// Lives at /connect because /integrations is the in-app Integrations module.

export const metadata: Metadata = {
  title: "Integrations | RVYO",
  description: "Bring leads, payments, communication, and client enquiries into one connected workflow with RVYO.",
};

export default function IntegrationsMarketingPage() {
  return (
    <main className="rv-home ix-page">
      <HomeNav />

      {/* Hero: copy over the integration tile grid */}
      <section className="ix-hero">
        <div className="ix-hero-copy rv-container">
          <Tag arrow>Connected Workflow</Tag>
          <h1>Connect the tools your design business already uses.</h1>
          <p className="rv-lead">Bring leads, payments, communication, and client enquiries into one connected workflow with RVYO.</p>
          <div className="ix-actions">
            <a className="rv-btn rv-btn-brand" href="/register">
              <span className="rv-btn-dot" aria-hidden="true" />
              Start Free
            </a>
            <a className="rv-btn rv-btn-dark" href="/features">
              See How It Works
            </a>
          </div>
        </div>
        <IntegrationsArt className="ix-hero-art" />
      </section>

      <TrustedLogos>
        <span>6 integrations</span> to keep your business connected
      </TrustedLogos>

      {/* Connect your platforms */}
      <section className="ix-platforms" id="platforms">
        <div className="rv-container ix-platforms-inner">
          <div className="rv-section-head">
            <Tag>Works With Your Stack</Tag>
            <h2 className="rv-h2">Connect the platforms you already rely on</h2>
            <p className="rv-lead">
              RVYO connects with the tools you use to capture leads, communicate with clients, collect payments, and run your design business.
            </p>
          </div>
          <div className="ix-grid">
            {INTEGRATIONS.map((entry) => (
              <IntegrationCard key={entry.slug} name={entry.name} text={entry.summary} />
            ))}
          </div>
        </div>
      </section>

      <Testimonials tag="Trusted by Design Businesses" />

      <FaqSection
        tag="Integration Questions"
        title="Everything you need to know about RVYO integrations"
        text="Understand how RVYO connects with the tools your interior design business already uses."
        faqs={INTEGRATIONS_FAQS}
      />

      <CtaBand
        variant="glow"
        tag="Get Connected"
        title="Bring your business tools into one connected workflow."
        text="Connect RVYO with the platforms you already use to capture leads, communicate with clients, and collect payments."
      />

      <SiteFooter />
    </main>
  );
}
