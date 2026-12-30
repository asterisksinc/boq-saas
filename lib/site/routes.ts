import { FEATURE_DETAILS, featureHref, type FeatureSlug } from "@/lib/marketing/features";
import { BLOG_POSTS, GUIDES, blogHref, guideHref } from "@/lib/marketing/articles";
import { INTEGRATIONS } from "@/lib/marketing/integrations";
import { MODULE_PAGES } from "@/lib/marketing/modules";
import { SOLUTION_SLUGS } from "@/lib/marketing/solutions";
import { LEGAL_POLICIES } from "@/lib/legal/policies";

/** Every indexable public page. The sitemap reads it, and a test checks that header and footer links resolve to it. */
export const SITE_ROUTES: string[] = [
  "/",
  "/product",
  "/features",
  ...(Object.keys(FEATURE_DETAILS) as FeatureSlug[]).map(featureHref),
  ...Object.values(MODULE_PAGES).map((page) => page.path),
  ...SOLUTION_SLUGS.map((slug) => `/solutions/${slug}`),
  "/connect",
  ...INTEGRATIONS.map((entry) => `/connect/${entry.slug}`),
  "/pricing",
  "/about",
  "/contact",
  "/book-a-demo",
  "/resources",
  "/blog",
  ...BLOG_POSTS.map((post) => blogHref(post.slug)),
  "/guides",
  ...GUIDES.map((guide) => guideHref(guide.slug)),
  "/boq-templates",
  "/costing-templates",
  "/product-updates",
  "/help-center",
  "/faqs",
  ...Object.keys(LEGAL_POLICIES).map((slug) => `/${slug}`),
];
