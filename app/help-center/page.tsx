import type { Metadata } from "next";
import { ArrowRight, Plus, Mail, MessageCircle } from "lucide-react";
import { ResourcePage } from "@/components/home/ResourceBlocks";
import { HelpCenterSearch } from "@/components/home/ResourceFilters";
import { HELP_TOPICS } from "@/lib/marketing/resources";
import "../home.css";
import "../module-page.css";
import "../resources.css";

export const metadata: Metadata = {
  title: "Help Center | RVYO",
  description: "Answers on getting started, leads and projects, BOQs, invoicing, payments, integrations and your RVYO account.",
};

const topicId = (title: string) => title.toLowerCase().replace(/[^a-z]+/g, "-");

export default function HelpCenterPage() {
  const searchable = HELP_TOPICS.map(({ title, articles }) => ({ title, articles, id: topicId(title) }));
  return (
    <ResourcePage
      tag="Help Center"
      title="How can we help?"
      text="Search for answers or browse by topic. Can't find what you need? Our team is a message away."
      heroExtra={<HelpCenterSearch topics={searchable} />}
    >
      <section className="mp-section rv-container rs-first">
        <ul className="rs-hub rs-hub--topics">
          {HELP_TOPICS.map(({ title, icon: Icon, articles }) => (
            <li key={title}>
              <a href={`#${topicId(title)}`}>
                <span className="rs-icon" aria-hidden="true">
                  <Icon />
                </span>
                <h3>{title}</h3>
                <p>{articles.length} articles</p>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {HELP_TOPICS.map(({ title, icon: Icon, articles }) => (
        <section className="mp-section rv-container rs-topic" id={topicId(title)} key={title}>
          <h2 className="rs-category-title">
            <Icon aria-hidden="true" />
            {title}
          </h2>
          <div className="rv-faq-list">
            {articles.map((article) => (
              <details className="rv-faq-item" key={article.q}>
                <summary>
                  <span>{article.q}</span>
                  <span className="rv-faq-toggle" aria-hidden="true">
                    <Plus />
                  </span>
                </summary>
                <p>{article.a}</p>
              </details>
            ))}
          </div>
        </section>
      ))}

      <section className="mp-section rv-container">
        <div className="rs-contact">
          <div>
            <h2>Still need help?</h2>
            <p>Our support team replies within one business day.</p>
          </div>
          <div className="rs-contact-actions">
            <a className="rv-btn rv-btn-brand" href="/contact">
              <Mail aria-hidden="true" />
              Contact Support
            </a>
            <a className="rv-btn rv-btn-dark" href="/book-a-demo">
              <MessageCircle aria-hidden="true" />
              Book a Walkthrough
            </a>
          </div>
          <a className="mp-link" href="/faqs">
            Browse FAQs <ArrowRight aria-hidden="true" />
          </a>
        </div>
      </section>
    </ResourcePage>
  );
}
