import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const read = (...parts: string[]) => readFileSync(join(process.cwd(), ...parts), "utf8");

describe("Leads — backend API data layer", () => {
    const client = read("lib", "api", "leads.ts");

    it("wires every lead operation directly to the backend API without browser local-store fallback", () => {
        expect(client).toContain("export const LEADS_BACKEND_ENABLED = true");
        expect(client).not.toContain('from "../leads/local-store"');
        expect(client).toContain("/api/v1/leads");
        expect(client).toContain('"moodboards"');
        expect(client).toContain("expensesTotal?: number | null");
        for (const fn of ["listLeads", "listLeadBoard", "getLead", "createLead", "updateLead", "deleteLead", "exportLeads", "importLeads",
            "listLeadRelated", "listLeadCallLogs", "saveLeadCallLog", "deleteLeadCallLog", "listLeadNotes", "saveLeadNote", "deleteLeadNote"]) {
            const body = client.slice(client.indexOf(`function ${fn}`), client.indexOf(`function ${fn}`) + 450);
            expect(body, fn).toMatch(/fetchApi|fetch\(`\/api\/v1\/leads/);
            expect(body, fn).not.toContain("if (!LEADS_BACKEND_ENABLED)");
        }
    });

    it("keeps the planned REST paths for the backend team", () => {
        for (const path of ["/api/v1/leads", "/api/v1/leads/export", "/api/v1/leads/import", "/call-logs", "/notes"]) {
            expect(client).toContain(path);
        }
    });

    it("uses backend status pipeline and does not seed browser localStorage sample leads", () => {
        expect(client).not.toContain("local-store");
        expect(client).not.toContain("sampleStore");
        for (const stage of ["new", "contacted", "interested", "qualified", "unqualified", "lost", "won", "churned"]) {
            expect(client).toContain(`"${stage}"`);
        }
    });
});

describe("Leads — pages and grouped sidebar", () => {
    it("ships list/board, detail and drawer components on the dashboard shell", () => {
        const list = read("app", "leads", "page.tsx");
        const detail = read("app", "leads", "[id]", "page.tsx");
        expect(list).toContain('DashboardRail current="/leads"');
        expect(list).toContain("LeadBoard");
        expect(list).toContain("Export Excel");
        expect(list).toContain("Import Excel");
        expect(detail).toContain("Lead Information");
        // Figma lead detail: Back link, Last Contacted, Export + Edit Lead (contact actions in the menu), per-tab create action.
        for (const text of ["WhatsApp", "ld-back", "Last Contacted", "ld-square-btn--primary", "runTabAction", 'label="Assign to"']) expect(detail).toContain(text);
        // Five KPI cards, as in the design.
        for (const k of ["Projects", "BOQ Value", "Invoices", "Expenses", "Outstanding Amount"]) expect(detail).toContain(`label: "${k}", value:`);
        expect(detail).not.toContain("ld-breadcrumb");
        expect(detail).not.toContain('label="Lead Source"');
        for (const tab of ["Projects", "BOQs", "Proposals", "Invoices", "Moodboards", "Tasks", "Approvals", "Call Logs", "Notes"]) {
            expect(detail).toContain(`label: "${tab}"`);
        }
        const drawers = read("components", "leads", "LeadDrawers.tsx");
        expect(drawers).toContain("Add Lead");
        expect(drawers).toContain("New Call Log");
        expect(drawers).toContain("New Note");
    });

    it("groups the sidebar per Figma with Leads first", () => {
        const rail = read("components", "DashboardRail.tsx");
        const groups = ["Relationship & Projects", "Design & Estimation", "Sales & Finance", "Insights", "Administration"];
        let last = -1;
        for (const group of groups) {
            const at = rail.indexOf(`title: "${group}"`);
            expect(at).toBeGreaterThan(last);
            last = at;
        }
        expect(rail.indexOf('route: "/leads"')).toBeLessThan(rail.indexOf('route: "/projects"'));
        expect(rail).toContain("fig-side-menu");
        expect(rail).toContain('{ route: "/dashboard", icon: "dashboard-overview-active", label: "Overview" }');
    });

    it("overlays the expanded sidebar on the page instead of pushing it", () => {
        const css = read("app", "globals.css");
        expect(css).toMatch(/\.fig-side-menu\s*\{[^}]*z-index:\s*90/);
        // Expanding must not resize or shift the page or the plan bar.
        expect(css).not.toMatch(/data-sidebar="expanded"\][^{}]*\.fig-dashboard-main[^{}]*\{[^}]*(width|margin-left)\s*:/);
        expect(css).not.toMatch(/data-sidebar="expanded"\][^{}]*\.plan-change-bar-wrapper/);
    });

    it("does not keep the sidebar expanded across page loads", () => {
        const rail = read("components", "DashboardRail.tsx");
        expect(rail).not.toMatch(/localStorage|sessionStorage|document\.cookie|SIDEBAR_STORAGE_KEY/);
        expect(read("app", "layout.tsx")).not.toContain("sidebarInitScript");
        expect(rail).toContain("onMouseLeave={() => setSidebarExpanded(false)}");
    });
});
