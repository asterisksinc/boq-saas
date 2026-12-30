import type { Metadata } from "next";
import { CtaBand, Tag } from "@/components/home/MarketingBlocks";
import SiteShell from "@/components/site/SiteShell";
import { fillLegalDetails } from "@/lib/legal/details";
import { LEGAL_POLICIES, type LegalBlock, type LegalSlug } from "@/lib/legal/policies";
import { pageMeta } from "@/lib/site/seo";
import "@/app/module-page.css";
import "@/app/legal.css";

/** Inline copy only carries <b>, <i> and <br>; everything else was escaped when the content was generated. */
const Inline = ({ html, as: Tag = "span" }: { html: string; as?: "span" | "p" | "li" | "td" }) => (
  <Tag dangerouslySetInnerHTML={{ __html: fillLegalDetails(html) }} />
);

const anchor = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function Block({ block }: { block: LegalBlock }) {
  switch (block.t) {
    case "h2":
      return <h2 id={anchor(block.text)}>{fillLegalDetails(block.text)}</h2>;
    case "h3":
      return <h3>{fillLegalDetails(block.text)}</h3>;
    case "h4":
      return <h4>{fillLegalDetails(block.text)}</h4>;
    case "p":
      return <Inline as="p" html={block.html} />;
    case "ul":
    case "ol": {
      const List = block.t;
      return (
        <List>
          {block.items.map((item, i) => (
            <Inline key={i} as="li" html={item} />
          ))}
        </List>
      );
    }
    case "table":
      return (
        <div className="legal-table-wrap">
          <table className="legal-table">
            <thead>
              <tr>
                {block.head.map((h, i) => (
                  <th key={i}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <Inline key={c} as="td" html={cell} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

/** Search and sharing tags for a policy page. */
export function legalMeta(slug: LegalSlug): Metadata {
  const { eyebrow, intro } = LEGAL_POLICIES[slug];
  return pageMeta({ path: `/${slug}`, title: `${eyebrow} | RYVO`, description: intro });
}

/** Policy page. Figma "BOQ DESIGN ARENA" › Legal: centred hero, one reading column, glow band. */
export function LegalPage({ slug }: { slug: LegalSlug }) {
  const policy = LEGAL_POLICIES[slug];

  return (
    <SiteShell className="mp-page lg-page">
      <section className="mp-hero lg-hero">
        <div className="mp-hero-copy rv-container">
          <Tag arrow>{policy.eyebrow}</Tag>
          <h1>{policy.title}</h1>
          <p className="rv-lead">{policy.intro}</p>
        </div>
      </section>
      <article className="lg-body rv-container">
        <p className="legal-dates">
          <span>Effective Date: {fillLegalDetails(policy.effectiveDate)}</span>
          <span>Last Updated: {fillLegalDetails(policy.lastUpdated)}</span>
        </p>
        {policy.blocks.map((block, i) => (
          <Block key={i} block={block} />
        ))}
      </article>
      <CtaBand
        variant="glow"
        title="Bring clarity to your interior design business."
        text="Manage leads, BOQs, costs, projects, invoices, and client communication in one connected platform."
      />
    </SiteShell>
  );
}
