import HomeNav from "@/components/home/HomeNav";
import { SiteFooter } from "@/components/home/MarketingBlocks";
import JsonLd from "@/components/site/JsonLd";
import { siteFont } from "@/lib/site/font";
import { siteJsonLd } from "@/lib/site/seo";
import "@/app/site-base.css";
import "@/app/home.css";
import "@/app/site-nav.css";
import "@/app/motion.css";
import "@/app/illustrations.css";

/** Frame of every public page: skip link, header, main content, footer, the site font and site-wide structured data. */
export default function SiteShell({ className = "", onHome = false, children }: { className?: string; onHome?: boolean; children: React.ReactNode }) {
  return (
    <div className={`rv-home ${siteFont.variable} ${className}`.trim()}>
      <a className="rv-skip" href="#main">
        Skip to content
      </a>
      <HomeNav />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter onHome={onHome} />
      <JsonLd data={siteJsonLd} />
    </div>
  );
}
