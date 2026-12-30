import type { Metadata } from "next";

/** Public address of the site: NEXT_PUBLIC_SITE_URL, then APP_URL, then the current Vercel address. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || process.env.APP_URL || "https://boq-saas-omega.vercel.app").replace(/\/$/, "");
export const SITE_NAME = "RVYO";
const OG_IMAGE = { url: "/assets/site/og.png", width: 1200, height: 630, alt: "RVYO, the operating platform for interior design businesses" };

/** Title, description, canonical address, Open Graph and Twitter tags for one public page. */
export function pageMeta({ path, title, description, type = "website" }: { path: string; title: string; description: string; type?: "website" | "article" }): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type, url: path, siteName: SITE_NAME, title, description, locale: "en_IN", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}

/** Structured data for the whole site: who runs it, the website and the product. No ratings or prices beyond the free plan. */
export const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/assets/home/rvyo-mark.svg` },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL, inLanguage: "en-IN", publisher: { "@id": `${SITE_URL}/#organization` } },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description: "Operating platform for interior design and build businesses: leads, BOQs, costs, projects, invoices and client communication.",
      publisher: { "@id": `${SITE_URL}/#organization` },
      offers: { "@type": "Offer", name: "Start Free", price: "0", priceCurrency: "INR" },
    },
  ],
};

/** FAQ structured data for pages that show the same questions on screen. */
export const faqJsonLd = (items: { q: string; a: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});
