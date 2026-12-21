import { ArrowLeft, ArrowRight, CalendarDays, Clock } from "lucide-react";
import HomeNav from "@/components/home/HomeNav";
import { CtaBand, SiteFooter, Tag } from "@/components/home/MarketingBlocks";
import { type Article, type Block, formatDate, readMinutes } from "@/lib/marketing/articles";

// Shared pieces for the public Resources pages (/resources, /blog, /guides, templates, updates, help, FAQs).
// Styles: app/resources.css (rs-*), on top of app/home.css and app/module-page.css.

/** Page frame: nav, centred hero, the page's sections, the closing CTA band and the footer. */
export function ResourcePage({
  tag,
  title,
  text,
  heroExtra,
  children,
  cta = { title: "Run your design business with clarity.", text: "Quote faster, stay organised, and understand your margins, all in one connected platform." },
}: {
  tag: string;
  title: string;
  text: string;
  heroExtra?: React.ReactNode;
  children: React.ReactNode;
  cta?: { title: string; text: string };
}) {
  return (
    <main className="rv-home mp-page rs-page">
      <HomeNav />
      <section className="mp-hero rs-hero">
        <div className="mp-hero-copy rv-container">
          <Tag arrow>{tag}</Tag>
          <h1>{title}</h1>
          <p className="rv-lead">{text}</p>
          {heroExtra}
        </div>
      </section>
      {children}
      <CtaBand tag="Get Started" title={cta.title} text={cta.text} variant="glow" />
      <SiteFooter />
    </main>
  );
}

/** Coloured cover with the article's icon, used on cards and the article hero. */
function Cover({ article, large = false }: { article: Article; large?: boolean }) {
  const Icon = article.icon;
  return (
    <div className={`rs-cover ${large ? "rs-cover--large" : ""}`} aria-hidden="true">
      <span className="rs-cover-tile">
        <Icon />
      </span>
    </div>
  );
}

function Meta({ article }: { article: Article }) {
  return (
    <p className="rs-meta">
      <span>
        <CalendarDays aria-hidden="true" />
        {formatDate(article.date)}
      </span>
      <span>
        <Clock aria-hidden="true" />
        {readMinutes(article)} min read
      </span>
    </p>
  );
}

export function ArticleCard({ article, href, featured = false }: { article: Article; href: string; featured?: boolean }) {
  return (
    <a className={`rs-card ${featured ? "rs-card--featured" : ""}`} href={href}>
      <Cover article={article} large={featured} />
      <div className="rs-card-body">
        <span className="rs-chip">{article.category}</span>
        <h3>{article.title}</h3>
        <p>{article.excerpt}</p>
        <Meta article={article} />
      </div>
    </a>
  );
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/^\d+\.\s*/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function BlockView({ block }: { block: Block }) {
  if ("h2" in block) return <h2 id={slugify(block.h2)}>{block.h2}</h2>;
  if ("h3" in block) return <h3>{block.h3}</h3>;
  if ("p" in block) return <p>{block.p}</p>;
  if ("list" in block)
    return (
      <ul>
        {block.list.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  if ("steps" in block)
    return (
      <ol>
        {block.steps.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    );
  return <aside className="rs-tip">{block.tip}</aside>;
}

/** Long-form article page: breadcrumb, title, meta, optional table of contents, body and related articles. */
export function ArticleView({
  article,
  section,
  related,
  toc = false,
}: {
  article: Article;
  section: { label: string; href: string; itemHref: (slug: string) => string };
  related: Article[];
  toc?: boolean;
}) {
  const headings = article.body.flatMap((block) => ("h2" in block ? [block.h2] : []));
  return (
    <main className="rv-home mp-page rs-page">
      <HomeNav />
      <article>
        <header className="rs-article-hero">
          <div className={`rv-container rs-article-head ${toc ? "has-toc" : ""}`}>
            <div className="rs-article-title">
              <a className="rs-back" href={section.href}>
                <ArrowLeft aria-hidden="true" />
                {section.label}
              </a>
              <span className="rs-chip">{article.category}</span>
              <h1>{article.title}</h1>
              <p className="rv-lead">{article.excerpt}</p>
              <Meta article={article} />
            </div>
          </div>
        </header>
        <div className={`rv-container rs-article-layout ${toc ? "has-toc" : ""}`}>
          {toc ? (
            <nav className="rs-toc" aria-label="On this page">
              <p>On this page</p>
              <ol>
                {headings.map((heading) => (
                  <li key={heading}>
                    <a href={`#${slugify(heading)}`}>{heading.replace(/^\d+\.\s*/, "")}</a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <div className="rs-prose">
            {article.body.map((block, index) => (
              <BlockView block={block} key={index} />
            ))}
            <div className="rs-article-cta">
              <div>
                <h3>Put this into practice with RVYO</h3>
                <p>BOQ templates, a costing library, approvals, invoicing and margin tracking in one workspace.</p>
              </div>
              <a className="rv-btn rv-btn-brand" href="/register">
                <span className="rv-btn-dot" aria-hidden="true" />
                Start Free
              </a>
            </div>
          </div>
        </div>
      </article>

      {related.length ? (
        <section className="mp-section rv-container rs-related">
          <div className="mp-head">
            <div>
              <Tag>Keep Reading</Tag>
              <h2 className="rv-h2">More from {section.label}</h2>
            </div>
            <a className="mp-link" href={section.href}>
              View all <ArrowRight aria-hidden="true" />
            </a>
          </div>
          <div className="rs-grid">
            {related.map((item) => (
              <ArticleCard article={item} href={section.itemHref(item.slug)} key={item.slug} />
            ))}
          </div>
        </section>
      ) : null}

      <CtaBand tag="Get Started" title="Run your design business with clarity." text="Quote faster, stay organised, and understand your margins, all in one connected platform." variant="glow" />
      <SiteFooter />
    </main>
  );
}
