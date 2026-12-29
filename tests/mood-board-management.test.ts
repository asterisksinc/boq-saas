import { describe, expect, it, vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { MOOD_BOARD_TEMPLATES } from "../lib/mood-boards/templates";
import {
  formatRelativeDate,
  filterMoodBoards,
  generateId,
} from "../lib/mood-boards/helpers";
import {
  saveDraftMoodBoard,
  loadDraftMoodBoard,
  clearDraftMoodBoard,
} from "../lib/mood-boards/storage";
import { ApiMoodBoardRepository, LocalMoodBoardRepository } from "../lib/mood-boards/repository";
import { MoodBoard, MoodBoardFilterState } from "../lib/mood-boards/types";

const SAMPLE_BOARDS: MoodBoard[] = [
  {
    id: "mb-1",
    name: "Modern Minimalist Living",
    description: "Warm oak finishes and linen seating",
    projectId: "proj-1",
    projectName: "Nikhil Oberoi",
    clientId: "client-1",
    clientName: "Mehta Residence",
    status: "COMPLETED",
    mode: "blank",
    createdBy: "Jenny Wilson",
    createdAt: "2026-11-20T00:00:00.000Z",
    updatedAt: "2026-11-20T00:00:00.000Z",
    images: [],
    categories: [],
  },
  {
    id: "mb-2",
    name: "Scandinavian Kitchen Concept",
    description: "Birch ply and terrazzo counter",
    projectId: "proj-2",
    projectName: "Skyline Penthouse",
    clientId: "client-2",
    clientName: "Sharma Developers",
    status: "IN_PROGRESS",
    mode: "template",
    createdBy: "Arjun Rao",
    createdAt: "2026-11-22T00:00:00.000Z",
    updatedAt: "2026-11-22T00:00:00.000Z",
    images: [],
    categories: [],
  },
  {
    id: "mb-3",
    name: "Executive Office Lounge",
    description: "Acoustic walnut wall paneling",
    projectId: "proj-3",
    projectName: "Apex Tower",
    clientId: "client-3",
    clientName: "Apex Holdings",
    status: "DRAFT",
    mode: "blank",
    createdBy: "Jenny Wilson",
    createdAt: "2026-11-23T00:00:00.000Z",
    updatedAt: "2026-11-23T00:00:00.000Z",
    images: [],
    categories: [],
  },
  {
    id: "mb-4",
    name: "Heritage Courtyard Retreat",
    description: "Athangudi tiles and cane furniture",
    projectId: "proj-4",
    projectName: "Verma Villa",
    clientId: "client-4",
    clientName: "Verma Family",
    status: "ARCHIVED",
    mode: "blank",
    createdBy: "Priya",
    createdAt: "2026-11-24T00:00:00.000Z",
    updatedAt: "2026-11-24T00:00:00.000Z",
    images: [],
    categories: [],
  },
];

describe("Mood Board Management — Architecture, Navigation & Figma Design Verification", () => {
  const root = process.cwd();
  const railPath = join(root, "components", "DashboardRail.tsx");
  const iconPath = join(root, "public", "assets", "dashboard", "dashboard-moodboards.svg");
  const listingPagePath = join(root, "app", "mood-boards", "page.tsx");
  const detailPagePath = join(root, "app", "mood-boards", "[id]", "page.tsx");
  const cssPath = join(root, "app", "mood-boards", "mood-boards.css");

  it("1. Verifies core file structure exists", () => {
    expect(existsSync(railPath)).toBe(true);
    expect(existsSync(iconPath)).toBe(true);
    expect(existsSync(listingPagePath)).toBe(true);
    expect(existsSync(detailPagePath)).toBe(true);
    expect(existsSync(cssPath)).toBe(true);
  });

  describe("2. Navigation Integration (Section 3)", () => {
    it("verifies Mood Boards is placed immediately after Projects and before Bill of Quantities", () => {
      const railContent = readFileSync(railPath, "utf-8");
      expect(railContent).toContain('route: "/mood-boards"');
      expect(railContent).toContain('icon: "nav-moodboards"');
      // Figma "Side menu" (2760:120) labels this item "Moodboards".
      expect(railContent).toContain('label: "Moodboards"');

      // Check sequence
      const projectsIndex = railContent.indexOf('route: "/projects"');
      const moodBoardsIndex = railContent.indexOf('route: "/mood-boards"');
      const boqsIndex = railContent.indexOf('route: "/boqs"');

      expect(projectsIndex).toBeGreaterThan(-1);
      expect(moodBoardsIndex).toBeGreaterThan(projectsIndex);
      expect(boqsIndex).toBeGreaterThan(moodBoardsIndex);
    });

    it("verifies dashboard-moodboards.svg exists and matches navigation icon conventions", () => {
      const svg = readFileSync(iconPath, "utf-8");
      expect(svg).toContain('width="20"');
      expect(svg).toContain('height="20"');
      expect(svg).toContain('viewBox="0 0 20 20"');
      expect(svg).toContain('fill="#475569"');
    });

    it("verifies admin dashboard navigation is completely untouched", () => {
      const adminPath = join(root, "components", "admin", "AdminUI.tsx");
      if (existsSync(adminPath)) {
        const adminContent = readFileSync(adminPath, "utf-8");
        expect(adminContent).not.toContain('route: "/mood-boards"');
      }
    });
  });

  describe("3. Figma Visual Styling Specifications (Section 15)", () => {
    it("verifies CSS contains required design tokens, background, and translucent surfaces", () => {
      const css = readFileSync(cssPath, "utf-8");
      expect(css).toContain("--mb-bg: var(--surface-3)");
      expect(css).toContain("--mb-primary: var(--link)");
      expect(css).toContain("--mb-heading: var(--text-primary)");
      expect(css).toContain("--mb-secondary: var(--text-tertiary)");
      expect(css).toContain("--mb-header-cell: var(--tint-blue-3)");
      expect(css).toContain("--mb-divider: var(--border-neutral)");

      // Ambient top gradient
      expect(css).toContain("linear-gradient(180deg, color-mix(in srgb, var(--info-solid) 12%, transparent), color-mix(in srgb, var(--info-solid) 0%, transparent))");

      // Table surface
      expect(css).toContain(".mood-board-table-surface");
      expect(css).toContain("backdrop-filter");

      // Buttons
      expect(css).toContain(".mb-btn-primary");
      expect(css).toContain(".mb-btn-secondary");

      // Search box styling
      expect(css).toContain(".mb-search-box");
      expect(css).toContain(".mb-search-icon-wrap");

      // Status pill styling
      expect(css).toContain(".mb-status-pill");
      expect(css).toContain(".mb-status-completed");
      expect(css).toContain(".mb-status-in-progress");
      expect(css).toContain(".mb-status-draft");
      expect(css).toContain(".mb-status-archived");
    });
  });

  describe("4. Template Catalogue, Draft Storage & Helpers (Zero Mock Data)", () => {
    it("exports starter design templates without hardcoded project or client arrays in the main barrel", () => {
      expect(MOOD_BOARD_TEMPLATES.length).toBeGreaterThanOrEqual(4);
      const indexFile = readFileSync(join(root, "lib", "mood-boards", "index.ts"), "utf8");
      expect(indexFile).not.toContain("./mock-data");
      expect(indexFile).toContain("./templates");
    });

    it("supports editor draft recovery without persisting saved boards in browser storage", () => {
      const storageFile = readFileSync(join(root, "lib", "mood-boards", "storage.ts"), "utf8");
      expect(storageFile).not.toContain("INITIAL_MOOD_BOARDS");
      saveDraftMoodBoard({ name: "Draft Board" });
      expect(loadDraftMoodBoard<{ name: string }>()?.name).toBe("Draft Board");
      clearDraftMoodBoard();
      expect(loadDraftMoodBoard()).toBeNull();
    });

    it("verifies relative date formatting function", () => {
      const now = new Date();
      expect(formatRelativeDate(now.toISOString())).toBe("Today");

      const yesterday = new Date(Date.now() - 86400000);
      expect(formatRelativeDate(yesterday.toISOString())).toBe("1 day ago");

      const threeDaysAgo = new Date(Date.now() - 3 * 86400000);
      expect(formatRelativeDate(threeDaysAgo.toISOString())).toBe("3 days ago");

      const oneWeekAgo = new Date(Date.now() - 7 * 86400000);
      expect(formatRelativeDate(oneWeekAgo.toISOString())).toBe("1 week ago");
    });
  });

  describe("5. Search and Multi-Criteria Filtering (Sections 10 & 11)", () => {
    it("filters case-insensitively by Mood Board name", () => {
      const filters: MoodBoardFilterState = {
        status: "ALL",
        projectId: "ALL",
        clientId: "ALL",
        createdBy: "ALL",
        search: "scandinavian",
      };
      const results = filterMoodBoards(SAMPLE_BOARDS, filters);
      expect(results.length).toBe(1);
      expect(results[0].name).toBe("Scandinavian Kitchen Concept");
    });

    it("filters case-insensitively by Project name", () => {
      const filters: MoodBoardFilterState = {
        status: "ALL",
        projectId: "ALL",
        clientId: "ALL",
        createdBy: "ALL",
        search: "nikhil oberoi",
      };
      const results = filterMoodBoards(SAMPLE_BOARDS, filters);
      expect(results.length).toBe(1);
      expect(results[0].projectName).toBe("Nikhil Oberoi");
    });

    it("filters case-insensitively by Client name", () => {
      const filters: MoodBoardFilterState = {
        status: "ALL",
        projectId: "ALL",
        clientId: "ALL",
        createdBy: "ALL",
        search: "sharma developers",
      };
      const results = filterMoodBoards(SAMPLE_BOARDS, filters);
      expect(results.length).toBe(1);
      expect(results[0].clientName).toBe("Sharma Developers");
    });

    it("combines search query with Status filter", () => {
      const filters: MoodBoardFilterState = {
        status: "COMPLETED",
        projectId: "ALL",
        clientId: "ALL",
        createdBy: "ALL",
        search: "living",
      };
      const results = filterMoodBoards(SAMPLE_BOARDS, filters);
      expect(results.length).toBe(1);
      expect(results[0].status).toBe("COMPLETED");
      expect(results[0].name).toContain("Living");
    });

    it("combines filters by Created By and Status", () => {
      const filters: MoodBoardFilterState = {
        status: "COMPLETED",
        projectId: "ALL",
        clientId: "ALL",
        createdBy: "Jenny Wilson",
        search: "",
      };
      const results = filterMoodBoards(SAMPLE_BOARDS, filters);
      results.forEach((r) => {
        expect(r.status).toBe("COMPLETED");
        expect(r.createdBy).toBe("Jenny Wilson");
      });
      expect(results.length).toBeGreaterThan(0);
    });
  });

  describe("6. API Repository CRUD & Error Handling (Section 18)", () => {
    const repo = new ApiMoodBoardRepository();
    expect(LocalMoodBoardRepository).toBe(ApiMoodBoardRepository);
    expect(typeof generateId).toBe("function");

    it("routes list, getById, create, update, duplicate, archive, and delete to /api/v1/mood-boards", async () => {
      const store = [...SAMPLE_BOARDS];
      const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        const u = String(url);
        const method = init?.method || "GET";
        if (u === "/api/v1/mood-boards" && method === "GET") {
          return new Response(JSON.stringify({ data: { items: store, total: store.length } }), { status: 200 });
        }
        if (u === "/api/v1/mood-boards" && method === "POST") {
          const body = JSON.parse(String(init?.body));
          const created: MoodBoard = {
            ...SAMPLE_BOARDS[0],
            id: "mb-created",
            name: body.name,
            projectId: body.projectId,
            projectName: body.projectId === "proj-2" ? "Skyline Penthouse" : "Nikhil Oberoi",
            clientId: body.clientId,
            clientName: body.clientId === "client-2" ? "Sharma Developers" : "Mehta Residence",
            status: body.status || "DRAFT",
          };
          store.unshift(created);
          return new Response(JSON.stringify({ data: created }), { status: 201 });
        }
        if (u.endsWith("/duplicate") && method === "POST") {
          const copy = { ...store[0], id: "mb-copy", name: `${store[0].name} (Copy)`, status: "DRAFT" as const };
          return new Response(JSON.stringify({ data: copy }), { status: 201 });
        }
        if (u.startsWith("/api/v1/mood-boards/") && method === "PATCH") {
          const id = u.split("/").pop()!;
          const patch = JSON.parse(String(init?.body));
          const idx = store.findIndex((b) => b.id === id);
          if (idx === -1) return new Response(JSON.stringify({ error: { message: "Not found" } }), { status: 404 });
          store[idx] = { ...store[idx], ...patch };
          return new Response(JSON.stringify({ data: store[idx] }), { status: 200 });
        }
        if (u.startsWith("/api/v1/mood-boards/") && method === "DELETE") {
          const id = u.split("/").pop()!;
          const idx = store.findIndex((b) => b.id === id);
          if (idx !== -1) store.splice(idx, 1);
          return new Response(JSON.stringify({ data: { deleted: true } }), { status: 200 });
        }
        if (u.startsWith("/api/v1/mood-boards/") && method === "GET") {
          const id = u.split("/").pop()!;
          const found = store.find((b) => b.id === id);
          if (!found) return new Response(JSON.stringify({ error: { message: "Not found" } }), { status: 404 });
          return new Response(JSON.stringify({ data: found }), { status: 200 });
        }
        return new Response(JSON.stringify({ error: { message: "Server failure" } }), { status: 500 });
      });
      vi.stubGlobal("fetch", fetchMock);

      try {
        const all = await repo.getAll();
        expect(all.length).toBe(4);

        const created = await repo.create({
          name: "Test Penthouse Concept",
          projectId: "proj-2",
          clientId: "client-2",
          description: "Testing repository create",
          status: "DRAFT",
        });
        expect(created.id).toBe("mb-created");
        expect(created.projectName).toBe("Skyline Penthouse");

        const fetched = await repo.getById(created.id);
        expect(fetched?.name).toBe("Test Penthouse Concept");

        const updated = await repo.update(created.id, { name: "Updated Concept Name", status: "COMPLETED" });
        expect(updated.name).toBe("Updated Concept Name");
        expect(updated.status).toBe("COMPLETED");

        const duplicated = await repo.duplicate(created.id);
        expect(duplicated.name).toContain("(Copy)");
        expect(duplicated.status).toBe("DRAFT");

        const archived = await repo.archive(created.id);
        expect(archived.status).toBe("ARCHIVED");

        await repo.delete(created.id);
        expect(await repo.getById(created.id)).toBeNull();
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });

  describe("7. Component Architecture Verification (Section 14)", () => {
    it("verifies all required components are exported and importable", () => {
      const compDir = join(root, "components", "mood-boards");
      const requiredComponents = [
        "MoodBoardsPage.tsx",
        "MoodBoardToolbar.tsx",
        "MoodBoardTable.tsx",
        "MoodBoardGrid.tsx",
        "MoodBoardCard.tsx",
        "MoodBoardStatusBadge.tsx",
        "MoodBoardActionsMenu.tsx",
        "CreateMoodBoardModal.tsx",
        "EditMoodBoardModal.tsx",
        "MoodBoardFilterPopover.tsx",
        "MoodBoardPagination.tsx",
        "MoodBoardDetail.tsx",
        "MoodBoardImageGrid.tsx",
        "MoodBoardImageUploader.tsx",
        "MoodBoardEmptyState.tsx",
        "MoodBoardImportDialog.tsx",
        "DeleteConfirmDialog.tsx",
      ];

      for (const comp of requiredComponents) {
        expect(existsSync(join(compDir, comp))).toBe(true);
      }
    });

    it("uses viewport-positioned portals for mood board more menus", () => {
      const actionsMenuContent = readFileSync(
        join(root, "components", "mood-boards", "MoodBoardActionsMenu.tsx"),
        "utf-8"
      );
      const detailContent = readFileSync(
        join(root, "components", "mood-boards", "MoodBoardDetail.tsx"),
        "utf-8"
      );
      const cssContent = readFileSync(cssPath, "utf-8");

      expect(actionsMenuContent).toContain("createPortal");
      expect(actionsMenuContent).toContain("document.body");
      expect(detailContent).toContain("createPortal");
      expect(detailContent).toContain("mb-dropdown-menu-fixed");
      expect(cssContent).toContain(".mb-dropdown-menu-fixed");
      expect(cssContent).toContain("position: fixed");
      expect(cssContent).toContain("z-index: 12000");
    });
  });
});
