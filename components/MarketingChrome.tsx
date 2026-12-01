import HomeNav from "@/components/home/HomeNav";
import { SiteFooter } from "@/components/home/MarketingBlocks";
import "@/app/home.css";

// Every public page (Home, Features, Integrations, Pricing, Solutions, Legal) uses the same header and footer:
// the Home page's HomeNav and SiteFooter. Their styles are scoped under .rv-home; the wrapper uses
// `display: contents` so it adds no box (the header stays sticky against the page, not the wrapper).

export function MarketingNav(_props: { current?: "Home" | "Pricing" | "Solutions" } = {}) {
  return (
    <div className="rv-home rv-chrome">
      <HomeNav />
    </div>
  );
}

export function MarketingFooter() {
  return (
    <div className="rv-home rv-chrome">
      <SiteFooter />
    </div>
  );
}
