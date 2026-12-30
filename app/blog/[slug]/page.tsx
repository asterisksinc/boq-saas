import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/home/ResourceBlocks";
import { BLOG_POSTS, blogHref } from "@/lib/marketing/articles";
import "../../module-page.css";
import "../../resources.css";

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_POSTS.find((item) => item.slug === slug);
  return post ? pageMeta({ path: `/blog/${slug}`, title: `${post.title} | RYVO Blog`, description: post.excerpt, type: "article" }) : {};
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((item) => item.slug === slug);
  if (!post) notFound();
  const related = [...BLOG_POSTS.filter((p) => p.slug !== slug && p.category === post.category), ...BLOG_POSTS.filter((p) => p.slug !== slug && p.category !== post.category)].slice(0, 3);
  return <ArticleView article={post} section={{ label: "Blog", href: "/blog", itemHref: blogHref }} related={related} />;
}
