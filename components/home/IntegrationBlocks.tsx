import { ArrowRight, Plus } from "lucide-react";
import { INTEGRATIONS, integrationBySlug, slugForIntegrationName } from "@/lib/marketing/integrations";
import { Tag } from "@/components/home/MarketingBlocks";

// Pieces shared by the public Integrations page (/connect) and the integration detail pages (/connect/[slug]).

export const integrationHref = (slug: string) => `/connect/${slug}`;

export function IntegrationIcon({ src, name, size = "md" }: { src: string; name: string; size?: "md" | "lg" }) {
  return (
    <span className={`ix-icon ix-icon--${size}`}>
      <img src={src} alt={name} />
    </span>
  );
}

/** Card with icon, name, one-liner and a "Connect Now" link to the integration's page. */
export function IntegrationCard({ name, text, cta = "Connect Now" }: { name: string; text: string; cta?: string }) {
  const slug = slugForIntegrationName(name);
  const entry = slug ? integrationBySlug(slug) : undefined;
  return (
    <article className="ix-card">
      {entry ? <IntegrationIcon src={entry.icon} name="" /> : null}
      <div className="ix-card-copy">
        <h3>{name}</h3>
        <p>{text}</p>
      </div>
      <a className="ix-card-link" href={slug ? integrationHref(slug) : "/connect"} aria-label={`${cta}: ${name}`}>
        {cta} <ArrowRight aria-hidden="true" />
      </a>
    </article>
  );
}

/** Two rows of integration tiles scrolling in opposite directions. */
export function IntegrationMarquee({ label }: { label: string }) {
  const row = [...INTEGRATIONS, ...INTEGRATIONS];
  return (
    <section className="ix-marquee-wrap rv-container" aria-label={label}>
      <p className="ix-marquee-label">{label}</p>
      {[0, 1].map((r) => (
        <div className={`ix-marquee ${r ? "is-reverse" : ""}`} key={r} aria-hidden="true">
          <div className="ix-marquee-track">
            {[...row, ...row].map((entry, i) => (
              <span className="ix-tile" key={`${entry.slug}-${i}`} title={entry.name}>
                <img src={entry.icon} alt="" />
              </span>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

/** FAQ list: native disclosure widgets, first one open. */
export function FaqSection({ tag, title, text, faqs }: { tag: string; title: string; text?: string; faqs: { q: string; a: string }[] }) {
  return (
    <section className="ix-faq rv-container" id="faq">
      <div className="ix-faq-head">
        <Tag>{tag}</Tag>
        <h2 className="rv-h2">{title}</h2>
        {text ? <p className="rv-lead">{text}</p> : null}
      </div>
      <div className="ix-faq-list">
        {faqs.map((faq, i) => (
          <details className="ix-faq-item" key={faq.q} open={i === 0}>
            <summary>
              <span>{faq.q}</span>
              <Plus aria-hidden="true" />
            </summary>
            <p>{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
