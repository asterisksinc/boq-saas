import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { ResourcePage } from "@/components/home/ResourceBlocks";
import { formatDate } from "@/lib/marketing/articles";
import { PRODUCT_UPDATES } from "@/lib/marketing/resources";
import "../module-page.css";
import "../resources.css";

export const metadata: Metadata = pageMeta({
  path: "/product-updates",
  title: "Product Updates | RVYO",
  description: "What's new in RVYO: new features and improvements, release by release.",
});

export default function ProductUpdatesPage() {
  const months = [...new Set(PRODUCT_UPDATES.map((u) => u.date.slice(0, 7)))];
  return (
    <ResourcePage tag="Product Updates" title="What's new in RVYO." text="New features and improvements, release by release.">
      <section className="mp-section rv-container rs-first">
        <div className="rs-timeline">
          {months.map((month) => (
            <div className="rs-month" key={month}>
              <h2>{new Date(`${month}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h2>
              <ol>
                {PRODUCT_UPDATES.filter((u) => u.date.startsWith(month)).map((update) => (
                  <li key={update.title}>
                    <time dateTime={update.date}>{formatDate(update.date)}</time>
                    <div className="rs-update">
                      <span className={`rs-badge rs-badge--${update.tag.toLowerCase()}`}>{update.tag}</span>
                      <h3>{update.title}</h3>
                      <p>{update.text}</p>
                      {update.points ? (
                        <ul>
                          {update.points.map((point) => (
                            <li key={point}>{point}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>
    </ResourcePage>
  );
}
