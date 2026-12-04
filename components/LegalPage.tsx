import { ArrowRight } from "lucide-react";
import { MarketingFooter, MarketingNav } from "@/components/MarketingChrome";
import { fillLegalDetails } from "@/lib/legal/details";
import { LEGAL_POLICIES, type LegalBlock, type LegalSlug } from "@/lib/legal/policies";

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

export function LegalPage({ slug }: { slug: LegalSlug }) {
  const policy = LEGAL_POLICIES[slug];

  return (
    <main className="site rvyo-page legal-page">
      <MarketingNav />
      <section className="legal-hero rail">
        <span className="legal-eyebrow">
          {policy.eyebrow}
          <ArrowRight aria-hidden="true" />
        </span>
        <h1>{policy.title}</h1>
        <p>{policy.intro}</p>
      </section>
      <article className="legal-body rail">
        <p className="legal-dates">
          <span>Effective Date: {fillLegalDetails(policy.effectiveDate)}</span>
          <span>Last Updated: {fillLegalDetails(policy.lastUpdated)}</span>
        </p>
        {policy.blocks.map((block, i) => (
          <Block key={i} block={block} />
        ))}
      </article>
      <section className="final-cta legal-cta rail">
        <div className="blue-grain" />
        <span className="legal-eyebrow">
          Lead generation to customer
          <ArrowRight aria-hidden="true" />
        </span>
        <h2>
          Optimize your workflow.
          <br />
          Grow without limits.
        </h2>
        <p>Streamline your sales process with powerful automation insights—helping you close deals faster, boost efficiency, and scale your business with confidence.</p>
        <div>
          <a className="button legal-cta-primary" href="/contact">
            <span className="legal-cta-dot" aria-hidden="true" />
            Talk to Sales
          </a>
          <a className="button dark" href="/register">
            Start Free Trial
          </a>
        </div>
      </section>
      <MarketingFooter />
    </main>
  );
}
