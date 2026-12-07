import { ArrowRight, Plus } from "lucide-react";
import { integrationBySlug, slugForIntegrationName } from "@/lib/marketing/integrations";
import { Tag } from "@/components/home/MarketingBlocks";

// Pieces shared by the public Integrations page (/connect) and the integration detail pages (/connect/[slug]).
// Layout follows Figma PUBLIC PAGES › Integrations (391:8180).

export const integrationHref = (slug: string) => `/connect/${slug}`;

export function IntegrationIcon({ src, name, size = "md" }: { src: string; name: string; size?: "md" | "lg" }) {
  return (
    <span className={`ix-icon ix-icon--${size}`}>
      <img src={src} alt={name} />
    </span>
  );
}

/** Figma card: grey logo panel on top, then name, one-liner and a "Learn more" link. */
export function IntegrationCard({ name, text, cta = "Connect Now" }: { name: string; text: string; cta?: string }) {
  const slug = slugForIntegrationName(name);
  const entry = slug ? integrationBySlug(slug) : undefined;
  return (
    <article className="ix-card">
      <a className="ix-card-media" href={slug ? integrationHref(slug) : "/connect"} tabIndex={-1} aria-hidden="true">
        {entry ? <img src={entry.icon} alt="" /> : null}
        <span>{name}</span>
      </a>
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

export type HelpBlock = { title: string; text: string; cta: string; href?: string };

/** "Questions, answered." — heading and optional help card on the left, accordion on the right. */
export function FaqSection({
  tag,
  title,
  text,
  faqs,
  help,
}: {
  tag: string;
  title: string;
  text?: string;
  faqs: { q: string; a: string }[];
  help?: HelpBlock;
}) {
  return (
    <section className="ix-faq rv-container" id="faq">
      <div className="ix-faq-head">
        <Tag>{tag}</Tag>
        <h2 className="rv-h2">{title}</h2>
        {text ? <p className="rv-lead">{text}</p> : null}
        {help ? (
          <div className="ix-help">
            <h3>{help.title}</h3>
            <p>{help.text}</p>
            <div className="ix-help-foot">
              <span className="ix-help-team" aria-hidden="true">
                {[1, 2, 3].map((n) => (
                  <img key={n} src={`/assets/home/avatar-${n}.png`} alt="" />
                ))}
              </span>
              <a className="rv-btn rv-btn-brand" href={help.href ?? "/contact"}>
                {help.cta}
              </a>
            </div>
          </div>
        ) : null}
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
