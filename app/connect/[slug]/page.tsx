import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { FaqSection, IntegrationCard } from "@/components/home/IntegrationBlocks";
import IntegrationSetup from "@/components/home/IntegrationSetup";
import { CtaBand, Tag } from "@/components/home/MarketingBlocks";
import SiteShell from "@/components/site/SiteShell";
import { INTEGRATION_DETAILS, integrationBySlug, type IntegrationSlug } from "@/lib/marketing/integrations";
import "../connect.css";

// Integration detail page — Figma PUBLIC PAGES › Integration - Detail page (398:14506),
// copy from the "RVYO — <name> Integration Page" sections of the Nov website copy doc.

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return Object.keys(INTEGRATION_DETAILS).map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const detail = INTEGRATION_DETAILS[slug as IntegrationSlug];
  if (!detail) return {};
  return pageMeta({ path: `/connect/${slug}`, title: `${detail.name} Integration | RVYO`, description: detail.subtitle });
}

export default async function IntegrationDetailPage({ params }: Params) {
  const { slug } = await params;
  const detail = INTEGRATION_DETAILS[slug as IntegrationSlug];
  const entry = integrationBySlug(slug);
  if (!detail || !entry) notFound();

  return (
    <SiteShell className="ix-page">

      <section className="ix-hero ix-hero--detail">
        <div className="ix-link-art" aria-hidden="true">
          <span className="ix-link-node is-rvyo">
            <img src="/assets/home/rvyo-logo.png" alt="" />
          </span>
          <span className="ix-link-line" />
          <span className="ix-link-node">
            <img src={entry.icon} alt="" />
          </span>
        </div>
        <div className="ix-hero-copy rv-container">
          <nav className="ix-crumbs" aria-label="Breadcrumb">
            <a href="/connect">Integrations</a>
            <ChevronRight aria-hidden="true" />
            <span aria-current="page">{detail.name}</span>
          </nav>
          <h1>{detail.name}</h1>
          <p className="rv-lead">{detail.subtitle}</p>
          <div className="ix-actions">
            <a className="rv-btn rv-btn-brand" href="/register">
              <span className="rv-btn-dot" aria-hidden="true" />
              {detail.cta}
            </a>
          </div>
        </div>
      </section>

      <section className="ix-setup rv-container" id="setup">
        <div className="rv-section-head">
          <Tag>{detail.setupTag}</Tag>
          <h2 className="rv-h2">{detail.setupTitle}</h2>
          <p className="rv-lead">{detail.setupText}</p>
        </div>
        <IntegrationSetup name={detail.name} icon={entry.icon} steps={detail.steps} />
      </section>

      <section className="ix-more rv-container" id="more-integrations">
        <div className="rv-section-head">
          <Tag>{detail.moreTag}</Tag>
          <h2 className="rv-h2">{detail.moreTitle}</h2>
          <p className="rv-lead">{detail.moreText}</p>
        </div>
        <div className="ix-grid">
          {detail.cards.map((card) => (
            <IntegrationCard key={card.name} name={card.name} text={card.text} />
          ))}
        </div>
      </section>

      <FaqSection
        tag={detail.faqTag}
        title={detail.faqTitle}
        faqs={detail.faqs}
        help={{ title: detail.helpTitle, text: detail.helpText, cta: detail.helpCta }}
      />

      {/* CTA copy from the Figma Integration - Detail frame (the doc has no CTA for detail pages). */}
      <CtaBand
        title="Your projects are growing. Your workflow should too."
        text="Bring BOQs, costing, approvals, documents, integrations, and commercial visibility into one connected workspace."
      />
    </SiteShell>
  );
}
