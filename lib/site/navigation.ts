import {
  BookOpen, Blocks, Building2, Calculator, CalendarCheck, CircleHelp, ClipboardCheck, Compass, CreditCard, FileDown,
  FileSpreadsheet, FileText, FolderKanban, FolderPlus, HardHat, Images, Info, Layers, LayoutDashboard, LayoutTemplate,
  Library, LifeBuoy, type LucideIcon, Mail, Megaphone, Newspaper, PencilRuler, ReceiptIndianRupee, Ruler, ShieldCheck,
  Sofa, Store, TrendingUp, UserPlus, UserRound, Users, Wallet, Wrench,
} from "lucide-react";

// The one source for the header mega menu and the phone drawer. Kept free of the page copy modules so the header stays
// small; tests/site-navigation.test.ts checks every link against the real routes and that no feature or solution is missing.

export type NavItem = { label: string; href: string; text: string; icon: LucideIcon };
export type NavColumn = { title: string; items: NavItem[] };
export type NavFeature = { tag: string; title: string; text: string; cta: string; href: string };
export type NavMenu = {
  id: "product" | "features" | "solutions" | "resources" | "company";
  label: string;
  /** How many columns the links flow into on a wide screen. */
  columns: NavColumn[];
  feature?: NavFeature;
  footer?: { label: string; href: string };
};
export type NavEntry = NavMenu | { id: "pricing"; label: string; href: string };

export const isMenu = (entry: NavEntry): entry is NavMenu => "columns" in entry;

export const NAVIGATION: NavEntry[] = [
  {
    id: "product",
    label: "Product",
    columns: [
      {
        title: "Platform",
        items: [
          { label: "Platform Overview", href: "/product", icon: LayoutDashboard, text: "How every module connects" },
          { label: "Client Portal", href: "/client-portal", icon: UserRound, text: "Approvals, documents and payments" },
          { label: "Vendor Marketplace", href: "/vendor-marketplace", icon: Store, text: "Find, compare and contact vendors" },
          { label: "Mood Boards", href: "/features/mood-boards", icon: Images, text: "Client-ready boards in a few clicks" },
          { label: "Integrations", href: "/connect", icon: Blocks, text: "Razorpay, WhatsApp, ads and email" },
          { label: "Security", href: "/security", icon: ShieldCheck, text: "How we protect your business data" },
        ],
      },
    ],
    feature: {
      tag: "See it in action",
      title: "Run your interior design business with clarity.",
      text: "Book a 30-minute walkthrough of leads, BOQs, costing and invoicing.",
      cta: "Book a Demo",
      href: "/book-a-demo",
    },
  },
  {
    id: "features",
    label: "Features",
    columns: [
      {
        title: "Relationship & Projects",
        items: [
          { label: "Lead Management", href: "/features/lead-management", icon: UserPlus, text: "From enquiry to won project" },
          { label: "Project Management", href: "/features/project-management", icon: FolderKanban, text: "Every project in one view" },
          { label: "Project Activities", href: "/features/project-activities", icon: CalendarCheck, text: "Stages, tasks and approvals" },
          { label: "Documents", href: "/features/documents", icon: FolderPlus, text: "Upload, organise and share files" },
        ],
      },
      {
        title: "Design & Estimation",
        items: [
          { label: "BOQ Creation", href: "/features/boq-creation", icon: Calculator, text: "Structured, client-ready BOQs" },
          { label: "Excel Import", href: "/features/excel-import", icon: FileSpreadsheet, text: "Bring in the data you have" },
          { label: "BOQ Templates", href: "/features/boq-templates", icon: LayoutTemplate, text: "Reuse a reliable structure" },
          { label: "Costing Library", href: "/features/costing-library", icon: Library, text: "Items to reuse everywhere" },
          { label: "Client Approvals", href: "/features/client-approvals", icon: ClipboardCheck, text: "Request, share and track" },
        ],
      },
      {
        title: "Sales & Finance",
        items: [
          { label: "Proposals", href: "/features/proposals", icon: FileText, text: "Create, sign, share and track" },
          { label: "Invoicing", href: "/features/invoicing", icon: ReceiptIndianRupee, text: "GST-ready, from approved BOQs" },
          { label: "Expense Management", href: "/features/expense-management", icon: Wallet, text: "Link spending to projects" },
          { label: "Payments Tracking", href: "/features/payments-tracking", icon: CreditCard, text: "Know what has been received" },
        ],
      },
      {
        title: "Insights & Reports",
        items: [
          { label: "Reporting", href: "/features/reporting", icon: FileDown, text: "PDF-ready reports in minutes" },
          { label: "Margin Tracking", href: "/features/margins-tracking", icon: TrendingUp, text: "Know what you are earning" },
        ],
      },
    ],
    footer: { label: "Explore all features", href: "/features" },
  },
  {
    id: "solutions",
    label: "Solutions",
    columns: [
      {
        title: "Built for",
        items: [
          { label: "Interior Designers", href: "/solutions/interior-designers", icon: PencilRuler, text: "Design more and chase less" },
          { label: "Interior Design Studios", href: "/solutions/interior-design-studios", icon: Compass, text: "One system for the whole studio" },
          { label: "Architecture Firms", href: "/solutions/architecture-firms", icon: Building2, text: "Stages, files and approvals" },
          { label: "Turnkey Contractors", href: "/solutions/turnkey-contractors", icon: HardHat, text: "Control costs on every project" },
          { label: "Design-Build Firms", href: "/solutions/design-build-firms", icon: Ruler, text: "From decision to execution" },
          { label: "Modular Furniture Companies", href: "/solutions/modular-furniture-companies", icon: Sofa, text: "Item-level quotes and margins" },
          { label: "Interior Contractors", href: "/solutions/interior-contractors", icon: Wrench, text: "Scope, expenses and payments" },
          { label: "Growing Project Teams", href: "/solutions/growing-project-teams", icon: Users, text: "Shared work, clear roles" },
        ],
      },
    ],
    feature: {
      tag: "Not sure where you fit?",
      title: "See RYVO set up for your kind of business.",
      text: "Tell us how you work and we will walk you through it.",
      cta: "Book a Demo",
      href: "/book-a-demo",
    },
  },
  { id: "pricing", label: "Pricing", href: "/pricing" },
  {
    id: "resources",
    label: "Resources",
    columns: [
      {
        title: "Learn",
        items: [
          { label: "Blog", href: "/blog", icon: Newspaper, text: "Estimating, margins and studio life" },
          { label: "Guides", href: "/guides", icon: BookOpen, text: "Step-by-step playbooks" },
          { label: "Product Updates", href: "/product-updates", icon: Megaphone, text: "What's new, release by release" },
        ],
      },
      {
        title: "Use and get help",
        items: [
          { label: "BOQ Templates", href: "/boq-templates", icon: Calculator, text: "Room-wise structures to start from" },
          { label: "Costing Templates", href: "/costing-templates", icon: Layers, text: "Ready categories and units" },
          { label: "Help Center", href: "/help-center", icon: LifeBuoy, text: "Setup, billing and your account" },
          { label: "FAQs", href: "/faqs", icon: CircleHelp, text: "Quick answers" },
        ],
      },
    ],
    feature: {
      tag: "From the blog",
      title: "Why BOQs go wrong, and the five fixes that stop it",
      text: "Most estimate overruns start on the first day of the BOQ, not on site.",
      cta: "Read the article",
      href: "/blog/why-boqs-go-wrong",
    },
    footer: { label: "Visit the Resource Center", href: "/resources" },
  },
  {
    id: "company",
    label: "Company",
    columns: [
      {
        title: "Company",
        items: [
          { label: "About RYVO", href: "/about", icon: Info, text: "Who we are and why we build" },
          { label: "Contact", href: "/contact", icon: Mail, text: "Talk to sales or get help" },
        ],
      },
    ],
  },
];
