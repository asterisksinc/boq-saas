import type { FeatureSlug } from "@/lib/marketing/features";
import BoardView from "./BoardView";
import DashboardView from "./DashboardView";
import PortalView from "./PortalView";
import TableView from "./TableView";
import TodayView from "./TodayView";

/** The two large product windows on each feature page: the module itself, then where it shows up next. */
export const FEATURE_VIEWS: Record<FeatureSlug, { summary: React.ReactNode; experience: React.ReactNode }> = {
  "boq-creation": { summary: <TableView view="boq" />, experience: <TableView view="proposals" /> },
  "excel-import": { summary: <TableView view="costing" />, experience: <TableView view="boq" /> },
  "boq-templates": { summary: <TableView view="boq" />, experience: <TableView view="costing" /> },
  "client-approvals": { summary: <TableView view="approvals" />, experience: <PortalView tab="Approvals" /> },
  documents: { summary: <TableView view="documents" />, experience: <PortalView tab="Documents" /> },
  "costing-library": { summary: <TableView view="costing" />, experience: <TableView view="boq" /> },
  "project-management": { summary: <TodayView />, experience: <DashboardView /> },
  "lead-management": { summary: <TableView view="leads" />, experience: <DashboardView /> },
  "project-activities": { summary: <TodayView />, experience: <TableView view="approvals" /> },
  invoicing: { summary: <TableView view="invoices" />, experience: <TableView view="payments" /> },
  proposals: { summary: <TableView view="proposals" select={2} />, experience: <PortalView /> },
  "expense-management": { summary: <TableView view="expenses" select={2} />, experience: <DashboardView /> },
  "payments-tracking": { summary: <TableView view="payments" />, experience: <PortalView tab="Payments" /> },
  "margins-tracking": { summary: <TableView view="costing" />, experience: <DashboardView /> },
  reporting: { summary: <DashboardView />, experience: <TableView view="invoices" /> },
};

/** Hero and showcase windows of the module pages, by the module page's key in lib/marketing/modules.ts. */
export const MODULE_VIEWS = {
  "mood-boards": { hero: <BoardView />, showcase: <BoardView room="Bedroom" layout="Grid" /> },
  "vendor-marketplace": { hero: <TableView view="vendors" select={0} />, showcase: <TableView view="vendors" filter="Tiles" /> },
  "client-portal": { hero: <PortalView />, showcase: <PortalView tab="Approvals" /> },
};
