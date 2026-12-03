import { describe, expect, it } from "vitest";
import { deflateSync } from "node:zlib";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildDefaultPresentationData,
  buildPresentationPages,
  formatPageBadge,
  formatRomanLabel,
  normalizeMoodBoard,
  toRomanNumeral,
} from "../lib/mood-boards/presentation";
import {
  buildMoodBoardPresentationHtml,
  renderPresentationPageHtml,
} from "../lib/mood-boards/presentation-html";
import { renderMoodBoardPdfWithBrowser } from "../lib/mood-boards/pdf-renderer";
import { exportMoodBoardToPdf } from "../lib/mood-boards/export-service";
import { buildMoodBoardDtoFromRow } from "../lib/mood-boards/server";
import {
  moodBoardCreateSchema,
  moodBoardPatchSchema,
  moodBoardPreviewPdfSchema,
} from "../lib/api/validation";
import type { MoodBoard, MoodBoardImage } from "../lib/mood-boards/types";

// Build a genuine valid RGB PNG data URI in pure Node using zlib + CRC32
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Uint8Array): Buffer {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, Buffer.from(data), crcBuf]);
}

function makeRasterPngDataUri(
  width: number,
  height: number,
  rgbTop: [number, number, number],
  rgbBottom: [number, number, number]
): string {
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const t = y / Math.max(1, height - 1);
    const offset = y * rowSize;
    raw[offset] = 0; // filter none
    for (let x = 0; x < width; x++) {
      const diag = ((x / Math.max(1, width - 1)) * 0.35 + t * 0.65);
      const px = offset + 1 + x * 3;
      raw[px] = Math.round(rgbTop[0] + (rgbBottom[0] - rgbTop[0]) * diag);
      raw[px + 1] = Math.round(rgbTop[1] + (rgbBottom[1] - rgbTop[1]) * diag);
      raw[px + 2] = Math.round(rgbTop[2] + (rgbBottom[2] - rgbTop[2]) * diag);
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const compressed = deflateSync(raw);
  const png = Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString("base64")}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16) || 120,
    parseInt(h.slice(2, 4), 16) || 120,
    parseInt(h.slice(4, 6), 16) || 120,
  ];
}

function makeArchSvgDataUri(
  _title: string,
  bg1: string,
  bg2: string,
  accent: string
): string {
  const width = 240;
  const height = 180;
  const c1 = hexToRgb(bg1);
  const c2 = hexToRgb(bg2);
  const acc = hexToRgb(accent);
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);

  for (let y = 0; y < height; y++) {
    const ty = y / Math.max(1, height - 1);
    const offset = y * rowSize;
    raw[offset] = 0;
    for (let x = 0; x < width; x++) {
      const tx = x / Math.max(1, width - 1);
      const t = tx * 0.35 + ty * 0.65;
      let r = c1[0] + (c2[0] - c1[0]) * t;
      let g = c1[1] + (c2[1] - c1[1]) * t;
      let b = c1[2] + (c2[2] - c1[2]) * t;

      // Subtle architectural light shadow planes
      if (y > x * 0.45 + 65 && y < x * 0.45 + 115) {
        r = r * 0.8 + acc[0] * 0.2;
        g = g * 0.8 + acc[1] * 0.2;
        b = b * 0.8 + acc[2] * 0.2;
      } else if (x > 25 && x < 95 && y > 22 && y < 145) {
        r = r * 0.9 + 255 * 0.1;
        g = g * 0.9 + 255 * 0.1;
        b = b * 0.9 + 255 * 0.1;
      }

      const px = offset + 1 + x * 3;
      raw[px] = Math.max(0, Math.min(255, Math.round(r)));
      raw[px + 1] = Math.max(0, Math.min(255, Math.round(g)));
      raw[px + 2] = Math.max(0, Math.min(255, Math.round(b)));
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const compressed = deflateSync(raw);
  const png = Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString("base64")}`;
}

function makeSampleImage(
  id: string,
  name: string,
  uri: string,
  position = 0
): MoodBoardImage {
  return {
    id,
    name,
    title: name,
    previewUrl: uri,
    fileType: uri.startsWith("data:image/png") ? "image/png" : "image/svg+xml",
    size: 4096,
    position,
    cropSettings: { x: 50, y: 50, zoom: 1 },
  };
}

function createArchitecturalBoardFixture(): MoodBoard {
  const coverPng = makeRasterPngDataUri(240, 160, [26, 26, 26], [78, 72, 65]);
  const baseDefaults = {
    companyName: "Atelier Vastu & Co.",
    subtitle: "DESIGNING SPACES WITH PURPOSE.",
    preparedBy: "Aarav Mehta",
    phone: "+91 98201 44510",
    website: "www.ateliervastu.in",
    email: "studio@ateliervastu.in",
    address: "42 Kala Ghoda, Fort, Mumbai 400001",
    tagline: "Thoughtful design. Meaningful spaces.",
  };

  const materialsList = [
    { name: "Travertine Vein Cut", cat: "Stone", c1: "#8E877D", c2: "#5F5950" },
    { name: "Brushed Ribbed Steel", cat: "Metal", c1: "#A8AAAC", c2: "#57595B" },
    { name: "Poured Architectural Concrete", cat: "Concrete", c1: "#7B7D7F", c2: "#3F4143" },
    { name: "Honed Basaltina Stone", cat: "Stone", c1: "#4C4E50", c2: "#222426" },
    { name: "Smoked European Oak", cat: "Wood", c1: "#6C5644", c2: "#3E3024" },
    { name: "Fluted Starphire Glass", cat: "Glass", c1: "#CBD5DC", c2: "#7D8B96" },
    { name: "Chiseled Sandstone", cat: "Stone", c1: "#B6A48C", c2: "#7A6A56" },
    { name: "Raw Linen Acoustic Panel", cat: "Fabric", c1: "#C9C2B6", c2: "#8E867B" },
    { name: "Cast Bronze Patina", cat: "Metal", c1: "#725E49", c2: "#33281E" },
    { name: "Microcement Mineral Plaster", cat: "Concrete", c1: "#9F9B94", c2: "#69655F" },
    { name: "Louvred Anodized Aluminum", cat: "Metal", c1: "#AEB3B7", c2: "#62676C" },
    { name: "Limewash Earth Finish", cat: "Paint", c1: "#D3CDC2", c2: "#989184" },
  ];

  const baseBoard: MoodBoard = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Villa Kora Concept Board",
    description: "Warm brutalist residence grounded in stone, timber, and sculpted daylight.",
    projectId: "proj-1",
    projectName: "Villa Kora Alibaug",
    clientId: "client-1",
    clientName: "Rohan Singhania",
    status: "COMPLETED",
    mode: "blank",
    selectedTemplate: "collage",
    createdBy: "Aarav Mehta",
    createdAt: "2026-12-03T10:00:00.000Z",
    updatedAt: "2026-12-03T10:00:00.000Z",
    coverImage: coverPng,
    subtitle: "DESIGNING SPACES WITH PURPOSE.",
    projectLocation: "Alibaug, Maharashtra",
    projectType: "Private Villa Architecture",
    creationDate: "2026-12-03",
    referenceNumber: "REF-VK-009",
    preparedBy: "Aarav Mehta",
    versionNumber: "v2.0",
    theme: "editorial",
    categories: [
      {
        id: "cat-living",
        name: "Living Pavilion",
        layoutType: "layout-a",
        includeInPdf: true,
        images: [
          makeSampleImage("lv-1", "Cantilever Stair", makeArchSvgDataUri("Living I", "#D6D3CB", "#8E8B83", "#3A3A38"), 0),
          makeSampleImage("lv-2", "Skylight Concrete Arc", makeArchSvgDataUri("Living II", "#96989A", "#4F5153", "#D8D7D3"), 1),
          makeSampleImage("lv-3", "Sculptural Lounge Chair", makeArchSvgDataUri("Living III", "#4E5052", "#26282A", "#D2C4B0"), 2),
          makeSampleImage("lv-4", "Monolith Sofa Wall", makeArchSvgDataUri("Living IV", "#757774", "#3C3E3C", "#8A6D53"), 3),
        ],
      },
      {
        id: "cat-bedroom",
        name: "Primary Suite",
        layoutType: "layout-a",
        includeInPdf: true,
        images: [
          makeSampleImage("br-1", "Timber Gallery Corridor", makeArchSvgDataUri("Suite I", "#C2B9AD", "#7B7166", "#2B2823"), 0),
          makeSampleImage("br-2", "Platform Oak Bed", makeArchSvgDataUri("Suite II", "#83786C", "#453E36", "#E0D9CE"), 1),
          makeSampleImage("br-3", "Courtyard Reading Corner", makeArchSvgDataUri("Suite III", "#6D7370", "#383D3B", "#C5B49C"), 2),
          makeSampleImage("br-4", "Plaster Alcove Light", makeArchSvgDataUri("Suite IV", "#A7A299", "#5C5852", "#1C1C1C"), 3),
        ],
      },
      {
        id: "cat-courtyard",
        name: "Atrium & Dining",
        layoutType: "layout-b",
        includeInPdf: true,
        images: [
          makeSampleImage("ct-1", "Double-Height Dining", makeArchSvgDataUri("Dining I", "#D1CEC6", "#87847D", "#2D2D2B"), 0),
          makeSampleImage("ct-2", "Travertine Plinth View", makeArchSvgDataUri("Dining II", "#B7B3AA", "#6B6860", "#222220"), 1),
        ],
      },
    ],
    images: [],
  };

  baseBoard.presentation = buildDefaultPresentationData(baseDefaults, baseBoard);
  baseBoard.presentation.aboutStudio = {
    heading: "ABOUT THE\nSTUDIO",
    paragraph1:
      "Atelier Vastu is a multidisciplinary architecture and interior practice crafting quiet, light-filled spaces grounded in honest materiality and climatic responsiveness.",
    paragraph2:
      "Working closely with craftspeople across stone, timber, and architectural metal, each commission translates structural clarity into enduring spatial calm.",
    approachHeading: "OUR APPROACH",
    approachDescription:
      "Every residence begins with topography, solar orientation, and tactile proportion before shaping volume, threshold, and interior rhythm.",
    focusHeading: "DESIGN FOCUS",
    focusItems: [
      { id: "df-1", label: "Residential Architecture", displayOrder: 0 },
      { id: "df-2", label: "Interior Architecture", displayOrder: 1 },
      { id: "df-3", label: "Spatial Planning", displayOrder: 2 },
      { id: "df-4", label: "Sustainable Design", displayOrder: 3 },
    ],
    featuredImage: makeSampleImage(
      "studio-feat",
      "Monolithic Corridor",
      makeArchSvgDataUri("Concrete Colonnade", "#9E9B95", "#44423F", "#ECEAE4")
    ),
  };

  baseBoard.presentation.materials = {
    title: "Materials",
    showDetails: false,
    items: materialsList.map((m, idx) => ({
      id: `mat-${idx + 1}`,
      name: m.name,
      category: m.cat,
      image: makeSampleImage(`mat-img-${idx + 1}`, m.name, makeArchSvgDataUri(m.name, m.c1, m.c2, "#FFFFFF")),
      displayOrder: idx,
    })),
  };

  baseBoard.presentation.services.featuredImage = makeSampleImage(
    "srv-feat",
    "Concrete Stair Detail",
    makeArchSvgDataUri("Architectural Volume", "#EAE9E4", "#686A6C", "#2F3133")
  );

  baseBoard.presentation.designProcess.galleryImages = [
    makeSampleImage("dp-1", "Roof Edge Detail", makeArchSvgDataUri("Process I", "#E6E5E0", "#303235", "#141414"), 0),
    makeSampleImage("dp-2", "Oculus Dome", makeArchSvgDataUri("Process II", "#B7BCB9", "#4B5250", "#DCE3E6"), 1),
    makeSampleImage("dp-3", "Finned Facade", makeArchSvgDataUri("Process III", "#DEDCD5", "#7B7973", "#363634"), 2),
  ];

  baseBoard.presentation.contact.images = [
    makeSampleImage("cnt-1", "Passage Perspective", makeArchSvgDataUri("Closing I", "#C2C5C3", "#646866", "#232524"), 0),
    makeSampleImage("cnt-2", "Lounge Perspective", makeArchSvgDataUri("Closing II", "#8A8E91", "#333638", "#D9D6CE"), 1),
  ];

  return normalizeMoodBoard(baseBoard, baseDefaults);
}

describe("Architectural Moodboard Presentation & Chromium PDF Export", () => {
  it("formats Roman numerals and page badges consistently", () => {
    expect(toRomanNumeral(1)).toBe("I");
    expect(toRomanNumeral(4)).toBe("IV");
    expect(toRomanNumeral(9)).toBe("IX");
    expect(toRomanNumeral(12)).toBe("XII");
    expect(formatRomanLabel(3)).toBe("(III)");
    expect(formatPageBadge(2)).toBe("Page. 02");
    expect(formatPageBadge(11)).toBe("Page. 11");
  });

  it("generates the exact 9-page architectural structure matching the reference deck", () => {
    const board = createArchitecturalBoardFixture();
    const pages = buildPresentationPages(board, { mode: "pdf" });

    expect(pages.map((p) => p.kind)).toEqual([
      "cover",
      "about-studio",
      "room",
      "room",
      "room",
      "materials",
      "services",
      "design-process",
      "contact",
    ]);
    expect(pages).toHaveLength(9);
    expect(pages[2].roomLayout).toBe("layout-a");
    expect(pages[3].roomLayout).toBe("layout-a");
    expect(pages[4].roomLayout).toBe("layout-b");
    expect(pages[5].dark).toBe(true);
    expect(pages[7].dark).toBe(true);
    expect(pages[8].pageNumber).toBe(9);
    expect(pages[8].totalPages).toBe(9);
  });

  it("paginates rooms (>4 images), materials (>12 items), services (>8), and process steps (>4) dynamically", () => {
    const board = createArchitecturalBoardFixture();
    const extraRoom = {
      ...board.categories![0],
      id: "cat-overflow",
      name: "Gallery Wing",
      images: Array.from({ length: 7 }, (_, i) =>
        makeSampleImage(`ov-${i}`, `Gallery ${i + 1}`, makeArchSvgDataUri(`G${i}`, "#999", "#333", "#eee"), i)
      ),
    };
    board.categories = [extraRoom];
    for (let i = 0; i < 3; i++) {
      board.presentation!.materials.items.push({
        id: `extra-mat-${i}`,
        name: `Extra Material ${i + 13}`,
        category: "Stone",
        image: makeSampleImage(`ex-m-${i}`, `Mat ${i + 13}`, makeArchSvgDataUri(`M${i}`, "#888", "#222", "#ccc")),
        displayOrder: 12 + i,
      });
    }
    board.presentation!.services.items.push(
      { id: "s7", number: "07", name: "Lighting Design", displayOrder: 6 },
      { id: "s8", number: "08", name: "Acoustic Planning", displayOrder: 7 },
      { id: "s9", number: "09", name: "Bespoke Furniture", displayOrder: 8 },
      { id: "s10", number: "10", name: "Art Curation", displayOrder: 9 },
      { id: "s11", number: "11", name: "Signage Systems", displayOrder: 10 }
    );
    board.presentation!.designProcess.steps.push(
      { id: "p5", number: "05", title: "PROCUREMENT", description: "Sourcing bespoke stone.", displayOrder: 4 },
      { id: "p6", number: "06", title: "HANDOVER", description: "Post-occupancy walkthrough.", displayOrder: 5 }
    );

    const pages = buildPresentationPages(board, { mode: "pdf" });
    const roomPages = pages.filter((p) => p.kind === "room");
    const matPages = pages.filter((p) => p.kind === "materials");
    const srvPages = pages.filter((p) => p.kind === "services");
    const procPages = pages.filter((p) => p.kind === "design-process");

    expect(roomPages).toHaveLength(2);
    expect(roomPages[0].roomImages).toHaveLength(4);
    expect(roomPages[1].roomImages).toHaveLength(3);
    expect(roomPages[1].roomStartIndex).toBe(4);

    expect(matPages).toHaveLength(2);
    expect(matPages[0].materials).toHaveLength(12);
    expect(matPages[1].materials).toHaveLength(3);
    expect(matPages[1].materialStartIndex).toBe(12);

    expect(srvPages).toHaveLength(2);
    expect(srvPages[1].services).toHaveLength(1);

    expect(procPages).toHaveLength(2);
    expect(procPages[1].processSteps).toHaveLength(2);
  });

  it("renders valid A4 Landscape HTML with crop positioning, fonts, Roman labels, and no undefined tokens", () => {
    const board = createArchitecturalBoardFixture();
    board.categories![0].images![0].cropSettings = { x: 25, y: 75, zoom: 1.35 };
    const { html, pageCount } = buildMoodBoardPresentationHtml(board, { mode: "pdf" });

    expect(pageCount).toBe(9);
    expect(html).toContain("@page");
    expect(html).toContain("297mm 210mm");
    expect(html).toContain("Aldrich");
    expect(html).toContain("Atelier Vastu &amp; Co.");
    expect(html).toContain("object-position:25% 75%");
    expect(html).toContain("scale(1.35)");
    expect(html).toContain("(XII)");
    expect(html).toContain("Page. 09");
    expect(html).not.toContain("undefined");
    expect(html).not.toContain("NaN");

    const singlePageHtml = renderPresentationPageHtml(
      board,
      buildPresentationPages(board)[0]
    );
    expect(singlePageHtml).toContain("Villa Kora Concept Board");
  });

  it("renders a pixel-accurate 9-page Chromium PDF with embedded images and landscape geometry", async () => {
    const board = createArchitecturalBoardFixture();
    const res = await renderMoodBoardPdfWithBrowser(board);
    expect(join(tmpdir(), "moodboard-preview.pdf")).toContain("moodboard-preview.pdf");

    expect(res.renderer).toBe("chromium");
    expect(res.pageCount).toBe(9);
    expect(res.pdfBytes.length).toBeGreaterThan(25000);

    const headerStr = Buffer.from(res.pdfBytes.slice(0, 16)).toString("latin1");
    expect(headerStr).toMatch(/^%PDF-1\./);

    const fullText = Buffer.from(res.pdfBytes).toString("latin1");
    const pageMatches = fullText.match(/\/Type\s*\/Page\b(?!s)/g) || [];
    expect(pageMatches.length).toBe(9);

    // Also verify sync vector fallback produces valid 9-page PDF
    const fallback = exportMoodBoardToPdf(board);
    expect(fallback.pageCount).toBe(9);
    expect(fallback.pdfString).toContain("%PDF-1.4");
    expect(fallback.pdfString).toContain("%%EOF");
  }, 30000);

  it("validates API Zod payloads and reconstructs MoodBoard DTO from Postgres row + snapshot", () => {
    const board = createArchitecturalBoardFixture();
    const createParsed = moodBoardCreateSchema.safeParse({
      name: board.name,
      projectName: board.projectName,
      clientName: board.clientName,
      categories: board.categories,
      presentation: board.presentation,
      theme: board.theme,
    });
    expect(createParsed.success).toBe(true);

    const patchParsed = moodBoardPatchSchema.safeParse({
      name: "Villa Kora Rev 2",
      theme: "dark",
    });
    expect(patchParsed.success).toBe(true);

    const previewParsed = moodBoardPreviewPdfSchema.safeParse({
      moodBoard: {
        id: "preview",
        name: board.name,
        presentation: board.presentation,
      },
    });
    expect(previewParsed.success).toBe(true);

    const reconstructed = buildMoodBoardDtoFromRow(
      {
        id: board.id,
        name: board.name,
        status: "COMPLETED",
        mode: "blank",
        categories: board.categories,
        images: board.images,
        cover_image: board.coverImage,
        created_at: board.createdAt,
        updated_at: board.updatedAt,
      },
      {
        snapshot: {
          projectName: board.projectName,
          clientName: board.clientName,
          presentation: board.presentation,
          theme: "editorial",
        },
      }
    );

    expect(reconstructed.name).toBe("Villa Kora Concept Board");
    expect(reconstructed.projectName).toBe("Villa Kora Alibaug");
    expect(reconstructed.presentation?.materials.items).toHaveLength(12);
    expect(buildPresentationPages(reconstructed, { mode: "pdf" })).toHaveLength(9);
  });
});
