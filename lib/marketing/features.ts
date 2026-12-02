// Feature detail pages — Figma "BOQ DESIGN ARENA" › Feature Detail, one entry per page at /features/<slug>.
// BOQ Creation, Excel Import and BOQ Templates are copied word for word from the "RVYO — <name> Feature Page"
// tabs of the Nov website copy doc. Documents was written from the doc's Documents brief and approved on 2 Dec 2026.
// Images are stand-ins from existing product screenshots until per-feature screenshots exist.

import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Calculator,
  CalendarCheck,
  ClipboardCheck,
  FolderKanban,
  Images,
  Library,
  ReceiptIndianRupee,
  TrendingUp,
  UserPlus,
  Wallet,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  History,
  Home,
  LayoutGrid,
  LayoutTemplate,
  ListPlus,
  MousePointerClick,
  Save,
  Search,
  Share2,
  Shapes,
  Upload,
} from "lucide-react";

export type FeatureSlug = "boq-creation" | "excel-import" | "boq-templates" | "documents";

export type FeatureStep = { title: string; text: string; icon: LucideIcon };

export type FeatureDetail = {
  slug: FeatureSlug;
  name: string;
  hero: { tag: string; title: string; text: string; primary: string; secondary: string };
  summary: { paragraphs: string[]; image: string; imageAlt: string };
  workflow: { tag: string; title: string; cta: string; steps: FeatureStep[] };
  experience: { tag: string; title: string; text: string; cta: string; image: string; imageAlt: string };
  integrations: { tag: string; title: string; text: string };
  faq: { tag: string; title: string; text: string; items: { q: string; a: string }[] };
  cta: { title: string; text: string; primary: string; secondary: string };
};

const integrations = {
  tag: "Smart Integrations",
  title: "Connect the tools your business already uses.",
  text: "RVYO connects with the platforms you rely on to capture leads, communicate with clients, collect payments, and run your design business.",
};

export const FEATURE_DETAILS: Record<FeatureSlug, FeatureDetail> = {
  "boq-creation": {
    slug: "boq-creation",
    name: "BOQ Creation",
    hero: {
      tag: "Design & Estimation",
      title: "Create accurate BOQs in minutes.",
      text: "Build structured, client-ready BOQs with clear items, quantities, rates, and revisions—without starting from scratch.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The BOQ Creation module helps you turn project requirements into a clear, structured bill of quantities.",
        "Instead of managing estimates across spreadsheets, WhatsApp messages, and disconnected files, you can create a BOQ in one organised workspace. Add project and room details, organise work into categories and sub-categories, calculate values, track versions, and move approved BOQs into client-ready proposals.",
        "RVYO gives you a structured way to estimate, revise, and present project costs—so you can protect margins, reduce errors, and communicate scope with confidence.",
      ],
      image: "/assets/features/costing.jpg",
      imageAlt: "RVYO item list with categories, units, base cost, selling rate and margin",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From project details to client-ready BOQ in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: Home, title: "Project & Room Information", text: "Start by adding the project and room details. This creates the foundation for a structured, room-wise BOQ." },
        { icon: Shapes, title: "Add Categories & Sub Categories", text: "Organise the scope into clear categories and sub-categories, such as civil, electrical, carpentry, flooring, and painting." },
        { icon: Calculator, title: "Calculate BOQ Value", text: "Add items, quantities, rates, and taxes to calculate the total BOQ value with clarity and accuracy." },
        { icon: History, title: "Version Tracking", text: "Track revisions and changes so you always know what changed, when it changed, and why." },
        { icon: FileCheck2, title: "Approve BOQ & Create Proposals", text: "Review and approve the BOQ, then turn it into a client-ready proposal with clear scope, pricing, and terms." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes BOQ creation simple.",
      text: "Create structured BOQs with items, quantities, rates, and revisions in one connected workspace.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with BOQ value, margins and project analytics",
    },
    integrations,
    faq: {
      tag: "BOQ Creation",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you create, manage, and share BOQs with clarity and control.",
      items: [
        { q: "What is a BOQ?", a: "A BOQ, or Bill of Quantities, is a structured document that lists the items, quantities, rates, and costs required for a project." },
        { q: "How does RVYO help me create a BOQ?", a: "RVYO gives you a structured workspace to add project and room details, organise categories, add items and rates, calculate values, and track revisions." },
        { q: "Can I create a BOQ for each room?", a: "Yes. You can organise your BOQ by project and room, making it easier to manage scope and cost clearly." },
        { q: "Can I add categories and sub-categories?", a: "Yes. You can organise your BOQ into categories and sub-categories, such as civil, electrical, carpentry, flooring, and painting." },
        { q: "Can I calculate the total BOQ value?", a: "Yes. RVYO helps you calculate the total BOQ value based on the items, quantities, rates, and taxes you add." },
        { q: "Can I track revisions to a BOQ?", a: "Yes. RVYO lets you track versions and changes so you always know what changed, when it changed, and why." },
        { q: "Can I turn a BOQ into a proposal?", a: "Yes. Once your BOQ is approved, you can turn it into a client-ready proposal with clear scope, pricing, and terms." },
        { q: "Do I need technical knowledge to create a BOQ?", a: "No. RVYO is designed to be simple and intuitive, so you can create and manage BOQs without technical complexity." },
      ],
    },
    cta: {
      title: "Create accurate BOQs with clarity.",
      text: "Build structured, client-ready BOQs with clear items, quantities, rates, and revisions in one connected workspace.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  "excel-import": {
    slug: "excel-import",
    name: "Excel Import",
    hero: {
      tag: "Design & Estimation",
      title: "Import your data into RVYO in minutes.",
      text: "Use our ready-to-fill Excel template to bring your existing data into RVYO without manual entry.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Excel Import module helps you bring existing business data into RVYO quickly and accurately.",
        "Instead of entering records one by one, you can download a ready-to-fill Excel template, add your data, and upload it back into RVYO. This makes it easier to migrate information from spreadsheets, existing files, or other tools into a structured workspace.",
        "RVYO gives you a simple, guided import flow so you can bring your data into the platform with clarity, reduce manual work, and get started faster.",
      ],
      image: "/assets/features/costing.jpg",
      imageAlt: "RVYO costing library with the Import Excel button and imported items",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From spreadsheet to RVYO in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: LayoutGrid, title: "Choose a Module", text: "Select the module you want to import data into, such as BOQ, leads, projects, invoices, or expenses." },
        { icon: MousePointerClick, title: "Click on Excel Import", text: "Open the Excel Import option within the selected module to begin the import process." },
        { icon: Download, title: "Download Our Template", text: "Download the ready-to-fill Excel template designed for the module you selected." },
        { icon: FileSpreadsheet, title: "Fill the Sheet", text: "Add your data into the template, following the required columns and format." },
        { icon: Upload, title: "Upload Back to Our Portal", text: "Upload the completed file back into RVYO to import your data into the platform." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes Excel import simple.",
      text: "Download a template, fill your data, and upload it back into RVYO in a few clear steps.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard after importing data",
    },
    integrations,
    faq: {
      tag: "Excel Import",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you import data from Excel into your workspace with clarity and control.",
      items: [
        { q: "What is the Excel Import module?", a: "The Excel Import module helps you bring existing business data into RVYO using a ready-to-fill Excel template." },
        { q: "How do I import data into RVYO?", a: "Choose a module, click on Excel Import, download the template, fill the sheet, and upload it back into RVYO." },
        { q: "Which modules support Excel import?", a: "Excel import is available for selected modules, such as BOQ, leads, projects, invoices, and expenses." },
        { q: "Do I need to use a specific template?", a: "Yes. RVYO provides a ready-to-fill Excel template for each module to ensure your data is structured correctly." },
        { q: "Can I import data from my existing spreadsheets?", a: "Yes. You can copy your existing data into the RVYO template and upload it back into the platform." },
        { q: "What happens after I upload the file?", a: "RVYO processes the file and imports your data into the selected module." },
        { q: "Do I need technical knowledge to import data?", a: "No. The import flow is designed to be simple and guided, so you can import data without technical complexity." },
        { q: "Can I import data for BOQ creation?", a: "Yes. You can use Excel Import to bring BOQ-related data into RVYO and speed up your estimation workflow." },
      ],
    },
    cta: {
      title: "Bring your data into RVYO in minutes.",
      text: "Use our ready-to-fill Excel template to import your existing data into RVYO without manual entry.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  "boq-templates": {
    slug: "boq-templates",
    name: "BOQ Templates",
    hero: {
      tag: "Design & Estimation",
      title: "Create reusable BOQ templates in minutes.",
      text: "Build standardised BOQ templates for project types, rooms, and categories—so every estimate starts from a reliable foundation.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The BOQ Templates module helps you create reusable BOQ structures for the project types you handle most often.",
        "Instead of rebuilding a BOQ from scratch for every project, you can create a template with the right rooms, categories, sub-categories, and items. Once saved, you can reuse the same structure for similar projects, saving time and keeping your estimates consistent.",
        "RVYO gives you a simple, guided way to create, save, and apply BOQ templates—so you can standardise your estimation workflow, reduce manual work, and move faster from project to proposal.",
      ],
      image: "/assets/features/costing.jpg",
      imageAlt: "RVYO items organised by category, ready to save as a BOQ template",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From project type to reusable template in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: LayoutTemplate, title: "Select Project Type", text: "Choose the project type you want to create a template for, such as residential, commercial, or renovation." },
        { icon: LayoutGrid, title: "Set BOQ Format", text: "Define the BOQ format you want to use, including the structure and layout for your estimate." },
        { icon: Shapes, title: "Categorise Rooms & Categories", text: "Organise the template by rooms and categories, such as living room, bedroom, civil, electrical, and carpentry." },
        { icon: ListPlus, title: "Add Items", text: "Add the items, quantities, and rates you want to include in the template." },
        { icon: Save, title: "Save as Template & Use", text: "Save the BOQ as a template and reuse it for future projects with similar scope." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes BOQ templates simple.",
      text: "Create, save, and reuse BOQ templates for project types, rooms, and categories in one connected workspace.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard built from a reusable BOQ template",
    },
    integrations,
    faq: {
      tag: "BOQ Templates",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you create, save, and reuse BOQ templates with clarity and control.",
      items: [
        { q: "What is a BOQ template?", a: "A BOQ template is a reusable BOQ structure that includes rooms, categories, sub-categories, and items for a specific project type." },
        { q: "How does RVYO help me create a BOQ template?", a: "RVYO gives you a structured workspace to select a project type, set the BOQ format, categorise rooms, add items, and save the template for reuse." },
        { q: "Can I create a template for each project type?", a: "Yes. You can create separate templates for residential, commercial, renovation, or any other project type you handle." },
        { q: "Can I organise a template by rooms and categories?", a: "Yes. You can organise your template by rooms and categories, such as living room, bedroom, civil, electrical, and carpentry." },
        { q: "Can I add items to a template?", a: "Yes. You can add items, quantities, and rates to your template so it is ready to reuse." },
        { q: "Can I reuse a template for future projects?", a: "Yes. Once saved, you can apply the same template to future projects with similar scope." },
        { q: "Can I edit a template after saving it?", a: "Yes. You can update and refine your template as your project requirements evolve." },
        { q: "Do I need technical knowledge to create a template?", a: "No. RVYO is designed to be simple and intuitive, so you can create and manage templates without technical complexity." },
      ],
    },
    cta: {
      title: "Create reusable BOQ templates with clarity.",
      text: "Build standardised BOQ templates for project types, rooms, and categories—so every estimate starts from a reliable foundation.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  documents: {
    slug: "documents",
    name: "Documents",
    hero: {
      tag: "Relationship & Projects",
      title: "Keep every project file in one place.",
      text: "Organise drawings, quotations, site photos, and agreements by project—so your team and your clients always find the latest file in seconds.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "On most interior projects, files end up everywhere: drawings in email threads, site photos in WhatsApp chats, quotations on someone's laptop, and agreements in a shared drive nobody can search. When a client asks for the latest layout or a vendor needs the approved drawing, your team loses time hunting for it—and sometimes shares the wrong version.",
        "The Documents module gives every project its own organised file space inside RVYO. Create folders for drawings, quotations, approvals, site photos, or anything else your projects need, upload files in a few clicks, and keep them right next to the project's BOQs, proposals, and invoices.",
        "Because documents live with the project, your team always works from the same files, and your clients can view the documents you share with them in their project view—without another round of email attachments.",
      ],
      image: "/assets/features/admin.jpg",
      imageAlt: "RVYO workspace overview where project documents are organised",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From scattered files to an organised project library in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: FolderPlus, title: "Create Folder", text: "Create folders inside a project for drawings, quotations, approvals, site photos, or any structure your team prefers." },
        { icon: Upload, title: "Upload Files", text: "Upload drawings, PDFs, images, and spreadsheets straight into the right folder, so every file is stored against its project." },
        { icon: Search, title: "Track, Manage & Access Files", text: "Rename, move, and organise files as the project evolves, and find what you need quickly without digging through chats and inboxes." },
        { icon: Eye, title: "View All Your Documents at Once", text: "See every document for a project in one view, so you always know what has been shared, what is missing, and what is latest." },
        { icon: Share2, title: "Share With Your Client", text: "Your client can view the documents uploaded to their project, so they always have the latest drawings and files without asking." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO keeps project documents organised.",
      text: "Create folders, upload files, and share documents with your clients in one connected workspace.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with linked project documents",
    },
    integrations,
    faq: {
      tag: "Documents",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you organise, manage, and share project documents with clarity and control.",
      items: [
        { q: "What is the Documents module?", a: "The Documents module gives every project its own file space in RVYO, where you can create folders, upload files, and keep project documents organised." },
        { q: "What kind of files can I upload?", a: "You can upload the files your projects rely on, such as drawings, PDFs, images, quotations, and spreadsheets." },
        { q: "Can I organise files into folders?", a: "Yes. You can create folders inside a project, such as drawings, quotations, approvals, and site photos, and keep each file in the right place." },
        { q: "Are documents linked to a project?", a: "Yes. Documents are stored against their project, alongside its BOQs, proposals, and invoices, so everything about a project stays in one place." },
        { q: "Can my team access the same files?", a: "Yes. Your team works from the same project documents, so everyone sees the latest files instead of copies shared over chat or email." },
        { q: "Can my client view the documents?", a: "Yes. Your client can view the documents uploaded to their project, so they always have the latest files without asking for them." },
        { q: "Can I see all project documents in one view?", a: "Yes. You can view every document for a project at once, making it easy to check what has been shared and what is still pending." },
        { q: "Do I need technical knowledge to manage documents?", a: "No. RVYO is designed to be simple and intuitive, so you can create folders, upload files, and share documents without technical complexity." },
      ],
    },
    cta: {
      title: "Keep every project document organised.",
      text: "Create folders, upload files, and share documents with your clients in one connected workspace.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },
};

export const featureHref = (slug: FeatureSlug) => `/features/${slug}`;

/** Footer and nav labels that point at a feature detail page. */
export const FEATURE_LINKS: Record<string, FeatureSlug> = {
  "BOQ Creation": "boq-creation",
  "BOQ Builder": "boq-creation",
  "Excel Import": "excel-import",
  "BOQ Templates": "boq-templates",
  Documents: "documents",
  "Project Documents": "documents",
};

// ---------- Features page: capability grid and FAQ ----------
// Card one-liners reuse the copy doc where it has one (Features page bento and flow, feature page heroes).
// Activities, Client Approvals and Margin Tracking were written for the grid; the FAQ was written for the page.

export const FEATURE_GROUPS = ["Relationship & Projects", "Design & Estimation", "Sales & Finance", "Insights & Reports"] as const;
export type FeatureGroup = (typeof FEATURE_GROUPS)[number];

export type FeatureCard = { name: string; group: FeatureGroup; text: string; icon: LucideIcon; slug?: FeatureSlug };

export const FEATURE_CARDS: FeatureCard[] = [
  { name: "Lead Management", group: "Relationship & Projects", icon: UserPlus, text: "Track leads from first contact to won project in one organised pipeline." },
  { name: "Project Management", group: "Relationship & Projects", icon: FolderKanban, text: "Convert a qualified lead into a project with clear client details, scope, timeline, and ownership." },
  { name: "Activities", group: "Relationship & Projects", icon: CalendarCheck, text: "Track calls, meetings, site visits, and follow-ups so your team always knows what is happening next." },
  { name: "Mood Boards", group: "Relationship & Projects", icon: Images, text: "Create, organise, and share client-ready mood boards in a few clicks." },
  { name: "Documents", group: "Relationship & Projects", icon: FolderPlus, slug: "documents", text: "Organise drawings, quotations, site photos, and agreements by project—so your team and your clients always find the latest file in seconds." },
  { name: "BOQ Creation", group: "Design & Estimation", icon: Calculator, slug: "boq-creation", text: "Build structured, client-ready BOQs with clear items, quantities, rates, and revisions—without starting from scratch." },
  { name: "Excel Import", group: "Design & Estimation", icon: FileSpreadsheet, slug: "excel-import", text: "Use our ready-to-fill Excel template to bring your existing data into RVYO without manual entry." },
  { name: "BOQ Templates", group: "Design & Estimation", icon: LayoutTemplate, slug: "boq-templates", text: "Build standardised BOQ templates for project types, rooms, and categories—so every estimate starts from a reliable foundation." },
  { name: "Costing Library", group: "Design & Estimation", icon: Library, text: "Manage materials, compare vendors, and control project costs with rates you can reuse across every BOQ." },
  { name: "Client Approvals", group: "Design & Estimation", icon: ClipboardCheck, text: "Share BOQs and proposals with clients and track every approval in one place." },
  { name: "Proposals", group: "Sales & Finance", icon: FileText, text: "Turn your BOQ into a professional, client-ready proposal with clear scope, pricing, and terms." },
  { name: "Invoicing", group: "Sales & Finance", icon: ReceiptIndianRupee, text: "Create, send, and track invoices connected to your project workflow." },
  { name: "Expense Tracking", group: "Sales & Finance", icon: Wallet, text: "Record project, vendor, and business expenses to protect your margins." },
  { name: "Analytics", group: "Insights & Reports", icon: BarChart3, text: "Track leads, projects, revenue, expenses, and financial performance to make better decisions with confidence." },
  { name: "Margin Tracking", group: "Insights & Reports", icon: TrendingUp, text: "See the margin on every item and project, so you can protect profitability before work begins." },
];

export const FEATURES_FAQ = {
  tag: "Quick Answers",
  title: "Got questions? We’ve got answers.",
  text: "Find quick answers to common questions about what you can do with RVYO.",
  items: [
    { q: "What can I manage in RVYO?", a: "RVYO brings leads, projects, BOQs, proposals, invoices, expenses, documents, and client communication into one connected workspace, so you can run every project from first enquiry to final invoice." },
    { q: "Who is RVYO built for?", a: "RVYO is built for interior designers, design studios, architecture firms, turnkey contractors, and growing project teams that want a clearer way to estimate, manage, and bill their projects." },
    { q: "Can I bring my existing data into RVYO?", a: "Yes. Excel Import gives you a ready-to-fill template for modules such as BOQ, leads, projects, invoices, and expenses, so you can move your existing data in without manual entry." },
    { q: "Can my clients see their project in RVYO?", a: "Yes. Clients can view the documents shared on their project and review BOQs and proposals, so they always have the latest information." },
    { q: "Does RVYO work with the tools I already use?", a: "Yes. RVYO connects with Razorpay, Meta Ads, Google Ads, WhatsApp, Email, and custom website forms to capture leads, communicate with clients, and collect payments." },
    { q: "Do I need technical knowledge to use RVYO?", a: "No. RVYO is designed to be simple and intuitive, so your team can start creating BOQs, proposals, and invoices without technical complexity." },
  ],
};
