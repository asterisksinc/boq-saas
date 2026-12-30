import type { Metadata } from "next";
import { pageMeta } from "@/lib/site/seo";
import LeadForm from "@/components/home/LeadForm";
import { Tag } from "@/components/home/MarketingBlocks";
import SiteShell from "@/components/site/SiteShell";
import "../lead-page.css";

// Figma "BOQ DESIGN ARENA" › Book a Demo. Hero copy is a draft (the doc has no Book a Demo tab yet),
// based on the approved Product Overview FAQ ("book a demo, and our team will walk you through setup and your data import").

export const metadata: Metadata = pageMeta({
  path: "/book-a-demo",
  title: "Book a Demo | RVYO",
  description: "Book a walkthrough of RVYO with our team, and see how it fits your business, your team, and your data.",
});

export default function BookADemoPage() {
  return (
    <SiteShell className="lp-page">
      <section className="lp-hero">
        <div className="lp-hero-copy rv-container">
          <Tag arrow>Book a Demo</Tag>
          <h1>See how RVYO fits your business.</h1>
          <p className="rv-lead">
            Tell us a little about your business and our team will walk you through RVYO, from leads and BOQs to invoices and margins, and show you how
            we'll import your existing data.
          </p>
        </div>
        <div className="lp-card">
          <LeadForm kind="demo" />
        </div>
      </section>
    </SiteShell>
  );
}
