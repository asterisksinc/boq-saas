import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  sanitizeFilename,
  exportMoodBoardToPdf,
  downloadMoodBoardPdf,
} from "../lib/mood-boards/export-service";
import { MOOD_BOARD_TEMPLATES } from "../lib/mood-boards/templates";
import { saveDraftMoodBoard, loadDraftMoodBoard, clearDraftMoodBoard } from "../lib/mood-boards/storage";
import { moodBoardRepository } from "../lib/mood-boards/repository";
import type { MoodBoard, MoodBoardCategory } from "../lib/mood-boards/types";

const makeTestCategories = (): MoodBoardCategory[] => [
  {
    id: "cat-1",
    name: "Living Room",
    description: "Main lounge materials and soft furnishings",
    expanded: true,
    imageCount: 2,
    images: [
      { id: "img-1", name: "Oak Parquet", title: "Oak Parquet", previewUrl: "https://example.com/1.png", isCover: true },
      { id: "img-2", name: "Boucle Sofa", title: "Boucle Sofa", previewUrl: "https://example.com/2.png" },
    ],
  },
  { id: "cat-2", name: "Entrance", expanded: false, imageCount: 0, images: [] },
  { id: "cat-3", name: "Master Bedroom", expanded: false, imageCount: 0, images: [] },
  { id: "cat-4", name: "Kitchen", expanded: false, imageCount: 0, images: [] },
  { id: "cat-4", name: "Dining", expanded: false, imageCount: 0, images: [] },
  { id: "cat-5", name: "Bath & Stone", expanded: false, imageCount: 0, images: [] },
];

describe("Mood Board Creation Success & Download Experience — Figma Spec Verification", () => {
  const root = process.cwd();
  const modalCompPath = join(root, "components", "mood-boards", "MoodBoardSuccessModal.tsx");
  const exportServicePath = join(root, "lib", "mood-boards", "export-service.ts");
  const listingPagePath = join(root, "components", "mood-boards", "MoodBoardsPage.tsx");
  const editorCompPath = join(root, "components", "mood-boards", "editor", "CreateMoodBoardEditor.tsx");
  const cssPath = join(root, "app", "mood-boards", "mood-boards.css");
  const dashboardMoodBoardsPagePath = join(root, "app", "dashboard", "mood-boards", "page.tsx");

  const sampleBoard: MoodBoard = {
    id: "mb-test-success-01",
    name: "Modern Minimalist Living",
    description: "Serene living room interior design concept with premium warm oak finishes.",
    projectId: "proj-1",
    projectName: "Mehta Residence",
    clientId: "client-1",
    clientName: "John Doe",
    clientSubtitle: "Commercial Project",
    boqReference: "BOQ-0029",
    leadId: "lead-1",
    leadName: "Jenny Wilson",
    mode: "blank",
    categories: makeTestCategories(),
    images: [
      {
        id: "img-1",
        name: "Oak Texture Spec.jpg",
        previewUrl: "data:image/svg+xml;utf8,<svg></svg>",
      },
      {
        id: "img-2",
        name: "Linen Fabric Swatch.png",
        previewUrl: "data:image/svg+xml;utf8,<svg></svg>",
      },
    ],
    status: "DRAFT",
    createdBy: "Jenny Wilson",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  describe("1. File Architecture & Component Presence", () => {
    it("verifies MoodBoardSuccessModal component file exists", () => {
      expect(existsSync(modalCompPath)).toBe(true);
    });

    it("verifies export-service.ts exists", () => {
      expect(existsSync(exportServicePath)).toBe(true);
    });

    it("verifies app/dashboard/mood-boards/page.tsx route alias exists", () => {
      expect(existsSync(dashboardMoodBoardsPagePath)).toBe(true);
    });
  });

  describe("2. PDF Export Service (Section 11 Verification)", () => {
    it("sanitizes mood board title to valid, clean filenames", () => {
      expect(sanitizeFilename("Modern Minimalist Living")).toBe("Modern-Minimalist-Living-Moodboard.pdf");
      expect(sanitizeFilename("  3BHK Luxury Penthouse @ Bandra #1!  ")).toBe("3BHK-Luxury-Penthouse-Bandra-1-Moodboard.pdf");
      expect(sanitizeFilename("")).toBe("Moodboard-Moodboard.pdf");
    });

    it("generates standards-compliant PDF 1.4 byte content with valid header and trailer", () => {
      const result = exportMoodBoardToPdf(sampleBoard);
      expect(result.filename).toBe("Modern-Minimalist-Living-Moodboard.pdf");
      expect(result.pdfBytes.length).toBeGreaterThan(500);
      expect(result.pdfString).toContain("%PDF-1.4");
      expect(result.pdfString).toContain("%%EOF");
      expect(result.pdfString).toContain("xref");
      expect(result.pdfString).toContain("trailer");
      expect(result.pdfString).toContain("/Type /Catalog");
      expect(result.pdfString).toContain("/Type /Pages");
      expect(result.pageCount).toBeGreaterThanOrEqual(1);
    });

    it("embeds mood board metadata accurately inside the generated PDF document", () => {
      const result = exportMoodBoardToPdf(sampleBoard);
      expect(result.pdfString).toContain("Modern Minimalist Living");
      expect(result.pdfString).toContain("John Doe");
      expect(result.pdfString).toContain("Mehta Residence");
      expect(result.pdfString).toContain("BOQ-0029");
      expect(result.pdfString).toContain("Entrance");
      expect(result.pdfString).toContain("Master Bedroom");
    });

    it("supports multi-page pagination when categories or items increase", () => {
      const largeCategories: MoodBoardCategory[] = [
        ...makeTestCategories(),
        ...makeTestCategories().map((c, i) => ({
          ...c,
          id: `cat-extra-${i}`,
          name: `Extra Wing Room ${i + 1}`,
        })),
      ];
      const largeBoard: MoodBoard = {
        ...sampleBoard,
        categories: largeCategories,
      };

      const result = exportMoodBoardToPdf(largeBoard);
      expect(result.pageCount).toBeGreaterThan(1);
      expect(result.pdfString).toContain(`Page 1 of ${result.pageCount}`);
      expect(result.pdfString).toContain(`Page ${result.pageCount} of ${result.pageCount}`);
    });

    it("triggers downloadMoodBoardPdf and returns success object", async () => {
      const res = await downloadMoodBoardPdf(sampleBoard);
      expect(res.success).toBe(true);
      expect(res.filename).toBe("Modern-Minimalist-Living-Moodboard.pdf");
      expect(res.size).toBeGreaterThan(500);
      expect(res.pageCount).toBeGreaterThanOrEqual(1);
    });
  });

  describe("3. Success Modal Layout & Typography (Figma Spec /* Mood Board - Completed + DOwnload */)", () => {
    const modalContent = readFileSync(modalCompPath, "utf-8");
    const cssContent = readFileSync(cssPath, "utf-8");

    it("matches Modal Overlay (Rectangle 69) styling", () => {
      expect(cssContent).toContain(".mb-success-modal-overlay");
      expect(cssContent).toContain("var(--scrim)");
      expect(cssContent).toContain("backdrop-filter: blur(7px)");
    });

    it("matches Main Modal Container (Frame 2147225094) dimensions and background", () => {
      expect(cssContent).toContain(".mb-success-modal-container");
      expect(cssContent).toContain("width: 590px");
      expect(cssContent).toContain("background: color-mix(in srgb, var(--surface-1) 60%, transparent)");
      expect(cssContent).toContain("border-radius: 16px");
      expect(modalContent).toContain("mb-success-modal-container");
    });

    it("matches Modal Header (Frame 2147225093) title, subtitle, and close button", () => {
      expect(modalContent).toContain("Create New Mood Board");
      expect(modalContent).toContain("Choose how you want to start this project.");
      expect(cssContent).toContain(".mb-success-modal-title");
      expect(cssContent).toContain("font-size: 18px");
      expect(cssContent).toContain("font-weight: 600");
      expect(cssContent).toContain("color: var(--text-primary)");
      expect(cssContent).toContain(".mb-success-modal-subtitle");
      expect(cssContent).toContain("font-size: 16px");
      expect(cssContent).toContain("font-weight: 500");
      expect(cssContent).toContain("color: var(--text-tertiary)");
      expect(modalContent).toContain("mb-success-close-btn");
    });

    it("matches Green Success Icon (Frame 2147225039 & Frame 2147225038)", () => {
      expect(cssContent).toContain(".mb-success-circle-outer");
      expect(cssContent).toContain("width: 82px");
      expect(cssContent).toContain("height: 82px");
      expect(cssContent).toContain("border: 2px solid color-mix(in srgb, var(--x-border-22c55e) 30%, transparent)");

      expect(cssContent).toContain(".mb-success-circle-inner");
      expect(cssContent).toContain("width: 68px");
      expect(cssContent).toContain("height: 68px");
      expect(cssContent).toContain("background: color-mix(in srgb, var(--x-text-22c55e) 20%, transparent)");
      expect(cssContent).toContain("border: 2px solid var(--x-border-22c55e)");

      expect(modalContent).toContain("mb-success-check-svg");
    });

    it("matches Success Headings (Frame 2147225034)", () => {
      expect(modalContent).toContain("Mood Board Created Successfully!");
      expect(modalContent).toContain("Your moodboard is ready");
      expect(cssContent).toContain(".mb-success-heading");
      expect(cssContent).toContain("font-size: 20px");
      expect(cssContent).toContain("font-weight: 600");
      expect(cssContent).toContain("color: var(--text-primary)");
      expect(cssContent).toContain(".mb-success-message");
      expect(cssContent).toContain("font-size: 16px");
      expect(cssContent).toContain("font-weight: 500");
      expect(cssContent).toContain("color: var(--text-secondary)");
    });

    it("matches Information Card (Frame 2147225027 nested) with dynamic fields", () => {
      expect(cssContent).toContain(".mb-success-info-card");
      expect(cssContent).toContain("background: var(--x-bg-f2f3f2)");
      expect(cssContent).toContain("border-radius: 20px");
      expect(cssContent).toContain("border: 1px solid var(--border-default)");

      // Verifies field labels
      expect(modalContent).toContain("Client Name");
      expect(modalContent).toContain("BOQ");
      expect(modalContent).toContain("Project");
      expect(modalContent).toContain("Categories");
      expect(modalContent).toContain("Images");

      // Verifies dynamic bindings
      expect(modalContent).toContain("{clientName}");
      expect(modalContent).toContain("{boqReference}");
      expect(modalContent).toContain("{projectName}");
      expect(modalContent).toContain("{categoriesCount}");
      expect(modalContent).toContain("{totalImagesCount}");

      // Verifies separators
      expect(cssContent).toContain(".mb-info-vert-sep");
      expect(cssContent).toContain(".mb-info-horiz-sep");
    });

    it("matches Footer Actions (Frame 2147225069) Back and Download buttons", () => {
      expect(cssContent).toContain(".mb-success-footer");
      expect(cssContent).toContain(".mb-btn-success-back");
      expect(cssContent).toContain("min-width: 59px");
      expect(cssContent).toContain("background: var(--surface-1)");
      expect(cssContent).toContain("border: 1px solid var(--border-default)");

      expect(cssContent).toContain(".mb-btn-success-download");
      expect(cssContent).toContain("min-width: 169px");
      expect(cssContent).toContain("background: var(--brand)");
      expect(cssContent).toContain("color: var(--on-brand)");

      expect(modalContent).toContain("Download Moodboard");
      expect(modalContent).toContain("Back");
    });
  });

  describe("4. End-to-End Creation Flow & URL Query Integration", () => {
    const editorContent = readFileSync(editorCompPath, "utf-8");
    const listingContent = readFileSync(listingPagePath, "utf-8");

    it("verifies CreateMoodBoardEditor navigates to /mood-boards?created={created.id}", () => {
      expect(editorContent).toContain("/mood-boards?created=");
    });

    it("verifies MoodBoardsPage uses useSearchParams to detect created query parameter", () => {
      expect(listingContent).toContain("useSearchParams");
      expect(listingContent).toContain('searchParams.get("created")');
    });

    it("verifies MoodBoardsPage binds created mood board to MoodBoardSuccessModal", () => {
      expect(listingContent).toContain("<MoodBoardSuccessModal");
      expect(listingContent).toContain("isOpen={Boolean(successBoard)}");
      expect(listingContent).toContain("moodBoard={successBoard}");
    });

    it("verifies closing the modal cleans up the query parameter without removing the record", () => {
      expect(listingContent).toContain('router.replace("/mood-boards")');
    });

    it("verifies repository sends create and lookup calls to backend API with boqReference and metadata", async () => {
      expect(MOOD_BOARD_TEMPLATES.length).toBeGreaterThan(0);
      const originalFetch = globalThis.fetch;
      const savedBoard: MoodBoard = {
        ...sampleBoard,
        id: "mb-nordic-01",
        name: "Nordic Haven Concept",
        projectName: "Nikhil Oberoi",
        clientName: "Mehta Residence",
        boqReference: "BOQ-0029",
        categories: makeTestCategories(),
        status: "DRAFT",
      };
      globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
        if (String(url) === "/api/v1/mood-boards" && init?.method === "POST") {
          const parsed = JSON.parse(String(init.body));
          expect(parsed.boqReference).toBe("BOQ-0029");
          return new Response(JSON.stringify({ data: savedBoard }), {
            status: 201,
            headers: { "Content-Type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ data: savedBoard }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }) as typeof fetch;

      try {
        const created = await moodBoardRepository.create({
          name: "Nordic Haven Concept",
          projectId: "proj-1",
          projectName: "Nikhil Oberoi",
          clientId: "client-1",
          clientName: "Mehta Residence",
          boqReference: "BOQ-0029",
          description: "Scandi minimalist retreat",
          mode: "blank",
          categories: makeTestCategories(),
          images: [],
          status: "DRAFT",
          createdBy: "Jenny Wilson",
        });

        expect(created.id).toBe("mb-nordic-01");
        expect(created.name).toBe("Nordic Haven Concept");
        expect(created.boqReference).toBe("BOQ-0029");
        expect(created.categories?.length).toBe(6);

        const retrieved = await moodBoardRepository.getById(created.id);
        expect(retrieved).not.toBeNull();
        expect(retrieved?.boqReference).toBe("BOQ-0029");
        expect(retrieved?.projectName).toBe("Nikhil Oberoi");

        saveDraftMoodBoard(created);
        expect(loadDraftMoodBoard<MoodBoard>()?.name).toBe("Nordic Haven Concept");
        clearDraftMoodBoard();
        expect(loadDraftMoodBoard()).toBeNull();
      } finally {
        globalThis.fetch = originalFetch;
      }
    });
  });
});
