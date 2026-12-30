import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { ArticleCard, ResourcePage } from "@/components/home/ResourceBlocks";
import { FilterableGrid } from "@/components/home/ResourceFilters";
import { BLOG_CATEGORIES, BLOG_POSTS, blogHref } from "@/lib/marketing/articles";
import "../module-page.css";
import "../resources.css";

export const metadata: Metadata = pageMeta({
  path: "/blog",
  title: "Blog | RYVO",
  description: "Practical ideas on estimating, BOQs, margins and running an interior design and build business.",
});

export default function BlogPage() {
  return (
    <ResourcePage
      tag="Blog"
      title="Ideas for running a better design business."
      text="Practical writing on estimates, margins, approvals and the operations behind great interior projects."
    >
      <section className="mp-section rv-container rs-first">
        <FilterableGrid
          label="Categories"
          groups={BLOG_CATEGORIES}
          items={BLOG_POSTS.map((post, index) => ({
            key: post.slug,
            group: post.category,
            node: <ArticleCard article={post} href={blogHref(post.slug)} featured={index === 0} />,
          }))}
        />
      </section>
    </ResourcePage>
  );
}
