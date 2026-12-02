import type { Metadata } from "next";
import {
  ArrowRight,
  ChartColumn,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  ReceiptIndianRupee,
  Ruler,
  Settings2,
  UserPlus,
  Users,
} from "lucide-react";
import HomeNav from "@/components/home/HomeNav";
import { CtaBand, IntegrationsSection, SiteFooter, Tag, TrustedLogos } from "@/components/home/MarketingBlocks";
import "../home.css";
import "./features.css";

// Figma "BOQ DESIGN ARENA" › PUBLIC PAGES › Features (392:11241), copy from "RVYO — Features Page Copy" (website copy, Nov).

export const metadata: Metadata = {
  title: "Features | RVYO",
  description: "Manage leads, projects, BOQs, proposals, invoices, expenses, and client communication in one connected workspace.",
};

const coreFeatures = [
  {
    icon: Users,
    title: "Relationship & Projects",
    copy: "Manage every client relationship and project in one place. Capture leads, create projects, build mood boards, track activities, and organise documents—so your team always knows what is happening next.",
    image: "/assets/home/workflow-leads.jpg",
    alt: "RVYO lead detail with linked projects, BOQs, proposals and invoices",
  },
  {
    icon: Ruler,
    title: "Design & Estimation",
    copy: "Create accurate BOQs, manage materials, compare vendors, and control project costs. Use templates and costing libraries to turn design requirements into clear, structured estimates.",
    image: "/assets/features/costing.jpg",
    alt: "RVYO costing library with base cost, selling rate and margin per item",
  },
  {
    icon: ReceiptIndianRupee,
    title: "Sales & Finance",
    copy: "Turn approved BOQs into professional proposals, track invoices, record expenses, and manage payments. Keep project finances and client communication connected from estimate to payment.",
    image: "/assets/home/workflow-invoices.jpg",
    alt: "RVYO invoices with totals collected, outstanding and overdue",
  },
  {
    icon: ChartColumn,
    title: "Insights",
    copy: "Understand how your business is performing with clear analytics. Track leads, projects, revenue, expenses, and financial performance to make better decisions with confidence.",
    image: "/assets/features/insights.jpg",
    alt: "RVYO analytics overview with project value and margin trends",
  },
  {
    icon: Settings2,
    title: "Administration",
    copy: "Connect the tools your business already uses and manage your RVYO subscription from one place. Configure integrations, billing, and platform settings to support the way your team works.",
    image: "/assets/features/admin.jpg",
    alt: "RVYO workspace overview with team members, users and pending approvals",
  },
];

const flowSteps = [
  { icon: UserPlus, title: "Create Lead", copy: "Capture client enquiries from website forms, ads, WhatsApp, or manual entry, and keep every lead organised in one pipeline." },
  { icon: FolderPlus, title: "Create Project", copy: "Convert a qualified lead into a project with clear client details, scope, timeline, and ownership." },
  { icon: FileSpreadsheet, title: "Create BOQ", copy: "Build a structured BOQ with items, quantities, rates, and cost details to create a reliable project estimate." },
  { icon: FileText, title: "Create Proposal", copy: "Turn your BOQ into a professional, client-ready proposal with clear scope, pricing, and terms." },
  { icon: ReceiptIndianRupee, title: "Create Invoice", copy: "Create and send invoices connected to your project and payment records, helping you stay on top of cash flow." },
];

export default function FeaturesPage() {
  return (
    <main className="rv-home fx-page">
      <HomeNav />

      {/* Hero */}
      <section className="fx-hero">
        <div className="fx-hero-copy rv-container">
          <Tag arrow>Built for Design Businesses</Tag>
          <h1>One platform to run your interior design business.</h1>
          <p className="rv-lead">Manage leads, projects, BOQs, proposals, invoices, expenses, and client communication in one connected workspace.</p>
        </div>
        <div className="fx-hero-shot rv-container">
          <img src="/assets/features/hero-dashboard.png" alt="RVYO Expenses & Profitability dashboard with revenue trend and expense breakdown" width={1222} height={571} />
        </div>
      </section>

      <TrustedLogos>Trusted by interior design businesses</TrustedLogos>

      {/* Core features */}
      <section className="fx-core rv-container" id="core-features">
        <div className="rv-section-head">
          <Tag>Everything You Need</Tag>
          <h2 className="rv-h2">The complete operating system for interior design businesses</h2>
          <p className="rv-lead">From the first enquiry to the final invoice, RVYO brings your projects, costs, clients, and team into one connected workflow.</p>
        </div>
        <div className="fx-core-list">
          {coreFeatures.map(({ icon: Icon, title, copy, image, alt }) => (
            <article className="fx-core-card" key={title}>
              <div className="fx-core-text">
                <span className="fx-icon" aria-hidden="true">
                  <Icon />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p className="rv-lead">{copy}</p>
                </div>
                <a className="fx-more" href="/register">
                  Learn More <ArrowRight aria-hidden="true" />
                </a>
              </div>
              <div className="fx-core-media">
                <img src={image} alt={alt} loading="lazy" />
              </div>
            </article>
          ))}
        </div>
      </section>

      <IntegrationsSection
        tag="Smart Integrations"
        title="Connect the tools your business already uses."
        text="RVYO connects with the platforms you rely on to capture leads, communicate with clients, collect payments, and run your design business—without adding another disconnected tool."
      />

      {/* Bento */}
      <section className="fx-bento-wrap rv-container" id="tools">
        <div className="fx-bento-head">
          <div>
            <Tag>Features</Tag>
            <h2 className="rv-h2">Every tool your studio needs.</h2>
          </div>
          <p>
            Leads, BOQs, mood boards, invoices, expenses.
            <br />
            One connected workspace.
          </p>
        </div>
        <div className="fx-bento">
          <article className="fx-card fx-card--leads">
            <img className="fx-card-photo" src="/assets/home/workflow-leads.jpg" alt="" loading="lazy" />
            <span className="fx-label">Lead Management</span>
            <div className="fx-lead-widget" aria-hidden="true">
              <div className="fx-lead-msg">
                <small>Website form · 10:14</small>
                <p>Hi, we are looking to do a 3BHK interior in Gachibowli. Can we get an estimate this week?</p>
              </div>
              <div className="fx-lead-fields">
                <span><em>Source</em> Website</span>
                <span><em>Stage</em> New</span>
                <span><em>Budget</em> ₹18L</span>
                <span><em>Owner</em> Riya</span>
              </div>
            </div>
            <div className="fx-card-foot">
              <h3>Capture Every Enquiry</h3>
              <p>Track leads from first contact to won project in one organised pipeline.</p>
              <a className="rv-btn rv-btn-dark" href="/register">
                <span className="rv-btn-dot" aria-hidden="true" />
                Explore Leads
              </a>
            </div>
          </article>

          <article className="fx-card fx-card--boq">
            <span className="fx-label fx-label--light">BOQ Builder</span>
            <div>
              <h3>Create Accurate BOQs</h3>
              <p>Build structured BOQs with items, quantities, rates, and revisions.</p>
            </div>
            <div className="fx-boq-lines" aria-hidden="true">
              {[
                ["Modular kitchen", "1 set", "₹3,40,000"],
                ["False ceiling", "620 sqft", "₹1,05,400"],
                ["Wardrobes", "3 nos", "₹2,25,000"],
              ].map(([item, qty, amount]) => (
                <div key={item}>
                  <span>{item}</span>
                  <span>{qty}</span>
                  <strong>{amount}</strong>
                </div>
              ))}
            </div>
            <span className="fx-subtag">Estimate with clarity</span>
          </article>

          <article className="fx-card fx-card--small">
            <div className="fx-card-media">
              <img src="/assets/home/workflow-mood-boards.jpg" alt="" loading="lazy" />
            </div>
            <span className="fx-label">Mood Boards</span>
            <h3>Present Design Direction</h3>
            <p>Create, organise, and share client-ready mood boards in a few clicks.</p>
          </article>

          <article className="fx-card fx-card--small">
            <div className="fx-card-media fx-mini" aria-hidden="true">
              {[
                ["INV-0091", "Paid", "₹1.2L", "is-paid"],
                ["INV-0092", "Sent", "₹42.5L", "is-sent"],
                ["INV-0093", "Overdue", "₹8.4L", "is-due"],
              ].map(([id, status, amount, cls]) => (
                <div key={id}>
                  <span>{id}</span>
                  <em className={cls}>{status}</em>
                  <strong>{amount}</strong>
                </div>
              ))}
            </div>
            <span className="fx-label">Invoicing</span>
            <h3>Get Paid Faster</h3>
            <p>Create, send, and track invoices connected to your project workflow.</p>
          </article>

          <article className="fx-card fx-card--small">
            <div className="fx-card-media fx-mini" aria-hidden="true">
              {[
                ["Plywood · Century Ply", "Materials", "₹84,590"],
                ["Site labour", "Labour", "₹32,000"],
                ["Transport", "Travel", "₹4,500"],
              ].map(([item, cat, amount]) => (
                <div key={item}>
                  <span>{item}</span>
                  <em>{cat}</em>
                  <strong>{amount}</strong>
                </div>
              ))}
            </div>
            <span className="fx-label">Expense Tracking</span>
            <h3>Control Project Costs</h3>
            <p>Record project, vendor, and business expenses to protect your margins.</p>
          </article>
        </div>
      </section>

      {/* Enquiry to invoice flow */}
      <section className="fx-flow rv-container" id="flow">
        <div className="fx-flow-head">
          <Tag>From Enquiry to Invoice</Tag>
          <h2 className="rv-h2">Run every project in one connected flow.</h2>
          <p className="rv-lead">Move from lead to project, BOQ, proposal, and invoice without switching between spreadsheets, WhatsApp, and disconnected tools.</p>
        </div>
        <ol className="fx-flow-list">
          {flowSteps.map(({ icon: Icon, title, copy }, index) => (
            <li className="fx-flow-card" key={title}>
              <span className="fx-icon" aria-hidden="true">
                <Icon />
              </span>
              <div>
                <h3>
                  <span className="fx-step">{String(index + 1).padStart(2, "0")}</span>
                  {title}
                </h3>
                <p className="rv-lead">{copy}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <CtaBand
        tag="Start Building With Clarity"
        title="Run your interior design business with confidence."
        text="Manage leads, projects, BOQs, proposals, invoices, expenses, and client communication in one connected platform."
      />

      <SiteFooter />
    </main>
  );
}
