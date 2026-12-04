import type { IntegrationSlug } from "@/lib/marketing/integrations";
import type { FeatureSlug } from "@/lib/marketing/features";

// Copy: "RVYO Product Overview: Page Copy" (website copy doc). Layout: Figma "BOQ DESIGN ARENA" › Product Overview.

export type MapGroup = { name: string; modules: { name: string; slug: FeatureSlug }[] };

/** Platform Map: fifteen modules in five groups (copy's diagram notes). */
export const PLATFORM_MAP: MapGroup[] = [
  {
    name: "Relationships & Projects",
    modules: [
      { name: "Lead Management", slug: "lead-management" },
      { name: "Project Management", slug: "project-management" },
      { name: "Project Activities", slug: "project-activities" },
      { name: "Documents", slug: "documents" },
    ],
  },
  {
    name: "Estimation",
    modules: [
      { name: "BOQ Creation", slug: "boq-creation" },
      { name: "BOQ Templates", slug: "boq-templates" },
      { name: "Costing Library", slug: "costing-library" },
      { name: "Excel Import", slug: "excel-import" },
    ],
  },
  {
    name: "Sales & Approvals",
    modules: [
      { name: "Proposals & Quotations", slug: "proposals" },
      { name: "Client Approvals", slug: "client-approvals" },
    ],
  },
  {
    name: "Finance",
    modules: [
      { name: "Invoicing", slug: "invoicing" },
      { name: "Payments Tracking", slug: "payments-tracking" },
      { name: "Expense Management", slug: "expense-management" },
    ],
  },
  {
    name: "Insights",
    modules: [
      { name: "Margins Tracking", slug: "margins-tracking" },
      { name: "Reporting", slug: "reporting" },
    ],
  },
];

/** Module Deep Dives bento; each card links to the first module of its group. */
export const DEEP_DIVES = [
  {
    group: "Relationships & Projects",
    tag: "Leads & Projects",
    text: "Capture leads, track your pipeline, and manage project stages, tasks, and documents in one place.",
    cta: "Explore Leads & Projects",
    slug: "lead-management",
  },
  {
    group: "Estimation",
    tag: "BOQs & Costing",
    text: "Build room-wise BOQs from templates and a Costing Library, with Excel import and version tracking.",
    cta: "Explore Estimation",
    slug: "boq-creation",
  },
  {
    group: "Sales & Approvals",
    tag: "Proposals & Approvals",
    text: "Turn approved BOQs into client-ready proposals and keep every client decision on record.",
    cta: "Explore Sales",
    slug: "proposals",
  },
  {
    group: "Finance",
    tag: "Invoices & Payments",
    text: "Send GST-ready invoices, record payments, and track every expense against the right project.",
    cta: "Explore Finance",
    slug: "invoicing",
  },
  {
    group: "Insights",
    tag: "Margins & Reports",
    text: "See item-level and BOQ-level margins, and export PDF-ready reports from any module.",
    cta: "Explore Insights",
    slug: "margins-tracking",
  },
] as const satisfies readonly { group: string; tag: string; text: string; cta: string; slug: FeatureSlug }[];

/** Smart Integrations, in flow order: capture, communicate, collect. */
export const PRODUCT_INTEGRATIONS: { stage: "Capture" | "Communicate" | "Collect"; name: string; slug: IntegrationSlug; text: string }[] = [
  { stage: "Capture", name: "Custom Website", slug: "custom-website", text: "Send enquiries from your own website directly into your RVYO lead pipeline." },
  { stage: "Capture", name: "Google Ads", slug: "google-ads", text: "Bring leads from your Google Ads campaigns into RVYO so you can track and follow up." },
  { stage: "Capture", name: "Meta Ads", slug: "meta-ads", text: "Bring leads from your Meta Ads campaigns into RVYO, ready for follow-up." },
  { stage: "Communicate", name: "WhatsApp", slug: "whatsapp", text: "Reach clients on the channel they already use, with RVYO keeping the context." },
  { stage: "Communicate", name: "Email", slug: "email", text: "Send proposals, invoices, and updates to clients directly from RVYO." },
  { stage: "Collect", name: "Razorpay", slug: "razorpay", text: "Let clients pay invoices online, with payments reaching your bank account directly." },
];

export const PRODUCT_FAQS: { q: string; a: string }[] = [
  {
    q: "What is RVYO?",
    a: "RVYO is an operating platform for interior design and build businesses. It connects leads, BOQs, proposals, approvals, projects, invoices, payments, expenses, and margins in one workspace.",
  },
  {
    q: "Who is RVYO built for?",
    a: "RVYO is built for interior designers, design studios, architecture firms, turnkey contractors, design-build firms, modular furniture companies, interior contractors, and growing project teams.",
  },
  {
    q: "What can I do with RVYO?",
    a: "You can capture and track leads, build room-wise BOQs, create proposals, request client approvals, manage project stages and tasks, send GST-ready invoices, record payments, track expenses and margins, and export reports.",
  },
  {
    q: "How is RVYO different from using separate tools?",
    a: "Your data flows between modules instead of being retyped. An approved BOQ feeds proposals and invoices, and payments and expenses roll into margin tracking, so you work from one source of truth.",
  },
  {
    q: "Can I move my existing data into RVYO?",
    a: "Yes. We import your existing data and hand it over ready to use. Share your current tools and we'll confirm what can be migrated. You can also import estimates yourself using our Excel import template.",
  },
  {
    q: "Which integrations does RVYO support?",
    a: "RVYO connects with Email, WhatsApp, Google Ads, Meta Ads, your custom website, and Razorpay, so leads, client communication, and payments reach your workspace.",
  },
  {
    q: "Does RVYO support GST invoicing and online payments?",
    a: "Yes. You can link your GST number and send invoices with the standard 18% GST or the rate applicable to your services under the Indian GST Act. If Razorpay is integrated, clients can pay directly.",
  },
  {
    q: "How do I get started?",
    a: "You can start free and begin with one project. Or book a demo, and our team will walk you through setup and your data import.",
  },
];
