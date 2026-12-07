import type { Metadata } from "next";
import {
  ArrowRight,
  BarChart3,
  CircleAlert,
  Copy,
  EyeOff,
  FileCheck2,
  FileSpreadsheet,
  FolderKanban,
  Gauge,
  ListChecks,
  Receipt,
  Unplug,
  UserPlus,
  Wallet,
} from "lucide-react";
import HomeNav from "@/components/home/HomeNav";
import { FaqSection } from "@/components/home/IntegrationBlocks";
import { CtaBand, SiteFooter, Tag, TrustedLogos } from "@/components/home/MarketingBlocks";
import { featureHref } from "@/lib/marketing/features";
import { CONTACT_HREF } from "@/lib/marketing/lead-form";
import { integrationBySlug } from "@/lib/marketing/integrations";
import { DEEP_DIVES, PLATFORM_MAP, PRODUCT_FAQS, PRODUCT_INTEGRATIONS } from "@/lib/marketing/product-overview";
import "../home.css";
import "../connect/connect.css";
import "./product.css";

// Figma "BOQ DESIGN ARENA" › Product Overview. Copy: "RVYO Product Overview: Page Copy".
// Testimonials are left out until there are real customer quotes (per the copy doc).

export const metadata: Metadata = {
  title: "Product Overview | RVYO",
  description:
    "RVYO is the operating platform for interior design and build businesses. Run leads, BOQs, proposals, projects, invoices, and margins in one connected workspace.",
};

const problems = [
  { icon: Unplug, tag: "Scattered Tools", text: "Leads, files, approvals, and payments sit in different apps, so nobody sees the full picture of a project." },
  { icon: Copy, tag: "Retyped Data", text: "The same estimate is rebuilt for the proposal and again for the invoice, and every copy invites mistakes." },
  { icon: EyeOff, tag: "Hidden Margins", text: "Costs, payments, and expenses live apart, so you only learn what a project earned after it's over." },
];

const flowSteps = [
  { icon: UserPlus, name: "Lead" },
  { icon: FileSpreadsheet, name: "BOQ" },
  { icon: FileCheck2, name: "Proposal & Approval" },
  { icon: FolderKanban, name: "Project" },
  { icon: Receipt, name: "Invoice & Payment" },
  { icon: BarChart3, name: "Margin & Report" },
];

const flowCards = [
  { tag: "Build Once, Reuse Everywhere", text: "Your approved BOQ feeds the proposal and invoice, so nothing is retyped between stages." },
  { tag: "Every Decision on Record", text: "Client approvals, tasks, and activity stay linked to the project, so you can always trace what happened." },
  { tag: "Know Your Real Profit", text: "Payments, expenses, and margins roll into reports, so profitability is visible while projects are still running." },
];

const deepDiveIcons = [FolderKanban, FileSpreadsheet, FileCheck2, Wallet, Gauge];

const dashboardPoints = [
  { icon: CircleAlert, tag: "Priority Actions", text: "See what is urgent today, so important follow-ups never slip." },
  { icon: ListChecks, tag: "Active Projects", text: "Track every running project and its progress without opening each one." },
  { icon: Wallet, tag: "Financial Pulse", text: "Watch payments received and expenses at a glance, so cash flow is never a surprise." },
];

export default function ProductOverviewPage() {
  return (
    <main className="rv-home po-page">
      <HomeNav />

      {/* Hero */}
      <section className="po-hero">
        <div className="po-hero-copy rv-container">
          <Tag arrow>RVYO is now live</Tag>
          <h1>The Commercial Operating System for Interior Design teams.</h1>
          <p className="rv-lead">
            Streamline your sales process with powerful automation insights—helping you close deals faster, boost efficiency, and scale your business with
            confidence.
          </p>
          <div className="po-actions">
            <a className="rv-btn rv-btn-brand" href={CONTACT_HREF}>
              <span className="rv-btn-dot" aria-hidden="true" />
              Talk to Sales
            </a>
            <a className="rv-btn rv-btn-dark" href="/register">
              Start Free Trial
            </a>
          </div>
        </div>
        <div className="po-hero-shot rv-container">
          <img src="/assets/home/hero-dashboard.png" alt="RVYO overview dashboard with analytics, projects and BOQs" width={1222} height={655} />
        </div>
      </section>

      <TrustedLogos>Trusted by interior designers, studios, contractors, and project teams across India.</TrustedLogos>

      {/* Problem to promise */}
      <section className="po-section rv-container" id="why">
        <div className="po-head">
          <div>
            <Tag>Why One Platform</Tag>
            <h2 className="rv-h2">Your business runs on ten tools. Your profit leaks between them.</h2>
          </div>
          <p className="rv-lead">Every handoff between tools costs time, accuracy, and margin, and the cost compounds with every project.</p>
        </div>
        <ul className="po-cards po-cards--3">
          {problems.map(({ icon: Icon, tag, text }) => (
            <li className="po-card" key={tag}>
              <div className="po-card-art po-card-art--warn" aria-hidden="true">
                <span className="po-art-tile">
                  <Icon />
                </span>
              </div>
              <h3>{tag}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Smart integrations: heading and one large product image (Figma "More control at every stage") */}
      <section className="po-section rv-container" id="control">
        <div className="po-head">
          <div>
            <Tag>Smart Integrations</Tag>
            <h2 className="rv-h2">More control at every stage of the project.</h2>
            <p className="rv-lead">Run finance operations, gather insights, and track performance on one customisable interface.</p>
          </div>
          <a className="rv-btn rv-btn-brand" href="/connect">
            <span className="rv-btn-dot" aria-hidden="true" />
            Explore Our Integrations
          </a>
        </div>
        <div className="po-shot po-shot--tall">
          <img src="/assets/features/costing.jpg" alt="RVYO costing library with rates, margins and suppliers" loading="lazy" />
        </div>
      </section>

      {/* Platform map */}
      <section className="po-section rv-container" id="platform-map">
        <div className="po-head">
          <div>
            <Tag>Platform Map</Tag>
            <h2 className="rv-h2">Every module you need, connected from the start.</h2>
            <p className="rv-lead">Fifteen modules in five groups work as one system, so what you create once is used everywhere.</p>
          </div>
          <a className="rv-btn rv-btn-brand" href="/features#core-features">
            <span className="rv-btn-dot" aria-hidden="true" />
            Explore All Modules
          </a>
        </div>
        <div className="po-map">
          <div className="po-map-inner">
            <span className="po-map-hub">
              <span className="po-art-tile">
                <img src="/assets/home/rvyo-logo.png" alt="" />
              </span>
              <strong>RVYO</strong>
              <small>One workspace</small>
            </span>
            <div className="po-map-groups">
              {PLATFORM_MAP.map((group) => (
                <div className="po-map-group" key={group.name}>
                  <h3>{group.name}</h3>
                  <ul>
                    {group.modules.map((m) => (
                      <li key={m.slug}>
                        <a href={featureHref(m.slug)}>
                          {m.name}
                          <ArrowRight aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* End-to-end flow */}
      <section className="po-section po-section--glow" id="flow">
        <div className="rv-container">
          <div className="rv-section-head">
            <Tag>End-to-End Flow</Tag>
            <h2 className="rv-h2">From first enquiry to final profit, in one continuous flow.</h2>
            <p className="rv-lead">Follow a project through RVYO: Lead, BOQ, Proposal and Approval, Project, Invoice and Payment, Margin and Report.</p>
          </div>
          <ol className="po-flow">
            {flowSteps.map(({ icon: Icon, name }, i) => (
              <li key={name}>
                <span className="po-flow-icon">
                  <Icon aria-hidden="true" />
                </span>
                <small>Step {String(i + 1).padStart(2, "0")}</small>
                <strong>{name}</strong>
              </li>
            ))}
          </ol>
          <ul className="po-strip">
            {flowCards.map((card) => (
              <li key={card.tag}>
                <h3>{card.tag}</h3>
                <p>{card.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Module deep dives */}
      <section className="po-section rv-container" id="modules">
        <div className="rv-section-head">
          <Tag>Module Deep Dives</Tag>
          <h2 className="rv-h2">See what each part of RVYO does for your business.</h2>
          <p className="rv-lead">Five groups of modules, each solving a real problem in how design and build businesses work.</p>
        </div>
        <ul className="po-bento">
          {DEEP_DIVES.map((card, i) => {
            const Icon = deepDiveIcons[i];
            const group = PLATFORM_MAP.find((g) => g.name === card.group);
            return (
              <li className="po-bento-card" key={card.tag}>
                <div className="po-bento-art" aria-hidden="true">
                  <span className="po-art-tile">
                    <Icon />
                  </span>
                  <div className="po-chips">
                    {group?.modules.map((m) => (
                      <span key={m.slug}>{m.name}</span>
                    ))}
                  </div>
                </div>
                <div className="po-bento-body">
                  <span className="po-kicker">{card.group}</span>
                  <h3>{card.tag}</h3>
                  <p>{card.text}</p>
                  <a className="po-link" href={featureHref(card.slug)}>
                    {card.cta} <ArrowRight aria-hidden="true" />
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Dashboard showcase */}
      <section className="po-section po-section--glow" id="dashboard">
        <div className="rv-container">
          <div className="po-head">
            <div>
              <Tag>Dashboard</Tag>
              <h2 className="rv-h2">Start every day knowing exactly what needs your attention.</h2>
            </div>
            <div className="po-head-side">
              <p className="rv-lead">One calm dashboard brings priorities, active projects, team tasks, approvals, and finances together.</p>
              <a className="rv-btn rv-btn-dark" href="/register">
                <span className="rv-btn-dot" aria-hidden="true" />
                See the Dashboard
              </a>
            </div>
          </div>
          <div className="po-shot">
            <img src="/assets/home/hero-dashboard.png" alt="RVYO home dashboard" loading="lazy" />
          </div>
          <ul className="po-points">
            {dashboardPoints.map(({ icon: Icon, tag, text }) => (
              <li key={tag}>
                <Icon aria-hidden="true" />
                <div>
                  <h3>{tag}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Smart integrations */}
      <section className="po-section rv-container" id="integrations">
        <div className="po-head">
          <div>
            <Tag>Smart Integrations</Tag>
            <h2 className="rv-h2">Connect the channels that bring in clients and payments.</h2>
            <p className="rv-lead">Bring leads in, talk to clients, and collect payments, all connected to the same workspace.</p>
          </div>
          <a className="rv-btn rv-btn-brand" href="/connect">
            <span className="rv-btn-dot" aria-hidden="true" />
            Explore Integrations
          </a>
        </div>
        <ul className="po-int">
          {PRODUCT_INTEGRATIONS.map((item) => (
            <li key={item.slug}>
              <a href={`/connect/${item.slug}`}>
                <span className="po-int-icon">
                  <img src={integrationBySlug(item.slug)?.icon} alt="" />
                </span>
                <span className="po-int-copy">
                  <small>{item.stage}</small>
                  <strong>{item.name}</strong>
                  <span>{item.text}</span>
                </span>
                <ArrowRight className="po-int-arrow" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <FaqSection
        tag="FAQs"
        title="Everything you need to know about RVYO."
        faqs={PRODUCT_FAQS}
        help={{
          title: "Still have a question?",
          text: "Our team will walk you through RVYO and show you how it fits your business.",
          cta: "Talk to Us",
          href: "/contact",
        }}
      />

      <CtaBand
        title="Run your entire business on one platform."
        text="Start free, or book a demo and see how RVYO fits your business, your team, and your data."
      />

      <SiteFooter />
    </main>
  );
}
