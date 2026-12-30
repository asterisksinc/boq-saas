import type { Metadata } from "next";
import { Check, Minus } from "lucide-react";
import FaqList from "@/components/home/FaqList";
import HomePricing from "@/components/home/HomePricing";
import { CtaBand, Tag } from "@/components/home/MarketingBlocks";
import SiteShell from "@/components/site/SiteShell";
import { INTEGRATIONS_FAQS } from "@/lib/marketing/integrations";
import { PLAN_COMPARISON, PLANS, planPrice } from "@/lib/marketing/pricing";
import { PRODUCT_FAQS } from "@/lib/marketing/product-overview";
import { pageMeta } from "@/lib/site/seo";
import "../module-page.css";
import "./pricing.css";

// Figma "BOQ DESIGN ARENA" › Pricing: plans, comparison, questions, closing band.
// Copy: "Landing Page Copy" section 06. The doc has no pricing-page questions, so these are the approved
// answers from the Product Overview and Integrations pages that bear on buying.

export const metadata: Metadata = pageMeta({
  path: "/pricing",
  title: "Pricing | RVYO",
  description: "Start free and upgrade when your business is ready. Choose the RVYO plan that fits your studio today, with room to grow.",
});

const FAQ_TOPICS = ["get started", "additional cost", "existing data", "GST invoicing", "Which integrations", "separate tools"];
const FAQS = FAQ_TOPICS.flatMap((topic) => [...PRODUCT_FAQS, ...INTEGRATIONS_FAQS].filter((item) => item.q.includes(topic)).slice(0, 1));

function Mark({ on }: { on: boolean }) {
  return (
    <span className={`pr-mark ${on ? "is-on" : ""}`}>
      {on ? <Check aria-hidden="true" /> : <Minus aria-hidden="true" />}
      {on ? "Included" : "Not included"}
    </span>
  );
}

export default function PricingPage() {
  return (
    <SiteShell className="mp-page pr-page">
      <section className="mp-hero pr-hero">
        <div className="mp-hero-copy rv-container">
          <Tag arrow>Simple Pricing</Tag>
          <h1>Start free. Upgrade when your business is ready.</h1>
          <p className="rv-lead">Choose the plan that fits your studio today, with room to grow as your projects and team expand.</p>
        </div>
        <div className="rv-container pr-plans">
          <h2 className="rv-sr">Plans</h2>
          <HomePricing />
        </div>
      </section>

      <section className="mp-section rv-container" id="compare">
        <div className="rv-section-head">
          <Tag>Comparison</Tag>
          <h2 className="rv-h2">See how our plans stack up</h2>
        </div>
        <div className="pr-compare">
          <table>
            <thead>
              <tr>
                <th scope="col">Features</th>
                <th scope="col">{PLANS.free.title}</th>
                <th scope="col">{PLANS.premium.title}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Monthly price</th>
                <td>{planPrice(PLANS.free, "monthly")}</td>
                <td>{planPrice(PLANS.premium, "monthly")}</td>
              </tr>
              {PLAN_COMPARISON.map(({ feature, free, premium }) => (
                <tr key={feature}>
                  <th scope="row">{feature}</th>
                  <td>
                    <Mark on={free} />
                  </td>
                  <td>
                    <Mark on={premium} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <FaqList tag="Quick Answers" title="Got questions? We’ve got answers." items={FAQS} />

      <CtaBand
        variant="glow"
        title="Bring clarity to your interior design business."
        text="Manage leads, BOQs, costs, projects, invoices, and client communication in one connected platform."
      />
    </SiteShell>
  );
}
