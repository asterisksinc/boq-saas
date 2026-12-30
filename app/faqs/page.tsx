import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { ArrowRight, Plus } from "lucide-react";
import { ResourcePage } from "@/components/home/ResourceBlocks";
import { FAQ_GROUPS } from "@/lib/marketing/resources";
import "../module-page.css";
import "../resources.css";

export const metadata: Metadata = pageMeta({
  path: "/faqs",
  title: "FAQs | RVYO",
  description: "Frequently asked questions about RVYO: what it does, who it's for, features, integrations and getting started.",
});

export default function FaqsPage() {
  return (
    <ResourcePage
      tag="FAQs"
      title="Frequently asked questions."
      text="Everything you need to know about RVYO, its features and integrations, and how to get started."
      heroExtra={
        <nav className="rs-chips rs-chips--hero" aria-label="FAQ topics">
          {FAQ_GROUPS.map((group) => (
            <a className="rs-filter" href={`#${group.id}`} key={group.id}>
              {group.title}
              <span>{group.items.length}</span>
            </a>
          ))}
        </nav>
      }
    >
      {FAQ_GROUPS.map(({ title, id, icon: Icon, items }, index) => (
        <section className={`mp-section rv-container rs-topic ${index === 0 ? "rs-first" : ""}`} id={id} key={id}>
          <h2 className="rs-category-title">
            <Icon aria-hidden="true" />
            {title}
          </h2>
          <div className="rv-faq-list">
            {items.map((item) => (
              <details className="rv-faq-item" key={item.q}>
                <summary>
                  <span>{item.q}</span>
                  <span className="rv-faq-toggle" aria-hidden="true">
                    <Plus />
                  </span>
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
      <section className="mp-section rv-container">
        <div className="rs-contact">
          <div>
            <h2>Didn&apos;t find your answer?</h2>
            <p>Browse the Help Center for how-tos, or ask our team directly.</p>
          </div>
          <div className="rs-contact-actions">
            <a className="rv-btn rv-btn-brand" href="/help-center">
              <span className="rv-btn-dot" aria-hidden="true" />
              Help Center
            </a>
            <a className="rv-btn rv-btn-dark" href="/contact">
              Contact Us
            </a>
          </div>
          <a className="mp-link" href="/book-a-demo">
            Book a demo <ArrowRight aria-hidden="true" />
          </a>
        </div>
      </section>
    </ResourcePage>
  );
}
