import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site/seo";

/** Everything else redirects to sign-in, so crawlers only need to be kept out of the API and account pages. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/auth/", "/invite/", "/client/"] }, sitemap: `${SITE_URL}/sitemap.xml` };
}
