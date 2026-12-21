import type { Metadata } from "next";
import { ArrowRight, MessageSquareQuote } from "lucide-react";
import { ResourcePage } from "@/components/home/ResourceBlocks";
import { CASE_STUDIES } from "@/lib/marketing/resources";
import "../home.css";
import "../module-page.css";
import "../resources.css";

export const metadata: Metadata = {
  title: "Case Studies | RVYO",
  description: "How interior design and build teams use RVYO to estimate faster, stay organised and protect their margins.",
};

export default function CaseStudiesPage() {
  return (
    <ResourcePage
      tag="Case Studies"
      title="Real teams. Real projects."
      text="How interior design and build teams use RVYO to estimate faster, keep clients aligned and understand their margins."
    >
      <section className="mp-section rv-container rs-first">
        {CASE_STUDIES.length ? (
          <div className="rs-grid">
            {CASE_STUDIES.map((study) => (
              <article className="rs-template" key={study.slug}>
                <span className="rs-chip">
                  {study.segment} · {study.city}
                </span>
                <h3>{study.title}</h3>
                <p>{study.excerpt}</p>
                <p className="rs-label">{study.company}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="rs-coming">
            <span className="rs-icon" aria-hidden="true">
              <MessageSquareQuote />
            </span>
            <h2>Our first customer stories are on the way.</h2>
            <p>
              We&apos;re working with studios and contractors across India to document how they run their projects with RVYO. Check back soon, or tell us
              your own story.
            </p>
            <div className="mp-actions">
              <a className="rv-btn rv-btn-brand" href="/contact">
                <span className="rv-btn-dot" aria-hidden="true" />
                Share Your Story
              </a>
              <a className="rv-btn rv-btn-dark" href="/solutions/interior-designers">
                See Solutions
              </a>
            </div>
            <a className="mp-link" href="/guides">
              Meanwhile, read our guides <ArrowRight aria-hidden="true" />
            </a>
          </div>
        )}
      </section>
    </ResourcePage>
  );
}
