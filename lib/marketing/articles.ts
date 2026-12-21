import {
  Calculator,
  ClipboardList,
  FileSpreadsheet,
  type LucideIcon,
  MessageSquareWarning,
  PiggyBank,
  Route,
  TrendingUp,
} from "lucide-react";

// Blog posts and guides for the public Resources pages (/blog, /guides). Original RVYO copy.
// Bodies are simple blocks so the article page can render headings, lists, steps and callouts without MDX.

export type Block =
  | { h2: string }
  | { h3: string }
  | { p: string }
  | { list: string[] }
  | { steps: string[] }
  | { tip: string };

export type Article = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  /** ISO date, shown as "12 December 2026". */
  date: string;
  icon: LucideIcon;
  body: Block[];
};

export const BLOG_CATEGORIES = ["Estimation & BOQs", "Margins & Money", "Operations"] as const;

export const BLOG_POSTS: Article[] = [
  {
    slug: "why-boqs-go-wrong",
    title: "Why BOQs go wrong, and the five fixes that stop it",
    excerpt: "Most estimate overruns start on the first day of the BOQ, not on site. Here are the patterns behind them and how to fix each one.",
    category: "Estimation & BOQs",
    date: "2026-12-16",
    icon: MessageSquareWarning,
    body: [
      { p: "When a project runs over budget, the site usually gets the blame. Look closer and the problem is often in the BOQ: a missing line, a rate that was copied from an old project, or a quantity nobody checked against the drawings." },
      { p: "These are the five patterns we see most often in interior BOQs, and a simple fix for each." },
      { h2: "1. Starting from a blank sheet" },
      { p: "Every new spreadsheet is a chance to forget something: skirting, hardware, transport, debris removal. Teams that start from a blank file rely on memory, and memory gets tired by the fortieth line." },
      { tip: "Fix: start every BOQ from a template for the project type, then delete what you don't need. Removing a line is far safer than remembering to add one." },
      { h2: "2. Rates with no source" },
      { p: "A rate typed straight into a cell has no history. Six months later nobody knows whether ₹1,450 per sq ft for a wardrobe came from a vendor quote, last year's project or a guess." },
      { tip: "Fix: keep one costing library. Every rate in a BOQ should come from it, and updating the library should update future estimates." },
      { h2: "3. Mixing units" },
      { p: "Running feet in one room, square feet in another and 'nos' for the same item elsewhere makes totals impossible to compare and easy to get wrong." },
      { list: ["Pick one unit per item type and stick to it", "Write the unit next to every quantity, never in a heading", "Convert vendor quotes into your units before they enter the BOQ"] },
      { h2: "4. No room-wise structure" },
      { p: "A single long list hides where the money goes. Clients ask 'what does the kitchen cost?' and the team has to rebuild the answer by hand." },
      { tip: "Fix: group the BOQ by room or area first, then by category. Room subtotals answer most client questions before they are asked." },
      { h2: "5. Revisions that overwrite each other" },
      { p: "Version 3 final FINAL.xlsx is not a revision history. When a client asks what changed, you need to show the before and after, line by line." },
      { p: "Keep every revision, label why it changed, and only share the approved version with site and procurement." },
      { h2: "The short version" },
      { list: ["Template first, blank sheet never", "Every rate comes from your costing library", "One unit per item type", "Room-wise structure with subtotals", "Every revision kept and labelled"] },
    ],
  },
  {
    slug: "margin-leaks-in-interior-projects",
    title: "Seven places your interior project margin quietly leaks",
    excerpt: "A healthy quoted margin can shrink to almost nothing by handover. These are the leaks worth watching, and how to spot them early.",
    category: "Margins & Money",
    date: "2026-12-11",
    icon: TrendingUp,
    body: [
      { p: "You quote a project at a 25% margin. By handover the number is closer to 8%, and nobody can point to the moment it slipped. Margin rarely disappears in one big hit; it leaks through small gaps that nobody is tracking." },
      { h2: "1. Free changes" },
      { p: "'Can we just move this switch?' Small client requests add up. If changes are not priced and approved, they come out of your margin." },
      { h2: "2. Rate drift" },
      { p: "Material prices move between quote and purchase. Without comparing purchase rates against BOQ rates, the drift goes unnoticed until the project closes." },
      { h2: "3. Unlogged site expenses" },
      { p: "Transport, labour advances, small hardware runs. If they are paid in cash and never linked to the project, the project looks more profitable than it is." },
      { h2: "4. Rework" },
      { p: "A wrong measurement or a misread drawing means doing the work twice. Rework is pure margin loss, and it is easier to prevent at the approval stage than on site." },
      { h2: "5. Slow collections" },
      { p: "Money that arrives late still costs you: you fund vendors and labour in the meantime. Milestone-linked invoices and clear payment terms keep cash moving." },
      { h2: "6. Under-quoted design time" },
      { p: "Design hours often hide inside execution margin. When revisions pile up, that hidden cost grows with them." },
      { h2: "7. No mid-project check" },
      { p: "Most teams look at profitability once, at the end. By then it is too late to act." },
      { tip: "Check estimated against actual margin at every major stage, not just at handover. A five-minute review at each milestone catches most leaks while you can still fix them." },
      { h2: "What to track" },
      { list: ["Approved BOQ value and every approved change", "Purchase rates against BOQ rates", "Every expense, linked to a project", "Invoices raised against payments received", "Estimated against actual margin, per project"] },
    ],
  },
  {
    slug: "whatsapp-approvals-to-a-system",
    title: "From WhatsApp approvals to a system your team can trust",
    excerpt: "Client approvals scattered across chats cause disputes later. Here's how to keep the convenience and lose the confusion.",
    category: "Operations",
    date: "2026-12-05",
    icon: ClipboardList,
    body: [
      { p: "WhatsApp is where clients are, so it is where approvals happen: a thumbs-up on a laminate photo, 'ok go ahead' on a revised quote. It works until someone asks, three months later, who approved what." },
      { h2: "What goes wrong" },
      { list: ["Approvals are buried in long chats with many people", "Nobody can tell which version of a design or quote was approved", "Team members who weren't in the chat never see the decision", "Disputes come down to scrolling and screenshots"] },
      { h2: "Keep the channel, change the record" },
      { p: "You don't need to stop clients using WhatsApp. You need the decision to live somewhere else: one record per approval, with the item, the version, who approved it and when." },
      { steps: ["Create the approval request against the project, with the drawing, sample or quote attached", "Share it with the client on the channel they already use", "Record their decision in the project, not just in the chat", "Make the approved version the only one site and procurement can see"] },
      { tip: "A simple rule helps: if it isn't recorded in the project, it isn't approved." },
      { h2: "What you get back" },
      { p: "Fewer disputes, faster handovers between design and execution, and a clear answer when a client asks why something was built the way it was." },
    ],
  },
  {
    slug: "collecting-payments-on-time",
    title: "Getting paid on time: a milestone plan for interior projects",
    excerpt: "Late payments squeeze cash flow and slow your site. A clear milestone plan, agreed up front, fixes most of it.",
    category: "Margins & Money",
    date: "2026-11-28",
    icon: PiggyBank,
    body: [
      { p: "Most payment delays aren't about clients refusing to pay. They are about unclear milestones, invoices that arrive late, and nobody following up at the right moment." },
      { h2: "Agree the plan before work starts" },
      { p: "Put the payment schedule in the proposal, tied to visible milestones the client can verify. A typical structure for a residential project might look like this:" },
      { list: ["Booking advance on signing the proposal", "Design sign-off and material selection", "Start of site work and civil completion", "Carpentry and modular installation", "Handover and snag closure"] },
      { p: "The exact split depends on your business and how much you fund vendors up front. What matters is that each payment is linked to something the client can see." },
      { h2: "Invoice the day a milestone is reached" },
      { p: "An invoice sent a week late is a payment received a week late. Raise invoices from the approved BOQ as soon as a milestone is complete." },
      { h2: "Make paying easy" },
      { p: "A payment link on the invoice removes a step. The easier it is to pay, the faster money arrives." },
      { h2: "Track received against due" },
      { p: "Keep one view of what has been invoiced, what has been paid, and what is overdue, per project. Follow up on overdue amounts on a fixed day each week." },
      { tip: "Collections are a process, not a favour. A calm, regular follow-up rhythm works better than awkward reminders when cash gets tight." },
    ],
  },
];

export const GUIDES: Article[] = [
  {
    slug: "how-to-build-an-accurate-boq",
    title: "How to build an accurate BOQ for an interior project",
    excerpt: "A step-by-step guide to structuring, measuring, pricing and revising a BOQ that holds up from quote to handover.",
    category: "Estimation",
    date: "2026-12-14",
    icon: Calculator,
    body: [
      { p: "A bill of quantities is the backbone of an interior project. It sets the client's expectations, drives procurement, and decides whether the project makes money. This guide walks through building one that holds up." },
      { h2: "1. Gather the right inputs" },
      { p: "Accurate BOQs start with complete inputs. Before you write a single line, make sure you have:" },
      { list: ["Measured site drawings or a verified site measurement", "The design brief and the agreed scope, room by room", "Material and finish selections, or the range the client is choosing from", "Any exclusions agreed with the client"] },
      { h2: "2. Structure the BOQ by room, then category" },
      { p: "Group lines by room or area first (living, kitchen, master bedroom), then by category within each room (carpentry, ceiling, electrical, painting). This makes the BOQ easy to read, easy to revise, and easy for clients to compare." },
      { h3: "What every line needs" },
      { list: ["A clear description, including material and finish", "A unit: sq ft, running ft, nos, lump sum", "A quantity taken from drawings or measurement", "A rate from your costing library", "An amount, calculated, never typed"] },
      { h2: "3. Take quantities carefully" },
      { p: "Quantities are where most errors creep in. Take them from drawings, not memory, and note how each one was measured so someone else can check it." },
      { tip: "Add a wastage allowance per category, such as tiles or laminates, rather than padding individual quantities. It keeps the BOQ honest and easy to audit." },
      { h2: "4. Price from a costing library" },
      { p: "Every rate should come from one maintained costing library, not from old spreadsheets. Your library should record the unit, the base rate, and when it was last updated." },
      { h3: "Material, labour and margin" },
      { p: "Decide whether your rates are all-inclusive or split into material and labour. Either works; mixing both in the same BOQ does not. Apply your margin consistently, whether built into the rate or added per category." },
      { h2: "5. Add the lines people forget" },
      { list: ["Hardware and fittings", "Transport and handling", "Debris removal and site cleaning", "Protection of existing finishes", "Taxes, shown clearly and separately"] },
      { h2: "6. Review before you send" },
      { steps: ["Check room subtotals against similar past projects", "Scan for zero or missing quantities", "Confirm every rate came from the library", "Have a second person check the ten largest lines"] },
      { h2: "7. Revise without losing history" },
      { p: "Clients will ask for changes. Keep every revision, record why it changed, and make sure the approved version is the one procurement and site work from." },
      { h2: "Checklist" },
      { list: ["Inputs complete: drawings, scope, selections, exclusions", "Room-wise structure with category subtotals", "Every line has a unit, quantity and library rate", "Wastage handled per category", "Forgotten lines added", "Reviewed by a second person", "Revisions kept and labelled"] },
    ],
  },
  {
    slug: "pricing-for-healthy-margins",
    title: "Pricing interior projects for healthy margins",
    excerpt: "How to set rates, account for overheads, and protect your margin from quote to final invoice.",
    category: "Finance",
    date: "2026-12-08",
    icon: FileSpreadsheet,
    body: [
      { p: "Good pricing isn't about being the cheapest or the most expensive. It is about knowing your real costs, charging for the value you deliver, and protecting that number until the project closes." },
      { h2: "1. Know your true cost" },
      { p: "Your cost is more than material and labour. Include everything it takes to deliver a project:" },
      { list: ["Materials, including wastage", "Labour and site supervision", "Design and project management time", "Transport, storage and handling", "A share of studio overheads: rent, salaries, software"] },
      { h2: "2. Choose a pricing model" },
      { h3: "Cost plus margin" },
      { p: "Add a set margin on top of your cost. Simple and transparent, but it can undervalue design-heavy projects." },
      { h3: "Design fee plus execution" },
      { p: "Charge a separate design fee and price execution on its own. This keeps design time visible and paid for." },
      { h3: "Package pricing" },
      { p: "Fixed prices for defined packages, such as a 2BHK full interior. Easy for clients to compare, but it needs a tight scope and clear exclusions." },
      { h2: "3. Set margins by category" },
      { p: "Not every category carries the same risk. Custom carpentry, with its rework risk, may need more margin than a straightforward painting job. Set target margins per category and review them every quarter." },
      { h2: "4. Price changes, every time" },
      { p: "Every change request gets a priced line and an approval before work starts. This one habit protects more margin than any rate negotiation." },
      { h2: "5. Track estimated against actual" },
      { p: "Compare the margin you quoted with the margin you are actually earning at each project stage. When they drift apart, you'll know early enough to act." },
      { tip: "Review your last five completed projects. Where did actual margin differ most from estimated? That category is where your next pricing fix belongs." },
    ],
  },
  {
    slug: "enquiry-to-handover-workflow",
    title: "From enquiry to handover: a workflow for design studios",
    excerpt: "A practical, stage-by-stage workflow that keeps leads, design, execution and money connected.",
    category: "Operations",
    date: "2026-12-01",
    icon: Route,
    body: [
      { p: "Every studio has a workflow, written down or not. Writing it down, and running it in one place, is what lets a team grow without the founder holding every detail." },
      { h2: "Stage 1: Enquiry" },
      { p: "Capture every enquiry in one place, whether it came from your website, ads, WhatsApp or a referral. Record the source, budget range, timeline and property type." },
      { h2: "Stage 2: Qualification and site visit" },
      { p: "Decide quickly which leads are a fit. Schedule the site visit, take measurements, and record the brief while it's fresh." },
      { h2: "Stage 3: Design and estimate" },
      { p: "Create concept boards for direction, then build the BOQ from a template. Share the estimate as a clear proposal with scope, exclusions and payment terms." },
      { h2: "Stage 4: Approval and booking" },
      { p: "Record the client's approval against the exact proposal version, collect the booking advance, and convert the lead into a project." },
      { h2: "Stage 5: Execution" },
      { p: "Break the project into stages and tasks with owners and dates. Request client approvals for materials and finishes, log every expense, and keep documents attached to the project." },
      { h2: "Stage 6: Billing and collections" },
      { p: "Raise invoices from the approved BOQ at each milestone and track what has been received." },
      { h2: "Stage 7: Handover and review" },
      { p: "Close snags, hand over, and collect the final payment. Then review the project: estimated against actual margin, timelines, and what to do differently next time." },
      { tip: "The review is the stage most teams skip, and the one that makes every future project better." },
      { h2: "Make it stick" },
      { list: ["Write the stages down and share them with the team", "Give every stage a clear owner", "Run the whole flow in one system, so nothing is retyped", "Review the workflow itself every few months"] },
    ],
  },
];

/** Reading time from the body at about 200 words a minute, rounded up. */
export function readMinutes(article: Article): number {
  const words = article.body
    .flatMap((block) => Object.values(block).flat())
    .join(" ")
    .split(/\s+/).length + article.title.split(/\s+/).length;
  return Math.max(2, Math.ceil(words / 200));
}

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export const blogHref = (slug: string) => `/blog/${slug}`;
export const guideHref = (slug: string) => `/guides/${slug}`;
