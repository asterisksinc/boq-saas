import type { LucideIcon } from "lucide-react";
import {
  BadgeCheck,
  Building,
  ChartGantt,
  CircleCheck,
  Contact,
  CreditCard,
  FileSignature,
  FolderInput,
  FolderOpen,
  FolderPlus,
  FolderSearch,
  Hammer,
  ImagePlus,
  KeyRound,
  Layers,
  LayoutTemplate,
  Link2Off,
  ListChecks,
  MailPlus,
  MapPin,
  MessagesSquare,
  MousePointer,
  Palette,
  PhoneCall,
  Ruler,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  SquarePen,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { featureHref } from "@/lib/marketing/features";
import type { IntegrationSlug } from "@/lib/marketing/integrations";

// Module pages: Moodboards, Vendor Marketplace, Client Portal.
// Copy: the "Feature/Module Page Copy" tabs of the Nov website doc, word for word.
// Layout: Figma "BOQ DESIGN ARENA" › Moodboard / Vendor Marketplace / Client Portal (one shared template).
// Testimonials are left out until there are real customer quotes (per the copy doc).

export type ModuleSlug = "mood-boards" | "vendor-marketplace" | "client-portal";

export type IconCard = { icon: LucideIcon; tag: string; text: string };
export type Step = { tag: string; text: string; points?: string[]; icon?: LucideIcon };
export type StepsSection = { id: string; tag: string; title: string; text?: string; cta?: string; steps: Step[] };
export type AudienceCard = IconCard & { solution: string };
export type RelatedCard = { tag: string; text: string; cta: string; href: string };

export type ModulePage = {
  slug: ModuleSlug;
  path: string;
  name: string;
  meta: { title: string; description: string };
  hero: { tag: string; title: string; text: string; secondary: { label: string; href: string }; image: string; imageAlt: string };
  trusted: string;
  problem: { tag: string; title: string; text: string; cards: IconCard[] };
  bento: { id: string; tag: string; title: string; text?: string; cards: IconCard[] };
  steps?: StepsSection;
  showcase: { tag: string; title: string; text: string; cta: string; ctaHref: string; image: string; imageAlt: string; points: IconCard[] };
  flow?: StepsSection;
  integrations?: {
    tag: string;
    title: string;
    text: string;
    items?: { stage: "Capture" | "Communicate" | "Collect"; name: string; slug: IntegrationSlug; text: string }[];
  };
  audience: { tag: string; title: string; text?: string; cta?: string; cards: AudienceCard[] };
  related?: { tag: string; title: string; text: string; cards: RelatedCard[] };
  faq: { tag: string; title: string; help: string; items: { q: string; a: string }[] };
  cta: { tag?: string; title: string; text: string };
};

export const modulePath: Record<ModuleSlug, string> = {
  "mood-boards": "/features/mood-boards",
  "vendor-marketplace": "/vendor-marketplace",
  "client-portal": "/client-portal",
};

export const solutionHref = (slug: string) => `/solutions/${slug}`;

const integrationItems = (whatsapp: string, website: { name: string; text: string }) =>
  [
    { stage: "Capture", name: website.name, slug: "custom-website", text: website.text },
    { stage: "Capture", name: "Google Ads", slug: "google-ads", text: "Bring leads from your Google Ads campaigns into RVYO so you can track and follow up." },
    { stage: "Capture", name: "Meta Ads", slug: "meta-ads", text: "Bring leads from your Meta Ads campaigns into RVYO, ready for follow-up." },
    { stage: "Communicate", name: "WhatsApp", slug: "whatsapp", text: whatsapp },
    { stage: "Communicate", name: "Email", slug: "email", text: "Send proposals, invoices, and updates to clients directly from RVYO." },
    { stage: "Collect", name: "Razorpay", slug: "razorpay", text: "Let clients pay invoices online, with payments reaching your bank account directly." },
  ] satisfies NonNullable<ModulePage["integrations"]>["items"];

export const MODULE_PAGES: Record<ModuleSlug, ModulePage> = {
  "mood-boards": {
    slug: "mood-boards",
    path: modulePath["mood-boards"],
    name: "Moodboards",
    meta: {
      title: "Moodboards | RVYO Features",
      description:
        "Pick a project, add your references, choose a template, and export. Edit anytime from your browser or the RVYO mobile app, without carrying your laptop.",
    },
    hero: {
      tag: "Moodboards",
      title: "Build client-ready moodboards in minutes, not hours.",
      text: "Pick a project, add your references, choose a template, and export. Edit anytime from your browser or the RVYO mobile app, without carrying your laptop.",
      secondary: { label: "See How It Works", href: "#workflow" },
      image: "/assets/home/workflow-mood-boards.jpg",
      imageAlt: "RVYO moodboard builder",
    },
    trusted: "Trusted by interior designers and design studios across India.",
    problem: {
      tag: "The Moodboard Mess",
      title: "Great concepts shouldn't get lost before they're approved.",
      text: "Scattered references and manual layouts slow down the pitch, and the delay costs you clients.",
      cards: [
        { icon: FolderSearch, tag: "Scattered Inspiration", text: "References sit across Pinterest boards, WhatsApp chats, and folders, so every moodboard starts with a hunt." },
        { icon: Layers, tag: "Lost Concepts", text: "Concepts get shared in one place and edited in another, so the version the client approved is hard to find." },
        { icon: Link2Off, tag: "Disconnected Estimates", text: "The moodboard lives in one tool and the estimate in another, so design intent gets retyped, or lost." },
      ],
    },
    bento: {
      id: "workflow",
      tag: "Core Workflow",
      title: "From project to shareable moodboard in five clear steps.",
      text: "Every step happens inside RVYO, so your references, layout, and export stay in one place.",
      cards: [
        { icon: FolderOpen, tag: "Choose Project & Room", text: "Choose the project you're creating the moodboard for, and its rooms are fetched automatically, so you simply select the room." },
        { icon: ImagePlus, tag: "Add Your References", text: "Add your references directly from your local drive, with no copy-pasting between apps." },
        { icon: SquarePen, tag: "Edit Images & Layout", text: "Add images, adjust their titles and layout, rearrange them, or delete what you don't need." },
        { icon: LayoutTemplate, tag: "Choose a Template", text: "Choose between multiple templates and formats, so your moodboard looks polished from the start." },
        { icon: Share2, tag: "Export & Edit Anywhere", text: "Export a moodboard ready to share with your client, and make any change in clicks from your browser or the RVYO mobile app." },
      ],
    },
    showcase: {
      tag: "Product Experience",
      title: "See how RVYO makes moodboards simple.",
      text: "A clean canvas, ready-made templates, and quick edits, so you spend time designing, not formatting.",
      cta: "See How It Works",
      ctaHref: "#workflow",
      image: "/assets/home/workflow-mood-boards.jpg",
      imageAlt: "RVYO moodboard builder with project and room selector, canvas, and templates",
      points: [
        { icon: LayoutTemplate, tag: "Multiple Templates", text: "Choose from several ready formats instead of designing every layout from scratch." },
        { icon: MousePointer, tag: "Easy to Use", text: "A simple, intuitive canvas that you can figure out in minutes, with no training needed." },
        { icon: Smartphone, tag: "Edit Anywhere", text: "Make changes from your browser or the mobile app, with no laptop required." },
      ],
    },
    integrations: {
      tag: "Smart Integrations",
      title: "Connect the tools your business already uses.",
      text: "RVYO connects with the platforms you rely on to capture leads, communicate with clients, collect payments, and run your design business.",
    },
    audience: {
      tag: "Who It's For",
      title: "Built for teams that present ideas to clients.",
      text: "Find the RVYO solution that fits the way your business works.",
      cards: [
        { icon: Palette, tag: "Interior Designers", solution: "interior-designers", text: "Turn your references into polished moodboards and carry them into estimates." },
        { icon: Building, tag: "Interior Design Studios", solution: "interior-design-studios", text: "Keep your team's concepts consistent, organised, and ready to present." },
        { icon: Ruler, tag: "Architecture Firms", solution: "architecture-firms", text: "Share design direction with clients and keep it linked to the project." },
        { icon: Hammer, tag: "Design-Build Firms", solution: "design-build-firms", text: "Carry approved design concepts straight into estimation and execution." },
        { icon: Users, tag: "Growing Project Teams", solution: "growing-project-teams", text: "Give your whole team one place to create and share moodboards." },
      ],
    },
    related: {
      tag: "Related Features",
      title: "Take your moodboards further with RVYO.",
      text: "Each module is powerful alone and stronger when connected to the rest.",
      cards: [
        { tag: "Vendor Marketplace", text: "Discover and connect with vendors for the materials and products your designs call for.", cta: "Explore Marketplace", href: modulePath["vendor-marketplace"] },
        { tag: "Integrations", text: "Connect Google Ads, Meta Ads, your website, and Razorpay so leads and payments flow into RVYO.", cta: "View Integrations", href: "/connect" },
        { tag: "Client Portal", text: "Give clients a place to view the documents and files shared with them on their project.", cta: "Explore Portal", href: modulePath["client-portal"] },
        { tag: "BOQ Builder", text: "Turn approved design decisions into room-wise BOQs with categories, values, and version tracking.", cta: "Explore BOQs", href: featureHref("boq-creation") },
        { tag: "Project Management", text: "Track project details, BOQs, expenses, documents, payments, and activity in one project workspace.", cta: "Explore Projects", href: featureHref("project-management") },
        { tag: "Costing Library", text: "Save items with details and rates once, then reuse them across BOQs, proposals, and invoices.", cta: "Explore Costing", href: featureHref("costing-library") },
      ],
    },
    faq: {
      tag: "FAQs",
      title: "Everything you need to know about moodboards.",
      help: "Our team will walk you through moodboards and show you how they fit your workflow.",
      items: [
        { q: "What is the Moodboard module?", a: "The Moodboard module lets you create client-ready moodboards inside RVYO by choosing a project, adding your references, and arranging them in a template." },
        { q: "How do I create a moodboard?", a: "Choose the project, select the room, add your references, adjust the layout, pick a template, and export your moodboard." },
        { q: "Do I have to add the rooms myself?", a: "No. When you choose a project, its rooms are fetched automatically, and you simply select the room you want." },
        { q: "Can I upload images from my computer?", a: "Yes. You can add your references directly from your local drive." },
        { q: "Can I edit titles, rearrange images, or delete them?", a: "Yes. You can add images, adjust their titles and layout, rearrange them, and delete any you don't need." },
        { q: "Are there ready-made templates?", a: "Yes. You can choose between multiple templates and formats available in the product." },
        { q: "How do I share a moodboard with my client?", a: "Export the moodboard and it's ready to share with your client." },
        { q: "Can I make changes without my laptop?", a: "Yes. You can edit directly from your browser or the RVYO mobile app, and changes take only a few minutes." },
      ],
    },
    cta: {
      title: "Present your ideas faster, from any device.",
      text: "Start free, or book a demo and see how RVYO turns your references into client-ready moodboards.",
    },
  },

  "vendor-marketplace": {
    slug: "vendor-marketplace",
    path: modulePath["vendor-marketplace"],
    name: "Vendor Marketplace",
    meta: {
      title: "Vendor Marketplace | RVYO",
      description:
        "Search by category and location, view certified vendor profiles, and get contact details securely with OTP verification, so your project never stalls on procurement.",
    },
    hero: {
      tag: "Vendor Marketplace",
      title: "Find the right vendor in any city, without guessing.",
      text: "Search by category and location, view certified vendor profiles, and get contact details securely with OTP verification, so your project never stalls on procurement.",
      secondary: { label: "Book a Demo", href: "/book-a-demo" },
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO workspace",
    },
    trusted: "Trusted by interior designers, studios, and project teams across India.",
    problem: {
      tag: "The Vendor Problem",
      title: "Your project is ready. The right vendor isn't.",
      text: "Every project needs reliable vendors, but finding them in a new city turns into a scramble.",
      cards: [
        { icon: MapPin, tag: "Unknown Vendors", text: "You're in a new city for a project, and you don't know who to trust." },
        { icon: PhoneCall, tag: "Unverified Contacts", text: "A Google search gives you numbers, not reliability, and you can't tell who delivers quality." },
        { icon: MessagesSquare, tag: "No Single Place", text: "Vendors live in WhatsApp groups and word of mouth, so finding the right one takes hours." },
      ],
    },
    bento: {
      id: "overview",
      tag: "Solution Overview",
      title: "Verified vendors, one place.",
      text: "RVYO's Vendor Marketplace brings certified vendors to you, so you can find, verify, and reach them in minutes.",
      cards: [
        { icon: Search, tag: "Search by City & Category", text: "Search vendors across multiple cities, categories, and services, so you find exactly what your project needs." },
        { icon: BadgeCheck, tag: "Certified by RVYO", text: "Every vendor is individually certified by the RVYO team before they're placed in front of you." },
        { icon: UserCheck, tag: "View Vendor Profiles", text: "Open a vendor's detail page to see what they offer before you decide." },
        { icon: KeyRound, tag: "Secure OTP Access", text: "Verify with an OTP sent to your email, so your contact request is authorised and secure." },
        { icon: Contact, tag: "Get Contact Details", text: "Once verified, the vendor's contact information is passed to you by the RVYO system, ready to use." },
      ],
    },
    steps: {
      id: "workflow",
      tag: "Core Workflow",
      title: "From search to contact in five steps.",
      steps: [
        { icon: Search, tag: "Search", text: "Go to the Vendor Marketplace and search by category and location." },
        { icon: ListChecks, tag: "Browse Results", text: "See vendors listed for your category and location." },
        { icon: UserCheck, tag: "View Vendor", text: "Select a vendor and open their detail page." },
        { icon: KeyRound, tag: "Verify with OTP", text: "Enter the OTP sent to your email to authorise the request." },
        { icon: Contact, tag: "Receive Contact", text: "The vendor's contact information is passed to you by the RVYO system." },
      ],
    },
    showcase: {
      tag: "Product Showcase",
      title: "See how RVYO makes vendor sourcing simple.",
      text: "Filter, browse, verify, and connect, all in one interface.",
      cta: "See How It Works",
      ctaHref: "#workflow",
      image: "/assets/features/admin.jpg",
      imageAlt: "RVYO Vendor Marketplace interface",
      points: [
        { icon: MapPin, tag: "City & Category Filters", text: "Narrow your search to the exact city and category your project needs." },
        { icon: UserCheck, tag: "Vendor Detail Page", text: "See each vendor's profile and offerings before you reach out." },
        { icon: ShieldCheck, tag: "OTP Verification", text: "Confirm your request with an OTP, so access is secure and authorised." },
      ],
    },
    integrations: {
      tag: "Smart Integrations",
      title: "Connect the channels that bring in clients and payments.",
      text: "Bring leads in, talk to clients, and collect payments, all connected to the same workspace.",
      items: integrationItems("Reach clients and vendors on the channel they already use, with RVYO keeping the context.", {
        name: "Custom Website Form",
        text: "Create custom forms and link them to your website, so enquiries flow directly into RVYO.",
      }),
    },
    audience: {
      tag: "Who It's For",
      title: "Find the RVYO solution that fits the way your business works.",
      cards: [
        { icon: Palette, tag: "Interior Designers", solution: "interior-designers", text: "Find verified vendors for every project, in any city." },
        { icon: Building, tag: "Interior Design Studios", solution: "interior-design-studios", text: "Give your team one place to source and manage vendors." },
        { icon: Users, tag: "Growing Project Teams", solution: "growing-project-teams", text: "Build a vendor network that grows with your projects." },
        { icon: Ruler, tag: "Architecture Firms", solution: "architecture-firms", text: "Source vendors for design and build work, with confidence." },
        { icon: Hammer, tag: "Turnkey Contractors", solution: "turnkey-contractors", text: "Find reliable vendors for every stage of your project." },
      ],
    },
    related: {
      tag: "Related Features",
      title: "Take your vendor sourcing further with RVYO.",
      text: "Each module is powerful alone and stronger when connected to the rest.",
      cards: [
        { tag: "Lead Management", text: "Capture and track leads so you know which projects need vendors next.", cta: "Explore Leads", href: featureHref("lead-management") },
        { tag: "Project Management", text: "Track project stages, tasks, and documents so vendor work stays on schedule.", cta: "Explore Projects", href: featureHref("project-management") },
        { tag: "BOQ Creation", text: "Build room-wise BOQs so you know exactly what materials and services to source.", cta: "Explore BOQs", href: featureHref("boq-creation") },
        { tag: "Costing Library", text: "Save vendor rates and items once, then reuse them across projects.", cta: "Explore Costing", href: featureHref("costing-library") },
        { tag: "Documents", text: "Store vendor quotes, agreements, and files against the right project.", cta: "Explore Documents", href: featureHref("documents") },
        { tag: "Integrations", text: "Connect your website, ads, WhatsApp, and Razorpay so leads and payments flow into RVYO.", cta: "View Integrations", href: "/connect" },
      ],
    },
    faq: {
      tag: "FAQs",
      title: "Everything you need to know about the Vendor Marketplace.",
      help: "Our team will walk you through the Vendor Marketplace and show you how it fits your workflow.",
      items: [
        { q: "What is the Vendor Marketplace?", a: "The Vendor Marketplace is a module inside RVYO that lets you find vendors across multiple cities, categories, and services, and get their contact details securely." },
        { q: "How do I find a vendor?", a: "Go to the Vendor Marketplace, search by category and location, browse the listed vendors, and select the one you want." },
        { q: "Are the vendors verified?", a: "Yes. Every vendor on the RVYO Vendor Marketplace is individually certified by the RVYO team before they're placed in front of you." },
        { q: "What can I see on a vendor's profile?", a: "You can open a vendor's detail page to see what they offer before you decide to reach out." },
        { q: "How do I get a vendor's contact details?", a: "Once you've selected a vendor, enter the OTP sent to your email to authorise the request, and the contact information is passed to you by the RVYO system." },
        { q: "Is the OTP verification secure?", a: "Yes. The OTP is sent to your email, and only after you enter it does RVYO release the vendor's contact details." },
        { q: "Can I use the marketplace for projects outside my city?", a: "Yes. That's exactly what it's built for. Search by the project's city and category, and find vendors wherever the work is." },
        { q: "Is the Vendor Marketplace easy to use?", a: "Yes. The flow is simple: search, browse, view, verify, and receive contact details, all within a few clicks." },
      ],
    },
    cta: {
      title: "Find the right vendor in any city, without guessing.",
      text: "Search by category and location, view certified vendor profiles, and get contact details securely with OTP verification, so your project never stalls on procurement.",
    },
  },

  "client-portal": {
    slug: "client-portal",
    path: modulePath["client-portal"],
    name: "Client Portal",
    meta: {
      title: "Client Portal | RVYO",
      description:
        "Invite clients to their project, share BOQs, proposals, and invoices, track approvals, and collect payments online, all in one portal.",
    },
    hero: {
      tag: "Client Portal",
      title: "Give your client one place to see the project, not ten places to ask about it.",
      text: "Invite clients to their project, share BOQs, proposals, and invoices, track approvals, and collect payments online, all in one portal.",
      secondary: { label: "Book a Demo", href: "/book-a-demo" },
      image: "/assets/home/hero-dashboard.png",
      imageAlt: "RVYO workspace",
    },
    trusted: "Trusted by interior designers, studios, and project teams across India.",
    problem: {
      tag: "The Client Communication Problem",
      title: "Your client is asking. You're chasing. Nobody has the full picture.",
      text: "Updates, approvals, and payments get scattered across calls, WhatsApp, and email, so every project turns into a follow-up exercise.",
      cards: [
        { icon: PhoneCall, tag: "Repeated Updates", text: "Clients call or message for the same status update, again and again." },
        { icon: MessagesSquare, tag: "Lost Approvals", text: "BOQ and proposal approvals get buried in WhatsApp, with no record." },
        { icon: Wallet, tag: "Manual Payment Chasing", text: "Invoices are sent, but payments have to be followed up by hand." },
      ],
    },
    bento: {
      id: "overview",
      tag: "Solution Overview",
      title: "Your client's window into the project.",
      text: "RVYO's Client Portal gives your client a clear view of their project, so they always know where things stand.",
      cards: [
        { icon: MailPlus, tag: "Invite Your Client", text: "Add your client to the project with one invite, so they have their own view from day one." },
        { icon: Send, tag: "Share BOQs & Proposals", text: "Send BOQs and proposals directly to your client, ready to review and approve." },
        { icon: CircleCheck, tag: "Track Approvals", text: "Your client can see every approval request and its status, so nothing gets lost." },
        { icon: FolderInput, tag: "Share Project Documents", text: "Give your client access to the project's documents folder, with the same files you've added." },
        { icon: CreditCard, tag: "Collect Payments Online", text: "Send invoices and let your client pay directly, with payments reaching your bank account via Razorpay." },
      ],
    },
    steps: {
      id: "workflow",
      tag: "Core Workflow",
      title: "From project to payment, in clear steps.",
      cta: "See How It Works",
      steps: [
        { tag: "Create Project", text: "Start a new project in RVYO.", points: ["Set up the project details and scope.", "Add the rooms and requirements.", "Begin building the BOQ."] },
        { tag: "Invite Client", text: "Bring your client into the project.", points: ["Send an invite to your client's email.", "Your client gets their own portal access.", "They can see the project from day one."] },
        { tag: "Share BOQ & Proposal", text: "Send the documents your client needs to review.", points: ["Share the BOQ for review and approval.", "Send the proposal with clear pricing.", "Your client sees everything in one place."] },
        { tag: "Client Reviews & Approves", text: "Your client takes action directly in the portal.", points: ["Your client reviews the BOQ and proposal.", "They approve or request changes.", "Every approval is recorded on the project."] },
        { tag: "Client Pays", text: "Collect payment without chasing.", points: ["Send the invoice through the portal.", "Your client pays online via Razorpay.", "Payments reach your bank account directly."] },
        { tag: "Client Signs Documents", text: "Close the loop with signed documents.", points: ["Share documents that need a signature.", "Your client reviews and signs in the portal.", "Signed documents stay on the project record."] },
        { tag: "Track Everything", text: "Both sides see the same picture.", points: ["Your client sees approvals, payments, and stage.", "You see the same status in your workspace.", "No more \"where are we?\" messages."] },
      ],
    },
    showcase: {
      tag: "Product Showcase",
      title: "See how RVYO makes client communication simple.",
      text: "A clear timeline, a live approvals list, and payment status, all in one view.",
      cta: "See How It Works",
      ctaHref: "#workflow",
      image: "/assets/features/insights.jpg",
      imageAlt: "RVYO Client Portal interface",
      points: [
        { icon: ChartGantt, tag: "Project Timeline", text: "Your client sees the project stage at a glance, so they always know where things stand." },
        { icon: CircleCheck, tag: "Approvals List", text: "Every approval request and its status is visible, so nothing gets lost." },
        { icon: CreditCard, tag: "Payment Status", text: "Your client sees what's paid and what's pending, so there's no confusion." },
      ],
    },
    flow: {
      id: "connected-flow",
      tag: "Connected Flow",
      title: "From project to payment, without leaving RVYO.",
      text: "Every step connects, so what you create once is used everywhere.",
      cta: "See How It Works",
      steps: [
        { icon: FolderPlus, tag: "Project Created", text: "Start the project and set up the scope in RVYO." },
        { icon: UserPlus, tag: "Client Invited", text: "Bring your client into the project with one invite." },
        { icon: FolderOpen, tag: "Documents Shared", text: "Give your client access to the project's documents folder." },
        { icon: ListChecks, tag: "Approvals Tracked", text: "Every approval request and status is recorded on the project." },
        { icon: CreditCard, tag: "Payments Collected", text: "Your client pays online, and the payment reaches your bank account." },
      ],
    },
    audience: {
      tag: "Who It's For",
      title: "Find the RVYO solution that fits the way your business works.",
      cta: "Explore Solutions",
      cards: [
        { icon: Palette, tag: "Interior Designers", solution: "interior-designers", text: "Give your client a clear view of their project, from BOQ to payment." },
        { icon: Building, tag: "Interior Design Studios", solution: "interior-design-studios", text: "Keep every client informed, without repeating yourself." },
        { icon: Ruler, tag: "Architecture Firms", solution: "architecture-firms", text: "Share plans, approvals, and payments with clients in one place." },
        { icon: Hammer, tag: "Turnkey Contractors", solution: "turnkey-contractors", text: "Keep clients updated on every stage of the build." },
        { icon: Layers, tag: "Design-Build Firms", solution: "design-build-firms", text: "Give clients visibility from design to delivery." },
        { icon: Users, tag: "Growing Project Teams", solution: "growing-project-teams", text: "Scale client communication without scaling the chaos." },
      ],
    },
    faq: {
      tag: "FAQs",
      title: "Everything you need to know about the Client Portal.",
      help: "Our team will walk you through the Client Portal and show you how it fits your workflow.",
      items: [
        { q: "What is the Client Portal?", a: "The Client Portal is a module inside RVYO that gives your client their own view of the project, including BOQs, proposals, invoices, approvals, documents, and payment status." },
        { q: "How do I invite a client to a project?", a: "Once you've created a project, you can invite your client to it, and they'll get their own portal access." },
        { q: "What can my client see in the portal?", a: "Your client can see the BOQs and proposals you've shared, the approvals and their status, the project's documents folder, and the payment status." },
        { q: "Can my client approve a BOQ or proposal?", a: "Yes. Your client can review the BOQ or proposal you've shared and approve it directly in the portal." },
        { q: "Can my client see the documents I've added to the project?", a: "Yes. Your client can access the same files you've added to the project's documents folder." },
        { q: "Can my client pay an invoice online?", a: "Yes. If Razorpay is integrated, your client can pay the invoice directly through the portal, and the payment reaches your bank account." },
        { q: "Can my client see the project stage?", a: "Yes. Your client can keep track of the project's stage, so they always know where things stand." },
        { q: "Can my client sign documents in the portal?", a: "Yes. Your client can review and sign documents that need a signature, and the signed documents stay on the project record." },
      ],
    },
    // The doc's CTA line is about downloading the mobile app; the app isn't in the stores yet,
    // so the band uses Start Free / Book a Demo with the hero line until it is.
    cta: {
      tag: "Client Portal",
      title: "Give your client clarity, from any device.",
      text: "Invite clients to their project, share BOQs, proposals, and invoices, track approvals, and collect payments online, all in one portal.",
    },
  },
};

/** About page (/about). Copy: "RVYO: About Page Copy". Metrics and testimonials left out until real ones exist. */
export const ABOUT_FEATURES: { icon: LucideIcon; tag: string; text: string; href: string }[] = [
  {
    icon: FileSignature,
    tag: "BOQ Builder",
    text: "Create accurate, room-wise BOQs with reusable templates, a costing library, and Excel import, then turn them into proposals.",
    href: featureHref("boq-creation"),
  },
  {
    icon: FolderOpen,
    tag: "Project Management",
    text: "Track project details, BOQs, expenses, documents, payments, tasks, and approvals in one workspace.",
    href: featureHref("project-management"),
  },
  {
    icon: UserPlus,
    tag: "Lead Management",
    text: "Capture leads from your channels, move them through your pipeline, and keep every call, note, and proposal linked to the lead.",
    href: featureHref("lead-management"),
  },
  {
    icon: Wallet,
    tag: "Sales & Finance",
    text: "Create proposals and GST-ready invoices, record payments, and track expenses and margins, so you always know where your money stands.",
    href: featureHref("invoicing"),
  },
  {
    icon: Share2,
    tag: "Integrations",
    text: "Connect Google Ads, Meta Ads, your website, and Razorpay so leads and payments flow into RVYO automatically.",
    href: "/connect",
  },
];
