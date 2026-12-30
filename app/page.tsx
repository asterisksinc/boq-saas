import type { Metadata } from "next";
import BoardView from "@/components/illustrations/BoardView";
import DashboardView from "@/components/illustrations/DashboardView";
import Scene from "@/components/illustrations/Scene";
import TableView from "@/components/illustrations/TableView";
import { CARD_SCENE } from "@/lib/illustrations/scenes";
import { INTEGRATIONS } from "@/lib/marketing/integrations";
import { pageMeta } from "@/lib/site/seo";
import DarkWorkflowIndex from "@/components/home/DarkWorkflowIndex";
import HeroCards from "@/components/home/HeroCards";
import HomePricing from "@/components/home/HomePricing";
import { CtaBand, IntegrationsSection, Tag } from "@/components/home/MarketingBlocks";
import { Testimonials } from "@/components/site/Proof";
import SiteShell from "@/components/site/SiteShell";

// Rebuilt from Figma "BOQ DESIGN ARENA" › PUBLIC PAGES › Home (node 327:10705).
// The hero background (/public/assets/home/hero-bg-*.webp) is a web-sized copy of /public/assets/herosection-ryvo-image.png.

// Copy: "Landing Page Copy" doc (sections 01–08).
const topFeatures = [
  ["Lead Management", "Capture, track, and convert enquiries from first contact to won project."],
  ["BOQ Builder", "Create structured, client-ready BOQs without starting from scratch."],
  ["Cost Control", "Track project costs, quantities, rates, and margins with clarity."],
];

const bottomFeatures = [
  ["Invoicing", "Create, send, and track invoices connected to your project workflow."],
  ["Mood Boards", "Create, organise, and present design mood boards in a few clicks."],
];

const workflowPoints = [
  ["Project Creation", "Start every project with organised client and project details."],
  ["BOQ Creation", "Build clear, structured BOQs with quantities, rates, and items."],
  ["Client Sharing", "Share client-ready BOQs without manual formatting or follow-up."],
];

const darkBlocks = [
  {
    id: "leads",
    label: "Leads",
    title: ["Capture and convert", "every enquiry"],
    copy: "Create, manage, and track leads from first contact to won project.",
    view: <TableView view="leads" />,
  },
  {
    id: "invoices",
    label: "Invoices",
    title: ["Stay on top of", "your finances"],
    copy: "Create, track, and manage invoices and project financials in one place.",
    view: <TableView view="invoices" />,
  },
  {
    id: "mood-boards",
    label: "Mood Boards",
    title: ["Present design direction", "beautifully"],
    copy: "Create organised mood boards from images, templates, and categories in a few clicks.",
    view: <BoardView />,
  },
];

// Positions are the icon-cell centres in integrations.png (850×446), as percentages.
// Hero background bands (fractions of the image height). Each band is a slice of the hero image that eases in once and
// then stretches leftward with the scroll position (see .rv-hero-band-art in home.css).
const heroBandCuts = [0, 0.195, 0.391, 0.585, 0.78, 0.975, 1];
const heroBands = heroBandCuts.slice(0, -1).map((top, index) => {
  const height = heroBandCuts[index + 1] - top;
  return { top, height, index };
});


export const metadata: Metadata = pageMeta({
  path: "/",
  title: "RYVO | Run your interior design business with clarity",
  description: "Manage leads, BOQs, costs, vendors, projects, invoices, and client communication in one connected platform.",
});

export default function Home() {
  return (
    <SiteShell onHome>

      {/* Hero */}
      <section className="rv-hero" id="product" data-depth-area>
        <div className="rv-hero-anim" aria-hidden="true" data-parallax>
          <div className="rv-hero-stage">
            {heroBands.map(({ top, height, index }) => (
              <div className="rv-hero-band" key={index} style={{ top: `${top * 100}%`, height: `${height * 100}%` }}>
                <div
                  className="rv-hero-band-art"
                  style={{ top: `${(-top / height) * 100}%`, height: `${100 / height}%`, ["--b" as string]: index }}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="rv-hero-inner">
          <div className="rv-hero-copy">
            <Tag arrow>Interior Design OS</Tag>
            <h1>
              Run your interior design <br />
              business with clarity.
            </h1>
            <p className="rv-lead">
              Manage leads, BOQs, costs, vendors, projects, invoices, and client communication in one connected platform.
            </p>
            <div className="rv-hero-actions">
              <a className="rv-btn rv-btn-brand" href="/register">
                <span className="rv-btn-dot" aria-hidden="true" />
                Start Free
              </a>
              <a className="rv-btn rv-btn-dark" href="#solutions">
                See How It Works
              </a>
            </div>
          </div>
          <HeroCards />
          <div className="rv-hero-dashboard">
            <DashboardView />
          </div>
          <div className="rv-hero-tools">
            <p>Connect the tools you already use to capture leads, communicate with clients, and collect payments.</p>
            <ul>
              {INTEGRATIONS.map(({ slug, name, icon }) => (
                <li key={slug}>
                  <a href={`/connect/${slug}`}>
                    <img src={icon} alt="" width={22} height={22} />
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Core features */}
      <section className="rv-features rv-container" id="features">
        <div className="rv-section-head">
          <Tag>Everything Connected</Tag>
          <h2 className="rv-h2">One platform for your entire design business</h2>
          <p className="rv-lead">
            From the first enquiry to the final invoice, RYVO keeps your projects, costs, clients, and team aligned.
          </p>
        </div>
        <div className="rv-feature-grid">
          <div className="rv-feature-row is-top">
            {topFeatures.map(([title, copy]) => (
              <article className="rv-feature-card" key={title}>
                <h3>{title}</h3>
                <p className="rv-lead">{copy}</p>
                <Scene scene={CARD_SCENE[title]} />
              </article>
            ))}
          </div>
          <div className="rv-feature-row is-bottom">
            {bottomFeatures.map(([title, copy]) => (
              <article className="rv-feature-card" key={title}>
                <Scene scene={CARD_SCENE[title]} />
                <h3>{title}</h3>
                <p className="rv-lead">{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Smarter workflows */}
      <section className="rv-workflow" id="solutions">
        <div className="rv-workflow-bg">
          <div className="rv-workflow-head rv-container">
            <div className="rv-workflow-head-left">
              <Tag>From Project to BOQ</Tag>
              <h2 className="rv-h2">
                Create a project. Build a BOQ.
                <br />
                Send it to your client.
              </h2>
            </div>
            <div className="rv-workflow-head-right">
              <p className="rv-lead">
                Create a project, build a structured BOQ, and share it with your client—without rebuilding spreadsheets, chasing details, or spending
                hours formatting documents.
              </p>
              <a className="rv-btn rv-btn-dark" href="/product#flow">
                <span className="rv-btn-dot" aria-hidden="true" />
                See How It Works
              </a>
            </div>
          </div>
          <div className="rv-workflow-shot rv-container">
            <TableView view="boq" />
          </div>
        </div>
        <div className="rv-workflow-points rv-container">
          {workflowPoints.map(([title, copy]) => (
            <div className="rv-point" key={title}>
              <img src="/assets/home/bulb.png" alt="" aria-hidden="true" />
              <div>
                <h3>{title}</h3>
                <p className="rv-lead">{copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Dark workflow */}
      <section className="rv-dark" id="workflow">
        <div className="rv-dark-head rv-container">
          <Tag>Built for Your Workflow</Tag>
          <h2 className="rv-h2">Manage the work that keeps your design business moving.</h2>
        </div>
        <div className="rv-dark-frame rv-container">
          <aside className="rv-dark-index">
            <DarkWorkflowIndex items={darkBlocks.map(({ id, label }) => ({ id, label }))} />
          </aside>
          <div>
            {darkBlocks.map((block) => (
              <article className="rv-dark-block" id={block.id} key={block.id}>
                <div className="rv-dark-title">
                  <h3>
                    {block.title[0]}
                    <br />
                    {block.title[1]}
                  </h3>
                  <p>{block.copy}</p>
                </div>
                <div className="rv-dark-media">
                  {block.view}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations */}
      <IntegrationsSection
        tag="Works With Your Workflow"
        title="Connect your platforms"
        text="Connect the tools you already use to capture leads, communicate with clients, and collect payments."
      />

      {/* Pricing */}
      <section className="rv-pricing rv-container" id="pricing">
        <div className="rv-section-head">
          <Tag>Simple Pricing</Tag>
          <h2 className="rv-h2">
            Start free. Upgrade when
            <br />
            your business is ready.
          </h2>
          <p className="rv-lead">Choose the plan that fits your studio today, with room to grow as your projects and team expand.</p>
        </div>
        <HomePricing />
      </section>

      <Testimonials
        tag="Loved by Design Businesses"
        title="Built for the way interior design businesses work"
        text="See how design studios and business owners use RYVO to bring clarity to their projects, clients, and operations."
      />

      {/* CTA */}
      <CtaBand
        variant="split"
        tag="Get Started"
        title="Bring clarity to your interior design business."
        text="Manage leads, BOQs, costs, projects, invoices, and client communication in one connected platform."
      />
    </SiteShell>
  );
}
