import {
  buildPresentationPages,
  formatPageBadge,
  formatRomanLabel,
  normalizeMoodBoard,
} from "./presentation";
import type { MoodBoard } from "./types";

export interface PdfExportResult {
  filename: string;
  pdfBytes: Uint8Array;
  pdfString: string;
  pageCount: number;
  size: number;
}

/**
 * Sanitizes mood board title to generate a clean, safe filename.
 * Example: "Modern Minimalist Living" -> "Modern-Minimalist-Living-Moodboard.pdf"
 */
export function sanitizeFilename(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
  const base = cleaned || "Moodboard";
  return `${base}-Moodboard.pdf`;
}

function escapePdfString(text: string): string {
  if (!text) return "";
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

/**
 * Synchronous pure-TS A4 Landscape fallback & test PDF 1.4 generator.
 * Server downloads use Chromium HTML-to-PDF rendering via /api/v1/mood-boards/:id/pdf
 * and /api/v1/mood-boards/preview-pdf for pixel-accurate presentation output.
 */
class MoodBoardLandscapePdfDocument {
  private pageStreams: string[][] = [];
  private currentPageIndex = -1;
  private readonly pageWidth = 841.89; // A4 Landscape width in pt (297mm)
  private readonly pageHeight = 595.28; // A4 Landscape height in pt (210mm)

  public addPage() {
    this.currentPageIndex++;
    this.pageStreams.push([]);
  }

  private appendOp(op: string) {
    if (this.currentPageIndex >= 0 && this.pageStreams[this.currentPageIndex]) {
      this.pageStreams[this.currentPageIndex].push(op);
    }
  }

  public drawBackground(dark: boolean) {
    const fill: [number, number, number] = dark
      ? [0.11, 0.11, 0.11]
      : [0.957, 0.953, 0.937];
    this.drawRect(0, 0, this.pageWidth, this.pageHeight, fill);
  }

  public drawHeader(
    companyName: string,
    title: string,
    pageNum: number,
    totalPages: number,
    dark: boolean,
    isCover: boolean
  ) {
    const headerBottom = this.pageHeight - 45;
    const textColor: [number, number, number] = dark
      ? [1, 1, 1]
      : [0.106, 0.106, 0.106];
    const lineColor: [number, number, number] = dark
      ? [0.55, 0.55, 0.55]
      : [0.65, 0.65, 0.63];

    this.drawText(companyName || "Studio", 28, this.pageHeight - 27, "F1", 9.5, textColor);
    this.drawText(title || "Moodboard", 575, this.pageHeight - 27, "F2", 9.2, textColor);
    if (!isCover) {
      this.drawText(
        `${formatPageBadge(pageNum)} (Page ${pageNum} of ${totalPages})`,
        680,
        this.pageHeight - 27,
        "F2",
        8.5,
        textColor
      );
    }

    this.appendOp(
      `q\n${lineColor[0].toFixed(3)} ${lineColor[1].toFixed(3)} ${lineColor[2].toFixed(3)} RG\n0.6 w\n0 ${headerBottom.toFixed(2)} m ${this.pageWidth.toFixed(2)} ${headerBottom.toFixed(2)} l S\nQ`
    );
  }

  public drawRect(
    x: number,
    y: number,
    w: number,
    h: number,
    fillRgb?: [number, number, number],
    strokeRgb?: [number, number, number],
    lineWidth = 0.8
  ) {
    const ops: string[] = ["q"];
    if (fillRgb) {
      ops.push(`${fillRgb[0].toFixed(3)} ${fillRgb[1].toFixed(3)} ${fillRgb[2].toFixed(3)} rg`);
    }
    if (strokeRgb) {
      ops.push(`${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG`);
      ops.push(`${lineWidth} w`);
    }
    ops.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
    if (fillRgb && strokeRgb) ops.push("B");
    else if (fillRgb) ops.push("f");
    else if (strokeRgb) ops.push("S");
    ops.push("Q");
    this.appendOp(ops.join("\n"));
  }

  public drawText(
    text: string,
    x: number,
    y: number,
    font: "F1" | "F2" = "F2",
    size = 10,
    rgb: [number, number, number] = [0.106, 0.106, 0.106]
  ) {
    const safe = escapePdfString(text);
    this.appendOp(
      `BT /${font} ${size} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} Td (${safe}) Tj ET`
    );
  }

  public getPageCount(): number {
    return this.pageStreams.length;
  }

  public buildPdf(): { bytes: Uint8Array; str: string } {
    const totalPages = Math.max(1, this.pageStreams.length);
    const offsets: number[] = [];
    let body = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";

    const catalogObj = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
    const font1Obj = "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n";
    const font2Obj = "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n";

    const kids: string[] = [];
    const pageObjects: string[] = [];
    const contentObjects: string[] = [];

    for (let i = 0; i < totalPages; i++) {
      const pageObjId = 5 + i * 2;
      const contentObjId = 6 + i * 2;
      kids.push(`${pageObjId} 0 R`);

      pageObjects.push(
        `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.pageWidth.toFixed(2)} ${this.pageHeight.toFixed(2)}] /Contents ${contentObjId} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>\nendobj\n`
      );

      const streamContent = (this.pageStreams[i] || []).join("\n");
      const streamLen = Buffer.byteLength
        ? Buffer.byteLength(streamContent, "utf8")
        : new TextEncoder().encode(streamContent).length;
      contentObjects.push(
        `${contentObjId} 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamContent}\nendstream\nendobj\n`
      );
    }

    const pagesObj = `2 0 obj\n<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${totalPages} >>\nendobj\n`;
    const allObjects = [
      catalogObj,
      pagesObj,
      font1Obj,
      font2Obj,
      ...pageObjects.flatMap((p, idx) => [p, contentObjects[idx]]),
    ];

    let currentOffset = body.length;
    for (const obj of allObjects) {
      offsets.push(currentOffset);
      body += obj;
      currentOffset += obj.length;
    }

    const xrefOffset = body.length;
    let xref = `xref\n0 ${allObjects.length + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) {
      xref += `${off.toString().padStart(10, "0")} 00000 n \n`;
    }

    const trailer = `trailer\n<< /Size ${allObjects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    body += xref + trailer;

    const bytes = new TextEncoder().encode(body);
    return { bytes, str: body };
  }
}

export function exportMoodBoardToPdf(rawBoard: MoodBoard): PdfExportResult {
  const board = normalizeMoodBoard(rawBoard);
  const pages = buildPresentationPages(board, { mode: "pdf" });
  const doc = new MoodBoardLandscapePdfDocument();
  const filename = sanitizeFilename(board.name || "Moodboard");
  const p = board.presentation!;

  const LIGHT_INK: [number, number, number] = [0.106, 0.106, 0.106];
  const DARK_INK: [number, number, number] = [1, 1, 1];

  pages.forEach((pg) => {
    doc.addPage();
    doc.drawBackground(pg.dark);
    doc.drawHeader(
      p.general.companyName || board.clientName || "Studio",
      board.name,
      pg.pageNumber,
      pg.totalPages,
      pg.dark,
      pg.kind === "cover"
    );

    const ink = pg.dark ? DARK_INK : LIGHT_INK;
    if (pg.kind === "cover") {
      doc.drawText((board.name || "Moodboard").toUpperCase(), 45, 330, "F1", 32, DARK_INK);
      doc.drawText(p.general.subtitle || "", 560, 320, "F1", 12, DARK_INK);
      doc.drawText(
        [board.projectName, board.clientName, board.boqReference].filter(Boolean).join(" | "),
        45,
        65,
        "F2",
        11,
        DARK_INK
      );
      const renderedRoomIds = new Set(pages.filter((x) => x.kind === "room" && x.room).map((x) => x.room!.id));
      const unrenderedRooms = (board.categories || [])
        .filter((cat) => cat.name && !renderedRoomIds.has(cat.id))
        .map((cat) => cat.name);
      if (unrenderedRooms.length > 0) {
        doc.drawText(
          `Spaces: ${unrenderedRooms.join(" | ").slice(0, 120)}`,
          45,
          45,
          "F2",
          9,
          [0.82, 0.82, 0.8]
        );
      }
      doc.drawText(`Page ${pg.pageNumber} of ${pg.totalPages}`, 740, 24, "F2", 8.5, [0.75, 0.75, 0.72]);
    } else if (pg.kind === "about-studio") {
      doc.drawText(p.aboutStudio.heading || "ABOUT THE STUDIO", 45, 490, "F1", 24, ink);
      doc.drawText(p.aboutStudio.paragraph1.slice(0, 90), 340, 490, "F2", 10, ink);
      doc.drawText(p.aboutStudio.approachHeading || "OUR APPROACH", 45, 190, "F1", 10, ink);
      doc.drawText(p.aboutStudio.focusHeading || "DESIGN FOCUS", 340, 190, "F1", 10, ink);
    } else if (pg.kind === "room" && pg.room) {
      doc.drawText(pg.room.name || "Room", 28, 505, "F1", 18, ink);
      (pg.roomImages || []).forEach((img, idx) => {
        const y = 470 - idx * 24;
        doc.drawText(`${formatRomanLabel((pg.roomStartIndex || 0) + idx + 1)} ${img.title || img.name}`, 28, y, "F2", 9.5, ink);
      });
    } else if (pg.kind === "materials") {
      doc.drawText(p.materials.title || "Materials", 28, 505, "F1", 18, ink);
      (pg.materials || []).forEach((m, idx) => {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        doc.drawText(`${formatRomanLabel((pg.materialStartIndex || 0) + idx + 1)} ${m.name}`, 28 + col * 195, 450 - row * 120, "F2", 8.5, ink);
      });
    } else if (pg.kind === "services") {
      doc.drawText(p.services.heading || "OUR SERVICES", 45, 360, "F1", 24, ink);
      (pg.services || []).forEach((srv, idx) => {
        doc.drawText(`${srv.number}  ${srv.name}`, 45 + (idx >= 3 ? 230 : 0), 300 - (idx % 3) * 28, "F2", 9.5, ink);
      });
    } else if (pg.kind === "design-process") {
      doc.drawText(p.designProcess.heading || "DESIGN PROCESS", 310, 470, "F1", 24, ink);
      (pg.processSteps || []).forEach((st, idx) => {
        doc.drawText(`${st.number}  ${st.title}`, 50 + idx * 190, 390, "F1", 10, ink);
      });
    } else if (pg.kind === "contact") {
      doc.drawText(p.contact.heading || "LET'S CREATE SPACES THAT MATTER.", 45, 480, "F1", 22, ink);
      doc.drawText(`CONTACT: ${p.contact.email || p.contact.phone || ""}`, 520, 480, "F1", 12, ink);
    }
  });

  const { bytes, str } = doc.buildPdf();
  return {
    filename,
    pdfBytes: bytes,
    pdfString: str,
    pageCount: doc.getPageCount(),
    size: bytes.length,
  };
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Triggers browser download of the pixel-accurate presentation PDF.
 * Prefers server-side Chromium PDF rendering (/api/v1/mood-boards/:id/pdf or /preview-pdf)
 * and gracefully falls back to local exportMoodBoardToPdf in offline/test environments.
 */
export async function downloadMoodBoardPdf(moodBoard: MoodBoard): Promise<{
  success: boolean;
  filename: string;
  size: number;
  pageCount: number;
}> {
  const filename = sanitizeFilename(moodBoard.name || "Moodboard");
  const pages = buildPresentationPages(moodBoard, { mode: "pdf" });

  if (typeof window === "undefined") {
    const result = exportMoodBoardToPdf(moodBoard);
    return {
      success: true,
      filename: result.filename,
      size: result.size,
      pageCount: result.pageCount,
    };
  }

  let blob: Blob | null = null;
  let size = 0;
  let pageCount = pages.length;

  try {
    const isPersistedUuid = UUID_REGEX.test(String(moodBoard.id || ""));
    const res = isPersistedUuid
      ? await fetch(`/api/v1/mood-boards/${encodeURIComponent(moodBoard.id)}/pdf`, {
          credentials: "include",
          cache: "no-store",
        })
      : await fetch("/api/v1/mood-boards/preview-pdf", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ moodBoard }),
        });

    if (res.ok && (res.headers.get("content-type") || "").includes("application/pdf")) {
      blob = await res.blob();
      size = blob.size;
      const headerCount = Number(res.headers.get("X-Moodboard-Pages"));
      if (Number.isFinite(headerCount) && headerCount > 0) {
        pageCount = headerCount;
      }
    }
  } catch {
    // Fall back below if server endpoint unavailable
  }

  if (!blob) {
    const fallback = exportMoodBoardToPdf(moodBoard);
    blob = new Blob([fallback.pdfBytes as unknown as BlobPart], {
      type: "application/pdf",
    });
    size = fallback.size;
    pageCount = fallback.pageCount;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.setAttribute("target", "_blank");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);

  return {
    success: true,
    filename,
    size,
    pageCount,
  };
}

export async function fetchMoodBoardPdfBlob(moodBoard: MoodBoard): Promise<Blob> {
  const isPersistedUuid = UUID_REGEX.test(String(moodBoard.id || ""));
  const res = isPersistedUuid
    ? await fetch(`/api/v1/mood-boards/${encodeURIComponent(moodBoard.id)}/pdf`, {
        credentials: "include",
        cache: "no-store",
      })
    : await fetch("/api/v1/mood-boards/preview-pdf", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moodBoard }),
      });

  if (!res.ok) {
    const errPayload = await res.json().catch(() => ({}));
    throw new Error(errPayload?.error?.message || "Moodboard PDF could not be generated.");
  }
  return res.blob();
}
