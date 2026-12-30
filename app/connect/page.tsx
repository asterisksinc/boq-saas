import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { FaqSection, IntegrationCard } from "@/components/home/IntegrationBlocks";
import { CtaBand, IntegrationsArt, Tag, TrustedLogos } from "@/components/home/MarketingBlocks";
import SiteShell from "@/components/site/SiteShell";
import { INTEGRATIONS, INTEGRATIONS_FAQS } from "@/lib/marketing/integrations";
import "./connect.css";

// Public Integrations page — Figma PUBLIC PAGES › Integrations (391:8180), copy from "RYVO — Integrations Page Copy".
// Lives at /connect because /integrations is the in-app Integrations module.

export const metadata: Metadata = pageMeta({
  path: "/connect",
  title: "Integrations | RYVO",
  description: "Bring leads, payments, communication, and client enquiries into one connected workflow with RYVO.",
});

export default function IntegrationsMarketingPage() {
  return (
    <SiteShell className="ix-page">

      {/* Hero: copy over the integration tile grid */}
      <section className="ix-hero">
        <div className="ix-hero-copy rv-container">
          <Tag arrow>Connected Workflow</Tag>
          <h1>Connect the tools your design business already uses.</h1>
          <p className="rv-lead">Bring leads, payments, communication, and client enquiries into one connected workflow with RYVO.</p>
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
              RYVO connects with the tools you use to capture leads, communicate with clients, collect payments, and run your design business.
            </p>
          </div>
          <div className="ix-grid">
            {INTEGRATIONS.map((entry) => (
              <IntegrationCard key={entry.slug} name={entry.name} text={entry.summary} />
            ))}
          </div>
        </div>
      </section>

      <FaqSection
        tag="Integration Questions"
        title="Everything you need to know about RYVO integrations"
        text="Understand how RYVO connects with the tools your interior design business already uses."
        faqs={INTEGRATIONS_FAQS}
        help={{
          title: "Still have a question?",
          text: "Our team will walk you through RYVO and show you how it fits your business.",
          cta: "Talk to Us",
        }}
      />

      <CtaBand
        variant="glow"
        tag="Get Connected"
        title="Bring your business tools into one connected workflow."
        text="Connect RYVO with the platforms you already use to capture leads, communicate with clients, and collect payments."
      />
    </SiteShell>
  );
}
