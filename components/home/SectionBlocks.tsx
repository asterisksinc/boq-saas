import { ArrowRight, LayoutGrid, MonitorSmartphone, Plug, Store, type LucideIcon } from "lucide-react";
import { Tag } from "@/components/home/MarketingBlocks";
import { FEATURE_CARDS, featureHref } from "@/lib/marketing/features";
import { integrationBySlug, type IntegrationSlug } from "@/lib/marketing/integrations";
import { PRODUCT_INTEGRATIONS } from "@/lib/marketing/product-overview";

// Section pieces shared by the module pages (ModulePageView) and the Solutions pages.
// They follow the repeated blocks of the Figma "BOQ DESIGN ARENA" templates. Styles: app/module-page.css.

type Cta = { label: string; href: string; brand?: boolean };

/**
 * Section heading in the three Figma layouts:
 * - "stack": tag, title and text on the left, optional button on the right.
 * - "split": tag and title on the left; text (and button) in a column on the right.
 * - "center": everything centred.
 */
export function SectionHead({
  tag,
  title,
  text,
  cta,
  layout = "stack",
}: {
  tag: string;
  title: string;
  text?: string;
  cta?: Cta;
  layout?: "stack" | "split" | "center";
}) {
  const button = cta ? (
    <a className={`rv-btn ${cta.brand ? "rv-btn-brand" : "rv-btn-dark"}`} href={cta.href}>
      <span className="rv-btn-dot" aria-hidden="true" />
      {cta.label}
    </a>
  ) : null;

  if (layout === "split") {
    return (
      <div className="mp-head mp-head--split">
        <div>
          <Tag>{tag}</Tag>
          <h2 className="rv-h2">{title}</h2>
        </div>
        <div className="mp-head-aside">
          {text ? <p className="rv-lead">{text}</p> : null}
          {button}
        </div>
      </div>
    );
  }

  return (
    <div className={`mp-head ${layout === "center" ? "mp-head--center" : ""}`.trim()}>
      <div>
        <Tag>{tag}</Tag>
        <h2 className="rv-h2">{title}</h2>
        {text ? <p className="rv-lead">{text}</p> : null}
        {layout === "center" ? button : null}
      </div>
      {layout === "center" ? null : button}
    </div>
  );
}

export type IntegrationItem = { stage: string; name: string; slug: IntegrationSlug; text: string };

/** Figma "More control at every stage of the project": heading with a button, then a 3 × 2 grid of integration cards. */
export function IntegrationCards({
  tag,
  title,
  text,
  items = PRODUCT_INTEGRATIONS,
}: {
  tag: string;
  title: string;
  text: string;
  items?: IntegrationItem[];
}) {
  return (
    <section className="mp-section mp-band" id="integrations">
      <div className="rv-container">
        <SectionHead tag={tag} title={title} text={text} cta={{ label: "Explore Integrations", href: "/connect", brand: true }} />
        <ul className="mp-int">
          {items.map((item) => (
            <li key={item.slug}>
              <a href={`/connect/${item.slug}`}>
                <span className="mp-int-icon">
                  <img src={integrationBySlug(item.slug)?.icon} alt="" />
                </span>
                <span className="mp-int-copy">
                  <small>{item.stage}</small>
                  <strong>{item.name}</strong>
                  <span>{item.text}</span>
                </span>
                <ArrowRight className="mp-int-arrow" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const EXTRA_ICONS: Record<string, LucideIcon> = {
  "/features/mood-boards": FEATURE_CARDS.find((card) => card.href === "/features/mood-boards")?.icon ?? LayoutGrid,
  "/vendor-marketplace": Store,
  "/client-portal": MonitorSmartphone,
  "/connect": Plug,
};

/** Icon for a related-feature card, taken from the feature list so it matches /features. */
export function iconForHref(href: string): LucideIcon {
  const card = FEATURE_CARDS.find((c) => (c.slug ? featureHref(c.slug) : c.href) === href);
  return card?.icon ?? EXTRA_ICONS[href] ?? LayoutGrid;
}

/** Figma "Built-in capabilities designed for maximum impact": centred heading, 3-column cards with an art panel. */
export function RelatedCards({
  tag,
  title,
  text,
  cards,
}: {
  tag: string;
  title: string;
  text: string;
  cards: { tag: string; text: string; cta: string; href: string }[];
}) {
  return (
    <section className="mp-section rv-container" id="related">
      <SectionHead tag={tag} title={title} text={text} layout="center" />
      <ul className="mp-related">
        {cards.map((card) => {
          const Icon = iconForHref(card.href);
          return (
            <li key={card.tag}>
              <a href={card.href}>
                <div className="mp-art mp-art--sm" aria-hidden="true">
                  <span className="mp-tile">
                    <Icon />
                  </span>
                </div>
                <div className="mp-related-body">
                  <h3>{card.tag}</h3>
                  <p>{card.text}</p>
                  <span className="mp-link">
                    {card.cta} <ArrowRight aria-hidden="true" />
                  </span>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
