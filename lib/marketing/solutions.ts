import type { FeatureSlug } from "@/lib/marketing/features";

// Solutions detail pages (/solutions/[slug]). Copy: "RVYO for <Industry>: Solutions Detail Page Copy"
// (Nov website doc), word for word. Layout: Figma "BOQ DESIGN ARENA" › Solutions Template.
// Icons are lucide names from the copy, resolved in app/solutions/[slug]/page.tsx.
// Testimonials are left out until there are real customer quotes (per the copy doc).

export type SolutionSlug =
  | "interior-designers"
  | "interior-design-studios"
  | "architecture-firms"
  | "turnkey-contractors"
  | "design-build-firms"
  | "modular-furniture-companies"
  | "interior-contractors"
  | "growing-project-teams";

type Pair = [title: string, text: string];
type IconCard = [icon: string, title: string, text: string];

export type SolutionDetail = {
  slug: SolutionSlug;
  name: string;
  hero: { tag: string; title: string; text: string };
  trusted: string;
  problem: { tag: string; title: string; text: string; cards: Pair[] };
  overview: { title: string; text: string; cards: IconCard[] };
  workflow: { tag: string; title: string; steps: { title: string; slug: FeatureSlug; sub: string; points: [string, string, string] }[] };
  showcase: { title: string; text: string; cards: IconCard[] };
  tasks: { title: string; text: string; items: IconCard[] };
  integrations: { title: string; text: string };
  migration: { title: string; text: string };
  related: { title: string; text: string; cards: [tag: string, text: string, cta: string][] };
  faq: { title: string; text: string; items: Pair[] };
  cta: { title: string; text: string };
};

const RELATED_TEXT = "Each module is powerful alone and stronger when connected to the rest.";

export const SOLUTION_DETAILS: Record<SolutionSlug, SolutionDetail> = {
  "interior-designers": {
    slug: "interior-designers",
    name: "Interior Designers",
    hero: {
      tag: "For Interior Designers",
      title: "Stop running your design practice on WhatsApp and Excel. Run it on RVYO.",
      text: "From the first enquiry to the final payment, RVYO connects your leads, BOQs, proposals, approvals, and invoices in one workspace, so you design more and chase less.",
    },
    trusted: "Trusted by interior designers and design studios across India.",
    problem: {
      tag: "The Hidden Cost of \"Making It Work\"",
      title: "Your talent is creative. Your back office shouldn't be chaos.",
      text: "Most designers lose hours every week to scattered tools, and that cost shows up in delays, rework, and margins they can't see.",
      cards: [
        [
          "Your client conversations are scattered everywhere.",
          "Briefs sit in WhatsApp, approvals in email, files in folders, and decisions in someone's memory. When a client says \"I never approved that,\" you have no clear record. Every lost message turns into rework, delays, and an awkward conversation.",
        ],
        [
          "Every estimate gets rebuilt from scratch.",
          "You rebuild a BOQ in Excel, retype it into a proposal, and retype it again into an invoice. Each copy invites mistakes, mismatched numbers, and slow turnarounds. Meanwhile, the client who wanted a quote today has already called another designer.",
        ],
        [
          "You don't know your real margin until it's too late.",
          "Item costs, selling prices, expenses, and payments live in different places, so profit becomes a guess. You find out a project underperformed only after it's done. Late payments and missed follow-ups then quietly squeeze your cash flow.",
        ],
      ],
    },
    overview: {
      title: "One workspace that replaces the mess, step by step.",
      text: "RVYO gives interior designers a single connected system, so every number, file, and decision flows forward without being retyped.",
      cards: [
        ["user-plus", "Leads that never slip away.", "Capture enquiries from your ads and website, then track every call, note, and pipeline stage in one place."],
        ["table", "BOQs built in minutes.", "Build room-wise BOQs from templates and your Costing Library, with revisions tracked as versions."],
        ["check-circle", "Proposals and approvals, on record.", "Turn the approved BOQ into a proposal and keep every client approval and response in one trail."],
        ["list-checks", "Projects your whole team can follow.", "Manage stages, tasks, documents, and activity for every project from one workspace."],
        ["receipt", "Invoices, payments, and margins, clear.", "Send GST-ready invoices, record payments, track expenses, and see your margins in real time."],
      ],
    },
    workflow: {
      tag: "Your Workflow, Simplified",
      title: "From first enquiry to final payment in five connected steps.",
      steps: [
        {
          title: "Capture & Qualify Leads",
          slug: "lead-management",
          sub: "Never lose an enquiry again.",
          points: [
            "Capture leads from Google Ads, Meta Ads, and your website directly into one organised pipeline.",
            "Log every call, note, and requirement against the lead so context never gets lost.",
            "Move each lead through your pipeline stages and see exactly what needs follow-up today.",
          ],
        },
        {
          title: "Build the BOQ",
          slug: "boq-creation",
          sub: "Estimate faster, with fewer errors.",
          points: [
            "Organise your BOQ room by room, with categories and sub-categories matching how you design.",
            "Reuse items from your Costing Library and BOQ templates instead of rebuilding every estimate.",
            "Import existing estimates from Excel using our template, and track every revision as versions.",
          ],
        },
        {
          title: "Win Client Approval",
          slug: "proposals",
          sub: "Get a clear yes, on record.",
          points: [
            "Create a proposal from your approved BOQ, with data fetched automatically and no retyping.",
            "Share proposals with clients as easy downloadable documents they can review without confusion.",
            "Request client approvals on choices and information, and keep every response in one place.",
          ],
        },
        {
          title: "Run the Project",
          slug: "project-management",
          sub: "Keep the team and client aligned.",
          points: [
            "Create project stages and assign tasks to your team so everyone knows what is next.",
            "Keep drawings, BOQs, and approved files in project folders that your client can view.",
            "Track expenses against each project and BOQ to watch your budget as work progresses.",
          ],
        },
        {
          title: "Invoice & Get Paid",
          slug: "invoicing",
          sub: "Bill accurately and collect faster.",
          points: [
            "Generate invoices from the approved BOQ, with rooms and items fetched automatically.",
            "Link your GST number and send GST-ready invoices with discounts, terms, and payment notes.",
            "Record multiple payments against each invoice, and collect directly through Razorpay when integrated.",
          ],
        },
      ],
    },
    showcase: {
      title: "A workspace designed around how designers work.",
      text: "See your leads, BOQs, projects, and finances together in one calm, clear dashboard.",
      cards: [
        ["layout-dashboard", "Everything at a Glance", "See priorities, active projects, and today's focus the moment you log in."],
        ["link", "Connected Data Flow", "Your approved BOQ feeds proposals and invoices, so nothing is typed twice."],
        ["chart", "Clear Financial Picture", "Track payments, expenses, and margins to understand what each project earns."],
      ],
    },
    tasks: {
      title: "Everything an interior designer needs to get done, in one place.",
      text: "Real jobs from your daily routine, each handled by RVYO without switching tools.",
      items: [
        ["user-plus", "Capture", "Capture leads from your ads and website into a single pipeline."],
        ["phone", "Log", "Log calls and notes so every client conversation stays on record."],
        ["table", "Build", "Build room-wise BOQs using templates and your Costing Library."],
        ["upload", "Import", "Import existing estimates from Excel using our ready-to-fill template."],
        ["file-text", "Create", "Create client-ready proposals directly from your approved BOQ."],
        ["check-circle", "Request", "Request client approvals and keep their feedback in one trail."],
        ["folder", "Organise", "Organise drawings, files, and documents in project folders your client can view."],
        ["list-checks", "Assign", "Assign tasks and track project stages so your team stays on schedule."],
        ["receipt", "Send", "Send GST-ready invoices and record payments against each one."],
        ["trending-up", "Track", "Track expenses, margins, and reports to see what each project truly earns."],
      ],
    },
    integrations: {
      title: "Plug in the tools that bring in your leads and your payments.",
      text: "Connect Google Ads, Meta Ads, your website, and Razorpay so enquiries and payments flow into RVYO on their own.",
    },
    migration: {
      title: "Already on another CRM or software? We bring your data over.",
      text: "We import your existing data and hand it over ready to use, so switching never means starting from scratch.",
    },
    related: {
      title: "Explore the features built for your practice.",
      text: "Each module works on its own and gets stronger when connected to the rest.",
      cards: [
        ["Lead Management", "Capture leads, track their pipeline stage, and link projects, BOQs, calls, and notes to each one from the Leads module.", "Explore Leads"],
        ["BOQ Creation", "Build room-wise BOQs with categories, values, and version tracking from any project, then convert them into proposals.", "Explore BOQs"],
        ["Costing Library", "Save items once with their details and rates, then reuse them across BOQs, proposals, and invoices.", "Explore Costing"],
        ["Proposals", "Create, sign, share, and download client-ready proposals that pull data directly from your selected BOQ.", "Explore Proposals"],
        ["Client Approvals", "Request approvals from clients, link them to a project or lead, and track feedback in one trail.", "Explore Approvals"],
        ["Invoicing", "Create GST-ready invoices from approved BOQs and record payments against each invoice from the Payments module.", "Explore Invoicing"],
      ],
    },
    faq: {
      title: "Every question an interior designer asks before switching.",
      text: "Straight answers, so you can decide with confidence and start today.",
      items: [
        ["Is RVYO built for interior designers?", "Yes. RVYO is built around the way design businesses work, from leads and BOQs to proposals, invoices, and payments, so you don't have to bend a generic tool to fit."],
        ["I already use Excel for my BOQs. Do I have to start over?", "No. You can bring your estimates in using our Excel import template, then reuse items from your Costing Library in future BOQs."],
        ["Can I move my data from my current CRM or software?", "Yes. We import your existing data and hand it over ready to use. Share your source and we'll confirm exactly what can be migrated."],
        ["How does RVYO help me avoid retyping estimates?", "Your approved BOQ feeds both proposals and invoices, so rooms, items, and values are fetched automatically instead of rebuilt."],
        ["Can my clients approve designs and estimates inside RVYO?", "Yes. You can request approvals, link them to a project or lead, and keep client feedback in one record."],
        ["Does RVYO support GST invoicing?", "Yes. You can link your GST number and send invoices with the standard 18% GST or the rate applicable to your services under the Indian GST Act."],
        ["Can I see how profitable each project is?", "Yes. RVYO tracks margins using BOQs, costing, payments, and expenses, so you can see what each project earns."],
        ["How do I get started, and do I need technical skills?", "You don't need technical skills. Start free, or book a demo and our team will walk you through setup and your data import."],
      ],
    },
    cta: {
      title: "Give your design practice the system it deserves.",
      text: "Start free, or book a demo and see how RVYO fits your studio and your data.",
    },
  },

  "interior-design-studios": {
    slug: "interior-design-studios",
    name: "Interior Design Studios",
    hero: {
      tag: "For Interior Design Studios",
      title: "Run your entire design studio on one system, not ten tools.",
      text: "RVYO connects your leads, BOQs, projects, approvals, and invoices, so your whole team works from the same information and every project stays profitable.",
    },
    trusted: "Trusted by design studios and project teams across India.",
    problem: {
      tag: "Where Studios Lose Time and Money",
      title: "As your studio grows, your systems stop keeping up.",
      text: "What worked for two people breaks at ten, and the cost shows up in rework, delays, and margins nobody can see.",
      cards: [
        [
          "Every designer works their own way.",
          "One person builds BOQs in their own Excel format, another keeps client notes in WhatsApp, and a third stores files on a personal drive. Nothing matches, and nothing is easy to hand over. When someone is on leave or leaves the studio, project knowledge goes with them.",
        ],
        [
          "Nobody is sure who owns what, or what's next.",
          "Tasks live in chats, deadlines live in heads, and client approvals get buried in long threads. Managers spend their day asking for updates instead of leading. Missed follow-ups and slipped timelines then reach the client before you even notice.",
        ],
        [
          "Studio profitability is a guess until the books are closed.",
          "Costs, selling prices, expenses, and payments sit in separate files across projects. You can't tell which projects earn well and which quietly lose money. By the time the numbers add up, the next project has already started on the same mistakes.",
        ],
      ],
    },
    overview: {
      title: "One shared system that gives your studio a standard way of working.",
      text: "RVYO replaces scattered tools with a connected workspace, so every designer, manager, and accountant works from the same truth.",
      cards: [
        ["users", "A shared pipeline for the whole studio.", "Capture leads from your ads and website, then keep calls, notes, BOQs, and proposals linked to each one."],
        ["layout-template", "Standard BOQs, every time.", "Use BOQ templates and a shared Costing Library so every estimate follows your studio's structure."],
        ["list-checks", "Tasks and stages everyone can see.", "Create project stages, assign tasks to the team, and track progress without asking around."],
        ["check-circle", "Approvals with a clear record.", "Request client approvals, link them to the project, and keep every response on file."],
        ["trending-up", "Finance and margins across every project.", "Send GST-ready invoices, record payments, track expenses, and see margins across the studio."],
      ],
    },
    workflow: {
      tag: "Your Studio Workflow",
      title: "One standard process from first enquiry to final payment.",
      steps: [
        {
          title: "Capture & Track Leads",
          slug: "lead-management",
          sub: "Give every enquiry an owner and a next step.",
          points: [
            "Capture leads from Google Ads, Meta Ads, and your website into one shared studio pipeline.",
            "Link projects, BOQs, tasks, call logs, and notes to each lead for complete context.",
            "Track lead status and pipeline stage so nobody on the team drops a follow-up.",
          ],
        },
        {
          title: "Standardise Your BOQs",
          slug: "boq-templates",
          sub: "Make every estimate start from your best structure.",
          points: [
            "Create BOQ templates for each project type, so every estimate starts from a proven structure.",
            "Save items once in the Costing Library and reuse them in every BOQ, proposal, and invoice.",
            "Import estimates from Excel and track revisions as versions, so the team works from one truth.",
          ],
        },
        {
          title: "Align the Team on Projects",
          slug: "project-activities",
          sub: "Replace status chasing with shared visibility.",
          points: [
            "Create project stages and assign tasks to team members and the company, with clear ownership.",
            "Keep drawings, BOQs, and files in project folders, visible to your team and client.",
            "Review every update through the activity log instead of asking around for status.",
          ],
        },
        {
          title: "Win Proposals & Approvals",
          slug: "proposals",
          sub: "Get a clear yes, with a record to back it.",
          points: [
            "Generate proposals from the approved BOQ, with data fetched automatically and no retyping.",
            "Send approval requests linked to the project or lead for feedback or information.",
            "Keep every client decision and response on record, ready whenever a question comes up.",
          ],
        },
        {
          title: "Bill, Collect & Track Margins",
          slug: "invoicing",
          sub: "Know what you earn on every project.",
          points: [
            "Create GST-ready invoices from approved BOQs, with pricing, discounts, terms, and payment notes.",
            "Record multiple payments per invoice and collect directly through Razorpay when it is integrated.",
            "Track expenses, payments, and BOQ margins across every project to see studio profitability.",
          ],
        },
      ],
    },
    showcase: {
      title: "A single command centre for your whole studio.",
      text: "See priorities, active projects, team tasks, and finances together in one calm, clear dashboard.",
      cards: [
        ["users", "One Shared Workspace", "Every designer and manager works from the same leads, projects, and files."],
        ["layers", "Standardised Studio Processes", "Templates and a shared Costing Library keep every estimate consistent."],
        ["chart", "Studio-Wide Financial Clarity", "Track payments, expenses, and margins across all your projects in one place."],
      ],
    },
    tasks: {
      title: "Every job your studio handles daily, done in one place.",
      text: "Real tasks from your studio's routine, each handled by RVYO without switching tools.",
      items: [
        ["user-plus", "Capture", "Capture leads from your ads and website into one shared studio pipeline."],
        ["phone", "Log", "Log calls and notes against each lead so context survives team handovers."],
        ["layout-template", "Create", "Create BOQ templates per project type to standardise how your studio estimates."],
        ["library", "Build", "Build a Costing Library of items your team can reuse across every estimate."],
        ["upload", "Import", "Import existing estimates from Excel using our ready-to-fill template."],
        ["list-checks", "Assign", "Assign tasks to team members and track project stages to completion."],
        ["check-circle", "Request", "Request client approvals linked to the project and track every response."],
        ["file-text", "Generate", "Generate proposals directly from the approved BOQ, ready to share or download."],
        ["receipt", "Send", "Send GST-ready invoices and record payments against each one."],
        ["bar-chart", "Export", "Export PDF-ready reports across modules to review the business or brief finance."],
      ],
    },
    integrations: {
      title: "Connect the channels that bring in your leads and your payments.",
      text: "Link Google Ads, Meta Ads, your website, and Razorpay so enquiries and payments reach your team automatically.",
    },
    migration: {
      title: "Already on another CRM or software? We bring your studio's data over.",
      text: "We import your existing data and hand it over ready to use, so your team keeps its history and starts without a gap.",
    },
    related: {
      title: "The features that help studios run as one team.",
      text: RELATED_TEXT,
      cards: [
        ["BOQ Templates", "Create reusable BOQ structures by project type, with rooms, categories, and items, and apply them when you start a new estimate.", "Explore Templates"],
        ["Costing Library", "Save items with their details and rates once, then reuse them across BOQs, proposals, and invoices.", "Explore Costing"],
        ["Project Activities", "Create project stages, assign tasks to your team and company, and manage client approvals from within each project.", "Explore Activities"],
        ["Project Management", "Track project details, BOQs, costing, expenses, documents, payments, and activity logs from one project workspace.", "Explore Projects"],
        ["Margins Tracking", "See item-level and BOQ-level margins, along with payments and expenses, to understand what the studio earns.", "Explore Margins"],
        ["Reporting", "Choose dates from the report option at the top of any module and export a PDF-ready report in a few clicks.", "Explore Reporting"],
      ],
    },
    faq: {
      title: "Every question a studio owner asks before switching.",
      text: "Straight answers, so you can decide with confidence and get your team started today.",
      items: [
        ["Is RVYO suited to a design studio with a team?", "Yes. RVYO gives your whole team one workspace for leads, BOQs, projects, approvals, and finances, so everyone works from the same information instead of personal files."],
        ["How does RVYO help standardise how my studio works?", "You can create BOQ templates for each project type and keep a shared Costing Library, so every estimate starts from your studio's structure."],
        ["Can I assign tasks to my team and track them?", "Yes. You can create tasks for your team and company, link them to project stages, and track what is complete and what is pending."],
        ["Can clients approve designs and estimates through RVYO?", "Yes. You can request approvals linked to a project or lead, and keep client feedback and decisions on record."],
        ["We already use another CRM and Excel. Can you move our data?", "Yes. We import your existing data and hand it over ready to use. Share your current tools and we'll confirm what can be migrated, and you can also import from Excel."],
        ["Can I see how profitable each project is?", "Yes. RVYO tracks margins using BOQs, costing, payments, and expenses, so you can see what each project earns."],
        ["Does RVYO handle GST invoicing and online payments?", "Yes. You can link your GST number and send invoices with the standard 18% GST or the rate applicable to your services. If you integrate Razorpay, clients can pay directly."],
        ["How quickly can my studio get started?", "You can start free and begin with one project. Or book a demo, and our team will walk you through setup and your data import."],
      ],
    },
    cta: {
      title: "Give your studio one system that scales with you.",
      text: "Start free, or book a demo and see how RVYO fits your team, your process, and your data.",
    },
  },

  "architecture-firms": {
    slug: "architecture-firms",
    name: "Architecture Firms",
    hero: {
      tag: "For Architecture Firms",
      title: "Run every project stage, file, and approval from one system built for architecture firms.",
      text: "RVYO connects your leads, scope and BOQs, project stages, documents, client approvals, and invoices, so your firm delivers on time and gets paid with clarity.",
    },
    trusted: "Trusted by architecture firms, design studios, and project teams across India.",
    problem: {
      tag: "Where Firms Lose Time and Fees",
      title: "Great design gets slowed down by scattered project administration.",
      text: "When files, approvals, and billing live in different places, the cost shows up as delays, disputes, and unpaid work.",
      cards: [
        [
          "Approvals and instructions get buried in message threads.",
          "A client confirms a change on a call, sends a note by email, and replies on WhatsApp. Weeks later, nobody agrees on what was approved, and the team redoes the work. Every undocumented decision becomes a delay you absorb and a dispute you can't settle.",
        ],
        [
          "Project files and the latest version are impossible to find.",
          "Drawings, BOQs, and client documents sit across personal drives, email attachments, and chat groups. Team members and clients end up working from outdated files. The time spent searching and re-sending is invisible, but it adds up on every project.",
        ],
        [
          "Stage progress, billing, and cash flow drift apart.",
          "Work moves through stages, but invoices and payments are tracked separately in spreadsheets. Teams forget to bill, payments go unmatched, and follow-ups depend on someone's memory. By the time you notice a gap, cash flow is already strained and the project is further along.",
        ],
      ],
    },
    overview: {
      title: "One connected system that keeps the whole project on record.",
      text: "RVYO replaces scattered files, chats, and spreadsheets with a single workspace from the first enquiry to the final payment.",
      cards: [
        ["user-plus", "Every enquiry tracked from day one.", "Capture leads from your ads and website, then keep calls, notes, and requirements linked to each one."],
        ["table", "Scope and estimates, clearly structured.", "Build room-wise BOQs with categories, values, templates, and version tracking for every revision."],
        ["layers", "Project stages your team can follow.", "Create stages, assign tasks, and track progress through an activity log."],
        ["folder", "Documents and approvals in one trail.", "Keep project files in folders your client can view, and request approvals with every response recorded."],
        ["receipt", "Invoices and payments tied to the project.", "Send GST-ready invoices, record payments against each, and compare expenses to see project profitability."],
      ],
    },
    workflow: {
      tag: "Your Project Workflow",
      title: "From first enquiry to final payment, every stage in one place.",
      steps: [
        {
          title: "Capture & Qualify Enquiries",
          slug: "lead-management",
          sub: "Start every project with full context.",
          points: [
            "Capture enquiries from Google Ads, Meta Ads, and your website into one clear pipeline.",
            "Record calls, requirements, and notes against each lead before the project even begins.",
            "Track lead status and stage, so promising enquiries never wait for a reply.",
          ],
        },
        {
          title: "Define Scope & Estimate",
          slug: "boq-creation",
          sub: "Turn scope into a clear, structured estimate.",
          points: [
            "Build a BOQ that breaks the scope into rooms, categories, and sub-categories clearly.",
            "Reuse BOQ templates and Costing Library items so similar projects follow a consistent structure.",
            "Track every revision as a version, so changes in scope stay visible and accountable.",
          ],
        },
        {
          title: "Structure Project Stages",
          slug: "project-activities",
          sub: "Give every project a clear path to handover.",
          points: [
            "Create project stages that mirror how your firm delivers work, from start to handover.",
            "Assign tasks to team members and the company, and track what is complete or pending.",
            "Follow every update in the activity log instead of reconstructing history from messages.",
          ],
        },
        {
          title: "Share Documents & Get Approvals",
          slug: "documents",
          sub: "Keep the client informed and decisions on record.",
          points: [
            "Store drawings, BOQs, and project files in organised folders linked to the right project.",
            "Let clients view the documents uploaded to their project without chasing email attachments.",
            "Request approvals on decisions and information, and keep every client response on record.",
          ],
        },
        {
          title: "Invoice, Collect & Review",
          slug: "invoicing",
          sub: "Bill accurately and know where cash stands.",
          points: [
            "Create GST-ready invoices from the approved BOQ with terms, discounts, and payment notes.",
            "Record multiple payments against one invoice, and collect via Razorpay when it is integrated.",
            "Compare expenses and payments received to see the real profitability of each project.",
          ],
        },
      ],
    },
    showcase: {
      title: "One clear view of every project your firm is running.",
      text: "See stages, tasks, approvals, documents, and finances together in one calm, organised workspace.",
      cards: [
        ["layers", "Stage-Wise Project Tracking", "Follow every project through its stages with tasks, owners, and progress in view."],
        ["folder", "Documents Always Findable", "Keep drawings and files in project folders that your team and client can access."],
        ["check-circle", "Approvals on Record", "Request client decisions and keep every response linked to the project."],
      ],
    },
    tasks: {
      title: "Every job your firm handles daily, done in one place.",
      text: "Real tasks from a firm's routine, each handled by RVYO without switching tools.",
      items: [
        ["user-plus", "Capture", "Capture enquiries from your ads and website into a single pipeline."],
        ["phone", "Log", "Log calls, requirements, and notes against each lead for full context."],
        ["table", "Build", "Build room-wise BOQs that define scope clearly before work begins."],
        ["upload", "Import", "Import existing estimates from Excel using our ready-to-fill template."],
        ["git-branch", "Track", "Track BOQ revisions as versions so scope changes stay visible."],
        ["list-checks", "Assign", "Assign tasks to your team and track project stages to completion."],
        ["folder", "Organise", "Organise drawings and documents in project folders your client can view."],
        ["check-circle", "Request", "Request client approvals and keep every response in one record."],
        ["receipt", "Send", "Send GST-ready invoices and record payments against each one."],
        ["bar-chart", "Export", "Export PDF-ready reports across modules to review projects or brief finance."],
      ],
    },
    integrations: {
      title: "Connect the channels that bring in your clients and your payments.",
      text: "Link Google Ads, Meta Ads, your website, and Razorpay so enquiries and payments reach your firm automatically.",
    },
    migration: {
      title: "Already on another CRM or software? We bring your firm's data over.",
      text: "We import your existing data and hand it over ready to use, so you keep your project history and start without a gap.",
    },
    related: {
      title: "The features that keep architecture projects on track.",
      text: RELATED_TEXT,
      cards: [
        ["Project Activities", "Create project stages, assign tasks to your team and company, and manage client approvals from inside each project.", "Explore Activities"],
        ["Documents", "Create folders, upload project files, and let clients view the documents uploaded to their project.", "Explore Documents"],
        ["Client Approvals", "Create approval requests, link them to a project or lead, and track client feedback and decisions in one place.", "Explore Approvals"],
        ["BOQ Creation", "Build room-wise BOQs with categories, calculated values, and version tracking, and convert them into proposals.", "Explore BOQs"],
        ["Invoicing", "Create GST-ready invoices from approved BOQs and record multiple payments against each invoice.", "Explore Invoicing"],
        ["Project Management", "Track project details, BOQs, costing, expenses, documents, payments, and activity logs from one project workspace.", "Explore Projects"],
      ],
    },
    faq: {
      title: "Every question an architecture firm asks before switching.",
      text: "Straight answers, so you can decide with confidence and get your firm started today.",
      items: [
        ["Is RVYO suitable for architecture firms?", "Yes. RVYO gives you one workspace for leads, BOQs, project stages, documents, client approvals, invoices, and payments, so your firm can manage projects from enquiry to final payment."],
        ["Can I manage a project in stages?", "Yes. You can create project stages, assign tasks to your team and company, and track what is complete and what is pending."],
        ["Can my clients view project documents?", "Yes. You can upload files to project folders, and your client can view the documents uploaded to their project."],
        ["How do I keep client approvals on record?", "You can create approval requests linked to a project or lead, and track the client's feedback and decisions in one place."],
        ["Can I track changes to scope and estimates?", "Yes. You can build room-wise BOQs and track every revision as a version, so changes stay visible."],
        ["We use another CRM and spreadsheets today. Can you move our data?", "Yes. We import your existing data and hand it over ready to use. Share your current tools and we'll confirm what can be migrated. You can also import from Excel."],
        ["Does RVYO handle GST invoicing and payment tracking?", "Yes. You can link your GST number and send invoices with the standard 18% GST or the rate applicable to your services. You can also record multiple payments against each invoice and collect through Razorpay if it is integrated."],
        ["How quickly can my firm get started?", "You can start free and begin with one project. Or book a demo, and our team will walk you through setup and your data import."],
      ],
    },
    cta: {
      title: "Give your firm one system for every stage of every project.",
      text: "Start free, or book a demo and see how RVYO fits your firm, your process, and your data.",
    },
  },

  "turnkey-contractors": {
    slug: "turnkey-contractors",
    name: "Turnkey Contractors",
    hero: {
      tag: "For Turnkey Contractors",
      title: "Quote, execute, and get paid on every turnkey project, with your margins in view.",
      text: "RVYO connects your BOQs, vendor expenses, project stages, invoices, and payments, so you control costs and know what each project really earns.",
    },
    trusted: "Trusted by turnkey contractors, design-build firms, and project teams across India.",
    problem: {
      tag: "Where Contractors Lose Margin",
      title: "On a turnkey project, small leaks become big losses.",
      text: "You carry the scope, the vendors, and the cash flow, so every gap in your system lands on your margin.",
      cards: [
        [
          "Costs drift while you're busy on site.",
          "Vendor bills, site purchases, and fixed costs pile up in notebooks, chats, and separate sheets. Nobody links them to the quoted BOQ, so overruns surface only when the project is nearly done. By then, the margin you priced is already gone.",
        ],
        [
          "The quote and the execution stop matching.",
          "The estimate lives in Excel, the proposal is retyped in another file, and changes get agreed on calls. When scope shifts, nobody can say what was quoted, revised, or approved. Rework, disputes, and unbilled extra work follow.",
        ],
        [
          "Money in and money out never reconcile.",
          "Client payments arrive in instalments, invoices are created separately, and payments are matched by memory. Follow-ups slip and cash flow gets tight while you still owe vendors. Without a clear view, you can't tell how much you've earned against what you've spent.",
        ],
      ],
    },
    overview: {
      title: "One system from the quote to the final payment, with margins always visible.",
      text: "RVYO replaces scattered sheets, chats, and notebooks with a connected workspace for pricing, execution, and collections.",
      cards: [
        ["percent", "Quotes priced with margins in view.", "Build room-wise BOQs using your Costing Library, comparing sourcing cost with selling price."],
        ["file-text", "Proposals without retyping.", "Turn the approved BOQ into a client-ready proposal with data fetched automatically."],
        ["wallet", "Every expense linked to its job.", "Record vendor, fixed, and project expenses and link them to the right project and BOQ."],
        ["list-checks", "Stages and tasks on schedule.", "Create project stages, assign tasks, and keep drawings and documents in one project workspace."],
        ["trending-up", "Invoices, payments, and net profit.", "Send GST-ready invoices, record every payment, and tally expenses against money received."],
      ],
    },
    workflow: {
      tag: "Your Project Workflow",
      title: "From first enquiry to net profit, in five connected steps.",
      steps: [
        {
          title: "Capture & Qualify Leads",
          slug: "lead-management",
          sub: "Reply to every enquiry before a competitor does.",
          points: [
            "Capture leads from Google Ads, Meta Ads, and your website into one organised pipeline.",
            "Link BOQs, proposals, tasks, call logs, and notes to every lead for full context.",
            "Track lead status and pipeline stage so quotes go out while interest is high.",
          ],
        },
        {
          title: "Price the Job Accurately",
          slug: "boq-creation",
          sub: "Quote with confidence, knowing your margin.",
          points: [
            "Build room-wise BOQs with categories and sub-categories that cover the full scope of work.",
            "Store your sourcing cost and selling price in the Costing Library, so margins are visible upfront.",
            "Import existing estimates from Excel and track every revision as a version when pricing changes.",
          ],
        },
        {
          title: "Win the Contract",
          slug: "proposals",
          sub: "Turn the approved BOQ into a clear proposal.",
          points: [
            "Generate a proposal from the approved BOQ with all data fetched automatically.",
            "Share your proposal with the client as a clear downloadable document they can review easily.",
            "Request approvals for changes and extra work, and keep every response on record.",
          ],
        },
        {
          title: "Execute & Control Costs",
          slug: "expense-management",
          sub: "Keep the site moving and the costs in check.",
          points: [
            "Create project stages and assign tasks to your team so site work stays on schedule.",
            "Add vendor, fixed, and project expenses, and link each to its project and BOQ.",
            "Keep drawings, BOQs, and site documents in project folders everyone can access.",
          ],
        },
        {
          title: "Invoice, Collect & Measure Profit",
          slug: "invoicing",
          sub: "Get paid, and know what you really earned.",
          points: [
            "Create GST-ready invoices from the approved BOQ with discounts, terms, and payment notes.",
            "Record every instalment as a payment against the invoice, and collect through Razorpay when integrated.",
            "Tally expenses against payments received to see the net profit of every project.",
          ],
        },
      ],
    },
    showcase: {
      title: "See what every project earns, while it's still running.",
      text: "Track BOQs, expenses, payments, and margins together, so cost problems surface early instead of at closing.",
      cards: [
        ["percent", "Margins Before You Quote", "Compare sourcing cost and selling price in the Costing Library, then see the BOQ margin."],
        ["receipt", "Expenses Linked to Projects", "Tie vendor, fixed, and project expenses to the right project and BOQ."],
        ["trending-up", "Net Profit Visibility", "Tally expenses against payments received to see what each project truly earns."],
      ],
    },
    tasks: {
      title: "Every job your contracting business handles, done in one place.",
      text: "Real tasks from a contractor's week, each handled by RVYO without switching tools.",
      items: [
        ["user-plus", "Capture", "Capture leads from your ads and website into a single pipeline."],
        ["library", "Build", "Build a Costing Library of items with your sourcing cost and selling price."],
        ["table", "Create", "Create room-wise BOQs and see the overall margin percentage of each."],
        ["upload", "Import", "Import existing estimates from Excel using our ready-to-fill template."],
        ["file-text", "Generate", "Generate proposals directly from the approved BOQ, ready to share or download."],
        ["check-circle", "Request", "Request client approvals for changes and keep every response on record."],
        ["list-checks", "Assign", "Assign tasks to your team and track project stages to completion."],
        ["wallet", "Record", "Record vendor, fixed, and project expenses against the right project and BOQ."],
        ["receipt", "Send", "Send GST-ready invoices and record instalment payments against each one."],
        ["bar-chart", "Export", "Export PDF-ready reports, or payment reports in Excel, to review the business."],
      ],
    },
    integrations: {
      title: "Connect the channels that bring in your leads and your payments.",
      text: "Link Google Ads, Meta Ads, your website, and Razorpay so enquiries and client payments reach you automatically.",
    },
    migration: {
      title: "Already on another CRM or software? We bring your data over.",
      text: "We import your existing data and hand it over ready to use, so ongoing projects and leads keep moving.",
    },
    related: {
      title: "The features that protect a contractor's margin.",
      text: RELATED_TEXT,
      cards: [
        ["Costing Library", "Save items with their details and rates once, then reuse them across BOQs, proposals, and invoices from any project.", "Explore Costing"],
        ["BOQ Creation", "Build room-wise BOQs with categories, calculated values, and version tracking, then convert them into proposals.", "Explore BOQs"],
        ["Expense Management", "Add vendor, fixed, and project expenses, link them to projects and BOQs, and get expense and revenue reports.", "Explore Expenses"],
        ["Margins Tracking", "Track item-level and BOQ-level margins along with payments and expenses to understand earnings and expenditure.", "Explore Margins"],
        ["Payments Tracking", "Create payments, link them to projects, BOQs, and invoices, and export an Excel report to tally what you've received.", "Explore Payments"],
        ["Invoicing", "Create GST-ready invoices from approved BOQs and record multiple payments against each invoice.", "Explore Invoicing"],
      ],
    },
    faq: {
      title: "Every question a turnkey contractor asks before switching.",
      text: "Straight answers, so you can decide with confidence and get started today.",
      items: [
        ["Is RVYO built for turnkey contractors?", "Yes. RVYO covers leads, BOQs, proposals, project stages, expenses, invoices, payments, and margins in one workspace, so you can run a project from quote to final payment."],
        ["Can I track vendor and site expenses against a project?", "Yes. You can add vendor, fixed, and project expenses and link each to the relevant project and BOQ."],
        ["Can I see my margin before I send a quote?", "Yes. In the Costing Library you can record the cost of items you source and the selling price you keep, and RVYO tracks the overall margin percentage of the BOQ."],
        ["Can I see what each project is actually earning?", "Yes. You can tally your expenses against the payments received on a project to understand its net profit, and get expense and revenue reports."],
        ["Can I bill clients in instalments?", "Yes. You can create an invoice from the approved BOQ and record multiple payments against it as the client pays."],
        ["Does RVYO support GST invoices and online payments?", "Yes. You can link your GST number and send invoices with the standard 18% GST or the rate applicable to your services. If Razorpay is integrated, clients can pay directly."],
        ["We run on Excel and another CRM. Can you move our data?", "Yes. We import your existing data and hand it over ready to use. Share your current tools and we'll confirm what can be migrated. You can also import estimates from Excel yourself."],
        ["How quickly can my team get started?", "You can start free and begin with one project. Or book a demo, and our team will walk you through setup and your data import."],
      ],
    },
    cta: {
      title: "Take control of your costs, collections, and margins.",
      text: "Start free, or book a demo and see how RVYO fits your projects, your vendors, and your data.",
    },
  },

  "design-build-firms": {
    slug: "design-build-firms",
    name: "Design-Build Firms",
    hero: {
      tag: "For Design-Build Firms",
      title: "One system for design and build, so nothing is lost between the drawing and the site.",
      text: "RVYO connects your leads, BOQs, approvals, project stages, expenses, and invoices, so design decisions flow straight into execution and your margins stay visible.",
    },
    trusted: "Trusted by design-build firms, turnkey contractors, and project teams across India.",
    problem: {
      tag: "Where Design-Build Firms Lose Value",
      title: "You promise one team. Your systems still run as two.",
      text: "The advantage of design-build is continuity, and disconnected tools quietly take it away.",
      cards: [
        [
          "Design intent gets lost at the handover.",
          "The design team works in one set of files, and the execution team rebuilds the scope in another. Details get retyped, assumptions change, and what the client approved is not what the site receives. The result is rework, disputes, and a client who feels the \"single team\" promise has broken.",
        ],
        [
          "Design changes and costs move separately.",
          "A client changes a finish, the drawing is updated, but the estimate and budget are not. Costs creep in through revisions that nobody tracked, and extra work goes unbilled or gets argued over later. Without a record, every change becomes a negotiation.",
        ],
        [
          "Profit is hidden across two phases.",
          "Design fees, material costs, vendor bills, and client payments sit in different sheets for each phase. You can't see the full profitability of a project until it closes. By then, the same pricing mistakes are already repeating on the next one.",
        ],
      ],
    },
    overview: {
      title: "One connected workspace from the first brief to the final payment.",
      text: "RVYO replaces separate design and execution tools with a single system, so approved decisions carry forward without being rebuilt.",
      cards: [
        ["link", "Design and cost in one flow.", "Turn approved design decisions into room-wise BOQs, with revisions tracked as versions."],
        ["check-circle", "Approvals that stay on record.", "Request client approvals on choices and changes, and keep every response linked to the project."],
        ["layers", "A seamless handover to execution.", "Create stages and tasks that carry the job from design through site completion."],
        ["folder", "Files everyone can trust.", "Keep drawings, BOQs, and documents in project folders your team and client can access."],
        ["trending-up", "Whole-project profitability.", "Send GST-ready invoices, record payments, link expenses, and track margins across the entire project."],
      ],
    },
    workflow: {
      tag: "Your Design-Build Workflow",
      title: "From brief to final payment, one continuous flow.",
      steps: [
        {
          title: "Capture & Brief Leads",
          slug: "lead-management",
          sub: "Start every project with the full story.",
          points: [
            "Capture leads from Google Ads, Meta Ads, and your website into one shared pipeline.",
            "Link moodboards, BOQs, proposals, call logs, and notes to every lead from day one.",
            "Track lead status and pipeline stage so design and build teams see the same picture.",
          ],
        },
        {
          title: "Turn Design into a BOQ",
          slug: "boq-creation",
          sub: "Translate design decisions into clear costs.",
          points: [
            "Build room-wise BOQs that translate approved design decisions into categories, items, and values.",
            "Reuse BOQ templates and Costing Library items to price design and execution consistently.",
            "Track every revision as a version, so design changes and cost changes stay together.",
          ],
        },
        {
          title: "Secure Client Sign-Off",
          slug: "proposals",
          sub: "Get a clear yes before work moves ahead.",
          points: [
            "Generate proposals from the approved BOQ so the quote always matches the design.",
            "Request client approvals on design choices, changes, and information before work moves ahead.",
            "Keep every client response on record, linked to the project and the lead.",
          ],
        },
        {
          title: "Hand Over to Execution",
          slug: "project-activities",
          sub: "Carry the design intent onto the site.",
          points: [
            "Create project stages that carry the job from design through to site completion.",
            "Assign tasks to designers, site teams, and the company, and track them to closure.",
            "Share drawings and files in project folders, so design and build teams use current documents.",
          ],
        },
        {
          title: "Bill, Collect & Measure",
          slug: "invoicing",
          sub: "See the true profit of the whole project.",
          points: [
            "Create GST-ready invoices from the approved BOQ with discounts, terms, and payment notes.",
            "Record multiple payments against each invoice, and collect through Razorpay when it is integrated.",
            "Compare expenses with payments received to see profit across the whole design-build project.",
          ],
        },
      ],
    },
    showcase: {
      title: "Design, build, and finance, in one project workspace.",
      text: "See BOQs, stages, documents, expenses, payments, and activity for each project together, with no tool-hopping.",
      cards: [
        ["link", "Design-to-Build Continuity", "Approved BOQs feed proposals and invoices, so scope is never rebuilt between phases."],
        ["git-branch", "Revisions Tracked Together", "Keep BOQ versions and client approvals on record when designs change."],
        ["trending-up", "Full-Project Margins", "Track BOQ margins, expenses, and payments to see profitability across both phases."],
      ],
    },
    tasks: {
      title: "Every job a design-build firm handles, done in one place.",
      text: "Real tasks from design through delivery, each handled by RVYO without switching tools.",
      items: [
        ["user-plus", "Capture", "Capture leads from your ads and website into a single pipeline."],
        ["image", "Link", "Link moodboards, notes, and call logs to each lead for full design context."],
        ["table", "Build", "Build room-wise BOQs from approved design decisions with categories and values."],
        ["upload", "Import", "Import existing estimates from Excel using our ready-to-fill template."],
        ["file-text", "Generate", "Generate proposals directly from the approved BOQ, ready to share or download."],
        ["check-circle", "Request", "Request client approvals on design choices and changes, with responses on record."],
        ["list-checks", "Assign", "Assign tasks across design and site teams and track project stages to completion."],
        ["wallet", "Record", "Record vendor, fixed, and project expenses against the right project and BOQ."],
        ["receipt", "Send", "Send GST-ready invoices and record payments against each one."],
        ["bar-chart", "Export", "Export PDF-ready reports to review projects, margins, and finances."],
      ],
    },
    integrations: {
      title: "Connect the channels that bring in your clients and your payments.",
      text: "Link Google Ads, Meta Ads, your website, and Razorpay so enquiries and payments reach your firm automatically.",
    },
    migration: {
      title: "Already on another CRM or software? We bring your data over.",
      text: "We import your existing data and hand it over ready to use, so running projects and live leads carry on without a pause.",
    },
    related: {
      title: "The features that connect design to delivery.",
      text: RELATED_TEXT,
      cards: [
        ["BOQ Creation", "Build room-wise BOQs with categories, calculated values, and version tracking, then convert them into proposals.", "Explore BOQs"],
        ["Client Approvals", "Create approval requests linked to a project or lead, and track client feedback and decisions in one place.", "Explore Approvals"],
        ["Project Activities", "Create project stages, assign tasks to your team and company, and manage client approvals inside each project.", "Explore Activities"],
        ["Documents", "Create folders, upload project files, and let clients view the documents uploaded to their project.", "Explore Documents"],
        ["Expense Management", "Add vendor, fixed, and project expenses, link them to projects and BOQs, and get expense and revenue reports.", "Explore Expenses"],
        ["Margins Tracking", "Track item-level and BOQ-level margins, along with payments and expenses, to understand earnings and expenditure.", "Explore Margins"],
      ],
    },
    faq: {
      title: "Every question a design-build firm asks before switching.",
      text: "Straight answers, so you can decide with confidence and get your firm started today.",
      items: [
        ["Is RVYO suitable for design-build firms?", "Yes. RVYO connects leads, BOQs, proposals, approvals, project stages, expenses, invoices, and payments in one workspace, so design and execution work from the same information."],
        ["How does RVYO prevent design intent from being lost at handover?", "Your approved BOQ feeds proposals and invoices, and project stages, tasks, and documents live in the same project workspace, so the execution team works from what the client approved."],
        ["Can I track design changes and their cost impact?", "Yes. You can track every BOQ revision as a version, and request client approvals for changes so decisions stay on record."],
        ["Can my design and site teams share tasks and files?", "Yes. You can assign tasks to your team and company, track project stages, and keep drawings and files in project folders."],
        ["Can I see the profitability of a full project?", "Yes. You can track BOQ margins and tally expenses against payments received to understand the net profit of each project."],
        ["Does RVYO support GST invoicing and online payments?", "Yes. You can link your GST number and send invoices with the standard 18% GST or the rate applicable to your services. If Razorpay is integrated, clients can pay directly."],
        ["We run on spreadsheets and another CRM. Can you move our data?", "Yes. We import your existing data and hand it over ready to use. Share your current tools and we'll confirm what can be migrated. You can also import estimates from Excel yourself."],
        ["How quickly can my firm get started?", "You can start free and begin with one project. Or book a demo, and our team will walk you through setup and your data import."],
      ],
    },
    cta: {
      title: "Deliver design and build as one seamless experience.",
      text: "Start free, or book a demo and see how RVYO fits your firm, your process, and your data.",
    },
  },

  "modular-furniture-companies": {
    slug: "modular-furniture-companies",
    name: "Modular Furniture Companies",
    hero: {
      tag: "For Modular Furniture Companies",
      title: "Quote faster, price consistently, and see the margin on every modular order.",
      text: "RVYO turns your items, rates, and BOQ templates into reusable building blocks, so every quote, proposal, and invoice starts from one reliable source.",
    },
    trusted: "Trusted by modular furniture companies, contractors, and design teams across India.",
    problem: {
      tag: "Where Modular Businesses Lose Margin",
      title: "Repeatable products deserve a repeatable system.",
      text: "When every quote is built by hand, speed, consistency, and margin all suffer.",
      cards: [
        [
          "Every quote is rebuilt from an Excel price list.",
          "Your team copies items, rates, and specifications from a spreadsheet into a fresh quote for each customer. Different people use different versions of the price list, and small mistakes slip in. Slow, inconsistent quotes cost you customers who wanted an answer today.",
        ],
        [
          "Item-level margins are invisible until it's too late.",
          "You know what you source an item for and roughly what you charge, but nobody sees the margin across an entire order. Discounts get given without knowing the impact. Items that quietly lose money keep getting sold, because nothing flags them.",
        ],
        [
          "Quote, order, and payment live in separate places.",
          "The quote is in one file, the order changes are on calls, and advances and instalments are tracked in another sheet. When a customer revises a wardrobe or kitchen layout, nobody is sure which version was confirmed. Collections slip because follow-ups depend on memory.",
        ],
      ],
    },
    overview: {
      title: "One item library powering every quote, order, and invoice.",
      text: "RVYO replaces scattered price lists and sheets with a connected workspace, so your pricing is entered once and reused everywhere.",
      cards: [
        ["library", "A Costing Library built for repeat items.", "Save items once with details, rates, and units, then reuse them across BOQs, proposals, and invoices."],
        ["layout-template", "BOQ templates for every product type.", "Create templates for kitchens, wardrobes, or full homes, and start each quote from a proven structure."],
        ["percent", "Margins visible as you quote.", "Compare sourcing cost with selling price and track the overall BOQ margin percentage."],
        ["git-branch", "Proposals that match the order.", "Turn the approved BOQ into a proposal and track every revision as a version."],
        ["receipt", "Invoices, payments, and profit in one flow.", "Send GST-ready invoices, record advances and instalments, and tally expenses against payments received."],
      ],
    },
    workflow: {
      tag: "Your Order-to-Cash Workflow",
      title: "From enquiry to net profit, built on one item library.",
      steps: [
        {
          title: "Capture & Qualify Enquiries",
          slug: "lead-management",
          sub: "Never let a customer enquiry go cold.",
          points: [
            "Capture enquiries from Google Ads, Meta Ads, and your website into one clear pipeline.",
            "Record calls, requirements, and notes against each lead so quotes reflect what customers asked for.",
            "Track lead status and pipeline stage so every enquiry gets a timely, consistent follow-up.",
          ],
        },
        {
          title: "Build Your Item Library",
          slug: "costing-library",
          sub: "Price every item once, and reuse it everywhere.",
          points: [
            "Create items once with their details, rates, and units in your Costing Library.",
            "Categorise items so your team finds the right product or service in seconds.",
            "Import your existing estimates from Excel using our ready-to-fill template instead of retyping.",
          ],
        },
        {
          title: "Quote Faster with Templates",
          slug: "boq-templates",
          sub: "Start every quote from a proven structure.",
          points: [
            "Create BOQ templates for each project type, such as kitchens, wardrobes, or full homes.",
            "Add items from the library into room-wise BOQs without retyping rates or specifications.",
            "Watch the overall BOQ margin percentage as you build, before the quote reaches the customer.",
          ],
        },
        {
          title: "Confirm the Order",
          slug: "proposals",
          sub: "Make sure the quote and the order always match.",
          points: [
            "Generate proposals from the approved BOQ so the quote and the order always match.",
            "Request customer approvals on selections and changes, and keep every response on record.",
            "Track BOQ revisions as versions so changes in finish or quantity stay visible.",
          ],
        },
        {
          title: "Invoice, Collect & Track Margin",
          slug: "invoicing",
          sub: "Get paid on time and know what you earned.",
          points: [
            "Create GST-ready invoices from the approved BOQ with discounts, terms, and payment notes.",
            "Record advances and instalments as payments against the invoice, and collect through Razorpay when integrated.",
            "Tally expenses against payments received to see the net profit on every order.",
          ],
        },
      ],
    },
    showcase: {
      title: "Your products, prices, and margins, all in one place.",
      text: "See how items, templates, BOQs, and finances connect, so a price set once is used correctly everywhere.",
      cards: [
        ["library", "One Source of Pricing", "Update an item in your library and reuse it across BOQs, proposals, and invoices."],
        ["layout-template", "Templates for Every Product", "Start each quote from a reusable BOQ structure instead of a blank sheet."],
        ["percent", "Margin Before You Quote", "Compare sourcing cost and selling price, and track the BOQ's overall margin percentage."],
      ],
    },
    tasks: {
      title: "Every job a modular furniture business handles, done in one place.",
      text: "Real tasks from quote to collection, each handled by RVYO without switching tools.",
      items: [
        ["user-plus", "Capture", "Capture enquiries from your ads and website into a single pipeline."],
        ["library", "Build", "Build a Costing Library of items with details, rates, and units."],
        ["tags", "Categorise", "Categorise items so your team can find the right product quickly."],
        ["layout-template", "Create", "Create BOQ templates for each product type to standardise your quotes."],
        ["upload", "Import", "Import existing estimates from Excel using our ready-to-fill template."],
        ["percent", "Compare", "Compare sourcing cost with selling price to see margin before you quote."],
        ["file-text", "Generate", "Generate proposals directly from the approved BOQ, ready to share or download."],
        ["check-circle", "Request", "Request customer approvals on selections and changes, with responses on record."],
        ["receipt", "Send", "Send GST-ready invoices and record advances and instalments against each one."],
        ["bar-chart", "Export", "Export PDF-ready reports and Excel payment reports to review your business."],
      ],
    },
    integrations: {
      title: "Connect the channels that bring in your customers and your payments.",
      text: "Link Google Ads, Meta Ads, your website, and Razorpay so enquiries and payments reach your team automatically.",
    },
    migration: {
      title: "Already on another CRM or software? We bring your data over.",
      text: "We import your existing data and hand it over ready to use, so you keep your history and skip the retyping.",
    },
    related: {
      title: "The features that make repeat quoting fast and profitable.",
      text: RELATED_TEXT,
      cards: [
        ["Costing Library", "Save items with their details and rates once, then reuse them across BOQs, proposals, and invoices from any project.", "Explore Costing"],
        ["BOQ Templates", "Create reusable BOQ structures by project type, with rooms, categories, and items, and apply them to new estimates.", "Explore Templates"],
        ["Excel Import", "Download our template, fill in your data, and upload it back to bring existing estimates into RVYO.", "Explore Import"],
        ["Margins Tracking", "Track item-level and BOQ-level margins, along with payments and expenses, to understand earnings and expenditure.", "Explore Margins"],
        ["Proposals", "Create, sign, share, and download client-ready proposals that pull data directly from your selected BOQ.", "Explore Proposals"],
        ["Invoicing", "Create GST-ready invoices from approved BOQs and record multiple payments against each invoice.", "Explore Invoicing"],
      ],
    },
    faq: {
      title: "Every question a modular furniture business asks before switching.",
      text: "Straight answers, so you can decide with confidence and get started today.",
      items: [
        ["Is RVYO suitable for modular furniture companies?", "Yes. Items, BOQ templates, proposals, invoices, payments, and margins all work from one reusable library, which suits businesses that sell repeatable products."],
        ["Can I save my products and rates once and reuse them?", "Yes. You can create items in the Costing Library with details, rates, and units, then reuse them across BOQs, proposals, and invoices."],
        ["Can I create templates for kitchens, wardrobes, or full homes?", "Yes. You can create BOQ templates for each project type and apply them when you start a new quote."],
        ["Can I see my margin before sending a quote?", "Yes. You can record the cost of items you source and the selling price you keep, and RVYO tracks the overall margin percentage of the BOQ."],
        ["We keep our price lists in Excel. Do we have to retype everything?", "No. You can bring your existing estimates in using our Excel import template. For larger moves, we import your existing data and hand it over ready to use."],
        ["Can I track advances and instalments from customers?", "Yes. You can create an invoice from the approved BOQ and record multiple payments against it as the customer pays."],
        ["Does RVYO support GST invoicing and online payments?", "Yes. You can link your GST number and send invoices with the standard 18% GST or the rate applicable to your products and services. If Razorpay is integrated, customers can pay directly."],
        ["How quickly can my team get started?", "You can start free and begin with a few items and one template. Or book a demo, and our team will walk you through setup and your data import."],
      ],
    },
    cta: {
      title: "Price once. Quote fast. Protect every margin.",
      text: "Start free, or book a demo and see how RVYO fits your products, your pricing, and your data.",
    },
  },

  "interior-contractors": {
    slug: "interior-contractors",
    name: "Interior Contractors",
    hero: {
      tag: "For Interior Contractors",
      title: "Quote faster, control site costs, and get paid on time.",
      text: "RVYO helps interior contractors turn scope into accurate BOQs and proposals, track expenses against every job, and collect payments with clear, GST-ready invoices.",
    },
    trusted: "Trusted by interior contractors, turnkey firms, and project teams across India.",
    problem: {
      tag: "Where Contractors Lose Money",
      title: "Your work is on the site. Your profit leaks in the paperwork.",
      text: "Slow quotes, unrecorded changes, and chasing payments cost contractors more than most of them realise.",
      cards: [
        [
          "Slow, hand-built quotes lose you the job.",
          "Every enquiry means measuring up, building a fresh Excel sheet, and rewriting rates from memory. By the time your quote goes out, the client has already heard back from someone faster. Each manual quote also leaves room for missed items and wrong totals that you pay for later.",
        ],
        [
          "Extra work gets done, but never agreed or billed.",
          "The client asks for \"one small change\" on site, you say yes, and nothing is written down. At billing time, the change is disputed, discounted, or forgotten. Verbal agreements on a project turn into unbilled work and strained relationships.",
        ],
        [
          "Costs, payments, and follow-ups live in your head.",
          "Vendor bills sit in a notebook, client payments arrive in parts, and balances are tracked by memory. You don't know exactly what is pending until you sit down and add it up. Payments get delayed because chasing them is awkward, and the cash gap lands on you.",
        ],
      ],
    },
    overview: {
      title: "From site visit to final payment, one system that keeps you in control.",
      text: "RVYO replaces notebooks, Excel sheets, and chat threads with a workspace that records what you quoted, did, spent, and received.",
      cards: [
        ["zap", "Quotes out in minutes, not days.", "Build room-wise BOQs from your Costing Library and templates, instead of starting from a blank sheet."],
        ["file-text", "Proposals without retyping.", "Turn the approved BOQ into a client-ready proposal that you can share or download."],
        ["check-circle", "Changes agreed, not assumed.", "Request client approvals for changes and extra work, and keep every response on record."],
        ["wallet", "Site jobs and costs under control.", "Assign tasks by project stage and record vendor, fixed, and project expenses against each job."],
        ["receipt", "Invoices that get paid.", "Send GST-ready invoices, record every payment received, and let clients pay through Razorpay."],
      ],
    },
    workflow: {
      tag: "Your Contracting Workflow",
      title: "From enquiry to final payment, in five clear steps.",
      steps: [
        {
          title: "Capture & Respond to Enquiries",
          slug: "lead-management",
          sub: "Respond before the competition does.",
          points: [
            "Capture enquiries from Google Ads, Meta Ads, and your website into one organised pipeline.",
            "Log site visits, calls, and requirements as notes against each lead for accurate quoting.",
            "Track lead stage and follow-ups so no quote request sits unanswered for days.",
          ],
        },
        {
          title: "Quote Scope Accurately",
          slug: "boq-creation",
          sub: "Price every item of work with confidence.",
          points: [
            "Build room-wise BOQs with categories and sub-categories covering every item of work.",
            "Reuse Costing Library items and BOQ templates so quotes go out in minutes, not days.",
            "Import estimates from Excel and track revisions as versions when the scope changes.",
          ],
        },
        {
          title: "Confirm Scope & Changes",
          slug: "proposals",
          sub: "Get it agreed before you start the work.",
          points: [
            "Generate proposals from the approved BOQ, with items and values fetched automatically.",
            "Request client approvals before extra work begins, so changes are agreed, not assumed.",
            "Keep every approval and response on record, linked to the project and client.",
          ],
        },
        {
          title: "Run Site Work & Costs",
          slug: "expense-management",
          sub: "Keep the job on schedule and the costs in check.",
          points: [
            "Create project stages and assign tasks to your team so every site job has an owner.",
            "Record vendor, fixed, and project expenses against the right project and BOQ.",
            "Store drawings, BOQs, and site documents in project folders for the team and client.",
          ],
        },
        {
          title: "Invoice & Get Paid",
          slug: "invoicing",
          sub: "Bill clearly and know what's been received.",
          points: [
            "Create GST-ready invoices from the approved BOQ with discounts, terms, and payment notes.",
            "Record every payment received against the invoice, with multiple payment records per invoice.",
            "Send invoices directly to clients, who can pay through Razorpay when it is integrated.",
          ],
        },
      ],
    },
    showcase: {
      title: "Know where every project stands, and every rupee.",
      text: "See quotes, tasks, expenses, and payments for each job together, so nothing depends on memory.",
      cards: [
        ["zap", "Fast, Accurate Quotes", "Reuse templates and library items so BOQs and proposals are ready in minutes."],
        ["wallet", "Expenses Under Control", "Link vendor, fixed, and project expenses to the right job and BOQ."],
        ["receipt", "Payments Always Tracked", "Record every payment against its invoice and see what is still pending."],
      ],
    },
    tasks: {
      title: "Every job a contractor handles, done in one place.",
      text: "Real tasks from quote to collection, each handled by RVYO without switching tools.",
      items: [
        ["user-plus", "Capture", "Capture enquiries from your ads and website into a single pipeline."],
        ["notebook", "Log", "Log calls and site visit notes against each lead before you quote."],
        ["table", "Build", "Build room-wise BOQs with categories, values, and an overall margin view."],
        ["upload", "Import", "Import existing estimates from Excel using our ready-to-fill template."],
        ["file-text", "Generate", "Generate proposals directly from the approved BOQ, ready to share or download."],
        ["check-circle", "Request", "Request client approvals for changes and keep every response on record."],
        ["list-checks", "Assign", "Assign tasks to your team and track project stages to completion."],
        ["wallet", "Record", "Record vendor, fixed, and project expenses against the right project and BOQ."],
        ["receipt", "Send", "Send GST-ready invoices and record payments received against each one."],
        ["bar-chart", "Export", "Export PDF-ready reports, and payment reports in Excel, to tally your business."],
      ],
    },
    integrations: {
      title: "Connect the channels that bring in your jobs and your payments.",
      text: "Link Google Ads, Meta Ads, your website, and Razorpay so enquiries and client payments reach you automatically.",
    },
    migration: {
      title: "Already on another CRM or software? We bring your data over.",
      text: "We import your existing data and hand it over ready to use, so ongoing jobs and leads carry on without a pause.",
    },
    related: {
      title: "The features that help contractors quote, deliver, and collect.",
      text: RELATED_TEXT,
      cards: [
        ["BOQ Creation", "Build room-wise BOQs with categories, calculated values, and version tracking, then convert them into proposals.", "Explore BOQs"],
        ["Costing Library", "Save items with their details and rates once, then reuse them across BOQs, proposals, and invoices.", "Explore Costing"],
        ["Proposals", "Create, sign, share, and download client-ready proposals that pull data directly from your selected BOQ.", "Explore Proposals"],
        ["Expense Management", "Add vendor, fixed, and project expenses, link them to projects and BOQs, and get expense and revenue reports.", "Explore Expenses"],
        ["Invoicing", "Create GST-ready invoices from approved BOQs and record multiple payments against each invoice.", "Explore Invoicing"],
        ["Payments Tracking", "Link payments to projects, BOQs, and invoices, send payment requests, and export an Excel report to tally what you've received.", "Explore Payments"],
      ],
    },
    faq: {
      title: "Every question an interior contractor asks before switching.",
      text: "Straight answers, so you can decide with confidence and get started today.",
      items: [
        ["Is RVYO suitable for interior contractors?", "Yes. RVYO covers leads, BOQs, proposals, approvals, project tasks, expenses, invoices, and payments, so you can run a job from quote to final payment."],
        ["Can I send quotes faster?", "Yes. You can reuse Costing Library items and BOQ templates to build BOQs quickly, then generate a proposal directly from the approved BOQ."],
        ["How do I record changes and extra work?", "You can request client approvals linked to the project and keep their responses on record. BOQ revisions are tracked as versions, so changes stay visible."],
        ["Can I track vendor and site expenses?", "Yes. You can add vendor, fixed, and project expenses and link each to the relevant project and BOQ."],
        ["Can I record part-payments from clients?", "Yes. You can create multiple payment records against one invoice and see what has been received."],
        ["Does RVYO support GST invoicing and online payments?", "Yes. You can link your GST number and send invoices with the standard 18% GST or the rate applicable to your services. If Razorpay is integrated, clients can pay directly."],
        ["I keep everything in Excel and another tool. Can you move our data?", "Yes. We import your existing data and hand it over ready to use. Share your current tools and we'll confirm what can be migrated. You can also import estimates from Excel yourself."],
        ["How quickly can I get started?", "You can start free and begin with one project. Or book a demo, and our team will walk you through setup and your data import."],
      ],
    },
    cta: {
      title: "Quote faster. Record every change. Get paid on time.",
      text: "Start free, or book a demo and see how RVYO fits your jobs, your team, and your data.",
    },
  },

  "growing-project-teams": {
    slug: "growing-project-teams",
    name: "Growing Project Teams",
    hero: {
      tag: "For Growing Project Teams",
      title: "Scale your project business without scaling the chaos.",
      text: "RVYO gives growing teams one system for leads, estimates, projects, approvals, and finances, so more projects don't mean more mess, missed follow-ups, or hidden losses.",
    },
    trusted: "Trusted by growing design, contracting, and project teams across India.",
    problem: {
      tag: "Where Growth Starts to Hurt",
      title: "What worked for one person breaks when the team grows.",
      text: "Every new project and hire adds pressure on informal systems, and the cracks show in your margins.",
      cards: [
        [
          "Everything depends on the founder's memory.",
          "Who the lead is, what was quoted, what the client approved, and who owes what all sit in a few people's heads. When they're busy, on leave, or on site, work stalls and follow-ups are missed. Growth becomes a risk because the business can't run without those few people.",
        ],
        [
          "Every team member works their own way.",
          "Estimates are built in different formats, files live on different drives, and updates travel through different chats. New hires take weeks to learn \"how we do things\" because nothing is written into a system. Inconsistency reaches the client as mismatched quotes and mixed-up documents.",
        ],
        [
          "More projects, less visibility.",
          "At five projects you could keep track mentally, but at twenty you can't tell which are on schedule, over budget, or waiting on payment. Problems surface when a client complains or cash runs short. Without clear numbers, growth looks healthy until the margins say otherwise.",
        ],
      ],
    },
    overview: {
      title: "One system that lets your team grow without losing control.",
      text: "RVYO moves your process out of people's heads and into a shared workspace the whole team can follow.",
      cards: [
        ["users", "A pipeline the whole team can see.", "Capture leads from your ads and website, then keep projects, BOQs, calls, and notes linked to each one."],
        ["layout-template", "Estimating that's the same for everyone.", "Use BOQ templates and a shared Costing Library, so every team member quotes from the same structure."],
        ["list-checks", "Work assigned, progress visible.", "Create project stages, assign tasks to the team, and follow every update in the activity log."],
        ["check-circle", "Clients and documents kept aligned.", "Request approvals, share project files, and send consistent proposals generated from approved BOQs."],
        ["bar-chart", "Finance and reports that scale with you.", "Invoice, record payments, track expenses and margins, and export PDF-ready reports from any module."],
      ],
    },
    workflow: {
      tag: "Your Growth Workflow",
      title: "Build a repeatable process your whole team can follow.",
      steps: [
        {
          title: "Build a Reliable Pipeline",
          slug: "lead-management",
          sub: "Make sure no lead depends on one person.",
          points: [
            "Capture leads from Google Ads, Meta Ads, and your website into one shared pipeline.",
            "Link projects, BOQs, tasks, call logs, and notes to each lead for shared context.",
            "Manage lead status and pipeline stage so follow-ups never depend on one person.",
          ],
        },
        {
          title: "Standardise Estimating",
          slug: "boq-templates",
          sub: "Quote consistently, whoever is building the BOQ.",
          points: [
            "Create BOQ templates for the project types you handle most, and reuse them every time.",
            "Build a Costing Library so every team member quotes with the same items and rates.",
            "Bring existing estimates in from Excel, and track revisions as versions for accountability.",
          ],
        },
        {
          title: "Assign Work & Track Stages",
          slug: "project-activities",
          sub: "Replace status chasing with shared visibility.",
          points: [
            "Create project stages so every project follows a clear path from start to handover.",
            "Create tasks for team members and the company, and track them without status meetings.",
            "Review the activity log to see what changed on a project, and when.",
          ],
        },
        {
          title: "Align Clients & Documents",
          slug: "client-approvals",
          sub: "Keep every client touchpoint consistent.",
          points: [
            "Request client approvals linked to projects, and keep feedback and decisions in one place.",
            "Keep project files in organised folders that the team and client can both view.",
            "Generate proposals from approved BOQs so every client receives a consistent, professional document.",
          ],
        },
        {
          title: "Bill, Report & Scale",
          slug: "reporting",
          sub: "Run the business on numbers, not guesses.",
          points: [
            "Send GST-ready invoices from approved BOQs, and record payments received against each one.",
            "Track expenses, payments, and margins across projects to see how the business is performing.",
            "Choose dates and export PDF-ready reports from any module to review progress or brief finance.",
          ],
        },
      ],
    },
    showcase: {
      title: "One clear view across every project your team is running.",
      text: "See priorities, active projects, tasks, approvals, and finances together in one calm, organised dashboard.",
      cards: [
        ["users", "One Shared Workspace", "Everyone works from the same leads, projects, files, and records."],
        ["layout-template", "Repeatable Processes", "Templates and a shared Costing Library help new hires quote and work consistently."],
        ["bar-chart", "Business-Wide Visibility", "Track payments, expenses, margins, and reports across every project in one place."],
      ],
    },
    tasks: {
      title: "Everything a growing team needs to get done, in one place.",
      text: "Real tasks from a busy team's week, each handled by RVYO without switching tools.",
      items: [
        ["user-plus", "Capture", "Capture leads from your ads and website into one shared pipeline."],
        ["phone", "Log", "Log calls and notes against each lead so context survives team handovers."],
        ["layout-template", "Create", "Create BOQ templates so every team member starts estimates from the same structure."],
        ["library", "Build", "Build a Costing Library of items and rates the whole team can reuse."],
        ["upload", "Import", "Import existing estimates from Excel using our ready-to-fill template."],
        ["list-checks", "Assign", "Assign tasks to your team and company, and track project stages to completion."],
        ["check-circle", "Request", "Request client approvals and keep every response in one record."],
        ["file-text", "Generate", "Generate proposals directly from the approved BOQ, ready to share or download."],
        ["receipt", "Send", "Send GST-ready invoices and record payments received against each one."],
        ["bar-chart", "Export", "Export PDF-ready reports from any module to review the business or brief finance."],
      ],
    },
    integrations: {
      title: "Connect the channels that feed your growth.",
      text: "Link Google Ads, Meta Ads, your website, and Razorpay so enquiries and payments reach your team automatically.",
    },
    migration: {
      title: "Already on another CRM or software? We bring your data over.",
      text: "We import your existing data and hand it over ready to use, so your team keeps its history and moves forward without a pause.",
    },
    related: {
      title: "The features that help teams scale with control.",
      text: RELATED_TEXT,
      cards: [
        ["Lead Management", "Capture leads, track their pipeline stage, and link projects, BOQs, calls, and notes to each one from the Leads module.", "Explore Leads"],
        ["BOQ Templates", "Create reusable BOQ structures by project type, with rooms, categories, and items, and apply them to new estimates.", "Explore Templates"],
        ["Project Activities", "Create project stages, assign tasks to your team and company, and manage client approvals inside each project.", "Explore Activities"],
        ["Project Management", "Track project details, BOQs, costing, expenses, documents, payments, and activity logs from one project workspace.", "Explore Projects"],
        ["Margins Tracking", "Track item-level and BOQ-level margins, along with payments and expenses, to understand earnings and expenditure.", "Explore Margins"],
        ["Reporting", "Click the report option at the top of any module, choose dates, and export a PDF-ready report in a few clicks.", "Explore Reporting"],
      ],
    },
    faq: {
      title: "Every question a growing team asks before switching.",
      text: "Straight answers, so you can decide with confidence and get your team started today.",
      items: [
        ["Is RVYO right for a small team that's growing?", "Yes. RVYO gives a growing team one workspace for leads, BOQs, projects, approvals, invoices, and payments, so you can add projects and people without adding confusion."],
        ["How does RVYO help my team work consistently?", "You can create BOQ templates and a shared Costing Library, and use project stages and tasks, so everyone follows the same process."],
        ["Can I assign work and see progress without chasing people?", "Yes. You can create tasks for team members and the company, link them to project stages, and track what is complete and pending."],
        ["Can I see how every project is performing?", "Yes. You can track project details, BOQs, expenses, payments, and activity in one workspace, and track margins across BOQs, payments, and expenses."],
        ["Can I generate reports for my team or finance people?", "Yes. Every module has a dedicated report option. Choose your dates and export a PDF-ready report, including finance reporting."],
        ["Does RVYO handle GST invoicing and payments?", "Yes. You can link your GST number and send invoices with the standard 18% GST or the rate applicable to your services. If Razorpay is integrated, clients can pay directly."],
        ["We use spreadsheets and another CRM today. Can you move our data?", "Yes. We import your existing data and hand it over ready to use. Share your current tools and we'll confirm what can be migrated. You can also import estimates from Excel yourself."],
        ["How quickly can my team get started?", "You can start free and begin with one project. Or book a demo, and our team will walk you through setup and your data import."],
      ],
    },
    cta: {
      title: "Grow your project business with a system that keeps up.",
      text: "Start free, or book a demo and see how RVYO fits your team, your process, and your data.",
    },
  },
};

export const SOLUTION_SLUGS = Object.keys(SOLUTION_DETAILS) as SolutionSlug[];
