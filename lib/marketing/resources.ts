import {
  Bath,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  ChefHat,
  CircleHelp,
  CreditCard,
  DoorClosed,
  FileText,
  Hammer,
  Home,
  Layers,
  LifeBuoy,
  type LucideIcon,
  Megaphone,
  Newspaper,
  Paintbrush,
  PlugZap,
  Plug,
  Rocket,
  Ruler,
  Settings,
  Sofa,
  Sparkles,
  Store,
  Trophy,
  UserPlus,
  Wrench,
  Zap,
} from "lucide-react";
import { BLOG_POSTS, GUIDES } from "@/lib/marketing/articles";
import { FEATURES_FAQ } from "@/lib/marketing/features";
import { INTEGRATIONS_FAQS } from "@/lib/marketing/integrations";
import { PRODUCT_FAQS } from "@/lib/marketing/product-overview";

// Data for the public Resources pages: hub, templates, product updates, help center, FAQs and case studies.
// Blog posts and guides live in lib/marketing/articles.ts.

/* ---------- Resource Center hub ---------- */

export type ResourceSection = { title: string; href: string; text: string; icon: LucideIcon; count?: string };

export const RESOURCE_SECTIONS: ResourceSection[] = [
  { title: "Blog", href: "/blog", icon: Newspaper, text: "Ideas on estimating, margins and running a design business.", count: `${BLOG_POSTS.length} articles` },
  { title: "Guides", href: "/guides", icon: BookOpen, text: "Step-by-step playbooks for BOQs, pricing and project workflows.", count: `${GUIDES.length} guides` },
  { title: "BOQ Templates", href: "/boq-templates", icon: Calculator, text: "Room-wise BOQ structures for homes, kitchens and commercial fit-outs." },
  { title: "Costing Templates", href: "/costing-templates", icon: Layers, text: "Ready costing-library categories with the items and units you'll need." },
  { title: "Case Studies", href: "/case-studies", icon: Trophy, text: "How design and build teams run their projects with RVYO." },
  { title: "Product Updates", href: "/product-updates", icon: Megaphone, text: "What's new in RVYO, release by release." },
  { title: "Help Center", href: "/help-center", icon: LifeBuoy, text: "Answers on setup, BOQs, billing, integrations and your account." },
  { title: "FAQs", href: "/faqs", icon: CircleHelp, text: "Quick answers about the product, pricing and getting started." },
];

/* ---------- BOQ templates ---------- */

export const BOQ_TEMPLATE_TYPES = ["Residential", "Kitchen & Wardrobe", "Commercial"] as const;
export type BoqTemplateType = (typeof BOQ_TEMPLATE_TYPES)[number];

export type BoqTemplate = {
  name: string;
  type: BoqTemplateType;
  icon: LucideIcon;
  text: string;
  /** Room or area groups, in the order they appear in the BOQ. */
  sections: string[];
  /** A few example lines with their units, to show the level of detail. */
  sample: { item: string; unit: string }[];
};

export const BOQ_TEMPLATES: BoqTemplate[] = [
  {
    name: "2BHK Full Home Interior",
    type: "Residential",
    icon: Home,
    text: "A complete apartment fit-out, from false ceilings to loose furniture.",
    sections: ["Living & Dining", "Kitchen", "Master Bedroom", "Bedroom 2", "Bathrooms", "Common Areas"],
    sample: [
      { item: "Gypsum false ceiling with cove", unit: "sq ft" },
      { item: "TV unit in laminate finish", unit: "sq ft" },
      { item: "Sliding wardrobe with loft", unit: "sq ft" },
      { item: "Interior emulsion, two coats", unit: "sq ft" },
    ],
  },
  {
    name: "3BHK Premium Residence",
    type: "Residential",
    icon: Building2,
    text: "Larger homes with veneer finishes, feature walls and automation points.",
    sections: ["Foyer", "Living", "Dining", "Kitchen", "Master Suite", "Bedrooms 2 & 3", "Balconies"],
    sample: [
      { item: "Veneer wall panelling", unit: "sq ft" },
      { item: "Profile-light ceiling detail", unit: "running ft" },
      { item: "Walk-in wardrobe shutters", unit: "sq ft" },
      { item: "Smart switch points", unit: "nos" },
    ],
  },
  {
    name: "Villa Renovation",
    type: "Residential",
    icon: Hammer,
    text: "Renovation scope with civil changes, flooring and exterior touch-ups.",
    sections: ["Demolition & Civil", "Flooring", "Electrical", "Plumbing", "Carpentry", "Painting", "Exterior"],
    sample: [
      { item: "Wall demolition and debris removal", unit: "sq ft" },
      { item: "Vitrified tile flooring", unit: "sq ft" },
      { item: "Concealed wiring, new points", unit: "nos" },
      { item: "Exterior weatherproof paint", unit: "sq ft" },
    ],
  },
  {
    name: "Modular Kitchen",
    type: "Kitchen & Wardrobe",
    icon: ChefHat,
    text: "Base, wall and tall units with countertop, hardware and appliances.",
    sections: ["Base Units", "Wall Units", "Tall Units", "Countertop", "Hardware & Accessories", "Appliances"],
    sample: [
      { item: "Base unit carcass, BWP ply", unit: "running ft" },
      { item: "Acrylic shutters", unit: "sq ft" },
      { item: "Quartz countertop", unit: "running ft" },
      { item: "Tandem drawer set", unit: "nos" },
    ],
  },
  {
    name: "Wardrobes & Storage",
    type: "Kitchen & Wardrobe",
    icon: DoorClosed,
    text: "Hinged and sliding wardrobes, lofts and internal accessories.",
    sections: ["Carcass", "Shutters", "Lofts", "Internal Accessories", "Hardware"],
    sample: [
      { item: "Wardrobe carcass with laminate", unit: "sq ft" },
      { item: "Sliding shutter with soft-close", unit: "sq ft" },
      { item: "Pull-out trouser rack", unit: "nos" },
      { item: "Loft with lift-up shutters", unit: "sq ft" },
    ],
  },
  {
    name: "Bathroom Renovation",
    type: "Residential",
    icon: Bath,
    text: "Waterproofing, tiling, sanitaryware and fittings for one bathroom.",
    sections: ["Demolition", "Waterproofing", "Tiling", "Sanitaryware", "CP Fittings", "Vanity"],
    sample: [
      { item: "Waterproofing treatment", unit: "sq ft" },
      { item: "Wall and floor tiling", unit: "sq ft" },
      { item: "Wall-hung WC with concealed cistern", unit: "nos" },
      { item: "Vanity unit with mirror", unit: "nos" },
    ],
  },
  {
    name: "Office Fit-out",
    type: "Commercial",
    icon: Briefcase,
    text: "Workstations, cabins, meeting rooms and the services behind them.",
    sections: ["Reception", "Open Workstations", "Cabins", "Meeting Rooms", "Pantry", "Services"],
    sample: [
      { item: "Linear workstation, 4-seater", unit: "nos" },
      { item: "Glass partition with frame", unit: "sq ft" },
      { item: "Grid false ceiling", unit: "sq ft" },
      { item: "Data and power points", unit: "nos" },
    ],
  },
  {
    name: "Retail Store",
    type: "Commercial",
    icon: Store,
    text: "Display fixtures, cash counter, signage and lighting for a shop floor.",
    sections: ["Facade & Signage", "Display Fixtures", "Cash Counter", "Trial Rooms", "Lighting", "Storage"],
    sample: [
      { item: "Wall display with shelving", unit: "running ft" },
      { item: "Cash counter with storage", unit: "nos" },
      { item: "Track lighting", unit: "running ft" },
      { item: "Illuminated signage", unit: "sq ft" },
    ],
  },
];

/* ---------- Costing templates ---------- */

export type CostingTemplate = {
  name: string;
  icon: LucideIcon;
  text: string;
  items: { item: string; unit: string }[];
};

export const COSTING_TEMPLATES: CostingTemplate[] = [
  {
    name: "Carpentry & Modular",
    icon: Sofa,
    text: "Carcass, shutters and finishes for wardrobes, kitchens and units.",
    items: [
      { item: "BWP plywood carcass", unit: "sq ft" },
      { item: "Laminate finish shutter", unit: "sq ft" },
      { item: "Acrylic finish shutter", unit: "sq ft" },
      { item: "Veneer with PU polish", unit: "sq ft" },
      { item: "Edge banding", unit: "running ft" },
      { item: "Soft-close hinges", unit: "nos" },
    ],
  },
  {
    name: "False Ceiling",
    icon: Layers,
    text: "Gypsum, POP and grid ceilings with coves and profiles.",
    items: [
      { item: "Gypsum board ceiling", unit: "sq ft" },
      { item: "Cove with LED provision", unit: "running ft" },
      { item: "Grid ceiling tiles", unit: "sq ft" },
      { item: "Access panel", unit: "nos" },
    ],
  },
  {
    name: "Electrical",
    icon: Zap,
    text: "Points, wiring, lighting and DB work.",
    items: [
      { item: "Light point with wiring", unit: "nos" },
      { item: "Power point, 16A", unit: "nos" },
      { item: "Concealed conduit", unit: "running ft" },
      { item: "Distribution board", unit: "nos" },
      { item: "Downlight fixture", unit: "nos" },
    ],
  },
  {
    name: "Plumbing & Sanitary",
    icon: Wrench,
    text: "Supply lines, drainage, sanitaryware and fittings.",
    items: [
      { item: "CPVC supply line", unit: "running ft" },
      { item: "Drainage line", unit: "running ft" },
      { item: "Sanitaryware installation", unit: "nos" },
      { item: "CP fitting installation", unit: "nos" },
    ],
  },
  {
    name: "Painting & Finishes",
    icon: Paintbrush,
    text: "Putty, primer, emulsions, textures and polish.",
    items: [
      { item: "Wall putty, two coats", unit: "sq ft" },
      { item: "Interior emulsion", unit: "sq ft" },
      { item: "Texture paint", unit: "sq ft" },
      { item: "Wood polish", unit: "sq ft" },
    ],
  },
  {
    name: "Flooring & Tiling",
    icon: Ruler,
    text: "Tiles, stone, wooden flooring and skirting.",
    items: [
      { item: "Vitrified tile laying", unit: "sq ft" },
      { item: "Wooden laminate flooring", unit: "sq ft" },
      { item: "Marble polishing", unit: "sq ft" },
      { item: "Skirting", unit: "running ft" },
    ],
  },
  {
    name: "Civil Work",
    icon: Hammer,
    text: "Demolition, masonry, plastering and waterproofing.",
    items: [
      { item: "Wall demolition", unit: "sq ft" },
      { item: "Brick masonry", unit: "sq ft" },
      { item: "Plastering", unit: "sq ft" },
      { item: "Waterproofing", unit: "sq ft" },
      { item: "Debris removal", unit: "lump sum" },
    ],
  },
  {
    name: "Loose Furniture & Decor",
    icon: Sparkles,
    text: "Sofas, beds, soft furnishings and accessories.",
    items: [
      { item: "Three-seater sofa", unit: "nos" },
      { item: "Queen bed with storage", unit: "nos" },
      { item: "Curtains with track", unit: "running ft" },
      { item: "Decor accessories", unit: "lump sum" },
    ],
  },
];

/* ---------- Product updates (from the RVYO release history) ---------- */

export type ProductUpdate = {
  date: string;
  title: string;
  tag: "New" | "Improved";
  text: string;
  points?: string[];
};

export const PRODUCT_UPDATES: ProductUpdate[] = [
  {
    date: "2026-12-16",
    title: "Connect your own accounts to integrations",
    tag: "New",
    text: "Workspaces can now connect their own provider accounts, so integrations run under your business.",
    points: ["Sign in to providers with OAuth", "Credentials are stored securely, per workspace", "Manage connected accounts from Integrations"],
  },
  {
    date: "2026-12-12",
    title: "Project documents and payments, side by side",
    tag: "Improved",
    text: "Project workspaces bring documents and payments into the project view, with an updated dashboard.",
    points: ["Upload, organise and delete project files and folders", "See payments against each project", "Refreshed dashboard overview"],
  },
  {
    date: "2026-12-10",
    title: "Integrations and automations",
    tag: "New",
    text: "Connect lead sources, messaging and payments, and let RVYO handle the routine steps between them.",
    points: ["Provider integrations with usage credits", "Automations between connected tools"],
  },
  {
    date: "2026-12-09",
    title: "Vendor Marketplace, now with more to explore",
    tag: "Improved",
    text: "Find and compare vendors with richer profiles and faster search.",
  },
  {
    date: "2026-12-03",
    title: "Redesigned mood boards with PDF export",
    tag: "Improved",
    text: "Build mood boards faster and share them as polished, client-ready PDFs.",
    points: ["New mood board editor", "One-click PDF export"],
  },
  {
    date: "2026-12-01",
    title: "Payments module",
    tag: "New",
    text: "Record payments, link them to projects and invoices, and see what's been received at a glance.",
  },
  {
    date: "2026-11-27",
    title: "Expenses under Sales & Finance",
    tag: "New",
    text: "Add and categorise expenses, link them to projects, and see their effect on profitability.",
    points: ["Project Expenses tab with KPI cards", "Expense previews", "Expenses on lead detail"],
  },
  {
    date: "2026-11-27",
    title: "A faster way to create projects",
    tag: "Improved",
    text: "Project creation is now a simple three-step flow, with 14 standard project stages ready to use.",
  },
  {
    date: "2026-11-26",
    title: "Vendor Marketplace",
    tag: "New",
    text: "Discover vendors near your projects on a map, filter by what you need, and unlock contact details when you're ready.",
    points: ["Map view of vendors", "Filters for category and location", "5 free contact unlocks, then a monthly allowance by plan"],
  },
];

/* ---------- Help Center ---------- */

export type HelpTopic = { title: string; icon: LucideIcon; articles: { q: string; a: string }[] };

export const HELP_TOPICS: HelpTopic[] = [
  {
    title: "Getting Started",
    icon: Rocket,
    articles: [
      { q: "How do I create my RVYO workspace?", a: "Sign up with your email or Google account, add your business details, and you'll land in your workspace ready to add your first lead or project." },
      { q: "How do I invite my team?", a: "Open Settings, go to your team, and invite members by email. Each person gets their own login and sees the work shared with them." },
      { q: "Can RVYO import my existing data?", a: "Yes. You can import estimates with our ready-to-fill Excel template, and our team can help migrate data from the tools you use today." },
    ],
  },
  {
    title: "Leads & Projects",
    icon: UserPlus,
    articles: [
      { q: "How do I add a new lead?", a: "From Leads, create a lead with the client's details, source and budget. Leads move across stages as they progress, from enquiry to booking." },
      { q: "How do I turn a lead into a project?", a: "Once a lead is won, convert it to a project. Its details, documents and history move across, so nothing is retyped." },
      { q: "How do project stages and tasks work?", a: "New projects come with standard stages you can adjust. Add tasks under each stage, assign owners and dates, and track progress from the project view." },
    ],
  },
  {
    title: "BOQs & Costing",
    icon: Calculator,
    articles: [
      { q: "How do I create a BOQ?", a: "Start from a BOQ template or a blank BOQ, add rooms and items, and pull rates from your costing library. Totals and subtotals calculate automatically." },
      { q: "What is the costing library?", a: "It's your central list of items, units and rates. BOQs, proposals and invoices all draw from it, so updating a rate in one place keeps future estimates consistent." },
      { q: "How do BOQ revisions work?", a: "Each revision is saved as a new version, so you can compare changes and keep the approved version clear for your team." },
    ],
  },
  {
    title: "Proposals & Invoicing",
    icon: FileText,
    articles: [
      { q: "How do I send a proposal?", a: "Create a proposal from an approved BOQ, add your terms and payment schedule, and share it with your client for approval." },
      { q: "Can I send GST invoices?", a: "Yes. Add your GST number in settings, and invoices are created with the applicable GST rate from your approved BOQ." },
      { q: "How do client approvals work?", a: "Create an approval request with the drawing, sample or quote attached, share it with your client, and their decision is recorded against the project." },
    ],
  },
  {
    title: "Payments & Expenses",
    icon: CreditCard,
    articles: [
      { q: "How do I record a payment?", a: "Add a payment against a project and invoice. If Razorpay is connected, online payments are recorded automatically." },
      { q: "How do I track expenses?", a: "Add expenses with a category and link them to a project. They roll into the project's profitability so you see real margins." },
      { q: "Where can I see project margins?", a: "Reports and project views show estimated against actual margin, using your BOQ, payments and expenses." },
    ],
  },
  {
    title: "Integrations",
    icon: Plug,
    articles: [
      { q: "Which integrations are available?", a: "RVYO connects with Razorpay, Meta Ads, Google Ads, WhatsApp, Email and custom website forms." },
      { q: "How do I connect an integration?", a: "Open Integrations in your workspace, choose the tool, and follow the steps to sign in or add your details. No technical setup is needed." },
      { q: "Why aren't my ad leads appearing?", a: "Check that the integration is still connected and that the right form or campaign is selected. Reconnecting the account usually resolves expired access." },
    ],
  },
  {
    title: "Account & Billing",
    icon: Settings,
    articles: [
      { q: "How do I change my plan?", a: "Workspace owners can change plans from Billing in settings. Changes apply from your next billing cycle unless stated otherwise." },
      { q: "How do I reset my password?", a: "Use 'Forgot password' on the login page and follow the link sent to your email." },
      { q: "Is my data secure?", a: "Your data is encrypted in transit and access is controlled per user. See our Security page for details." },
    ],
  },
];

/* ---------- FAQs (the site's existing FAQ copy, grouped) ---------- */

export const FAQ_GROUPS: { title: string; id: string; icon: LucideIcon; items: { q: string; a: string }[] }[] = [
  { title: "About RVYO", id: "about", icon: Sparkles, items: PRODUCT_FAQS },
  { title: "Features", id: "features", icon: Layers, items: FEATURES_FAQ.items.filter((f) => !PRODUCT_FAQS.some((p) => p.q === f.q)) },
  { title: "Integrations", id: "integrations", icon: PlugZap, items: INTEGRATIONS_FAQS },
];

/* ---------- Case studies ---------- */

export type CaseStudy = {
  slug: string;
  company: string;
  city: string;
  segment: string;
  title: string;
  excerpt: string;
};

/**
 * Published customer stories. Empty until we have real, approved stories: the page shows a "coming soon" state
 * instead of placeholder customers or numbers (same rule as the About page).
 */
export const CASE_STUDIES: CaseStudy[] = [];
