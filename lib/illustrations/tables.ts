import type { NavKey } from "@/components/illustrations/ProductWindow";

/** One interactive list screen: filters, a running total, and one action that changes a record's status. Sample data. */
export type TableSpec = {
  title: string;
  nav: NavKey;
  label: string;
  columns: string[];
  /** Cells in column order, then the status. */
  rows: { cells: string[]; group: string; status: string; amount?: number }[];
  /** "group" filters by rows[].group, "status" by rows[].status. */
  filterBy: "group" | "status";
  filterLabel: string;
  total?: string;
  action?: { from: string[]; to: string; label: string };
  note: string;
};

export const TABLES = {
  leads: {
    title: "Leads", nav: "leads", label: "RYVO leads list", columns: ["Lead", "Source", "Value"], filterBy: "status", filterLabel: "Filter leads by stage", total: "Pipeline value",
    action: { from: ["New", "Contacted", "Qualified"], to: "Won", label: "Mark as won" }, note: "Stage updated. The lead is ready to become a project.",
    rows: [
      { cells: ["3 BHK, Whitefield", "Website form"], group: "", status: "New", amount: 2000000 },
      { cells: ["Cafe, Indiranagar", "Meta Ads"], group: "", status: "Qualified", amount: 1120000 },
      { cells: ["Clinic fit-out", "Google Ads"], group: "", status: "Contacted", amount: 540000 },
      { cells: ["Villa, Sarjapur", "Referral"], group: "", status: "Qualified", amount: 3650000 },
      { cells: ["Mehta Residence", "Referral"], group: "", status: "Won", amount: 794258 },
      { cells: ["Studio flat, HSR", "WhatsApp"], group: "", status: "New", amount: 420000 },
    ],
  },
  boq: {
    title: "BOQ v2 · Mehta Residence", nav: "boqs", label: "RYVO BOQ builder", columns: ["Item", "Quantity", "Amount"], filterBy: "group", filterLabel: "Show one room", total: "Total before GST",
    action: { from: ["Pending"], to: "Approved", label: "Approve item" }, note: "Item approved and saved in this version.",
    rows: [
      { cells: ["Modular kitchen", "1 set"], group: "Kitchen", status: "Approved", amount: 420000 },
      { cells: ["Wardrobe shutters", "86 sq ft"], group: "Bedroom", status: "Pending", amount: 137600 },
      { cells: ["Wall panelling", "140 sq ft"], group: "Living room", status: "Pending", amount: 63000 },
      { cells: ["False ceiling", "420 sq ft"], group: "Living room", status: "Approved", amount: 52500 },
    ],
  },
  invoices: {
    title: "Invoices", nav: "invoices", label: "RYVO invoices list", columns: ["Invoice", "Project", "Amount"], filterBy: "status", filterLabel: "Filter invoices by status", total: "Total shown",
    action: { from: ["Sent", "Overdue"], to: "Paid", label: "Record payment" }, note: "Payment recorded against the invoice.",
    rows: [
      { cells: ["INV-014", "Mehta Residence"], group: "", status: "Paid", amount: 238277 },
      { cells: ["INV-015", "Mehta Residence"], group: "", status: "Sent", amount: 317703 },
      { cells: ["INV-016", "Clinic fit-out"], group: "", status: "Overdue", amount: 162000 },
      { cells: ["INV-017", "Cafe, Indiranagar"], group: "", status: "Sent", amount: 336000 },
      { cells: ["INV-018", "Villa, Sarjapur"], group: "", status: "Draft", amount: 1095000 },
    ],
  },
  costing: {
    title: "Costing library", nav: "library", label: "RYVO costing library", columns: ["Item", "Cost", "Selling price", "Margin"], filterBy: "group", filterLabel: "Filter items by category", note: "",
    rows: [
      { cells: ["BWP ply 19 mm", "₹128 / sq ft", "₹164 / sq ft", "22%"], group: "Plywood", status: "" },
      { cells: ["MR ply 12 mm", "₹82 / sq ft", "₹104 / sq ft", "21%"], group: "Plywood", status: "" },
      { cells: ["Laminate 1 mm", "₹64 / sq ft", "₹89 / sq ft", "28%"], group: "Laminates", status: "" },
      { cells: ["Soft-close hinge", "₹210 / no", "₹256 / no", "18%"], group: "Hardware", status: "" },
      { cells: ["Tandem drawer", "₹2,350 / no", "₹2,940 / no", "20%"], group: "Hardware", status: "" },
    ],
  },
  documents: {
    title: "Documents · Mehta Residence", nav: "documents", label: "RYVO project documents", columns: ["File", "Added by", "Date"], filterBy: "group", filterLabel: "Open a folder",
    action: { from: ["Private"], to: "Shared", label: "Share with client" }, note: "The client can now open this file.",
    rows: [
      { cells: ["Kitchen elevation.dwg", "Design team", "18 Dec"], group: "Drawings", status: "Shared" },
      { cells: ["Electrical plan.pdf", "Design team", "16 Dec"], group: "Drawings", status: "Private" },
      { cells: ["BOQ v2 signed.pdf", "Client", "12 Dec"], group: "Contracts", status: "Shared" },
      { cells: ["Site photo 06.jpg", "Site team", "20 Dec"], group: "Site photos", status: "Private" },
      { cells: ["Site photo 05.jpg", "Site team", "19 Dec"], group: "Site photos", status: "Shared" },
    ],
  },
  expenses: {
    title: "Expenses · Mehta Residence", nav: "projects", label: "RYVO expenses list", columns: ["Expense", "Date", "Amount"], filterBy: "group", filterLabel: "Filter expenses by type", total: "Spent",
    action: { from: ["Not linked"], to: "Linked", label: "Link to BOQ v2" }, note: "The expense now counts towards this BOQ's margin.",
    rows: [
      { cells: ["Plywood, 40 sheets", "18 Dec"], group: "Material", status: "Linked", amount: 84200 },
      { cells: ["Carpenter team", "17 Dec"], group: "Labour", status: "Linked", amount: 62000 },
      { cells: ["Tile transport", "15 Dec"], group: "Logistics", status: "Not linked", amount: 6800 },
      { cells: ["Hinges and channels", "14 Dec"], group: "Material", status: "Not linked", amount: 21400 },
    ],
  },
  proposals: {
    title: "Proposals", nav: "documents", label: "RYVO proposals list", columns: ["Proposal", "Client", "Value"], filterBy: "status", filterLabel: "Filter proposals by status", total: "Total shown",
    action: { from: ["Draft"], to: "Sent", label: "Share with client" }, note: "Proposal shared with the client.",
    rows: [
      { cells: ["PRO-021", "Mehta family"], group: "", status: "Approved", amount: 794258 },
      { cells: ["PRO-022", "Cafe, Indiranagar"], group: "", status: "Viewed", amount: 1120000 },
      { cells: ["PRO-023", "Clinic fit-out"], group: "", status: "Draft", amount: 540000 },
      { cells: ["PRO-024", "Villa, Sarjapur"], group: "", status: "Draft", amount: 3650000 },
    ],
  },
  approvals: {
    title: "Client approvals", nav: "projects", label: "RYVO client approvals list", columns: ["Request", "Project", "Requested"], filterBy: "status", filterLabel: "Filter approvals by status",
    action: { from: ["Pending", "Changes"], to: "Approved", label: "Record approval" }, note: "Decision saved on the project record.",
    rows: [
      { cells: ["BOQ v2", "Mehta Residence", "10 Dec"], group: "", status: "Approved" },
      { cells: ["Kitchen layout, option B", "Mehta Residence", "18 Dec"], group: "", status: "Pending" },
      { cells: ["Wardrobe finish", "Mehta Residence", "19 Dec"], group: "", status: "Changes" },
      { cells: ["Counter stone", "Cafe, Indiranagar", "20 Dec"], group: "", status: "Pending" },
    ],
  },
  payments: {
    title: "Payments · Mehta Residence", nav: "invoices", label: "RYVO payments list", columns: ["Milestone", "Invoice", "Amount"], filterBy: "status", filterLabel: "Filter payments by status", total: "Total shown",
    action: { from: ["Sent"], to: "Received", label: "Receive payment" }, note: "Payment received and matched to the invoice.",
    rows: [
      { cells: ["Advance · 30%", "INV-014"], group: "", status: "Received", amount: 238277 },
      { cells: ["BOQ approval · 40%", "INV-015"], group: "", status: "Sent", amount: 317703 },
      { cells: ["Handover · 30%", "Not raised"], group: "", status: "Draft", amount: 238278 },
    ],
  },
  vendors: {
    title: "Vendor marketplace", nav: "vendors", label: "RYVO vendor marketplace", columns: ["Vendor", "Category", "City"], filterBy: "group", filterLabel: "Filter vendors by category",
    action: { from: ["Verified"], to: "Contact shared", label: "Verify with OTP" }, note: "Verified. The vendor's contact details are on their way to you.",
    rows: [
      { cells: ["Vendor A", "Tiles and stone", "Pune"], group: "Tiles", status: "Verified" },
      { cells: ["Vendor B", "Ceramic tiles", "Bengaluru"], group: "Tiles", status: "Verified" },
      { cells: ["Vendor C", "Modular kitchens", "Mumbai"], group: "Kitchens", status: "Verified" },
      { cells: ["Vendor D", "Decorative lighting", "Pune"], group: "Lighting", status: "Verified" },
      { cells: ["Vendor E", "Hardware and fittings", "Delhi"], group: "Hardware", status: "Verified" },
    ],
  },
} satisfies Record<string, TableSpec>;
export type TableKey = keyof typeof TABLES;
