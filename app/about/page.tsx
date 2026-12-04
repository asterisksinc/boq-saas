import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import HomeNav from "@/components/home/HomeNav";
import { CtaBand, SiteFooter, Tag, TrustedLogos } from "@/components/home/MarketingBlocks";
import { ABOUT_FEATURES } from "@/lib/marketing/modules";
import "../home.css";
import "../module-page.css";

// About RVYO. Copy: "RVYO: About Page Copy". No Figma frame yet, so it uses the module-page sections.
// "Our Journey in Data" metrics and the testimonials are left out until there are real numbers and quotes.

export const metadata: Metadata = {
  title: "About RVYO",
  description:
    "RVYO is the operating platform for interior design and build businesses. It connects leads, BOQs, projects, invoicing, and payments in one workspace.",
};

export default function AboutPage() {
  return (
    <main className="rv-home mp-page">
      <HomeNav />

      <section className="mp-hero mp-hero--about">
        <div className="mp-hero-copy rv-container">
          <Tag arrow>About RVYO</Tag>
          <h1>Built to help design businesses run with clarity.</h1>
          <p className="rv-lead">
            RVYO is the operating platform for interior design and build businesses. It connects leads, BOQs, projects, invoicing, and payments in one
            workspace, so your team spends less time chasing information and more time delivering great spaces.
          </p>
        </div>
      </section>

      <TrustedLogos>Trusted by design studios, contractors, and project teams across India.</TrustedLogos>

      <section className="mp-section rv-container" id="core-features">
        <div className="mp-head">
          <div>
            <Tag>Core Features</Tag>
            <h2 className="rv-h2">Everything you need to run your design business.</h2>
            <p className="rv-lead">Five connected capabilities that take you from the first enquiry to the final payment.</p>
          </div>
        </div>
        <ul className="mp-features">
          {ABOUT_FEATURES.map(({ icon: Icon, tag, text, href }) => (
            <li key={tag}>
              <a href={href}>
                <div className="mp-art" aria-hidden="true">
                  <span className="mp-tile">
                    <Icon />
                  </span>
                </div>
                <div className="mp-bento-body">
                  <h3>{tag}</h3>
                  <p>{text}</p>
                  <span className="mp-link">
                    Learn More <ArrowRight aria-hidden="true" />
                  </span>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mp-section mp-section--glow" id="product-overview">
        <div className="rv-container">
          <div className="mp-head">
            <div>
              <Tag>Product Overview</Tag>
              <h2 className="rv-h2">See RVYO in action, from lead to final payment.</h2>
              <p className="rv-lead">Take a guided look at how one platform connects your leads, BOQs, projects, and finances.</p>
            </div>
            <a className="rv-btn rv-btn-dark" href="/product">
              <span className="rv-btn-dot" aria-hidden="true" />
              Explore the Platform
            </a>
          </div>
          <div className="mp-shot">
            <img src="/assets/home/hero-dashboard.png" alt="RVYO dashboard" loading="lazy" />
          </div>
        </div>
      </section>

      <CtaBand
        tag="Get Started"
        title="Run your design business with clarity."
        text="Join the design and build teams using RVYO to quote faster, stay organised, and understand their margins."
      />

      <SiteFooter />
    </main>
  );
}
