import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { ArrowRight } from "lucide-react";
import { ArticleCard, ResourcePage } from "@/components/home/ResourceBlocks";
import { Tag } from "@/components/home/MarketingBlocks";
import { BLOG_POSTS, GUIDES, blogHref, guideHref } from "@/lib/marketing/articles";
import { PRODUCT_UPDATES, RESOURCE_SECTIONS } from "@/lib/marketing/resources";
import { formatDate } from "@/lib/marketing/articles";
import "../module-page.css";
import "../resources.css";

export const metadata: Metadata = pageMeta({
  path: "/resources",
  title: "Resource Center | RVYO",
  description: "Guides, templates, articles and answers to help interior design and build teams estimate better and run projects with clarity.",
});

export default function ResourceCenterPage() {
  const [featured, ...guides] = GUIDES;
  return (
    <ResourcePage
      tag="Resource Center"
      title="Everything you need to run projects with clarity."
      text="Guides, templates, articles and answers for interior design and build teams, from first estimate to final invoice."
    >
      <section className="mp-section rv-container rs-first">
        <ul className="rs-hub">
          {RESOURCE_SECTIONS.map(({ title, href, text, icon: Icon, count }) => (
            <li key={title}>
              <a href={href}>
                <span className="rs-icon" aria-hidden="true">
                  <Icon />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
                <span className="mp-link">
                  {count ?? "Explore"} <ArrowRight aria-hidden="true" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mp-section rv-container">
        <div className="mp-head">
          <div>
            <Tag>Featured Guides</Tag>
            <h2 className="rv-h2">Start with the fundamentals.</h2>
          </div>
          <a className="mp-link" href="/guides">
            All guides <ArrowRight aria-hidden="true" />
          </a>
        </div>
        <div className="rs-featured">
          <ArticleCard article={featured} href={guideHref(featured.slug)} featured />
          <div className="rs-stack">
            {guides.map((guide) => (
              <ArticleCard article={guide} href={guideHref(guide.slug)} key={guide.slug} />
            ))}
          </div>
        </div>
      </section>

      <section className="mp-section rv-container">
        <div className="mp-head">
          <div>
            <Tag>From the Blog</Tag>
            <h2 className="rv-h2">Latest articles.</h2>
          </div>
          <a className="mp-link" href="/blog">
            All articles <ArrowRight aria-hidden="true" />
          </a>
        </div>
        <div className="rs-grid">
          {BLOG_POSTS.slice(0, 3).map((post) => (
            <ArticleCard article={post} href={blogHref(post.slug)} key={post.slug} />
          ))}
        </div>
      </section>

      <section className="mp-section rv-container">
        <div className="mp-head">
          <div>
            <Tag>Product Updates</Tag>
            <h2 className="rv-h2">What&apos;s new in RVYO.</h2>
          </div>
          <a className="mp-link" href="/product-updates">
            All updates <ArrowRight aria-hidden="true" />
          </a>
        </div>
        <ul className="rs-update-strip">
          {PRODUCT_UPDATES.slice(0, 3).map((update) => (
            <li key={update.title}>
              <span className={`rs-badge rs-badge--${update.tag.toLowerCase()}`}>{update.tag}</span>
              <h3>{update.title}</h3>
              <p>{update.text}</p>
              <time dateTime={update.date}>{formatDate(update.date)}</time>
            </li>
          ))}
        </ul>
      </section>
    </ResourcePage>
  );
}
