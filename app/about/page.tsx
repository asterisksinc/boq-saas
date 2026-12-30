import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import { ArrowRight } from "lucide-react";
import { CtaBand, Tag, TrustedLogos } from "@/components/home/MarketingBlocks";
import { SectionHead } from "@/components/home/SectionBlocks";
import { CompanyMetrics, Testimonials } from "@/components/site/Proof";
import SiteShell from "@/components/site/SiteShell";
import { ABOUT_FEATURES } from "@/lib/marketing/modules";
import "../module-page.css";

// About RVYO. Layout: Figma "BOQ DESIGN ARENA" › Company. Copy: "RVYO: About Page Copy".
// "Our Journey in Data" and the testimonials stay hidden until lib/marketing/proof.ts has real entries.

export const metadata: Metadata = pageMeta({
  path: "/about",
  title: "About RVYO",
  description:
    "RVYO is the operating platform for interior design and build businesses. It connects leads, BOQs, projects, invoicing, and payments in one workspace.",
});

export default function AboutPage() {
  return (
    <SiteShell className="mp-page">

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

      <TrustedLogos>Built for the way design businesses work.</TrustedLogos>

      <CompanyMetrics />

      <section className="mp-section rv-container" id="core-features">
        <SectionHead
          tag="Core Features"
          title="Everything you need to run your design business."
          text="Five connected capabilities that take you from the first enquiry to the final payment."
          layout="center"
        />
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

      <Testimonials
        tag="Testimonials"
        title="Loved by the teams who build with RVYO."
        text="Hear from designers, contractors, and project teams about how RVYO changed the way they work."
      />

      <CtaBand
        tag="Get Started"
        title="Run your design business with clarity."
        text="Join the design and build teams using RVYO to quote faster, stay organised, and understand their margins."
      />
    </SiteShell>
  );
}
