import type { Metadata } from "next";
import FaqList from "@/components/home/FaqList";
import FeatureGrid from "@/components/home/FeatureGrid";
import HomeNav from "@/components/home/HomeNav";
import { CtaBand, IntegrationsSection, SiteFooter, Tag, TrustedLogos } from "@/components/home/MarketingBlocks";
import { FEATURES_FAQ } from "@/lib/marketing/features";
import "../home.css";
import "./features.css";

// Figma "BOQ DESIGN ARENA" › Features (Dec redesign). Hero and section copy from "RVYO — Features Page Copy"
// (website copy, Nov); the capability cards and FAQ live in lib/marketing/features.ts.

export const metadata: Metadata = {
  title: "Features | RVYO",
  description: "Manage leads, projects, BOQs, proposals, invoices, expenses, and client communication in one connected workspace.",
};

export default function FeaturesPage() {
  return (
    <main className="rv-home fx-page">
      <HomeNav />

      {/* Hero */}
      <section className="fx-hero">
        <div className="fx-hero-copy rv-container">
          <Tag arrow>Built for Design Businesses</Tag>
          <h1>One platform to run your interior design business.</h1>
          <p className="rv-lead">Manage leads, projects, BOQs, proposals, invoices, expenses, and client communication in one connected workspace.</p>
        </div>
        <div className="fx-hero-shot rv-container">
          <img src="/assets/features/hero-dashboard.png" alt="RVYO Expenses & Profitability dashboard with revenue trend and expense breakdown" width={1222} height={571} />
        </div>
      </section>

      <TrustedLogos>Trusted by interior design businesses</TrustedLogos>

      {/* Capability grid with group filters */}
      <section className="fx-capabilities rv-container" id="core-features">
        <div className="rv-section-head">
          <Tag>Everything You Need</Tag>
          <h2 className="rv-h2">The complete operating system for interior design businesses</h2>
          <p className="rv-lead">From the first enquiry to the final invoice, RVYO brings your projects, costs, clients, and team into one connected workflow.</p>
        </div>
        <FeatureGrid />
      </section>

      <IntegrationsSection
        tag="Smart Integrations"
        title="Connect the tools your business already uses."
        text="RVYO connects with the platforms you rely on to capture leads, communicate with clients, collect payments, and run your design business—without adding another disconnected tool."
      />

      <FaqList tag={FEATURES_FAQ.tag} title={FEATURES_FAQ.title} text={FEATURES_FAQ.text} items={FEATURES_FAQ.items} />

      <CtaBand
        tag="Start Building With Clarity"
        title="Run your interior design business with confidence."
        text="Manage leads, projects, BOQs, proposals, invoices, expenses, and client communication in one connected platform."
      />

      <SiteFooter />
    </main>
  );
}
