import type { FeatureSlug } from "@/lib/marketing/features";
import type { SceneSpec } from "./types";

// Which product scene illustrates which card. Sample data only: one invented project ("Mehta Residence") runs through
// every scene so the numbers agree with each other (BOQ ₹6,73,100 + 18% GST = ₹7,94,258; 30% advance = ₹2,38,277).

const BOQ_ROWS = [
  ["Modular kitchen", "1 set", "₹4,20,000"],
  ["Wardrobe shutters", "86 sq ft", "₹1,37,600"],
  ["Wall panelling", "140 sq ft", "₹63,000"],
  ["False ceiling", "420 sq ft", "₹52,500"],
];

export const S = {
  leads: { kind: "list", title: "Leads", badge: "3 new", rows: [["Mehta Residence", "Referral", "Won"], ["Cafe, Indiranagar", "Meta Ads", "Qualified"], ["3 BHK, Whitefield", "Website form", "New"], ["Clinic fit-out", "Google Ads", "Contacted"]] },
  boq: { kind: "table", title: "BOQ · Mehta Residence", badge: "v2", head: ["Item", "Qty", "Amount"], rows: BOQ_ROWS, total: ["Total", "₹6,73,100"] },
  costs: { kind: "bars", title: "Gross margin", value: "24%", delta: "+1.2%", bars: [["Wood", 92, 70], ["Stone", 64, 52], ["Lights", 48, 30], ["Labour", 80, 66]], legend: ["Selling", "Cost"] },
  invoice: { kind: "doc", title: "Invoice INV-014", sub: "Mehta Residence", rows: [["Modular kitchen", "₹4,20,000"], ["Wardrobe shutters", "₹1,37,600"], ["Panelling and ceiling", "₹1,15,500"], ["GST 18%", "₹1,21,158"]], total: ["Total", "₹7,94,258"], stamp: "Advance paid" },
  board: { kind: "board", title: "Warm Contemporary", sub: "Living room · Mehta Residence" },
  proposal: { kind: "doc", title: "Proposal PRO-021", sub: "From BOQ v2 · Mehta Residence", rows: [["Kitchen", "₹4,20,000"], ["Bedroom", "₹1,37,600"], ["Living room", "₹1,15,500"], ["GST 18%", "₹1,21,158"]], total: ["Total", "₹7,94,258"], stamp: "Approved" },
  approval: { kind: "list", title: "Client approvals", badge: "1 pending", rows: [["BOQ v2", "Approved by client, 12 Dec", "Approved"], ["Kitchen layout", "Sent to client today", "Pending"], ["Wardrobe finish", "Client asked for walnut", "Changes"]] },
  project: { kind: "stages", title: "Mehta Residence", steps: ["Design", "BOQ", "Execution", "Handover"], active: 2, note: "14 of 22 tasks done" },
  tasks: { kind: "tasks", title: "Execution · Week 6", items: [["Site measurement", true], ["Electrical first fix", true], ["Kitchen carcass install", true], ["Wall panelling", false]] },
  files: { kind: "files", title: "Mehta Residence", badge: "4 items", items: [["Drawings", "folder"], ["BOQ v2 signed", "PDF"], ["Kitchen elevation", "DWG"], ["Site photo 06", "JPG"]] },
  library: { kind: "table", title: "Costing library", badge: "Plywood", head: ["Item", "Cost", "Margin"], rows: [["BWP ply 19 mm", "₹128", "22%"], ["Laminate 1 mm", "₹64", "28%"], ["Soft-close hinge", "₹210", "18%"], ["Tandem drawer", "₹2,350", "20%"]] },
  template: { kind: "list", title: "BOQ templates", badge: "Saved", rows: [["3 BHK apartment", "8 rooms · 64 items"], ["Office floor", "5 zones · 48 items"], ["Modular kitchen", "1 room · 22 items"]] },
  import: { kind: "upload", title: "Excel import", file: "mehta-boq.xlsx", note: "64 rows read", rows: [["Item name", "Matched"], ["Unit", "Matched"], ["Rate", "Matched"]] },
  expenses: { kind: "table", title: "Expenses · Mehta Residence", badge: "December", head: ["Expense", "Type", "Amount"], rows: [["Plywood", "Material", "₹84,200"], ["Carpenter team", "Labour", "₹62,000"], ["Tile transport", "Logistics", "₹6,800"]], total: ["Spent", "₹1,53,000"] },
  payments: { kind: "list", title: "Payments", badge: "₹2,38,277 in", rows: [["Advance · 30%", "₹2,38,277", "Paid"], ["BOQ approval · 40%", "₹3,17,703", "Sent"], ["Handover · 30%", "₹2,38,278", "Draft"]] },
  report: { kind: "area", title: "Revenue, last six months", value: "₹42.6L", delta: "+12%", points: [24, 34, 30, 46, 52, 70], ticks: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] },
  profit: { kind: "bars", title: "Net profit", value: "₹1.6L", delta: "+8%", bars: [["Sep", 58, 44], ["Oct", 70, 55], ["Nov", 66, 48], ["Dec", 92, 66]], legend: ["Received", "Spent"] },
  vendors: { kind: "search", query: "Tiles, Pune", chips: ["Tiles", "Pune", "Verified"], rows: [["Vendor A", "Tiles and stone · Pune", "Verified"], ["Vendor B", "Ceramics · Pune", "Verified"]] },
  portal: { kind: "chat", title: "Client portal", rows: [["out", "BOQ v2 is ready for your review."], ["in", "Looks good. Approved!"]], button: "Pay advance" },
  connect: { kind: "flow", title: "Enquiries arrive on their own", nodes: ["Ad", "RYVO", "Lead"], note: "New lead from Meta Ads" },
} satisfies Record<string, SceneSpec>;

/** One scene per feature page, used on the feature grid and on every "related" card that links there. */
const FEATURE_SCENE: Record<FeatureSlug, SceneSpec> = {
  "boq-creation": S.boq,
  "excel-import": S.import,
  "boq-templates": S.template,
  "client-approvals": S.approval,
  documents: S.files,
  "costing-library": S.library,
  "project-management": S.project,
  "lead-management": S.leads,
  "project-activities": S.tasks,
  invoicing: S.invoice,
  proposals: S.proposal,
  "expense-management": S.expenses,
  "payments-tracking": S.payments,
  "margins-tracking": S.costs,
  reporting: S.report,
};

const HREF_SCENE: Record<string, SceneSpec> = {
  "/features/mood-boards": S.board,
  "/vendor-marketplace": S.vendors,
  "/client-portal": S.portal,
  "/connect": S.connect,
};

export function sceneForHref(href?: string): SceneSpec {
  const slug = href?.match(/^\/features\/([\w-]+)$/)?.[1] as FeatureSlug | undefined;
  return (href && HREF_SCENE[href]) || (slug && FEATURE_SCENE[slug]) || S.profit;
}

/** Solution pages name an icon per card; each icon stands for one part of the product. */
const ICON_SCENE: Record<string, SceneSpec> = {
  "user-plus": S.leads,
  users: { ...S.leads, title: "Studio pipeline", badge: "4 owners" } as SceneSpec,
  table: S.boq,
  "check-circle": S.approval,
  "list-checks": S.tasks,
  receipt: S.invoice,
  "layout-template": S.template,
  "trending-up": S.profit,
  layers: S.project,
  folder: S.files,
  percent: S.costs,
  "file-text": S.proposal,
  wallet: S.expenses,
  link: { kind: "flow", title: "One estimate, three documents", nodes: ["BOQ", "Proposal", "Invoice"], note: "Nothing retyped" },
  library: S.library,
  "git-branch": { kind: "flow", title: "PRO-021 matches BOQ v2", nodes: ["BOQ v2", "Proposal"], note: "4 of 4 items carried over" },
  zap: S.boq,
  "bar-chart": S.report,
};
export const sceneForIcon = (icon: string): SceneSpec => ICON_SCENE[icon] ?? S.profit;

/** Scenes for cards that are known by their title: home, product overview and the module pages. */
export const CARD_SCENE: Record<string, SceneSpec> = {
  // Home
  "Lead Management": S.leads,
  "BOQ Builder": S.boq,
  "Cost Control": S.costs,
  Invoicing: S.invoice,
  "Mood Boards": S.board,
  // Product overview: the problem
  "Scattered Tools": { kind: "scatter", items: [["Leads in chat", 8, 14], ["Files in email", 54, 8], ["Approvals by phone", 4, 40], ["Payments in a sheet", 46, 62]], missing: "No single view of the project" },
  "Retyped Data": { kind: "list", title: "Same item, three times", rows: [["Estimate.xlsx", "Kitchen ₹4,20,000"], ["Proposal.docx", "Kitchen ₹4,02,000", "Unknown"], ["Invoice.xlsx", "Kitchen ₹4,20,000"]] },
  "Hidden Margins": { kind: "table", title: "Project close-out", head: ["", "Amount"], rows: [["Billed", "₹6,73,100"], ["Materials", "Not recorded"], ["Labour", "Not recorded"]], total: ["Profit", "Unknown"] },
  // Product overview: module groups
  "Leads & Projects": S.leads,
  "BOQs & Costing": S.boq,
  "Proposals & Approvals": S.proposal,
  "Invoices & Payments": S.payments,
  "Margins & Reports": S.profit,
  // About
  "Project Management": S.project,
  "Sales & Finance": S.invoice,
  Integrations: S.connect,
  // Mood boards
  "Scattered Inspiration": { kind: "scatter", items: [["Saved posts", 10, 12], ["Screenshots", 56, 10], ["Magazine scans", 4, 42], ["Chat images", 50, 62]], missing: "No board to show the client" },
  "Lost Concepts": { kind: "files", title: "Downloads", badge: "Which one?", items: [["Concept final", "JPG"], ["Concept final 2", "JPG"], ["Concept approved", "PDF"]] },
  "Disconnected Estimates": { kind: "table", title: "Moodboard to BOQ", head: ["On the board", "In the BOQ"], rows: [["Walnut veneer", "Missing"], ["Terracotta sofa", "Missing"], ["Marble top", "Granite top"]] },
  "Choose Project & Room": { kind: "form", title: "New moodboard", fields: [["Project", "Mehta Residence"], ["Room", "Living room"]], button: "Create board" },
  "Add Your References": { kind: "upload", title: "Add references", file: "living-room-01.jpg", note: "6 images added", rows: [["From your computer", "Done"], ["From your library", "Done"]] },
  "Edit Images & Layout": { ...S.board, mode: "edit" } as SceneSpec,
  "Choose a Template": S.board,
  "Export & Edit Anywhere": { kind: "files", title: "Warm Contemporary", badge: "Ready", items: [["Moodboard", "PDF"], ["Moodboard", "JPG"], ["Living room", "folder"]] },
  // Vendor marketplace
  "Unknown Vendors": { kind: "map", title: "New city, no contacts", pins: [["?", 24, 40], ["?", 58, 26], ["?", 72, 62]] },
  "Unverified Contacts": { kind: "list", title: "Search results", rows: [["Tile shop, no reviews", "Number not answered", "Unknown"], ["Ceramics dealer", "Address has changed", "Unknown"], ["Stone supplier", "No website", "Unknown"]] },
  "No Single Place": { kind: "chat", title: "Contractor group", rows: [["out", "Anyone know a good tile vendor in Pune?"], ["in", "Ask around, I had one last year."], ["out", "Do you still have the number?"]] },
  "Search by City & Category": S.vendors,
  "View Vendor Profiles": { kind: "form", title: "Vendor A", fields: [["Category", "Tiles and stone"], ["City", "Pune"], ["Contact", "Hidden until verified"]], button: "Request contact" },
  "Secure OTP Access": { kind: "code", title: "Verify it's you", sub: "Code sent to your email", code: "482915", done: "Request authorised" },
  "Get Contact Details": { kind: "list", title: "Contact shared with you", rows: [["Vendor A", "Phone number", "Received"], ["Vendor A", "Email address", "Received"]] },
  // Client portal
  "Repeated Updates": { kind: "chat", title: "Client chat", rows: [["in", "Any update on the kitchen?"], ["out", "Checking with the site team."], ["in", "And the wardrobe?"]] },
  "Lost Approvals": { kind: "scatter", items: [["\"Go ahead\" on chat", 8, 14], ["Voice note", 60, 12], ["Email thread", 6, 44], ["Phone call", 54, 60]], missing: "No approval on record" },
  "Manual Payment Chasing": { kind: "list", title: "Follow-ups", rows: [["Advance", "Reminder 3 sent", "Overdue"], ["Stage 2", "Reminder 1 sent", "Pending"], ["Handover", "Not billed yet"]] },
  "Invite Your Client": { kind: "form", title: "Invite client", fields: [["Client", "Mehta family"], ["Project", "Mehta Residence"]], button: "Send invite" },
  "Share BOQs & Proposals": S.proposal,
  "Track Approvals": S.approval,
  "Share Project Documents": S.files,
  "Collect Payments Online": S.payments,
};
