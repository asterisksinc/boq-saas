import type { Metadata } from "next";
import {
  ArrowRight,
  ArrowUpRight,
  CircleAlert,
  Copy,
  EyeOff,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Gauge,
  Hash,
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

const CONNECTED_FLOWS = [
  { icon: UserPlus, label: "Lead", tone: "blue" },
  { icon: Hash, label: "Project", tone: "purple" },
  { icon: FileSpreadsheet, label: "BOQ", tone: "ink" },
  { icon: FileText, label: "Proposal", tone: "red" },
  { icon: Receipt, label: "Invoice", tone: "red" },
  { icon: Wallet, label: "Payments", tone: "red" },
];

const CONNECT_STEPS: [string, string][] = [
  ["Connect your apps", "Link your lead forms, WhatsApp, email, and payment gateway. RVYO only reads the accounts and channels you choose."],
  ["Bring in a project", "Start from a template, or import a BOQ from Excel with its items, rates, and owners intact."],
  ["Add a few rules", "Start with the reminders and approvals your team chases most often. Add more once those are running."],
];

const problems = [
  { icon: Unplug, tag: "Scattered Tools", text: "Leads, files, approvals, and payments sit in different apps, so nobody sees the full picture of a project." },
  { icon: Copy, tag: "Retyped Data", text: "The same estimate is rebuilt for the proposal and again for the invoice, and every copy invites mistakes." },
  { icon: EyeOff, tag: "Hidden Margins", text: "Costs, payments, and expenses live apart, so you only learn what a project earned after it's over." },
];

const CORE_FEATURES = [
  { title: "Build Structured BOQs", text: "Create room-wise BOQs with categories, rates, and margins, ready to turn into a proposal.", image: "/assets/features/costing.jpg" },
  { title: "Integrate effortlessly", text: "Easily connect your favorite tools and platforms with seamless integrations.", image: null },
  { title: "Track performance in real time", text: "Track your progress and gain actionable insights in real time.", image: "/assets/features/insights.jpg" },
  {
    title: "Smart & easy project handling",
    text: "Easily manage, track, and deliver every project from one intuitive dashboard that keeps your business running smoothly.",
    image: "/assets/features/admin.jpg",
  },
  {
    title: "Export data instantly. Report with ease.",
    text: "Export your data effortlessly and generate detailed reports in just a few clicks, giving you the clarity to make smarter business decisions.",
    image: "/assets/home/workflow-invoices.jpg",
  },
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

      {/* Platform map: connected flows illustration (Figma "More control at every stage", second block) */}
      <section className="po-section po-connect" id="platform-map">
        <div className="rv-container">
          <div className="po-head">
            <div>
              <Tag>Platform Map</Tag>
              <h2 className="po-light-h2">Every module you need, connected from the start.</h2>
              <p className="po-light-lead">Fifteen modules in five groups work as one system, so what you create once is used everywhere.</p>
            </div>
            <div className="po-connects">
              <small>Connects to</small>
              <ul>
                {PRODUCT_INTEGRATIONS.map((item) => (
                  <li key={item.slug}>
                    <a href={`/connect/${item.slug}`} title={item.name} aria-label={item.name}>
                      <img src={integrationBySlug(item.slug)?.icon} alt="" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="po-map">
            <div className="po-flowmap">
              <div className="po-flowmap-list">
                <small>Connected flows</small>
                <ul>
                  {CONNECTED_FLOWS.map(({ icon: Icon, label, tone }) => (
                    <li key={label}>
                      <Icon className={`po-tone-${tone}`} aria-hidden="true" />
                      {label}
                    </li>
                  ))}
                </ul>
              </div>
              <svg className="po-flowmap-lines" viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true">
                {[79, 129, 179, 229].map((y) => (
                  <path key={y} d={`M0 ${y} C 55 ${y}, 45 125, 100 125`} />
                ))}
              </svg>
              <span className="po-flowmap-hub">
                <span className="po-flowmap-tile">
                  <img src="/assets/home/nav-mark.svg" alt="" />
                </span>
                <strong>RVYO</strong>
                <small>Your workspace</small>
              </span>
              <span className="po-flowmap-line" aria-hidden="true" />
              <div className="po-flowmap-card">
                <small>Project PRJ-19203</small>
                <strong>Rvyo Residency</strong>
                <svg viewBox="0 0 170 110" aria-hidden="true">
                  <defs>
                    <linearGradient id="po-chart-fill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path className="po-chart-area" d="M2 100 L12 66 L36 50 L60 48 L84 18 L108 26 L132 42 L156 16 L168 2 L168 110 L2 110 Z" fill="url(#po-chart-fill)" />
                  <polyline className="po-chart-line" points="2,100 12,66 36,50 60,48 84,18 108,26 132,42 156,16 168,2" />
                </svg>
                <a href="/book-a-demo">
                  Open the demo <ArrowUpRight aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
          <ul className="po-connect-steps">
            {CONNECT_STEPS.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Core features bento (Figma "Simplify management. Amplify growth.") */}
      <section className="po-section rv-container" id="core-features">
        <div className="rv-section-head">
          <Tag>Core Features</Tag>
          <h2 className="rv-h2">Simplify management. Amplify growth.</h2>
          <p className="rv-lead">See everything that matters at a glance. Track your sales, revenue, profits, and customer behavior in real time — always up to date.</p>
        </div>
        <ul className="po-core">
          {CORE_FEATURES.map(({ title, text, image }) => (
            <li key={title}>
              <div className="po-core-copy">
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
              <div className={`po-core-art ${image ? "" : "po-core-art--int"}`.trim()} aria-hidden="true">
                {image ? (
                  <img src={image} alt="" loading="lazy" />
                ) : (
                  <ul>
                    {PRODUCT_INTEGRATIONS.slice(0, 3).map((item) => (
                      <li key={item.slug}>
                        <img src={integrationBySlug(item.slug)?.icon} alt="" />
                      </li>
                    ))}
                    <li className="po-core-hub">
                      <img src="/assets/home/nav-mark.svg" alt="" />
                    </li>
                    {PRODUCT_INTEGRATIONS.slice(3).map((item) => (
                      <li key={item.slug}>
                        <img src={integrationBySlug(item.slug)?.icon} alt="" />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ul>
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
