import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import HomeNav from "@/components/home/HomeNav";
import { CtaBand, IntegrationsSection, SiteFooter, Tag, TrustedLogos } from "@/components/home/MarketingBlocks";
import { FEATURE_DETAILS, type FeatureSlug } from "@/lib/marketing/features";
import "../../home.css";
import "./feature-detail.css";

// Feature detail page — Figma "BOQ DESIGN ARENA" › Feature Detail. Copy lives in lib/marketing/features.ts.

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return Object.keys(FEATURE_DETAILS).map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const detail = FEATURE_DETAILS[slug as FeatureSlug];
  if (!detail) return {};
  return { title: `${detail.name} | RVYO Features`, description: detail.hero.text };
}

export default async function FeatureDetailPage({ params }: Params) {
  const { slug } = await params;
  const detail = FEATURE_DETAILS[slug as FeatureSlug];
  if (!detail) notFound();
  const { hero, summary, workflow, experience, integrations, faq, cta } = detail;

  return (
    <main className="rv-home fd-page">
      <HomeNav />

      {/* Hero: copy and buttons on the left, the supporting line on the right. */}
      <section className="fd-hero rv-container">
        <div className="fd-hero-main">
          <Tag>{hero.tag}</Tag>
          <h1>{hero.title}</h1>
          <div className="fd-actions">
            <a className="rv-btn rv-btn-brand" href="/register">
              {hero.primary}
            </a>
            <a className="rv-btn rv-btn-dark" href="#workflow">
              {hero.secondary}
            </a>
          </div>
        </div>
        <p className="fd-hero-text">{hero.text}</p>
      </section>

      {/* Summary panel: product shot with the module summary underneath. */}
      <section className="fd-summary" aria-labelledby="fd-summary-title">
        <div className="fd-summary-inner">
          <div className="fd-summary-shot">
            <img src={summary.image} alt={summary.imageAlt} width={1440} height={900} />
          </div>
          <div className="fd-summary-copy">
            <span className="fd-summary-label" id="fd-summary-title">
              Summary
            </span>
            {summary.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </section>

      <TrustedLogos>Trusted by interior design businesses</TrustedLogos>

      {/* Core workflow: two rows of two step cards, then one wide card. */}
      <section className="fd-workflow rv-container" id="workflow">
        <div className="fd-head">
          <div className="fd-head-copy">
            <Tag>{workflow.tag}</Tag>
            <h2 className="rv-h2">{workflow.title}</h2>
          </div>
          <a className="rv-btn rv-btn-brand" href="#product-experience">
            <span className="rv-btn-dot" aria-hidden="true" />
            {workflow.cta}
          </a>
        </div>
        <ol className="fd-steps">
          {workflow.steps.map(({ icon: Icon, title, text }, index) => (
            <li className="fd-step" key={title}>
              <div className="fd-step-copy">
                <span className="fd-step-num">Step {String(index + 1).padStart(2, "0")}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
              <div className="fd-step-art" aria-hidden="true">
                <span className="fd-step-icon">
                  <Icon />
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Product experience: heading row and a large product screenshot. */}
      <section className="fd-experience rv-container" id="product-experience">
        <div className="fd-head">
          <div className="fd-head-copy">
            <Tag>{experience.tag}</Tag>
            <h2 className="rv-h2">{experience.title}</h2>
            <p className="rv-lead">{experience.text}</p>
          </div>
          <a className="rv-btn rv-btn-brand" href="#workflow">
            <span className="rv-btn-dot" aria-hidden="true" />
            {experience.cta}
          </a>
        </div>
        <div className="fd-experience-shot">
          <img src={experience.image} alt={experience.imageAlt} width={1222} height={655} loading="lazy" />
        </div>
      </section>

      <IntegrationsSection tag={integrations.tag} title={integrations.title} text={integrations.text} />

      {/* FAQ: centred heading with the accordion below. */}
      <section className="fd-faq rv-container" id="faq">
        <div className="rv-section-head">
          <Tag>{faq.tag}</Tag>
          <h2 className="rv-h2">{faq.title}</h2>
          <p className="rv-lead">{faq.text}</p>
        </div>
        <div className="fd-faq-list">
          {faq.items.map((item, i) => (
            <details className="fd-faq-item" key={item.q} open={i === 0}>
              <summary>
                <span>{item.q}</span>
                <span className="fd-faq-toggle" aria-hidden="true">
                  <Plus />
                </span>
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <CtaBand
        title={cta.title}
        text={cta.text}
        primary={{ label: cta.primary, href: "/register" }}
        secondary={{ label: cta.secondary, href: "/register" }}
      />

      <SiteFooter />
    </main>
  );
}
