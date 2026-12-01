import { deflateSync, inflateSync } from "node:zlib";
import {
  calculateQuotationFinancials,
  formatIndianRupee,
  formatQuoteDate,
  reconcilePaymentSchedule,
} from "./calculations";
import type { QuotationData } from "./types";

type Rgb = [number, number, number];

// Reference colors from Quotation_Template.pdf
const COLOR_NAVY: Rgb = [32 / 255, 45 / 255, 59 / 255]; // #202D3B
const COLOR_GOLD: Rgb = [177 / 255, 122 / 255, 67 / 255]; // #B17A43
const COLOR_PRIMARY: Rgb = [32 / 255, 33 / 255, 36 / 255]; // #202124
const COLOR_SECONDARY: Rgb = [119 / 255, 119 / 255, 119 / 255]; // #777777
const COLOR_BORDER: Rgb = [217 / 255, 217 / 255, 217 / 255]; // #D9D9D9
const COLOR_TOTAL_BG: Rgb = [243 / 255, 243 / 255, 243 / 255]; // #F3F3F3
const COLOR_WHITE: Rgb = [1, 1, 1];

interface LoadedImage {
  name: string;
  width: number;
  height: number;
  objIndex: number;
  pdfObject: string;
  smaskObjIndex?: number;
  smaskObject?: string;
  orientation?: number;
}

/**
 * Encodes UTF-8 string into WinAnsi-safe literal PDF string bytes.
 * Supports en-dash (– -> 0x96), em-dash (— -> 0x97), curly quotes, bullets, etc.
 */
function encodePdfWinAnsi(text: string): string {
  if (!text) return "";
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const code = ch.charCodeAt(0);
    if (ch === "\\") out += "\\\\";
    else if (ch === "(") out += "\\(";
    else if (ch === ")") out += "\\)";
    else if (code === 0x2013) out += "\x96"; // en-dash
    else if (code === 0x2014) out += "\x97"; // em-dash
    else if (code === 0x2018) out += "\x91"; // left single quote
    else if (code === 0x2019) out += "\x92"; // right single quote
    else if (code === 0x201c) out += "\x93"; // left double quote
    else if (code === 0x201d) out += "\x94"; // right double quote
    else if (code === 0x2022) out += "\x95"; // bullet
    else if (code >= 0x20 && code <= 0x7e) out += ch;
    else if (code >= 0xa0 && code <= 0xff) out += String.fromCharCode(code);
    else out += " ";
  }
  return out;
}

function rupeeGlyphAdvance(fontSize: number): number {
  return fontSize * 0.53;
}

/**
 * Estimates horizontal text width for Helvetica / Helvetica-Bold, including vector `₹` tokens.
 */
function estimateTextWidth(text: string, fontSize: number, isBold = false): number {
  if (!text) return 0;
  let units = 0;
  let rupeeCount = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\u20B9") {
      rupeeCount++;
      continue;
    }
    const code = text.charCodeAt(i);
    if (code === 32) units += 278;
    else if (".,:;!|iIl1'`".includes(ch)) units += 278;
    else if ("frt[]-()".includes(ch)) units += 333;
    else if ("–—".includes(ch)) units += 556;
    else if ("abcdeghknopquvxyz".includes(ch)) units += 556;
    else if ("mwMW@#%&".includes(ch)) units += 850;
    else if ("ABCDEFGHJKLMNOPQRSTUVXYZ".includes(ch)) units += 667;
    else if (code >= 48 && code <= 57) units += 556;
    else units += 556;
  }
  const factor = isBold ? 1.07 : 1.0;
  return (units / 1000) * fontSize * factor + rupeeCount * rupeeGlyphAdvance(fontSize);
}

function wrapText(text: string, maxWidth: number, fontSize: number, isBold = false): string[] {
  if (!text) return [];
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let currentLine = "";
    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (estimateTextWidth(testLine, fontSize, isBold) <= maxWidth) {
        currentLine = testLine;
      } else {
        if (currentLine) lines.push(currentLine);
        if (estimateTextWidth(word, fontSize, isBold) > maxWidth) {
          // Break ultra-long word safely
          let chunk = "";
          for (const ch of word) {
            if (estimateTextWidth(chunk + ch, fontSize, isBold) > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          currentLine = chunk;
        } else {
          currentLine = word;
        }
      }
    }
    if (currentLine) lines.push(currentLine);
  }
  return lines;
}

function getJpegExifOrientation(buf: Buffer): number {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return 1;
  let offset = 2;
  while (offset + 4 < buf.length) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1];
    const len = buf.readUInt16BE(offset + 2);
    if (marker === 0xe1) {
      if (
        offset + 14 < buf.length &&
        buf.toString("ascii", offset + 4, offset + 8) === "Exif" &&
        buf[offset + 8] === 0 &&
        buf[offset + 9] === 0
      ) {
        const tiffOffset = offset + 10;
        if (tiffOffset + 8 < buf.length) {
          const isLittle = buf.toString("ascii", tiffOffset, tiffOffset + 2) === "II";
          const read16 = (o: number) => (isLittle ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
          const read32 = (o: number) => (isLittle ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
          const ifdStart = tiffOffset + read32(tiffOffset + 4);
          if (ifdStart + 2 < buf.length) {
            const numEntries = read16(ifdStart);
            for (let i = 0; i < numEntries; i++) {
              const entryOffset = ifdStart + 2 + i * 12;
              if (entryOffset + 12 > buf.length) break;
              if (read16(entryOffset) === 0x0112) {
                const orientation = read16(entryOffset + 8);
                if (orientation >= 1 && orientation <= 8) return orientation;
              }
            }
          }
        }
      }
    }
    offset += 2 + len;
  }
  return 1;
}

async function fetchImageBuffer(url: string): Promise<Buffer | null> {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("data:image/")) {
    const parts = trimmed.split(",");
    if (parts.length >= 2) {
      return Buffer.from(parts[1], "base64");
    }
    return null;
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const res = await fetch(trimmed, { headers: { Accept: "image/*" } });
      if (!res.ok) return null;
      return Buffer.from(await res.arrayBuffer());
    } catch {
      return null;
    }
  }
  return null;
}

function unfilterPngScanlines(uncompressed: Buffer, width: number, height: number, bpp: number): Buffer {
  const rowBytes = width * bpp;
  const stride = rowBytes + 1;
  const raw = Buffer.alloc(height * rowBytes);

  for (let row = 0; row < height; row++) {
    const filterOffset = row * stride;
    if (filterOffset >= uncompressed.length) break;
    const filterType = uncompressed[filterOffset];
    const srcStart = filterOffset + 1;
    const dstStart = row * rowBytes;

    for (let i = 0; i < rowBytes; i++) {
      const x = srcStart + i < uncompressed.length ? uncompressed[srcStart + i] : 0;
      const a = i >= bpp ? raw[dstStart + i - bpp] : 0;
      const b = row > 0 ? raw[dstStart - rowBytes + i] : 0;
      const c = row > 0 && i >= bpp ? raw[dstStart - rowBytes + i - bpp] : 0;

      let recon = x;
      if (filterType === 1) recon = (x + a) & 0xff;
      else if (filterType === 2) recon = (x + b) & 0xff;
      else if (filterType === 3) recon = (x + Math.floor((a + b) / 2)) & 0xff;
      else if (filterType === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        const pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        recon = (x + pr) & 0xff;
      }
      raw[dstStart + i] = recon;
    }
  }
  return raw;
}

function processImageToPdfObject(
  imageName: string,
  buf: Buffer,
  startObjId: number
): LoadedImage | null {
  try {
    // JPEG
    if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      let width = 0;
      let height = 0;
      let offset = 2;
      while (offset + 4 < buf.length) {
        if (buf[offset] !== 0xff) break;
        const marker = buf[offset + 1];
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
          height = buf.readUInt16BE(offset + 5);
          width = buf.readUInt16BE(offset + 7);
          break;
        }
        const len = buf.readUInt16BE(offset + 2);
        offset += 2 + len;
      }
      if (width > 0 && height > 0) {
        const orientation = getJpegExifOrientation(buf);
        const isRotated90 = orientation === 6 || orientation === 8;
        const visualWidth = isRotated90 ? height : width;
        const visualHeight = isRotated90 ? width : height;
        const streamHeader = `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${buf.length} >>\nstream\n`;
        const pdfObject = `${startObjId} 0 obj\n${streamHeader}${buf.toString("binary")}\nendstream\nendobj\n`;
        return { name: imageName, width: visualWidth, height: visualHeight, objIndex: startObjId, pdfObject, orientation };
      }
    }

    // PNG (RGB / RGBA)
    if (buf.length > 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      const width = buf.readUInt32BE(16);
      const height = buf.readUInt32BE(20);
      const bitDepth = buf[24];
      const colorType = buf[25];

      if (width > 0 && height > 0 && bitDepth === 8 && (colorType === 2 || colorType === 6)) {
        const idatParts: Buffer[] = [];
        let offset = 8;
        while (offset + 8 < buf.length) {
          const chunkLen = buf.readUInt32BE(offset);
          const chunkType = buf.toString("ascii", offset + 4, offset + 8);
          if (chunkType === "IDAT") {
            idatParts.push(buf.subarray(offset + 8, offset + 8 + chunkLen));
          } else if (chunkType === "IEND") break;
          offset += 12 + chunkLen;
        }
        if (idatParts.length > 0) {
          const uncompressed = inflateSync(Buffer.concat(idatParts));
          const bpp = colorType === 6 ? 4 : 3;
          const pixels = unfilterPngScanlines(uncompressed, width, height, bpp);

          if (colorType === 6) {
            const rgbData = Buffer.alloc(width * height * 3);
            const alphaData = Buffer.alloc(width * height);
            for (let i = 0; i < width * height; i++) {
              rgbData[i * 3] = pixels[i * 4];
              rgbData[i * 3 + 1] = pixels[i * 4 + 1];
              rgbData[i * 3 + 2] = pixels[i * 4 + 2];
              alphaData[i] = pixels[i * 4 + 3];
            }
            const deflatedRgb = deflateSync(rgbData);
            const deflatedAlpha = deflateSync(alphaData);
            const smaskObjId = startObjId + 1;
            const smaskObject = `${smaskObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /Length ${deflatedAlpha.length} >>\nstream\n${deflatedAlpha.toString("binary")}\nendstream\nendobj\n`;
            const imgObject = `${startObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /SMask ${smaskObjId} 0 R /Length ${deflatedRgb.length} >>\nstream\n${deflatedRgb.toString("binary")}\nendstream\nendobj\n`;
            return {
              name: imageName,
              width,
              height,
              objIndex: startObjId,
              pdfObject: imgObject,
              smaskObjIndex: smaskObjId,
              smaskObject,
            };
          }

          const deflatedRgb = deflateSync(pixels);
          const imgObject = `${startObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${deflatedRgb.length} >>\nstream\n${deflatedRgb.toString("binary")}\nendstream\nendobj\n`;
          return { name: imageName, width, height, objIndex: startObjId, pdfObject: imgObject };
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

function initialsOf(name: string): string {
  const parts = (name || "CO").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0] || "CO").slice(0, 2).toUpperCase();
}

/**
 * Generates an A4 Quotation PDF closely reproducing Quotation_Template.pdf.
 */
export async function generateProposalPdf(quotation: QuotationData): Promise<Uint8Array> {
  const pageWidth = 595.28; // A4 portrait width (pt)
  const pageHeight = 841.89; // A4 portrait height (pt)
  const marginX = 50;
  const marginTop = 44;
  const footerBaselineY = 28;
  const safeBottomY = 58;
  const contentWidth = pageWidth - marginX * 2; // 495.28 pt

  const pageStreams: string[][] = [[]];
  let currentPage = 0;

  function appendOp(op: string) {
    pageStreams[currentPage].push(op);
  }

  function addPage() {
    pageStreams.push([]);
    currentPage++;
  }

  function drawRect(
    x: number,
    y: number,
    w: number,
    h: number,
    fillRgb?: Rgb,
    strokeRgb?: Rgb,
    lineWidth = 0.6,
    dashPattern?: string
  ) {
    const ops: string[] = ["q"];
    if (fillRgb) {
      ops.push(`${fillRgb[0].toFixed(3)} ${fillRgb[1].toFixed(3)} ${fillRgb[2].toFixed(3)} rg`);
    }
    if (strokeRgb) {
      ops.push(`${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG`);
      ops.push(`${lineWidth} w`);
      if (dashPattern) ops.push(`[${dashPattern}] 0 d`);
    }
    ops.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
    if (fillRgb && strokeRgb) ops.push("B");
    else if (fillRgb) ops.push("f");
    else if (strokeRgb) ops.push("S");
    ops.push("Q");
    appendOp(ops.join("\n"));
  }

  function drawLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    strokeRgb: Rgb = COLOR_BORDER,
    lineWidth = 0.5
  ) {
    appendOp(
      [
        "q",
        `${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG`,
        `${lineWidth} w`,
        `${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`,
        "Q",
      ].join("\n")
    );
  }

  /**
   * Draws vector Rupee symbol `₹` at baseline (x, y) matching Helvetica scale.
   */
  function drawRupeeGlyph(x: number, y: number, fontSize: number, rgb: Rgb, isBold: boolean) {
    const s = fontSize;
    const lw = Math.max(0.55, s * (isBold ? 0.092 : 0.072));
    const topY = y + s * 0.66;
    const midBarY = y + s * 0.49;
    const loopBotY = y + s * 0.31;
    const baseLegY = y + s * 0.01;
    const leftX = x + s * 0.04;
    const rightX = x + s * 0.46;
    const bowCtrlX = x + s * 0.38;
    const stemX = x + s * 0.10;
    const legEndX = x + s * 0.39;

    appendOp(
      [
        "q",
        `${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG`,
        `${lw.toFixed(2)} w`,
        "1 J 1 j",
        // Top bar
        `${leftX.toFixed(2)} ${topY.toFixed(2)} m ${rightX.toFixed(2)} ${topY.toFixed(2)} l S`,
        // Second bar
        `${leftX.toFixed(2)} ${midBarY.toFixed(2)} m ${rightX.toFixed(2)} ${midBarY.toFixed(2)} l S`,
        // Curved D-loop + diagonal tail
        `${stemX.toFixed(2)} ${topY.toFixed(2)} m ${bowCtrlX.toFixed(2)} ${topY.toFixed(2)} ${bowCtrlX.toFixed(2)} ${loopBotY.toFixed(2)} ${leftX.toFixed(2)} ${loopBotY.toFixed(2)} c ${legEndX.toFixed(2)} ${baseLegY.toFixed(2)} l S`,
        "Q",
      ].join("\n")
    );
  }

  function drawText(
    text: string,
    x: number,
    y: number,
    font: "F1" | "F2" | "F3" = "F1",
    fontSize = 9,
    rgb: Rgb = COLOR_PRIMARY,
    align: "left" | "right" | "center" = "left",
    maxWidth?: number
  ) {
    if (!text) return;
    const isBold = font === "F2";
    let actualText = text;
    let width = estimateTextWidth(actualText, fontSize, isBold);

    if (maxWidth && width > maxWidth) {
      while (actualText.length > 1 && estimateTextWidth(`${actualText}...`, fontSize, isBold) > maxWidth) {
        actualText = actualText.slice(0, -1);
      }
      actualText = `${actualText}...`;
      width = estimateTextWidth(actualText, fontSize, isBold);
    }

    let cursorX = x;
    if (align === "right") cursorX = x - width;
    else if (align === "center") cursorX = x - width / 2;

    if (!actualText.includes("\u20B9")) {
      const safe = encodePdfWinAnsi(actualText);
      appendOp(
        `BT /${font} ${fontSize} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg ${cursorX.toFixed(2)} ${y.toFixed(2)} Td (${safe}) Tj ET`
      );
      return;
    }

    const parts = actualText.split("\u20B9");
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part) {
        const safe = encodePdfWinAnsi(part);
        appendOp(
          `BT /${font} ${fontSize} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg ${cursorX.toFixed(2)} ${y.toFixed(2)} Td (${safe}) Tj ET`
        );
        cursorX += estimateTextWidth(part, fontSize, isBold);
      }
      if (i < parts.length - 1) {
        drawRupeeGlyph(cursorX, y, fontSize, rgb, isBold);
        cursorX += rupeeGlyphAdvance(fontSize);
      }
    }
  }

  // Pre-fetch Logo & Signature images
  const [logoBuf, sigBuf] = await Promise.all([
    quotation.company.logoUrl ? fetchImageBuffer(quotation.company.logoUrl) : Promise.resolve(null),
    quotation.signature.companySignatureUrl
      ? fetchImageBuffer(quotation.signature.companySignatureUrl)
      : Promise.resolve(null),
  ]);

  const images: LoadedImage[] = [];
  let nextObjId = 6; // 1=Catalog, 2=Pages, 3=F1, 4=F2, 5=F3

  let logoImage: LoadedImage | null = null;
  if (logoBuf) {
    logoImage = processImageToPdfObject("LogoIm", logoBuf, nextObjId);
    if (logoImage) {
      images.push(logoImage);
      nextObjId += logoImage.smaskObjIndex ? 2 : 1;
    }
  }

  let sigImage: LoadedImage | null = null;
  if (sigBuf) {
    sigImage = processImageToPdfObject("SigIm", sigBuf, nextObjId);
    if (sigImage) {
      images.push(sigImage);
      nextObjId += sigImage.smaskObjIndex ? 2 : 1;
    }
  }

  function drawEmbeddedImage(image: LoadedImage, x: number, y: number, w: number, h: number) {
    let cmStr = `${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm`;
    if (image.orientation === 3) {
      cmStr = `${(-w).toFixed(2)} 0 0 ${(-h).toFixed(2)} ${(x + w).toFixed(2)} ${(y + h).toFixed(2)} cm`;
    } else if (image.orientation === 6) {
      cmStr = `0 ${(-h).toFixed(2)} ${w.toFixed(2)} 0 ${x.toFixed(2)} ${(y + h).toFixed(2)} cm`;
    } else if (image.orientation === 8) {
      cmStr = `0 ${h.toFixed(2)} ${(-w).toFixed(2)} 0 ${(x + w).toFixed(2)} ${y.toFixed(2)} cm`;
    }
    appendOp(["q", cmStr, `/${image.name} Do`, "Q"].join("\n"));
  }

  // Compute financial & payment totals from single source of truth
  const financials = calculateQuotationFinancials(
    quotation.rooms,
    quotation.discount,
    quotation.gstPercent,
    quotation.manualBaseValue
  );
  const reconciledPayments = reconcilePaymentSchedule(quotation.paymentSchedule, financials.grandTotal);

  // =========================================================================
  // PAGE 1: QUOTATION HEADER, CLIENT/QUOTE INFO, INTRO, ROOM SUMMARY, TOTALS
  // =========================================================================
  let curY = pageHeight - marginTop;

  // 1. Header: Logo left, Company details right
  const headerTopY = curY;
  const logoBoxW = 200;
  const logoBoxH = 54;

  if (logoImage) {
    const maxW = 190;
    const maxH = 52;
    const scale = Math.min(maxW / logoImage.width, maxH / logoImage.height, 1);
    const lW = logoImage.width * scale;
    const lH = logoImage.height * scale;
    const drawY = headerTopY - lH - (logoBoxH - lH) / 2;
    drawEmbeddedImage(logoImage, marginX, drawY, lW, lH);
  } else {
    // Clean dashed frame / subtle monogram fallback when logo image is absent
    drawRect(marginX, headerTopY - logoBoxH, logoBoxW, logoBoxH, undefined, COLOR_BORDER, 0.75, "3 2");
    const badgeLabel =
      quotation.company.companyName && quotation.company.companyName !== "Your Company Name"
        ? initialsOf(quotation.company.companyName)
        : "LOGO";
    drawText(badgeLabel, marginX + logoBoxW / 2, headerTopY - logoBoxH / 2 - 3, "F2", 10, COLOR_SECONDARY, "center");
  }

  // Right-aligned company block
  const rightEdge = pageWidth - marginX;
  let compY = headerTopY - 10;
  drawText(
    quotation.company.companyName || "Your Company Name",
    rightEdge,
    compY,
    "F2",
    12,
    COLOR_PRIMARY,
    "right",
    275
  );
  compY -= 12.5;

  if (quotation.company.tagline) {
    drawText(quotation.company.tagline, rightEdge, compY, "F1", 8, COLOR_SECONDARY, "right", 275);
    compY -= 11;
  }

  if (quotation.company.address) {
    const addrLines = wrapText(quotation.company.address, 275, 8, false).slice(0, 2);
    for (const al of addrLines) {
      drawText(al, rightEdge, compY, "F1", 8, COLOR_SECONDARY, "right");
      compY -= 10.5;
    }
  }

  const contactLine = [quotation.company.phone, quotation.company.email].filter(Boolean).join("  |  ");
  if (contactLine) {
    drawText(contactLine, rightEdge, compY, "F1", 8, COLOR_SECONDARY, "right", 280);
    compY -= 10.5;
  }

  const webGstLine = [
    quotation.company.website,
    quotation.company.gstin ? `GSTIN: ${quotation.company.gstin}` : "",
  ]
    .filter(Boolean)
    .join("  |  ");
  if (webGstLine) {
    drawText(webGstLine, rightEdge, compY, "F1", 8, COLOR_SECONDARY, "right", 280);
    compY -= 10.5;
  }

  // Golden/Brown Separator Bar
  const headerBottomY = Math.min(headerTopY - logoBoxH - 6, compY + 4);
  drawRect(marginX, headerBottomY - 2.2, contentWidth, 2.2, COLOR_GOLD);
  curY = headerBottomY - 24;

  // 2. Main Heading: QUOTATION + Subtitle
  drawText("QUOTATION", marginX, curY, "F2", 18, COLOR_NAVY);
  curY -= 15;
  if (quotation.quote.proposalTitle) {
    drawText(quotation.quote.proposalTitle, marginX, curY, "F1", 9, COLOR_SECONDARY, "left", contentWidth);
    curY -= 20;
  } else {
    curY -= 10;
  }

  // 3. Two-Column Information Block: PREPARED FOR & QUOTE DETAILS
  const colGap = 24;
  const leftColW = 244;
  const rightColX = marginX + leftColW + colGap;
  const rightColW = contentWidth - leftColW - colGap;

  // Section Titles & Hairline Underlines
  drawText("PREPARED FOR", marginX, curY, "F2", 7.5, COLOR_GOLD);
  drawLine(marginX, curY - 4, marginX + leftColW, curY - 4, COLOR_BORDER, 0.5);

  drawText("QUOTE DETAILS", rightColX, curY, "F2", 7.5, COLOR_GOLD);
  drawLine(rightColX, curY - 4, rightColX + rightColW, curY - 4, COLOR_BORDER, 0.5);

  curY -= 16;
  const infoStartY = curY;

  // Left Column Rows
  const preparedRows: Array<{ label: string; value: string; bold?: boolean }> = [
    { label: "Client Name", value: quotation.client.clientName || "", bold: true },
    { label: "Contact No.", value: quotation.client.contactNumber || "" },
    { label: "Email", value: quotation.client.email || "" },
    { label: "Property Name", value: quotation.client.propertyName || "", bold: true },
    { label: "Configuration", value: quotation.client.configuration || "", bold: true },
    { label: "Site Location", value: quotation.client.siteLocation || "" },
  ];

  let leftInfoY = infoStartY;
  const valueOffsetX = marginX + 86;
  const leftValMaxW = leftColW - 88;
  for (const row of preparedRows) {
    drawText(row.label, marginX, leftInfoY, "F1", 8.2, COLOR_SECONDARY);
    if (row.value) {
      const wrappedVal = wrapText(row.value, leftValMaxW, 8.2, Boolean(row.bold)).slice(0, 2);
      for (let i = 0; i < wrappedVal.length; i++) {
        drawText(wrappedVal[i], valueOffsetX, leftInfoY - i * 10.5, row.bold ? "F2" : "F1", 8.2, COLOR_PRIMARY);
      }
      leftInfoY -= wrappedVal.length > 1 ? 22 : 14;
    } else {
      leftInfoY -= 14;
    }
  }

  // Right Column Rows
  const quoteRows: Array<{ label: string; value: string; bold?: boolean }> = [
    { label: "Quote No.", value: quotation.quote.quotationNumber || "", bold: true },
    { label: "Date", value: formatQuoteDate(quotation.quote.quotationDate), bold: true },
    { label: "Valid Till", value: formatQuoteDate(quotation.quote.validTill), bold: true },
    { label: "Price Version", value: quotation.quote.priceVersion || "" },
    { label: "Prepared By", value: quotation.quote.preparedBy || "" },
    { label: "Revision", value: quotation.quote.revisionNumber || "R0", bold: true },
  ];

  let rightInfoY = infoStartY;
  for (const row of quoteRows) {
    drawText(row.label, rightColX, rightInfoY, "F1", 8.2, COLOR_SECONDARY);
    if (row.value) {
      drawText(row.value, rightEdge, rightInfoY, row.bold ? "F2" : "F1", 8.2, COLOR_PRIMARY, "right", rightColW - 76);
    }
    rightInfoY -= 14;
  }

  curY = Math.min(leftInfoY, rightInfoY) - 10;

  // 4. Introduction
  const greetingText = quotation.introGreeting?.trim() || `Dear ${quotation.client.clientName || "Client"},`;
  drawText(greetingText, marginX, curY, "F2", 9, COLOR_PRIMARY, "left", contentWidth);
  curY -= 13;

  const introLines = wrapText(
    quotation.introBody?.trim() || "Please find below the quotation as requested by you.",
    contentWidth,
    8.5
  );
  for (const line of introLines) {
    if (line === "") {
      curY -= 6;
      continue;
    }
    drawText(line, marginX, curY, "F1", 8.5, COLOR_PRIMARY);
    curY -= 12;
  }
  curY -= 10;

  // 5. ROOM-WISE SUMMARY TABLE
  const colW_room = 195.28;
  const colW_wood = 75;
  const colW_acc = 75;
  const colW_serv = 75;
  const colW_tot = 75;

  const x_room = marginX;
  const x_wood = x_room + colW_room;
  const x_acc = x_wood + colW_wood;
  const x_serv = x_acc + colW_acc;
  const x_tot = x_serv + colW_serv;

  function drawRoomTableHeader(y: number) {
    const hH = 21;
    drawRect(marginX, y - hH, contentWidth, hH, COLOR_NAVY);
    const tY = y - 13.5;
    drawText("Room / Area", x_room + 6, tY, "F2", 8.5, COLOR_WHITE);
    drawText("Woodwork", x_wood + colW_wood - 6, tY, "F2", 8.5, COLOR_WHITE, "right");
    drawText("Accessories", x_acc + colW_acc - 6, tY, "F2", 8.5, COLOR_WHITE, "right");
    drawText("Services", x_serv + colW_serv - 6, tY, "F2", 8.5, COLOR_WHITE, "right");
    drawText("Total (\u20B9)", x_tot + colW_tot - 6, tY, "F2", 8.5, COLOR_WHITE, "right");
    return y - hH;
  }

  drawText("ROOM-WISE SUMMARY", marginX, curY, "F2", 7.5, COLOR_GOLD);
  curY -= 6;
  curY = drawRoomTableHeader(curY);

  const activeRooms = (quotation.rooms || []).filter((r) => r.included !== false);
  const rowsToRender =
    activeRooms.length > 0
      ? activeRooms
      : [
          {
            id: "summary-fallback",
            roomName: quotation.client.propertyName || quotation.quote.proposalTitle || "Interior Works",
            woodwork: financials.totalQuoteValue,
            accessories: 0,
            services: 0,
            included: true,
          },
        ];

  for (const room of rowsToRender) {
    const roomLines = wrapText(room.roomName || "Area", colW_room - 12, 8.5).slice(0, 3);
    const rowH = Math.max(21, roomLines.length * 11 + 10);

    if (curY - rowH < safeBottomY + 8) {
      addPage();
      curY = pageHeight - marginTop;
      drawText("ROOM-WISE SUMMARY (CONT.)", marginX, curY, "F2", 7.5, COLOR_GOLD);
      curY -= 6;
      curY = drawRoomTableHeader(curY);
    }

    const rowBottomY = curY - rowH;
    drawLine(marginX, rowBottomY, rightEdge, rowBottomY, COLOR_BORDER, 0.5);

    const textY = curY - 13.5;
    for (let li = 0; li < roomLines.length; li++) {
      drawText(roomLines[li], x_room + 6, textY - li * 11, "F1", 8.5, COLOR_PRIMARY);
    }

    const ww = Number(room.woodwork) || 0;
    const acc = Number(room.accessories) || 0;
    const srv = Number(room.services) || 0;
    const rowSum = ww + acc + srv;

    drawText(formatIndianRupee(ww, true), x_wood + colW_wood - 6, textY, "F1", 8.5, COLOR_PRIMARY, "right");
    drawText(formatIndianRupee(acc, true), x_acc + colW_acc - 6, textY, "F1", 8.5, COLOR_PRIMARY, "right");
    drawText(formatIndianRupee(srv, true), x_serv + colW_serv - 6, textY, "F1", 8.5, COLOR_PRIMARY, "right");
    drawText(formatIndianRupee(rowSum, false), x_tot + colW_tot - 6, textY, "F2", 8.5, COLOR_PRIMARY, "right");

    curY = rowBottomY;
  }

  // 6. TOTAL ROW + FINANCIAL SUMMARY BLOCK (Keep indivisible so financial summary never splits)
  const discountRowsCount = financials.discountLines.length;
  const summaryRowsHeight = (3 + discountRowsCount) * 18 + 26 + 22; // TotalQuote + Discounts + Final + GST + NavyBox + Note
  const totalBlockHeight = 22 + 12 + summaryRowsHeight;

  if (curY - totalBlockHeight - 16 < safeBottomY) {
    addPage();
    curY = pageHeight - marginTop;
    drawText("QUOTATION FINANCIAL SUMMARY", marginX, curY, "F2", 7.5, COLOR_GOLD);
    curY -= 8;
  } else {
    // Provide clean visual breathing space matching reference when Page 1 has comfortable room
    const spacer = curY > 360 ? 34 : 16;
    curY -= spacer;
  }

  // Total Row (Light Gray #F3F3F3 with top & bottom thin borders)
  const totalRowH = 22;
  drawRect(marginX, curY - totalRowH, contentWidth, totalRowH, COLOR_TOTAL_BG);
  drawLine(marginX, curY, rightEdge, curY, COLOR_BORDER, 0.5);
  drawLine(marginX, curY - totalRowH, rightEdge, curY - totalRowH, COLOR_BORDER, 0.5);

  const totTextY = curY - 14;
  drawText("Total", x_room + 6, totTextY, "F2", 8.5, COLOR_PRIMARY);
  drawText(formatIndianRupee(financials.woodworkTotal, true), x_wood + colW_wood - 6, totTextY, "F2", 8.5, COLOR_PRIMARY, "right");
  drawText(formatIndianRupee(financials.accessoriesTotal, true), x_acc + colW_acc - 6, totTextY, "F2", 8.5, COLOR_PRIMARY, "right");
  drawText(formatIndianRupee(financials.servicesTotal, true), x_serv + colW_serv - 6, totTextY, "F2", 8.5, COLOR_PRIMARY, "right");
  drawText(formatIndianRupee(financials.totalQuoteValue, false), x_tot + colW_tot - 6, totTextY, "F2", 8.5, COLOR_PRIMARY, "right");

  curY -= totalRowH + 14;

  // Financial Summary (Right-aligned box spanning ~53% width)
  const sumW = 262;
  const sumLeftX = rightEdge - sumW;
  const sumLabelRightX = rightEdge - 92;
  const sumValRightX = rightEdge - 6;

  drawText("Total Quote Value", sumLabelRightX, curY, "F1", 8.5, COLOR_SECONDARY, "right", 164);
  drawText(formatIndianRupee(financials.totalQuoteValue), sumValRightX, curY, "F2", 8.5, COLOR_PRIMARY, "right");
  curY -= 17;

  for (const dLine of financials.discountLines) {
    drawText(dLine.label, sumLabelRightX, curY, "F1", 8.5, COLOR_SECONDARY, "right", 168);
    drawText(formatIndianRupee(dLine.amount), sumValRightX, curY, "F2", 8.5, COLOR_PRIMARY, "right");
    curY -= 16;
  }

  // Thin divider above Final Quote Value
  drawLine(sumLeftX, curY + 7, rightEdge, curY + 7, COLOR_BORDER, 0.6);
  curY -= 4;

  drawText("Final Quote Value", sumLabelRightX, curY, "F2", 9, COLOR_PRIMARY, "right");
  drawText(formatIndianRupee(financials.finalQuoteValue), sumValRightX, curY, "F2", 9, COLOR_PRIMARY, "right");
  curY -= 17;

  drawText(`GST @ ${financials.gstPercent}%`, sumLabelRightX, curY, "F1", 8.5, COLOR_SECONDARY, "right");
  drawText(formatIndianRupee(financials.gstAmount), sumValRightX, curY, "F2", 8.5, COLOR_PRIMARY, "right");
  curY -= 10;

  // Dark Navy Grand Total Box
  const grandBoxH = 24;
  drawRect(sumLeftX, curY - grandBoxH, sumW, grandBoxH, COLOR_NAVY);
  const grandTextY = curY - 15.5;
  drawText("Grand Total (incl. GST)", sumLabelRightX, grandTextY, "F2", 9, COLOR_WHITE, "right");
  drawText(formatIndianRupee(financials.grandTotal), sumValRightX, grandTextY, "F2", 9.5, COLOR_WHITE, "right");
  curY -= grandBoxH + 14;

  // GST Note on left
  if (quotation.gstNote?.trim()) {
    drawText(quotation.gstNote.trim(), marginX, curY, "F3", 7.5, COLOR_SECONDARY, "left", contentWidth);
  }

  // =========================================================================
  // PAGE 2+: PAYMENT SCHEDULE, BANK DETAILS, SCOPE NOTES, TERMS, SIGNATURES
  // =========================================================================
  addPage();
  curY = pageHeight - marginTop;

  // 1. Side-by-Side: Payment Schedule (left) & Bank Details (right)
  const payX = marginX;
  const payW = 296;
  const bankX = marginX + payW + 20;
  const bankW = rightEdge - bankX; // 179.28 pt

  const pCol_stage = 172;
  const pCol_pct = 44;
  const pCol_amt = payW - pCol_stage - pCol_pct; // 80 pt

  const pX_stage = payX;
  const pX_pct = pX_stage + pCol_stage;
  const pX_amt = pX_pct + pCol_pct;

  function drawPaymentTableHeader(y: number) {
    const hH = 21;
    drawRect(payX, y - hH, payW, hH, COLOR_NAVY);
    const tY = y - 13.5;
    drawText("Stage", pX_stage + 6, tY, "F2", 8.5, COLOR_WHITE);
    drawText("Due %", pX_pct + pCol_pct - 6, tY, "F2", 8.5, COLOR_WHITE, "right");
    drawText("Amount (\u20B9)", pX_amt + pCol_amt - 6, tY, "F2", 8.5, COLOR_WHITE, "right");
    return y - hH;
  }

  const sideTopY = curY;

  // Bank Details (right side, top-aligned with Payment Schedule)
  drawText("BANK DETAILS", bankX, sideTopY, "F2", 7.5, COLOR_GOLD);
  let bankY = sideTopY - 17;
  const bankRows: Array<{ label: string; value: string }> = [
    { label: "A/c Name:", value: quotation.bankDetails.accountName || "" },
    {
      label: "Bank:",
      value: [quotation.bankDetails.bankName, quotation.bankDetails.branch].filter(Boolean).join(", "),
    },
    { label: "A/c No.:", value: quotation.bankDetails.accountNumber || "" },
    { label: "IFSC:", value: quotation.bankDetails.ifsc || "" },
    { label: "UPI:", value: quotation.bankDetails.upiId || "" },
  ];
  for (const br of bankRows) {
    const lineText = `${br.label}  ${br.value || "—"}`;
    const wrapped = wrapText(lineText, bankW, 8.2).slice(0, 2);
    for (const wl of wrapped) {
      drawText(wl, bankX, bankY, "F1", 8.2, COLOR_PRIMARY);
      bankY -= 12.5;
    }
    bankY -= 1.5;
  }

  // Payment Schedule (left side)
  const pageBeforePay = currentPage;
  drawText("PAYMENT SCHEDULE", payX, sideTopY, "F2", 7.5, COLOR_GOLD);
  let payY = drawPaymentTableHeader(sideTopY - 6);

  for (const st of reconciledPayments.stages) {
    const stLines = wrapText(st.stage, pCol_stage - 12, 8.2).slice(0, 2);
    const rH = Math.max(20, stLines.length * 10.5 + 9);
    if (payY - rH < safeBottomY + 28) {
      addPage();
      payY = pageHeight - marginTop;
      drawText("PAYMENT SCHEDULE (CONT.)", payX, payY, "F2", 7.5, COLOR_GOLD);
      payY = drawPaymentTableHeader(payY - 6);
    }
    const rBot = payY - rH;
    drawLine(payX, rBot, payX + payW, rBot, COLOR_BORDER, 0.5);
    const tY = payY - 13;
    for (let li = 0; li < stLines.length; li++) {
      drawText(stLines[li], pX_stage + 6, tY - li * 10.5, "F1", 8.2, COLOR_PRIMARY);
    }
    drawText(`${st.duePercent}%`, pX_pct + pCol_pct - 6, tY, "F1", 8.2, COLOR_PRIMARY, "right");
    drawText(formatIndianRupee(st.amount), pX_amt + pCol_amt - 6, tY, "F2", 8.2, COLOR_PRIMARY, "right");
    payY = rBot;
  }

  // Payment Total Row
  const payTotalSpacer = 20;
  if (payY - payTotalSpacer - 22 < safeBottomY) {
    addPage();
    payY = pageHeight - marginTop;
  } else {
    payY -= payTotalSpacer;
  }
  const pTotH = 22;
  drawRect(payX, payY - pTotH, payW, pTotH, COLOR_TOTAL_BG);
  drawLine(payX, payY, payX + payW, payY, COLOR_BORDER, 0.5);
  drawLine(payX, payY - pTotH, payX + payW, payY - pTotH, COLOR_BORDER, 0.5);
  const pTotTextY = payY - 14;
  drawText("Total", pX_stage + 6, pTotTextY, "F2", 8.5, COLOR_PRIMARY);
  drawText(`${reconciledPayments.totalPercent}%`, pX_pct + pCol_pct - 6, pTotTextY, "F2", 8.5, COLOR_PRIMARY, "right");
  drawText(formatIndianRupee(reconciledPayments.totalAmount), pX_amt + pCol_amt - 6, pTotTextY, "F2", 8.5, COLOR_PRIMARY, "right");
  payY -= pTotH;

  curY = (currentPage === pageBeforePay ? Math.min(payY, bankY) : payY) - 24;

  // 2. SCOPE NOTES
  if (quotation.scopeNotes && quotation.scopeNotes.trim()) {
    const scopeLines = wrapText(quotation.scopeNotes.trim(), contentWidth, 8.5);
    if (curY - 30 < safeBottomY) {
      addPage();
      curY = pageHeight - marginTop;
    }
    drawText("SCOPE NOTES", marginX, curY, "F2", 7.5, COLOR_GOLD);
    curY -= 14;
    for (const sl of scopeLines) {
      if (curY < safeBottomY + 8) {
        addPage();
        curY = pageHeight - marginTop;
        drawText("SCOPE NOTES (CONT.)", marginX, curY, "F2", 7.5, COLOR_GOLD);
        curY -= 14;
      }
      if (sl === "") {
        curY -= 6;
        continue;
      }
      drawText(sl, marginX, curY, "F1", 8.5, COLOR_PRIMARY);
      curY -= 12.5;
    }
    curY -= 14;
  }

  // 3. TERMS & CONDITIONS
  const terms = (quotation.termsAndConditions || []).map((t) => t.trim()).filter(Boolean);
  if (terms.length > 0) {
    if (curY - 36 < safeBottomY) {
      addPage();
      curY = pageHeight - marginTop;
    }
    drawText("TERMS & CONDITIONS", marginX, curY, "F2", 7.5, COLOR_GOLD);
    curY -= 15;

    const termTextX = marginX + 14;
    const termMaxW = contentWidth - 14;

    for (let i = 0; i < terms.length; i++) {
      const cleanTerm = terms[i].replace(/^\d+[\.\)]\s*/, "");
      const wrapped = wrapText(cleanTerm, termMaxW, 8.3);
      const itemH = Math.max(12, wrapped.length * 12) + 4;

      if (curY - itemH < safeBottomY) {
        addPage();
        curY = pageHeight - marginTop;
        drawText("TERMS & CONDITIONS (CONT.)", marginX, curY, "F2", 7.5, COLOR_GOLD);
        curY -= 15;
      }

      drawText(`${i + 1}.`, marginX, curY, "F1", 8.3, COLOR_PRIMARY);
      for (let li = 0; li < wrapped.length; li++) {
        drawText(wrapped[li], termTextX, curY - li * 12, "F1", 8.3, COLOR_PRIMARY);
      }
      curY -= itemH;
    }
    curY -= 12;
  }

  // 4. SIGNATURE SECTION + CLOSING GOLD BAR (Keep completely together!)
  const sigBlockNeed = 115;
  if (curY - sigBlockNeed < safeBottomY) {
    addPage();
    curY = pageHeight - marginTop;
  } else {
    curY -= 18;
  }

  const sigHeadingY = curY;
  const sigLeftW = 200;
  const sigRightW = 165;
  const sigRightX = rightEdge - sigRightW;

  drawText(
    `For ${quotation.company.companyName || "Company"}`,
    marginX,
    sigHeadingY,
    "F2",
    8.5,
    COLOR_PRIMARY,
    "left",
    220
  );
  drawText(
    quotation.signature.clientAcceptedLabel || "Accepted by (Client)",
    sigRightX,
    sigHeadingY,
    "F2",
    8.5,
    COLOR_PRIMARY
  );

  const sigLineY = sigHeadingY - 46;
  if (sigImage) {
    const maxSigW = 120;
    const maxSigH = 34;
    const scale = Math.min(maxSigW / sigImage.width, maxSigH / sigImage.height, 1);
    const sW = sigImage.width * scale;
    const sH = sigImage.height * scale;
    drawEmbeddedImage(sigImage, marginX, sigLineY + 4, sW, sH);
  }

  drawLine(marginX, sigLineY, marginX + sigLeftW, sigLineY, COLOR_SECONDARY, 0.65);
  drawLine(sigRightX, sigLineY, rightEdge, sigLineY, COLOR_SECONDARY, 0.65);

  const leftSignLabel = quotation.signature.companySignatoryName
    ? `${quotation.signature.companySignatoryName} — ${quotation.signature.companySignatoryLabel || "Authorised Signatory"}`
    : quotation.signature.companySignatoryLabel || "Authorised Signatory";

  drawText(leftSignLabel, marginX, sigLineY - 12, "F1", 7.8, COLOR_SECONDARY, "left", sigLeftW);
  drawText(
    quotation.signature.clientSignatoryCaption || "Signature, Name & Date",
    sigRightX,
    sigLineY - 12,
    "F1",
    7.8,
    COLOR_SECONDARY
  );

  // Closing Golden Rule + Thank You Note
  const closingBarY = sigLineY - 30;
  drawRect(marginX, closingBarY - 2.2, contentWidth, 2.2, COLOR_GOLD);
  const footerLine = [quotation.footerNote || "Thank you for the opportunity to work with you.", quotation.company.website]
    .filter(Boolean)
    .join("   ");
  drawText(footerLine, pageWidth / 2, closingBarY - 14, "F1", 7.8, COLOR_SECONDARY, "center", contentWidth);

  // =========================================================================
  // STAMP FOOTERS ON EVERY PAGE
  // =========================================================================
  const totalPages = pageStreams.length;
  for (let p = 0; p < totalPages; p++) {
    const leftSafe = encodePdfWinAnsi("Quotation");
    const rightText = `Page ${p + 1} of ${totalPages}`;
    const rightSafe = encodePdfWinAnsi(rightText);
    const rightW = estimateTextWidth(rightText, 7.5, false);

    pageStreams[p].push(
      `BT /F1 7.5 Tf ${COLOR_SECONDARY[0].toFixed(3)} ${COLOR_SECONDARY[1].toFixed(3)} ${COLOR_SECONDARY[2].toFixed(3)} rg ${marginX.toFixed(2)} ${footerBaselineY.toFixed(2)} Td (${leftSafe}) Tj ET`
    );
    pageStreams[p].push(
      `BT /F1 7.5 Tf ${COLOR_SECONDARY[0].toFixed(3)} ${COLOR_SECONDARY[1].toFixed(3)} ${COLOR_SECONDARY[2].toFixed(3)} rg ${(rightEdge - rightW).toFixed(2)} ${footerBaselineY.toFixed(2)} Td (${rightSafe}) Tj ET`
    );
  }

  // =========================================================================
  // ASSEMBLE PDF 1.4 OBJECT GRAPH
  // =========================================================================
  const bodyHeader = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  const catalogObj = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
  const font1Obj = "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n";
  const font2Obj = "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n";
  const font3Obj = "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>\nendobj\n";

  const xobjDict =
    images.length > 0
      ? " /XObject << " + images.map((im) => `/${im.name} ${im.objIndex} 0 R`).join(" ") + " >>"
      : "";

  const kids: string[] = [];
  const pageObjs: string[] = [];
  const contentObjs: string[] = [];

  for (let p = 0; p < totalPages; p++) {
    const pId = nextObjId + p * 2;
    const cId = nextObjId + p * 2 + 1;
    kids.push(`${pId} 0 R`);

    pageObjs.push(
      `${pId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth.toFixed(2)} ${pageHeight.toFixed(2)}] /Contents ${cId} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >>${xobjDict} >> >>\nendobj\n`
    );

    const streamBody = pageStreams[p].join("\n");
    const streamLen = Buffer.byteLength(streamBody, "latin1");
    contentObjs.push(`${cId} 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamBody}\nendstream\nendobj\n`);
  }

  const pagesObj = `2 0 obj\n<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${totalPages} >>\nendobj\n`;
  const imgObjs = images.flatMap((im) => (im.smaskObject ? [im.pdfObject, im.smaskObject] : [im.pdfObject]));

  const allObjects = [
    catalogObj,
    pagesObj,
    font1Obj,
    font2Obj,
    font3Obj,
    ...imgObjs,
    ...pageObjs.flatMap((po, idx) => [po, contentObjs[idx]]),
  ];

  const offsets: number[] = [];
  let currentOffset = Buffer.byteLength(bodyHeader, "latin1");
  const chunks: Buffer[] = [Buffer.from(bodyHeader, "latin1")];

  for (const obj of allObjects) {
    offsets.push(currentOffset);
    const objBuf = Buffer.from(obj, "latin1");
    chunks.push(objBuf);
    currentOffset += objBuf.length;
  }

  const xrefOffset = currentOffset;
  let xref = `xref\n0 ${allObjects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${allObjects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  chunks.push(Buffer.from(xref + trailer, "latin1"));

  return new Uint8Array(Buffer.concat(chunks));
}
