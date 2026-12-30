import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { ArticleCard, ResourcePage } from "@/components/home/ResourceBlocks";
import { GUIDES, guideHref } from "@/lib/marketing/articles";
import "../module-page.css";
import "../resources.css";

export const metadata: Metadata = pageMeta({
  path: "/guides",
  title: "Guides | RYVO",
  description: "Step-by-step guides for building accurate BOQs, pricing for healthy margins and running projects from enquiry to handover.",
});

export default function GuidesPage() {
  return (
    <ResourcePage
      tag="Guides"
      title="Step-by-step playbooks for design and build teams."
      text="In-depth guides on estimating, pricing and project workflows, written to be used, not just read."
    >
      <section className="mp-section rv-container rs-first">
        <div className="rs-grid">
          {GUIDES.map((guide) => (
            <ArticleCard article={guide} href={guideHref(guide.slug)} key={guide.slug} />
          ))}
        </div>
      </section>
    </ResourcePage>
  );
}
