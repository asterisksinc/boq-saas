import type { FeatureSlug } from "@/lib/marketing/features";
import { S } from "./scenes";
import type { SceneSpec } from "./types";

/** The five workflow scenes on each feature page, in step order. Sample data only. */
export const FEATURE_STEPS: Record<FeatureSlug, SceneSpec[]> = {
  "boq-creation": [
    { kind: "form", title: "New BOQ", fields: [["Project", "Mehta Residence"], ["Rooms", "Living, Kitchen, Bedroom"], ["Start from", "3 BHK template"]], button: "Create BOQ" },
    { kind: "list", title: "Kitchen", badge: "3 categories", rows: [["Carpentry", "Base units, wall units"], ["Hardware", "Hinges, drawers"], ["Stone", "Counter top"]] },
    S.boq,
    { kind: "list", title: "Versions", rows: [["Version 3", "Wardrobe finish changed", "Current"], ["Version 2", "Kitchen quantity updated"], ["Version 1", "First estimate"]] },
    { kind: "flow", title: "Approved in one click", nodes: ["BOQ v3", "Approved", "Proposal"], note: "PRO-021 created from BOQ v3" },
  ],
  "excel-import": [
    { kind: "list", title: "Import into", rows: [["BOQs", "Rooms, items and rates", "Current"], ["Costing library", "Items and costs"], ["Leads", "Names and contacts"]] },
    { kind: "form", title: "Import items", fields: [["Module", "BOQs"], ["Source", "Excel file"]], button: "Excel import" },
    { kind: "files", title: "Templates", badge: "Download", items: [["BOQ template", "XLS"], ["Costing template", "XLS"], ["Leads template", "XLS"]] },
    { kind: "table", title: "boq-template.xlsx", badge: "Sheet 1", head: ["Item", "Unit", "Rate"], rows: [["Base unit", "sq ft", "1,650"], ["Wall unit", "sq ft", "1,480"], ["Counter top", "sq ft", "920"]] },
    S.import,
  ],
  "boq-templates": [
    { kind: "list", title: "Project type", rows: [["Apartment", "2, 3 and 4 BHK", "Current"], ["Office", "Open plan and cabins"], ["Retail", "Showroom and store"]] },
    { kind: "form", title: "BOQ format", fields: [["Group by", "Room, then category"], ["Columns", "Qty, unit, rate, amount"]], button: "Apply format" },
    { kind: "files", title: "3 BHK apartment", badge: "8 rooms", items: [["Living room", "folder"], ["Kitchen", "folder"], ["Master bedroom", "folder"]] },
    { kind: "table", title: "Kitchen", badge: "22 items", head: ["Item", "Unit", "Rate"], rows: [["Base unit", "sq ft", "₹1,650"], ["Wall unit", "sq ft", "₹1,480"], ["Tandem drawer", "nos", "₹2,350"]] },
    S.template,
  ],
  "client-approvals": [
    { kind: "form", title: "New approval", fields: [["Type", "BOQ approval"], ["Due", "20 December"]], button: "Create request" },
    { kind: "form", title: "Request details", fields: [["Title", "Kitchen layout, option B"], ["Note", "Please confirm the island size"], ["Attachment", "kitchen-layout.pdf"]], button: "Save" },
    { kind: "search", query: "Mehta", chips: ["Projects"], rows: [["Mehta Residence", "Execution", "Active"], ["Mehta Office", "Design", "Planning"]] },
    { kind: "search", query: "Mehta", chips: ["Leads"], rows: [["Mehta family", "Client · Mehta Residence", "Won"], ["Mehta Textiles", "Enquiry", "New"]] },
    { kind: "chat", title: "Kitchen layout, option B", rows: [["out", "Please confirm the island size."], ["in", "Approved. Go with 6 ft."]], button: "Approved" },
  ],
  documents: [
    { kind: "form", title: "New folder", fields: [["Name", "Working drawings"], ["Project", "Mehta Residence"]], button: "Create folder" },
    { kind: "upload", title: "Upload files", file: "kitchen-elevation.pdf", note: "3 files uploaded", rows: [["Site photo 06.jpg", "Done"], ["BOQ v2 signed.pdf", "Done"]] },
    S.files,
    { kind: "search", query: "kitchen", chips: ["All projects"], rows: [["Kitchen elevation", "Drawings · Mehta Residence"], ["Kitchen layout, option B", "Approvals · Mehta Residence", "Approved"], ["Kitchen quote", "BOQs · Cafe, Indiranagar"]] },
    { kind: "list", title: "Client view", badge: "2 viewed", rows: [["BOQ v2 signed", "Opened by client today", "Viewed"], ["Kitchen elevation", "Opened by client yesterday", "Viewed"], ["Handover checklist", "Shared just now", "Shared"]] },
  ],
  "costing-library": [
    { kind: "form", title: "New item", fields: [["Name", "BWP ply 19 mm"], ["Unit", "sq ft"]], button: "Create item" },
    { kind: "list", title: "Categories", rows: [["Plywood", "18 items", "Current"], ["Hardware", "42 items"], ["Laminates", "36 items"]] },
    { kind: "form", title: "BWP ply 19 mm", fields: [["Cost", "₹128 per sq ft"], ["Selling price", "₹164 per sq ft"], ["Margin", "22%"]], button: "Save details" },
    S.library,
    { kind: "flow", title: "BWP ply 19 mm", nodes: ["BOQ", "Proposal", "Invoice"], note: "One rate, used in all three" },
  ],
  "project-management": [
    { kind: "form", title: "Mehta Residence", fields: [["Client", "Mehta family"], ["Type", "3 BHK apartment"], ["Site", "Pune"]], button: "Save project" },
    S.boq,
    S.costs,
    S.files,
    { kind: "list", title: "Activity", badge: "Today", rows: [["Advance received", "₹2,38,277", "Paid"], ["BOQ v2 approved", "By the client", "Approved"], ["Kitchen elevation added", "By the design team"]] },
  ],
  "lead-management": [
    { kind: "form", title: "New lead", fields: [["Name", "3 BHK, Whitefield"], ["Source", "Website form"], ["Budget", "₹18L to ₹22L"]], button: "Create lead" },
    { kind: "form", title: "3 BHK, Whitefield", fields: [["Owner", "Design team"], ["Next step", "Site visit, Friday"]], button: "Save" },
    { kind: "list", title: "Linked records", rows: [["Mehta Residence", "Project", "Active"], ["BOQ v2", "₹6,73,100", "Approved"], ["Proposal PRO-021", "₹7,94,258", "Sent"]] },
    { kind: "tasks", title: "Follow-ups", items: [["Intro call logged", true], ["Site visit booked", true], ["Send first estimate", false]] },
    { kind: "stages", title: "3 BHK, Whitefield", steps: ["New", "Contacted", "Qualified", "Won"], active: 2, note: "Moved to Qualified today" },
  ],
  "project-activities": [
    S.project,
    S.tasks,
    { kind: "bars", title: "Tasks done", value: "14 of 22", bars: [["Design", 90, 90], ["BOQ", 72, 72], ["Site", 84, 46], ["Handover", 40, 6]], legend: ["Planned", "Done"] },
    { kind: "form", title: "Request approval", fields: [["Stage", "Execution"], ["Item", "Wall panelling sample"]], button: "Send to client" },
    S.approval,
  ],
  invoicing: [
    { kind: "flow", title: "From approved BOQ", nodes: ["BOQ v2", "Invoice"], note: "4 items carried over" },
    { kind: "form", title: "Pricing and terms", fields: [["Discount", "2% on early payment"], ["Terms", "Due in 7 days"]], button: "Save terms" },
    { ...S.invoice, stamp: "GST ready" } as SceneSpec,
    S.payments,
    { kind: "chat", title: "Invoice INV-014", rows: [["out", "Your invoice is ready. Pay with Razorpay."], ["in", "Paid ₹2,38,277"]], button: "Payment received" },
  ],
  proposals: [
    { kind: "form", title: "New proposal", fields: [["Client", "Mehta family"], ["Based on", "BOQ v2"]], button: "Create proposal" },
    { ...S.proposal, stamp: "Signed" } as SceneSpec,
    { kind: "list", title: "Proposals", badge: "3 open", rows: [["PRO-021 Mehta Residence", "₹7,94,258", "Approved"], ["PRO-022 Cafe, Indiranagar", "₹11,20,000", "Viewed"], ["PRO-023 Clinic fit-out", "₹5,40,000", "Draft"]] },
    { kind: "flow", title: "Data fetched from the BOQ", nodes: ["BOQ v2", "Proposal"], note: "Items, rates and totals filled in" },
    { kind: "files", title: "Share PRO-021", badge: "Link copied", items: [["Proposal PRO-021", "PDF"], ["BOQ v2 signed", "PDF"]] },
  ],
  "expense-management": [
    { kind: "form", title: "New expense", fields: [["Item", "Plywood, 40 sheets"], ["Amount", "₹84,200"]], button: "Add expense" },
    { kind: "form", title: "Link expense", fields: [["Type", "Material"], ["Project", "Mehta Residence"], ["BOQ", "BOQ v2"]], button: "Link" },
    S.expenses,
    S.report,
    S.profit,
  ],
  "payments-tracking": [
    { kind: "form", title: "New payment", fields: [["Milestone", "Advance · 30%"], ["Amount", "₹2,38,277"]], button: "Create payment" },
    { kind: "flow", title: "Linked end to end", nodes: ["Project", "BOQ v2", "INV-014"], note: "Advance · ₹2,38,277" },
    S.payments,
    { kind: "chat", title: "Payment request", rows: [["out", "Advance of ₹2,38,277. Pay with Razorpay."], ["in", "Payment done."]], button: "Received" },
    { kind: "table", title: "Payment report", badge: "December", head: ["Milestone", "Due", "Received"], rows: [["Advance", "₹2,38,277", "₹2,38,277"], ["BOQ approval", "₹3,17,703", "₹0"], ["Handover", "₹2,38,278", "₹0"]] },
  ],
  "margins-tracking": [
    { kind: "table", title: "BOQ v2 margins", head: ["Room", "Value", "Margin"], rows: [["Kitchen", "₹4,20,000", "26%"], ["Bedroom", "₹1,37,600", "22%"], ["Living room", "₹1,15,500", "19%"]] },
    S.library,
    S.costs,
    { kind: "bars", title: "Received and spent", value: "₹2.38L in", bars: [["Oct", 40, 18], ["Nov", 62, 40], ["Dec", 88, 58]], legend: ["Received", "Spent"] },
    S.profit,
  ],
  reporting: [
    { kind: "list", title: "Modules", rows: [["Invoices", "14 records", "Current"], ["Expenses", "38 records"], ["Leads", "26 records"]] },
    { kind: "form", title: "Invoices", fields: [["Report", "Collections summary"]], button: "Open report" },
    { kind: "form", title: "Choose dates", fields: [["From", "1 July 2026"], ["To", "31 December 2026"]], button: "Set dates" },
    S.report,
    { kind: "files", title: "Reports", badge: "Exported", items: [["Collections, Jul to Dec", "PDF"], ["Expenses, Jul to Dec", "PDF"]] },
  ],
};
