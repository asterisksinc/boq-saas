import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/home/ResourceBlocks";
import { GUIDES, guideHref } from "@/lib/marketing/articles";
import "../../home.css";
import "../../module-page.css";
import "../../resources.css";

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = GUIDES.find((item) => item.slug === slug);
  return guide ? { title: `${guide.title} | RVYO Guides`, description: guide.excerpt } : {};
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = GUIDES.find((item) => item.slug === slug);
  if (!guide) notFound();
  return <ArticleView article={guide} section={{ label: "Guides", href: "/guides", itemHref: guideHref }} related={GUIDES.filter((g) => g.slug !== slug)} toc />;
}
