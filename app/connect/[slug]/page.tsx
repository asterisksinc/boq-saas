import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import HomeNav from "@/components/home/HomeNav";
import { FaqSection, IntegrationCard, IntegrationIcon } from "@/components/home/IntegrationBlocks";
import { SiteFooter, Tag } from "@/components/home/MarketingBlocks";
import { INTEGRATION_DETAILS, integrationBySlug, type IntegrationSlug } from "@/lib/marketing/integrations";
import "../../home.css";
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
  return { title: `${detail.name} Integration | RVYO`, description: detail.subtitle };
}

export default async function IntegrationDetailPage({ params }: Params) {
  const { slug } = await params;
  const detail = INTEGRATION_DETAILS[slug as IntegrationSlug];
  const entry = integrationBySlug(slug);
  if (!detail || !entry) notFound();

  return (
    <main className="rv-home ix-page">
      <HomeNav />

      <section className="ix-hero ix-hero--detail">
        <div className="ix-hero-copy rv-container">
          <nav className="ix-crumbs" aria-label="Breadcrumb">
            <a href="/connect">Integrations</a>
            <ChevronRight aria-hidden="true" />
            <span aria-current="page">{detail.name}</span>
          </nav>
          <IntegrationIcon src={entry.icon} name="" size="lg" />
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
        <ol className="ix-steps">
          {detail.steps.map((step, i) => (
            <li className="ix-step" key={step.title}>
              <span className="ix-step-num">{String(i + 1).padStart(2, "0")}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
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

      <FaqSection tag={detail.faqTag} title={detail.faqTitle} faqs={detail.faqs} />

      <section className="ix-help rv-container">
        <div>
          <h2>{detail.helpTitle}</h2>
          <p>{detail.helpText}</p>
        </div>
        <a className="rv-btn rv-btn-dark" href="/#demo">
          <span className="rv-btn-dot" aria-hidden="true" />
          {detail.helpCta}
        </a>
      </section>

      <SiteFooter />
    </main>
  );
}
