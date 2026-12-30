import type { MetadataRoute } from "next";
import { SITE_ROUTES } from "@/lib/site/routes";
import { SITE_URL } from "@/lib/site/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return SITE_ROUTES.map((path) => ({ url: `${SITE_URL}${path === "/" ? "" : path}` }));
}
