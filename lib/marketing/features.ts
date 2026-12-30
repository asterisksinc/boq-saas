// Feature detail pages — Figma "BOQ DESIGN ARENA" › Feature Detail, one entry per page at /features/<slug>.
// Every page is copied word for word from its "RVYO — <name> Feature Page" tab of the Nov website copy doc.
// Images are stand-ins from existing product screenshots until per-feature screenshots exist.

import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Calculator,
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  Contact,
  CreditCard,
  Download,
  Eye,
  FileCheck2,
  FileDown,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  FolderOpen,
  FolderPlus,
  History,
  Home,
  Images,
  KanbanSquare,
  Landmark,
  LayoutGrid,
  LayoutTemplate,
  Library,
  Link2,
  ListChecks,
  ListPlus,
  MessageSquareText,
  Milestone,
  MousePointerClick,
  PenLine,
  Percent,
  ReceiptIndianRupee,
  Repeat,
  Save,
  Search,
  Send,
  Shapes,
  Share2,
  Signature,
  Tags,
  TrendingUp,
  Upload,
  UserPlus,
  Wallet,
} from "lucide-react";

export type FeatureSlug =
  | "boq-creation"
  | "excel-import"
  | "boq-templates"
  | "client-approvals"
  | "documents"
  | "costing-library"
  | "project-management"
  | "lead-management"
  | "project-activities"
  | "invoicing"
  | "proposals"
  | "expense-management"
  | "payments-tracking"
  | "margins-tracking"
  | "reporting";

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

  "client-approvals": {
    slug: "client-approvals",
    name: "Client Approvals",
    hero: {
      tag: "Client Approvals",
      title: "Get client approvals without the follow-up chaos.",
      text: "Create approval requests, share them with clients, and track feedback in one connected workflow.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Client Approval module helps you request, track, and manage client approvals in one organised workspace.",
        "Instead of chasing approvals across WhatsApp, email, and calls, you can create a clear approval request, add the necessary information, link it to a project or lead, and share it with your client. RVYO keeps the request, feedback, and decision in one place.",
        "This makes it easier to keep clients aligned, reduce delays, and maintain a clear record of what was approved, when it was approved, and why.",
      ],
      image: "/assets/features/admin.jpg",
      imageAlt: "RVYO workspace overview with pending client approvals",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From request to client feedback in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: FilePlus2, title: "Create Approval Request", text: "Start by creating a new approval request for the item or decision you need client sign-off on." },
        { icon: PenLine, title: "Add Information", text: "Add the details, context, and supporting information the client needs to review and respond." },
        { icon: FolderKanban, title: "Choose Project", text: "Link the approval request to the relevant project so it stays connected to the right work." },
        { icon: UserPlus, title: "Choose Lead", text: "Link the approval request to the relevant lead or client contact for clear ownership and follow-up." },
        { icon: MessageSquareText, title: "Receive Feedback", text: "Share the request with the client and track their feedback, approval, or requested changes in one place." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes client approvals simple.",
      text: "Create approval requests, share them with clients, and track feedback in one connected workflow.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with approvals linked to each project",
    },
    integrations,
    faq: {
      tag: "Client Approvals",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you request, track, and manage client approvals with clarity and control.",
      items: [
        { q: "What is the Client Approval module?", a: "The Client Approval module helps you request, track, and manage client approvals in one organised workspace." },
        { q: "How do I create an approval request?", a: "Go to the Client Approvals module, create a new request, add the necessary information, and link it to a project or lead." },
        { q: "Can I link an approval to a project?", a: "Yes. You can link an approval request to the relevant project so it stays connected to the right work." },
        { q: "Can I link an approval to a lead?", a: "Yes. You can link an approval request to the relevant lead or client contact for clear ownership and follow-up." },
        { q: "Can I track client feedback?", a: "Yes. RVYO lets you track client feedback, approvals, and requested changes in one place." },
        { q: "Can I see the status of an approval?", a: "Yes. RVYO shows the current status of each approval request so you always know what needs attention." },
        { q: "Can I share an approval with a client?", a: "Yes. You can share the approval request with your client and track their response in one place." },
        { q: "Do I need technical knowledge to use Client Approvals?", a: "No. RVYO is designed to be simple and intuitive, so you can create and manage approvals without technical complexity." },
      ],
    },
    cta: {
      title: "Get client approvals without the follow-up chaos.",
      text: "Create approval requests, share them with clients, and track feedback in one connected workflow.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  documents: {
    slug: "documents",
    name: "Documents",
    hero: {
      tag: "Documents",
      title: "Keep every project file organised and accessible.",
      text: "Upload, organise, and share project documents in one connected workspace—so your team and clients always have the latest context.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Documents module helps you store, organise, and manage every file related to a project in one place.",
        "Instead of searching through WhatsApp chats, email threads, and scattered folders, you can create project folders, upload files, and keep everything connected to the right project. This makes it easier to find the latest drawing, BOQ, invoice, mood board, or client-approved document when you need it.",
        "RVYO gives you a simple, structured way to manage project files—so your team stays aligned, your clients stay informed, and your project context never gets lost.",
      ],
      image: "/assets/features/admin.jpg",
      imageAlt: "RVYO workspace overview where project documents are organised",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From folder to client access in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: FolderPlus, title: "Create Folder", text: "Start by creating a folder for the project or document type you want to organise." },
        { icon: Upload, title: "Upload Files", text: "Upload the files you need, such as drawings, BOQs, invoices, mood boards, or client-approved documents." },
        { icon: Search, title: "Track & Manage and Access Files", text: "Track, manage, and access your files from one organised view, so you always know what is available." },
        { icon: Eye, title: "View Your Documents and Files All at Once", text: "See all your project documents and files in one place, making it easy to find what you need." },
        { icon: Share2, title: "Your Client Also Can View Documents Uploaded in the Project", text: "Share project documents with your client so they can view the files uploaded in the project." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes document management simple.",
      text: "Upload, organise, and share project documents in one connected workspace.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with linked project documents",
    },
    integrations,
    faq: {
      tag: "Documents",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you store, organise, and share project documents with clarity and control.",
      items: [
        { q: "What is the Documents module?", a: "The Documents module helps you store, organise, and manage every file related to a project in one place." },
        { q: "How do I upload files in RVYO?", a: "Go to the Documents module, create a folder, and upload the files you need for the project." },
        { q: "Can I organise files by project?", a: "Yes. You can create folders and organise files by project, making it easy to find what you need." },
        { q: "Can I share documents with my client?", a: "Yes. You can share project documents with your client so they can view the files uploaded in the project." },
        { q: "Can I see all my project files in one place?", a: "Yes. RVYO lets you view all your project documents and files in one organised view." },
        { q: "Can I track and manage files?", a: "Yes. RVYO lets you track, manage, and access your files from one place." },
        { q: "Can I upload different types of files?", a: "Yes. You can upload files such as drawings, BOQs, invoices, mood boards, and client-approved documents." },
        { q: "Do I need technical knowledge to use Documents?", a: "No. RVYO is designed to be simple and intuitive, so you can manage documents without technical complexity." },
      ],
    },
    cta: {
      title: "Keep every project file organised and accessible.",
      text: "Upload, organise, and share project documents in one connected workspace—so your team and clients always have the latest context.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  "costing-library": {
    slug: "costing-library",
    name: "Costing Library",
    hero: {
      tag: "Costing Library",
      title: "Build a reusable library of every item you cost.",
      text: "Create, categorise, and reuse costing items across BOQs, proposals, and invoices—so every estimate starts from a reliable foundation.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Costing Library module helps you create and manage a reusable library of the items you use in your projects.",
        "Instead of rebuilding item details, rates, and specifications every time you create a BOQ, proposal, or invoice, you can save each item once and reuse it anywhere in RVYO. This makes it easier to standardise your costing, reduce manual work, and keep your estimates consistent.",
        "RVYO gives you a simple, structured way to create, categorise, and manage costing items—so you can build a reliable library that grows with your business and supports faster, clearer estimation.",
      ],
      image: "/assets/features/costing.jpg",
      imageAlt: "RVYO costing library with base cost, selling rate and margin per item",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From item creation to reusable costing in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: ListPlus, title: "Create Item", text: "Start by creating a new item, either from the global add option or directly within the Costing Library module." },
        { icon: Shapes, title: "Categorise the Item", text: "Assign the item to a category so it is easy to find and reuse across projects." },
        { icon: PenLine, title: "Add All the Details", text: "Add the details you need for the item, such as name, description, rate, unit, and specifications." },
        { icon: Library, title: "Add Item to Your Library", text: "Save the item to your library so it is ready to reuse across your workspace." },
        { icon: Repeat, title: "Use Your Item Anywhere in BOQs, Proposals, Invoices", text: "Use the saved item across BOQs, proposals, and invoices so your costing stays consistent." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes costing simple.",
      text: "Create, categorise, and reuse costing items across BOQs, proposals, and invoices in one connected workspace.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with BOQ value and margins",
    },
    integrations,
    faq: {
      tag: "Costing Library",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you create, categorise, and reuse costing items with clarity and control.",
      items: [
        { q: "What is the Costing Library?", a: "The Costing Library is a reusable library of the items you use in your projects, so you can save and reuse item details across BOQs, proposals, and invoices." },
        { q: "How do I create a costing item?", a: "Go to the Costing Library module or use the global add option, create a new item, add the details, and save it to your library." },
        { q: "Can I categorise my items?", a: "Yes. You can assign each item to a category so it is easy to find and reuse across projects." },
        { q: "What details can I add to an item?", a: "You can add details such as name, description, rate, unit, and specifications." },
        { q: "Can I reuse an item across projects?", a: "Yes. Once saved, you can reuse the same item across BOQs, proposals, and invoices." },
        { q: "Can I edit an item after saving it?", a: "Yes. You can update and refine your items as your project requirements evolve." },
        { q: "Can I use my items in BOQs, proposals, and invoices?", a: "Yes. You can use your saved items across BOQs, proposals, and invoices so your costing stays consistent." },
        { q: "Do I need technical knowledge to use the Costing Library?", a: "No. RVYO is designed to be simple and intuitive, so you can create and manage items without technical complexity." },
      ],
    },
    cta: {
      title: "Build a reusable library of every item you cost.",
      text: "Create, categorise, and reuse costing items across BOQs, proposals, and invoices—so every estimate starts from a reliable foundation.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  "project-management": {
    slug: "project-management",
    name: "Project Management",
    hero: {
      tag: "Project Management",
      title: "Run every project from one connected workspace.",
      text: "Track project details, BOQs, costing, expenses, documents, payments, and activity in one organised view.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Project Management module helps you track and manage every part of a project in one connected workspace.",
        "Instead of jumping between spreadsheets, chats, and separate tools, you can keep project details, BOQs, costing, expenses, documents, payments, and activity in one place. This makes it easier to see where each project stands, what needs attention, and what has already been completed.",
        "RVYO gives you a simple, structured way to manage projects from start to finish—so your team stays aligned, your clients stay informed, and your project context never gets lost.",
      ],
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with projects, BOQ value and analytics",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From project setup to full visibility in one connected flow.",
      cta: "See How It Works",
      steps: [
        { icon: FolderKanban, title: "Project Details", text: "Track and manage the core details of each project, so your team always has the right context." },
        { icon: Calculator, title: "BOQs", text: "Track and manage the BOQs linked to each project, so your estimates stay connected to the work." },
        { icon: Wallet, title: "Costing & Expenses", text: "Track and manage project costing and expenses in one place, so you always know where your budget stands." },
        { icon: FolderOpen, title: "Project Workspace & Documents", text: "Use the project workspace to manage documents, files, and project context in one organised view." },
        { icon: History, title: "Payments & Activity Log", text: "Track payments and review the activity log to see what has happened across the project." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes project management simple.",
      text: "Track project details, BOQs, costing, expenses, documents, payments, and activity in one organised view.",
      cta: "See How It Works",
      image: "/assets/features/insights.jpg",
      imageAlt: "RVYO analytics overview with project value and margin trends",
    },
    integrations,
    faq: {
      tag: "Project Management",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you track and manage every part of a project with clarity and control.",
      items: [
        { q: "What is the Project Management module?", a: "The Project Management module helps you track and manage every part of a project in one connected workspace." },
        { q: "What can I track in a project?", a: "You can track project details, BOQs, costing, expenses, documents, payments, and activity in one place." },
        { q: "Can I manage BOQs within a project?", a: "Yes. You can track and manage the BOQs linked to each project so your estimates stay connected to the work." },
        { q: "Can I track costing and expenses?", a: "Yes. You can track and manage project costing and expenses in one place." },
        { q: "Can I manage documents within a project?", a: "Yes. You can use the project workspace to manage documents, files, and project context in one organised view." },
        { q: "Can I track payments?", a: "Yes. You can track payments linked to each project so you always know where things stand." },
        { q: "Can I see the activity log?", a: "Yes. You can review the activity log to see what has happened across the project." },
        { q: "Do I need technical knowledge to use Project Management?", a: "No. RVYO is designed to be simple and intuitive, so you can manage projects without technical complexity." },
      ],
    },
    cta: {
      title: "Run every project from one connected workspace.",
      text: "Track project details, BOQs, costing, expenses, documents, payments, and activity in one organised view.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  "lead-management": {
    slug: "lead-management",
    name: "Lead Management",
    hero: {
      tag: "Lead Management",
      title: "Turn every lead into a clear, trackable opportunity.",
      text: "Create leads, track their status, and manage every project, BOQ, proposal, and payment linked to them in one connected workspace.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Lead Management module helps you create, track, and manage every lead in one organised workspace.",
        "Instead of losing context across WhatsApp, email, and spreadsheets, you can keep lead information, projects, BOQs, proposals, invoices, mood boards, tasks, approvals, call logs, and notes connected to the right lead. This makes it easier to see where each lead stands, what needs attention, and what has already been done.",
        "RVYO gives you a simple, structured way to manage your pipeline—so you can track lead status, move leads through stages, and keep every opportunity moving forward with clarity.",
      ],
      image: "/assets/home/workflow-leads.jpg",
      imageAlt: "RVYO lead detail with linked projects, BOQs, proposals and invoices",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From lead creation to full pipeline visibility in one connected flow.",
      cta: "See How It Works",
      steps: [
        { icon: UserPlus, title: "Create Lead", text: "Start by creating a new lead and adding the core information you need to follow up." },
        { icon: Contact, title: "Manage Lead Information", text: "Track and manage lead information, including contact details, requirements, and context." },
        { icon: Link2, title: "Link Projects, BOQs & Proposals", text: "Link projects, BOQs, proposals, invoices, and mood boards to the lead so everything stays connected." },
        { icon: ListChecks, title: "Track Tasks, Approvals & Call Logs", text: "Track tasks, approvals, call logs, and notes linked to the lead so nothing gets missed." },
        { icon: KanbanSquare, title: "Manage Lead Status & Pipeline Stage", text: "Track the lead status and the stage the lead is in within your pipeline, so you always know what needs attention." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes lead management simple.",
      text: "Create leads, track their status, and manage every project, BOQ, proposal, and payment linked to them in one connected workspace.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO dashboard with active leads, projects and pending approvals",
    },
    integrations,
    faq: {
      tag: "Lead Management",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you create, track, and manage leads with clarity and control.",
      items: [
        { q: "What is the Lead Management module?", a: "The Lead Management module helps you create, track, and manage every lead in one organised workspace." },
        { q: "How do I create a lead?", a: "Go to the Lead Management module, create a new lead, and add the core information you need to follow up." },
        { q: "Can I link projects to a lead?", a: "Yes. You can link projects, BOQs, proposals, invoices, and mood boards to the lead so everything stays connected." },
        { q: "Can I track tasks and approvals?", a: "Yes. You can track tasks, approvals, call logs, and notes linked to the lead." },
        { q: "Can I track the lead status?", a: "Yes. You can track the lead status and the stage the lead is in within your pipeline." },
        { q: "Can I manage my pipeline?", a: "Yes. RVYO lets you manage your pipeline and see where each lead stands." },
        { q: "Can I connect lead sources like Google Ads, Meta Ads, or my website?", a: "Yes. If you link with integrations such as Google Ads, Meta Ads, or a custom website, lead tracking and management becomes easier for your business." },
        { q: "Do I need technical knowledge to use Lead Management?", a: "No. RVYO is designed to be simple and intuitive, so you can manage leads without technical complexity." },
      ],
    },
    cta: {
      title: "Turn every lead into a clear, trackable opportunity.",
      text: "Create leads, track their status, and manage every project, BOQ, proposal, and payment linked to them in one connected workspace.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  "project-activities": {
    slug: "project-activities",
    name: "Project Activities",
    hero: {
      tag: "Project Activities",
      title: "Track every stage, task, and approval in one place.",
      text: "Create project stages, assign tasks, and request client approvals—so your team stays aligned and your project keeps moving.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Project Activities module helps you create and track the stages of a project in one organised workspace.",
        "Instead of managing progress across chats, spreadsheets, and separate tools, you can create stages, assign tasks to your team, and track what has been completed and what still needs attention. This makes it easier to see where each project stands and keep the work moving forward.",
        "RVYO also lets you manage, track, and request approvals from clients linked to the project—so you can collect feedback or obtain the information you need without losing context.",
      ],
      image: "/assets/features/admin.jpg",
      imageAlt: "RVYO workspace overview with team members and pending approvals",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From project stages to client approvals in one connected flow.",
      cta: "See How It Works",
      steps: [
        { icon: Milestone, title: "Create Project Stages", text: "Start by creating the stages of your project so you can track progress from start to finish." },
        { icon: ListPlus, title: "Create Tasks for the Team", text: "Create tasks for your team and company so everyone knows what needs to be done." },
        { icon: ListChecks, title: "Track Tasks & Progress", text: "Track the tasks linked to each stage so you always know what has been completed and what is pending." },
        { icon: ClipboardCheck, title: "Request Client Approvals", text: "Request approvals from clients linked to the project for feedback or to obtain any information you need." },
        { icon: MessageSquareText, title: "Manage Approvals & Feedback", text: "Manage and track client approvals and feedback so your project stays aligned and moving forward." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes project activities simple.",
      text: "Create project stages, assign tasks, and request client approvals in one connected workspace.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with project progress by stage",
    },
    integrations,
    faq: {
      tag: "Project Activities",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you create, track, and manage project activities with clarity and control.",
      items: [
        { q: "What is the Project Activities module?", a: "The Project Activities module helps you create and track the stages of a project in one organised workspace." },
        { q: "How do I create project stages?", a: "Go to the Project Activities module, create a new stage, and add the details you need to track progress." },
        { q: "Can I create tasks for my team?", a: "Yes. You can create tasks for your team and company so everyone knows what needs to be done." },
        { q: "Can I track task progress?", a: "Yes. You can track the tasks linked to each stage so you always know what has been completed and what is pending." },
        { q: "Can I request approvals from clients?", a: "Yes. You can request approvals from clients linked to the project for feedback or to obtain any information you need." },
        { q: "Can I track client feedback?", a: "Yes. You can manage and track client approvals and feedback in one place." },
        { q: "Can I see the status of each stage?", a: "Yes. RVYO shows the status of each stage so you always know where the project stands." },
        { q: "Do I need technical knowledge to use Project Activities?", a: "No. RVYO is designed to be simple and intuitive, so you can manage activities without technical complexity." },
      ],
    },
    cta: {
      title: "Track every stage, task, and approval in one place.",
      text: "Create project stages, assign tasks, and request client approvals—so your team stays aligned and your project keeps moving.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  invoicing: {
    slug: "invoicing",
    name: "Invoicing",
    hero: {
      tag: "Invoicing",
      title: "Create GST-ready invoices from your approved BOQ in minutes.",
      text: "Turn approved BOQs into clear invoices, add pricing and terms, and track every payment record in one connected workflow.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Invoicing module helps you create invoices from your approved BOQs without rebuilding the same information again.",
        "Instead of copying rooms, items, and values from one document to another, you can select a project, choose the relevant BOQ, and let RVYO fetch the information from the approved BOQ. This makes it easier to create accurate invoices, reduce manual work, and keep your billing connected to the work.",
        "Once the invoice is created, you can set pricing, adjust discounts, add rules, terms and conditions, and payment notes. You can also link your GST number and send GST-ready invoices with the standard 18% GST or the rate applicable to your services under the Indian GST Act. After that, you can record payments received against the invoice and track every payment record in one place.",
      ],
      image: "/assets/home/workflow-invoices.jpg",
      imageAlt: "RVYO invoices with totals collected, outstanding and overdue",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From approved BOQ to paid invoice in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: FileCheck2, title: "Create Invoice from Approved BOQ", text: "Select the project and BOQ, and let RVYO fetch the information from the approved BOQ to create your invoice quickly." },
        { icon: PenLine, title: "Set Pricing, Discounts, Rules & Terms", text: "Set pricing, adjust discounts, add rules, terms and conditions, and payment notes to make the invoice clear and complete." },
        { icon: ReceiptIndianRupee, title: "Create GST-Ready Invoices", text: "Link your GST number and send invoices with the standard 18% GST or the rate applicable to your services under the Indian GST Act." },
        { icon: Wallet, title: "Record Payments Received Against the Invoice", text: "Once the invoice is created, record payments received from the client through the Payments module in a few clicks." },
        { icon: Send, title: "Send Invoice & Let Client Pay via Razorpay", text: "Send the invoice directly to your client through RVYO’s built-in automations and integrations, and let them pay directly through Razorpay if it is integrated." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes invoicing simple.",
      text: "Create GST-ready invoices from approved BOQs, add pricing and terms, and track every payment record in one connected workflow.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with BOQ value and payments",
    },
    integrations,
    faq: {
      tag: "Invoicing",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you create, send, and track invoices with clarity and control.",
      items: [
        { q: "What is the Invoicing module?", a: "The Invoicing module helps you create invoices from your approved BOQs and track payment records in one connected workflow." },
        { q: "How do I create an invoice?", a: "Choose a project, select the BOQ, review the auto-fetched details, add or update the invoice information, and create the invoice." },
        { q: "Can I create an invoice from an approved BOQ?", a: "Yes. You can select an approved BOQ and let RVYO fetch the information for your invoice." },
        { q: "Can I set pricing, discounts, and terms?", a: "Yes. You can set pricing, adjust discounts, add rules, terms and conditions, and payment notes." },
        { q: "Can I create GST-ready invoices?", a: "Yes. You can link your GST number and send invoices with the standard 18% GST or the rate applicable to your services under the Indian GST Act." },
        { q: "Can I record payments against an invoice?", a: "Yes. Once the invoice is created, you can record payments received from the client through the Payments module in a few clicks." },
        { q: "Can I send the invoice directly to my client?", a: "Yes. You can send the invoice directly to your client through RVYO’s built-in automations and integrations." },
        { q: "Can my client pay directly through Razorpay?", a: "Yes. If Razorpay is integrated, your client can pay directly through Razorpay." },
      ],
    },
    cta: {
      title: "Create GST-ready invoices from your approved BOQ in minutes.",
      text: "Turn approved BOQs into clear invoices, add pricing and terms, and track every payment record in one connected workflow.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },
  proposals: {
    slug: "proposals",
    name: "Proposals & Quotations",
    hero: {
      tag: "Proposals & Quotations",
      title: "Turn your approved BOQ into a client-ready proposal.",
      text: "Create, sign, share, and track proposals in one connected workflow—without rebuilding the same details again.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Proposals / Quotations module helps you turn your approved BOQ into a clear, client-ready proposal without rebuilding the same information again.",
        "Instead of copying rooms, items, and values from one document to another, you can create a proposal and let RVYO auto-fetch the data from the selected BOQ. This makes it easier to create accurate proposals, reduce manual work, and keep your sales documents connected to the work.",
        "Once the proposal is created, you can sign it, track and manage it, and share it with your client. You can also download the proposal and share it easily, so your client always has a clear, professional document to review.",
      ],
      image: "/assets/home/workflow-leads.jpg",
      imageAlt: "RVYO lead detail with linked BOQs and proposals",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From approved BOQ to shared proposal in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: FilePlus2, title: "Create Proposal", text: "Start by creating a new proposal for the project you want to share with your client." },
        { icon: Signature, title: "Sign Proposal", text: "Sign the proposal to confirm the details and move it forward." },
        { icon: FolderOpen, title: "Track & Manage and Access Proposals", text: "Track, manage, and access your proposals from one organised view, so you always know where things stand." },
        { icon: Download, title: "Data Auto-Fetched from Selected BOQ", text: "The data is auto-fetched from the selected BOQ, so you do not have to rebuild the same details again." },
        { icon: Share2, title: "Share, Download & Share Proposal with Client", text: "Share your proposal with your client, download it, and share it easily so your client always has a clear document to review." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes proposals simple.",
      text: "Create, sign, share, and track proposals in one connected workflow—without rebuilding the same details again.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with BOQ value and project status",
    },
    integrations,
    faq: {
      tag: "Proposals & Quotations",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you create, sign, share, and track proposals with clarity and control.",
      items: [
        { q: "What is the Proposals / Quotations module?", a: "The Proposals / Quotations module helps you turn your approved BOQ into a clear, client-ready proposal without rebuilding the same information again." },
        { q: "How do I create a proposal?", a: "Go to the Proposals module, create a new proposal, and select the BOQ you want to base it on." },
        { q: "Can I create a proposal from an approved BOQ?", a: "Yes. You can select an approved BOQ and let RVYO auto-fetch the data for your proposal." },
        { q: "Can I sign a proposal?", a: "Yes. You can sign the proposal to confirm the details and move it forward." },
        { q: "Can I track and manage proposals?", a: "Yes. You can track, manage, and access your proposals from one organised view." },
        { q: "Can I share a proposal with my client?", a: "Yes. You can share your proposal with your client so they can review it easily." },
        { q: "Can I download a proposal?", a: "Yes. You can download the proposal and share it easily with your client." },
        { q: "Do I need technical knowledge to create proposals?", a: "No. RVYO is designed to be simple and intuitive, so you can create and manage proposals without technical complexity." },
      ],
    },
    cta: {
      title: "Turn your approved BOQ into a client-ready proposal.",
      text: "Create, sign, share, and track proposals in one connected workflow—without rebuilding the same details again.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  "expense-management": {
    slug: "expense-management",
    name: "Expense Management",
    hero: {
      tag: "Expense Management",
      title: "Track every expense, see every project’s true cost.",
      text: "Add, categorise, and link expenses to projects and BOQs—so you can see where your money is going and what your project is actually earning.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Expense Management module helps you add, track, and manage every expense related to your business in one organised workspace.",
        "Instead of losing track of spending across receipts, spreadsheets, and chats, you can record each expense, choose its type, and link it to the right project or BOQ. This makes it easier to see where your money is going, which projects are costing more, and what still needs attention.",
        "RVYO gives you a clear view of your expenses and revenue, so you can tally your expenses against the project received amount and understand your total net profit. This helps you make better decisions, protect your margins, and keep your business financially clear.",
      ],
      image: "/assets/features/insights.jpg",
      imageAlt: "RVYO analytics overview with revenue, expenses and margin trends",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From expense entry to net profit visibility in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: Wallet, title: "Add Expenses", text: "Start by adding the expenses you need to track, so nothing gets missed." },
        { icon: Tags, title: "Choose Expense Type & Link Projects / BOQs", text: "Choose the type of expense—vendor, fixed, or project expense—and link it to the projects and BOQs it is connected to." },
        { icon: ListChecks, title: "Track & Manage Expenses", text: "Track and manage your expenses in one organised view, so you always know where your money is going." },
        { icon: BarChart3, title: "Get Detailed Expense & Revenue Reports", text: "Get a detailed report of your expenses and revenue so you can see the full financial picture." },
        { icon: TrendingUp, title: "Tally Expenses & Received Amount for Net Profit", text: "Tally your expenses against the project received amount to understand your total net profit." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes expense management simple.",
      text: "Add, categorise, and link expenses to projects and BOQs—so you can see where your money is going and what your project is actually earning.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with project value and gross margin",
    },
    integrations,
    faq: {
      tag: "Expense Management",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you track, manage, and report on expenses with clarity and control.",
      items: [
        { q: "What is the Expense Management module?", a: "The Expense Management module helps you add, track, and manage every expense related to your business in one organised workspace." },
        { q: "How do I add an expense?", a: "Go to the Expense Management module, add a new expense, and fill in the details you need to track it." },
        { q: "What types of expenses can I track?", a: "You can track vendor expenses, fixed expenses, and project expenses." },
        { q: "Can I link an expense to a project?", a: "Yes. You can link an expense to the relevant project so it stays connected to the right work." },
        { q: "Can I link an expense to a BOQ?", a: "Yes. You can link an expense to the relevant BOQ so your costing stays connected to the work." },
        { q: "Can I get a report of my expenses and revenue?", a: "Yes. You can get a detailed report of your expenses and revenue so you can see the full financial picture." },
        { q: "Can I see my net profit?", a: "Yes. You can tally your expenses against the project received amount to understand your total net profit." },
        { q: "Do I need technical knowledge to use Expense Management?", a: "No. RVYO is designed to be simple and intuitive, so you can manage expenses without technical complexity." },
      ],
    },
    cta: {
      title: "Track every expense, see every project’s true cost.",
      text: "Add, categorise, and link expenses to projects and BOQs—so you can see where your money is going and what your project is actually earning.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  "payments-tracking": {
    slug: "payments-tracking",
    name: "Payments Tracking",
    hero: {
      tag: "Payments Tracking",
      title: "Track every payment from request to receipt.",
      text: "Create payments, link them to projects and invoices, and track what has been received—so you always know where your cash flow stands.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Payments Tracking module helps you create, manage, and track every payment related to your business in one organised workspace.",
        "Instead of chasing payments across chats, spreadsheets, and bank statements, you can create a payment, link it to the right project, BOQ, or invoice, and send an invoice or payment request to your client. This makes it easier to see what has been requested, what has been received, and what still needs follow-up.",
        "RVYO gives you a clear view of your payments, so you can track what has been received, export the data when you need it, and keep your cash flow organised.",
      ],
      image: "/assets/home/workflow-invoices.jpg",
      imageAlt: "RVYO invoices with totals collected, outstanding and overdue",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From payment creation to clear cash flow visibility in five steps.",
      cta: "See How It Works",
      steps: [
        { icon: CreditCard, title: "Create Payments", text: "Start by creating a new payment record for the amount you need to track." },
        { icon: Link2, title: "Link Payments to Projects, BOQs & Invoices", text: "Link the payment to the relevant project, BOQ, or invoice so it stays connected to the right work." },
        { icon: Send, title: "Manage Payment & Send Invoice / Payment Request", text: "Manage your payment and send an invoice or payment request to your client so they know what is due." },
        { icon: Landmark, title: "Integrate Razorpay to Receive Payments", text: "Integrate Razorpay to start receiving your payments directly to your bank account." },
        { icon: FileSpreadsheet, title: "Export Payment Report & Tally Received Payments", text: "Export the payment report as an Excel file and tally your payments received so you always know where your cash flow stands." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes payments tracking simple.",
      text: "Create payments, link them to projects and invoices, and track what has been received in one connected workflow.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with BOQ value and payments",
    },
    integrations,
    faq: {
      tag: "Payments Tracking",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you create, track, and manage payments with clarity and control.",
      items: [
        { q: "What is the Payments Tracking module?", a: "The Payments Tracking module helps you create, manage, and track every payment related to your business in one organised workspace." },
        { q: "How do I create a payment?", a: "Go to the Payments module, create a new payment, and fill in the details you need to track it." },
        { q: "Can I link a payment to a project?", a: "Yes. You can link a payment to the relevant project so it stays connected to the right work." },
        { q: "Can I link a payment to a BOQ or invoice?", a: "Yes. You can link a payment to the relevant BOQ or invoice so your billing stays connected to the work." },
        { q: "Can I send a payment request to my client?", a: "Yes. You can send an invoice or payment request to your client so they know what is due." },
        { q: "Can I receive payments directly to my bank account?", a: "Yes. You can integrate Razorpay to start receiving your payments directly to your bank account." },
        { q: "Can I export my payment report?", a: "Yes. You can export the payment report as an Excel file and tally your payments received." },
        { q: "Do I need technical knowledge to use Payments Tracking?", a: "No. RVYO is designed to be simple and intuitive, so you can manage payments without technical complexity." },
      ],
    },
    cta: {
      title: "Track every payment from request to receipt.",
      text: "Create payments, link them to projects and invoices, and track what has been received—so you always know where your cash flow stands.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  "margins-tracking": {
    slug: "margins-tracking",
    name: "Margins Tracking",
    hero: {
      tag: "Margins Tracking",
      title: "See the real margin behind every project.",
      text: "Track margins across BOQs, costing, payments, and expenses—so you always know what you are earning and where your money is going.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Margins Tracking module helps you understand the real margin behind every project by bringing together the information that matters most.",
        "Instead of guessing whether a project is profitable, RVYO tracks margins using BOQs, project information, payments, and expenses across the platform. This gives you a clearer view of what you are charging, what you are spending, and what you are actually earning.",
        "You can also track margins from the Costing Library by comparing the cost of the items you source with the selling price you keep them at. Along with the overall margin percentage of the BOQ, this helps you see where your profit is coming from and where it may be slipping.",
      ],
      image: "/assets/features/costing.jpg",
      imageAlt: "RVYO costing library with base cost, selling rate and margin per item",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From BOQ to net profit visibility in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: Calculator, title: "Track Margins from BOQs & Project Information", text: "Track the margins of your business using BOQs and project information across the platform." },
        { icon: Library, title: "Track Item-Level Margins from Costing Library", text: "Track margins from the Costing Library by comparing the cost of the items you source with the selling price you keep them at." },
        { icon: Percent, title: "Track Overall BOQ Margin Percentage", text: "Track the overall margin percentage of the BOQ so you can see how profitable each estimate is." },
        { icon: Wallet, title: "Track Payments Received & Expenses", text: "Using the Payments and Expenses modules, track the payments received and the expenses incurred in a month." },
        { icon: TrendingUp, title: "Understand Earnings, Expenditure & Net Profit", text: "Get an overall understanding of your earnings and expenditure so you can see your net profit with clarity." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes margin tracking simple.",
      text: "Track margins across BOQs, costing, payments, and expenses—so you always know what you are earning and where your money is going.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with total BOQ value and gross margin",
    },
    integrations,
    faq: {
      tag: "Margins Tracking",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you track margins across BOQs, costing, payments, and expenses with clarity and control.",
      items: [
        { q: "What is the Margins Tracking module?", a: "The Margins Tracking module helps you understand the real margin behind every project by bringing together BOQs, project information, payments, and expenses." },
        { q: "How does RVYO calculate margins?", a: "RVYO tracks margins using BOQs, project information, payments, and expenses across the platform." },
        { q: "Can I track margins from the Costing Library?", a: "Yes. You can track margins from the Costing Library by comparing the cost of the items you source with the selling price you keep them at." },
        { q: "Can I see the overall margin percentage of a BOQ?", a: "Yes. You can track the overall margin percentage of the BOQ so you can see how profitable each estimate is." },
        { q: "Can I track payments received and expenses?", a: "Yes. Using the Payments and Expenses modules, you can track the payments received and the expenses incurred in a month." },
        { q: "Can I see my net profit?", a: "Yes. You can get an overall understanding of your earnings and expenditure so you can see your net profit with clarity." },
        { q: "Can I see where my profit is coming from?", a: "Yes. By tracking margins at the item level and across BOQs, you can see where your profit is coming from and where it may be slipping." },
        { q: "Do I need technical knowledge to use Margins Tracking?", a: "No. RVYO is designed to be simple and intuitive, so you can track margins without technical complexity." },
      ],
    },
    cta: {
      title: "See the real margin behind every project.",
      text: "Track margins across BOQs, costing, payments, and expenses—so you always know what you are earning and where your money is going.",
      primary: "Start Free",
      secondary: "Book a Demo",
    },
  },

  reporting: {
    slug: "reporting",
    name: "Reporting",
    hero: {
      tag: "Reporting",
      title: "Turn your business data into clear, ready-to-share reports.",
      text: "Generate reports across projects, BOQs, payments, expenses, leads, and more—then choose your dates and export a PDF-ready report in minutes.",
      primary: "Start Free",
      secondary: "See How It Works",
    },
    summary: {
      paragraphs: [
        "The Reporting module helps you turn the data across your business into clear, ready-to-share reports.",
        "Instead of pulling information from multiple tools and rebuilding it manually, you can get reports across projects, BOQs, payments, expenses, call logs, proposals, invoices, mood boards, leads, notes, and more. This makes it easier to see what is happening across your business and share the right information with the right people.",
        "RVYO also gives you business reporting and finance reporting, so you can support your finance team with the information they need. Every module has a dedicated report option at the top—just choose your dates and export a PDF-ready report quickly.",
      ],
      image: "/assets/features/insights.jpg",
      imageAlt: "RVYO analytics overview with project value and margin trends",
    },
    workflow: {
      tag: "Core Workflow",
      title: "From module data to ready-to-share reports in five clear steps.",
      cta: "See How It Works",
      steps: [
        { icon: FolderOpen, title: "Open the Module You Want to Report On", text: "Go to the module you want to report on, such as projects, BOQs, payments, expenses, or leads." },
        { icon: MousePointerClick, title: "Click on the Dedicated Report Option", text: "Click on the dedicated report option at the top of the module to begin creating your report." },
        { icon: CalendarDays, title: "Choose Your Dates", text: "Choose the date range you want to report on so you get the information you need." },
        { icon: BarChart3, title: "Generate the Report", text: "Generate the report based on the module and date range you selected." },
        { icon: FileDown, title: "Export a PDF-Ready Report", text: "Export the report as a PDF-ready file so you can share it quickly with your team, clients, or finance people." },
      ],
    },
    experience: {
      tag: "Product Experience",
      title: "See how RVYO makes reporting simple.",
      text: "Generate reports across projects, BOQs, payments, expenses, leads, and more—then choose your dates and export a PDF-ready report in minutes.",
      cta: "See How It Works",
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO project dashboard with analytics across projects and BOQs",
    },
    integrations,
    faq: {
      tag: "Reporting",
      title: "Everything you need to know",
      text: "Understand how RVYO helps you generate, manage, and share reports across your business with clarity and control.",
      items: [
        { q: "What is the Reporting module?", a: "The Reporting module helps you turn the data across your business into clear, ready-to-share reports." },
        { q: "Which modules generate reports?", a: "Every module in the system generates reports of its own fields, so you can get reports across projects, BOQs, payments, expenses, leads, and more." },
        { q: "Can I get reports across projects, BOQs, and payments?", a: "Yes. You can get reports across projects, BOQs, payments, expenses, call logs, proposals, invoices, mood boards, leads, notes, and more." },
        { q: "Can I get business reporting?", a: "Yes. RVYO provides business reporting so you can see what is happening across your business." },
        { q: "Can I get finance reporting?", a: "Yes. You can get reports from the finance module to help you report to your finance people." },
        { q: "How do I create a report?", a: "Go to the module you want to report on, click on the dedicated report option at the top, choose your dates, and export the report." },
        { q: "Can I export a report as a PDF?", a: "Yes. You can export a PDF-ready report quickly after choosing your date range." },
        { q: "Do I need technical knowledge to use Reporting?", a: "No. RVYO is designed to be simple and intuitive, so you can create and share reports without technical complexity." },
      ],
    },
    cta: {
      title: "Turn your business data into clear, ready-to-share reports.",
      text: "Generate reports across projects, BOQs, payments, expenses, leads, and more—then choose your dates and export a PDF-ready report in minutes.",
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
  "Client Approvals": "client-approvals",
  "Costing Library": "costing-library",
  Costing: "costing-library",
  "Project Management": "project-management",
  "Lead Management": "lead-management",
  "Project Activities": "project-activities",
  Invoicing: "invoicing",
  Proposals: "proposals",
  "Expense Management": "expense-management",
  "Payments Tracking": "payments-tracking",
  "Margin Tracking": "margins-tracking",
  "Margins Tracking": "margins-tracking",
  Reporting: "reporting",
  "Reports & Analytics": "reporting",
};

// ---------- Features page: capability grid and FAQ ----------
// Cards with a detail page use that page's hero one-liner; the rest reuse the Features page copy (bento and Insights).
// The FAQ was written for the page.

export const FEATURE_GROUPS = ["Relationship & Projects", "Design & Estimation", "Sales & Finance", "Insights & Reports"] as const;
export type FeatureGroup = (typeof FEATURE_GROUPS)[number];

export type FeatureCard = { name: string; group: FeatureGroup; text: string; icon: LucideIcon; slug?: FeatureSlug; href?: string };

export const FEATURE_CARDS: FeatureCard[] = [
  { name: "Lead Management", group: "Relationship & Projects", icon: UserPlus, slug: "lead-management", text: "Create leads, track their status, and manage every project, BOQ, proposal, and payment linked to them in one connected workspace." },
  { name: "Project Management", group: "Relationship & Projects", icon: FolderKanban, slug: "project-management", text: "Track project details, BOQs, costing, expenses, documents, payments, and activity in one organised view." },
  { name: "Project Activities", group: "Relationship & Projects", icon: CalendarCheck, slug: "project-activities", text: "Create project stages, assign tasks, and request client approvals—so your team stays aligned and your project keeps moving." },
  { name: "Mood Boards", group: "Relationship & Projects", icon: Images, href: "/features/mood-boards", text: "Create, organise, and share client-ready mood boards in a few clicks." },
  { name: "Documents", group: "Relationship & Projects", icon: FolderPlus, slug: "documents", text: "Upload, organise, and share project documents in one connected workspace—so your team and clients always have the latest context." },
  { name: "BOQ Creation", group: "Design & Estimation", icon: Calculator, slug: "boq-creation", text: "Build structured, client-ready BOQs with clear items, quantities, rates, and revisions—without starting from scratch." },
  { name: "Excel Import", group: "Design & Estimation", icon: FileSpreadsheet, slug: "excel-import", text: "Use our ready-to-fill Excel template to bring your existing data into RVYO without manual entry." },
  { name: "BOQ Templates", group: "Design & Estimation", icon: LayoutTemplate, slug: "boq-templates", text: "Build standardised BOQ templates for project types, rooms, and categories—so every estimate starts from a reliable foundation." },
  { name: "Costing Library", group: "Design & Estimation", icon: Library, slug: "costing-library", text: "Create, categorise, and reuse costing items across BOQs, proposals, and invoices—so every estimate starts from a reliable foundation." },
  { name: "Client Approvals", group: "Design & Estimation", icon: ClipboardCheck, slug: "client-approvals", text: "Create approval requests, share them with clients, and track feedback in one connected workflow." },
  { name: "Proposals", group: "Sales & Finance", icon: FileText, slug: "proposals", text: "Create, sign, share, and track proposals in one connected workflow—without rebuilding the same details again." },
  { name: "Invoicing", group: "Sales & Finance", icon: ReceiptIndianRupee, slug: "invoicing", text: "Turn approved BOQs into clear invoices, add the details you need, and track every payment record in one connected workflow." },
  { name: "Expense Management", group: "Sales & Finance", icon: Wallet, slug: "expense-management", text: "Add, categorise, and link expenses to projects and BOQs—so you can see where your money is going and what your project is actually earning." },
  { name: "Payments Tracking", group: "Sales & Finance", icon: CreditCard, slug: "payments-tracking", text: "Create payments, link them to projects and invoices, and track what has been received—so you always know where your cash flow stands." },
  { name: "Reporting", group: "Insights & Reports", icon: FileDown, slug: "reporting", text: "Generate reports across projects, BOQs, payments, expenses, leads, and more—then choose your dates and export a PDF-ready report in minutes." },
  { name: "Analytics", group: "Insights & Reports", icon: BarChart3, text: "Track leads, projects, revenue, expenses, and financial performance to make better decisions with confidence." },
  { name: "Margin Tracking", group: "Insights & Reports", icon: TrendingUp, slug: "margins-tracking", text: "Track margins across BOQs, costing, payments, and expenses—so you always know what you are earning and where your money is going." },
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
