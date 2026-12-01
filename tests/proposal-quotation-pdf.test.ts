import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  buildCompleteQuotationData,
  calculateQuotationFinancials,
  categorizeBoqBucket,
  formatIndianRupee,
  formatQuoteDate,
  mapBoqRoomsToQuotationSummary,
  recalculateRoomRowFromItems,
  reconcilePaymentSchedule,
} from "../lib/proposals/calculations";
import { generateProposalPdf } from "../lib/proposals/proposal-pdf-generator";

function buildMinimalRgbaPngDataUri(): string {
  // Minimal 2x2 RGBA PNG for offline XObject image embedding test
  const width = 2;
  const height = 2;
  const rawScanlines = Buffer.from([
    0, 32, 45, 59, 255, 177, 122, 67, 255, // row 0 (filter=0, 2 RGBA pixels)
    0, 177, 122, 67, 255, 32, 45, 59, 255, // row 1
  ]);
  const idat = deflateSync(rawScanlines);

  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf: Buffer) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const t = Buffer.from(type, "ascii");
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA color type

  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString("base64")}`;
}

describe("Proposal quotation calculations & BOQ mapping", () => {
  it("categorizes BOQ categories and item names accurately into Woodwork, Accessories, Services", () => {
    expect(categorizeBoqBucket("Furniture", "Master Wardrobe")).toBe("woodwork");
    expect(categorizeBoqBucket("Storage", "TV Unit Credenza")).toBe("woodwork");
    expect(categorizeBoqBucket("Hardware & Fittings", "Hettich Soft Close Hinges")).toBe("accessories");
    expect(categorizeBoqBucket("Kitchen", "Built-in Hob & Chimney")).toBe("accessories");
    expect(categorizeBoqBucket("Electrical", "Concealed Wiring & Points")).toBe("services");
    expect(categorizeBoqBucket("Wall & Ceiling", "POP False Ceiling")).toBe("services");
    expect(categorizeBoqBucket("Other", "Site Deep Cleaning")).toBe("services");
  });

  it("maps BOQ rooms cleanly, strips embedded GST from generated amount column, and recalculates items", () => {
    const rooms = mapBoqRoomsToQuotationSummary(
      [
        {
          id: "r1",
          name: "Living & Dining",
          categories: [
            {
              name: "Furniture",
              items: [
                {
                  id: "i1",
                  name: "TV Panel Unit",
                  quantity: 1,
                  rate: 100000,
                  waste_percent: 0,
                  tax_percent: 18,
                  amount: 118000, // generated post-tax column in DB
                },
              ],
            },
            {
              name: "Hardware",
              items: [
                {
                  id: "i2",
                  name: "Soft Close Channels",
                  quantity: 10,
                  rate: 2500,
                  amount: 25000,
                },
              ],
            },
            {
              name: "Ceiling",
              items: [
                {
                  id: "i3",
                  name: "Gypsum False Ceiling",
                  quantity: 200,
                  rate: 300,
                  amount: 60000,
                },
              ],
            },
          ],
        },
      ],
      "boq-1",
      "BOQ-001"
    );

    expect(rooms).toHaveLength(1);
    expect(rooms[0].woodwork).toBe(100000);
    expect(rooms[0].accessories).toBe(25000);
    expect(rooms[0].services).toBe(60000);

    // Exclude one item & recompute
    const toggled = recalculateRoomRowFromItems({
      ...rooms[0],
      items: rooms[0].items!.map((it) => (it.id === "i2" ? { ...it, included: false } : it)),
    });
    expect(toggled.accessories).toBe(0);
    expect(toggled.woodwork).toBe(100000);
  });

  it("calculates single overall, fixed, and category-specific discounts plus GST", () => {
    const rooms = [
      { id: "r1", roomName: "Living", woodwork: 400000, accessories: 50000, services: 50000, included: true },
      { id: "r2", roomName: "Excluded Room", woodwork: 999999, accessories: 0, services: 0, included: false },
    ];

    const overallPct = calculateQuotationFinancials(
      rooms,
      { mode: "single", scope: "overall", type: "percentage", value: 10 },
      18
    );
    expect(overallPct.totalQuoteValue).toBe(500000);
    expect(overallPct.totalDiscount).toBe(50000);
    expect(overallPct.finalQuoteValue).toBe(450000);
    expect(overallPct.gstAmount).toBe(81000);
    expect(overallPct.grandTotal).toBe(531000);

    const fixedDiscount = calculateQuotationFinancials(
      rooms,
      { mode: "single", scope: "overall", type: "fixed", value: 750000 },
      18
    );
    expect(fixedDiscount.totalDiscount).toBe(500000); // Capped cleanly at base value
    expect(fixedDiscount.grandTotal).toBe(0);

    const catDiscounts = calculateQuotationFinancials(
      rooms,
      {
        mode: "category",
        scope: "overall",
        type: "percentage",
        value: 0,
        categoryDiscounts: {
          woodwork: { type: "percentage", value: 5 }, // 20,000
          accessories: { type: "fixed", value: 5000 }, // 5,000
        },
      },
      18
    );
    expect(catDiscounts.totalDiscount).toBe(25000);
    expect(catDiscounts.finalQuoteValue).toBe(475000);
    expect(catDiscounts.discountLines).toHaveLength(2);
  });

  it("reconciles payment schedule stages strictly to Grand Total when percentages sum to 100%", () => {
    const oddTotal = 1000001;
    const valid = reconcilePaymentSchedule(
      [
        { stage: "Advance", duePercent: 50 },
        { stage: "Design", duePercent: 25 },
        { stage: "Handover", duePercent: 25 },
      ],
      oddTotal
    );
    expect(valid.isValidPercent).toBe(true);
    expect(valid.totalPercent).toBe(100);
    const sumAmounts = valid.stages.reduce((s, st) => s + st.amount, 0);
    expect(sumAmounts).toBe(oddTotal);

    const invalid = reconcilePaymentSchedule([{ stage: "Only Advance", duePercent: 60 }], oddTotal);
    expect(invalid.isValidPercent).toBe(false);
    expect(invalid.totalPercent).toBe(60);
  });

  it("formats Indian rupee amounts and quote dates accurately", () => {
    expect(formatIndianRupee(1504787, false)).toBe("₹ 15,04,787");
    expect(formatIndianRupee(0, true)).toBe("–");
    expect(formatQuoteDate("2026-02-01")).toBe("01-Feb-2026");
  });
});

describe("Quotation PDF generator (Quotation_Template design)", () => {
  it("generates a 2-page reference-layout PDF with all sections, Page X of N footers, and embedded PNG/JPEG", async () => {
    const signatureJpgPath = resolve(__dirname, "fixtures", "signature.jpg");
    const sigBase64 = readFileSync(signatureJpgPath).toString("base64");
    const signatureDataUri = `data:image/jpeg;base64,${sigBase64}`;
    const logoDataUri = buildMinimalRgbaPngDataUri();

    const quotation = buildCompleteQuotationData({
      proposal: {
        proposalCode: "QT-2026-0099",
        projectName: "Skyline Penthouse Interiors",
        clientName: "Ananya Verma",
        proposedValue: 2600000,
      },
      companyDefaults: {
        companyName: "Atelier Interiors Pvt Ltd",
        tagline: "Turnkey Residential & Commercial Execution",
        address: "12th Main, Indiranagar, Bengaluru 560038",
        phone: "+91 98450 11223",
        email: "quotes@atelierinteriors.example",
        website: "https://atelierinteriors.example",
        gstin: "29AABCA1234D1Z5",
        logoUrl: logoDataUri,
      },
      bankDefaults: {
        accountName: "Atelier Interiors Pvt Ltd",
        bankName: "HDFC Bank",
        branch: "Indiranagar",
        accountNumber: "50200012345678",
        ifsc: "HDFC0000123",
        upiId: "atelier@hdfcbank",
      },
      signatureUrl: signatureDataUri,
      existing: {
        rooms: [
          { id: "r1", roomName: "Living & Dining", woodwork: 680000, accessories: 95000, services: 125000, included: true },
          { id: "r2", roomName: "Modular Kitchen", woodwork: 540000, accessories: 165000, services: 80000, included: true },
          { id: "r3", roomName: "Master Bedroom", woodwork: 420000, accessories: 65000, services: 0, included: true },
          { id: "r4", roomName: "Guest Bedroom", woodwork: 310000, accessories: 0, services: 45000, included: true },
        ],
        discount: { mode: "single", scope: "overall", type: "percentage", value: 5 },
        gstPercent: 18,
      },
    });

    const bytes = await generateProposalPdf(quotation);
    const pdfText = Buffer.from(bytes).toString("latin1");

    expect(pdfText.startsWith("%PDF-1.4")).toBe(true);
    expect(pdfText.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(pdfText).not.toContain("NaN");
    expect(pdfText).not.toContain("undefined");

    // Both pages & reference headers
    expect(pdfText).toContain("(QUOTATION)");
    expect(pdfText).toContain("(PREPARED FOR)");
    expect(pdfText).toContain("(QUOTE DETAILS)");
    expect(pdfText).toContain("(ROOM-WISE SUMMARY)");
    expect(pdfText).toContain("(PAYMENT SCHEDULE)");
    expect(pdfText).toContain("(BANK DETAILS)");
    expect(pdfText).toContain("(SCOPE NOTES)");
    expect(pdfText).toContain("(TERMS & CONDITIONS)");
    expect(pdfText).toContain("(Page 1 of 2)");
    expect(pdfText).toContain("(Page 2 of 2)");

    // Embedded PNG logo (/FlateDecode + /SMask) and JPEG signature (/DCTDecode)
    expect(pdfText).toContain("/Subtype /Image");
    expect(pdfText).toContain("/SMask");
    expect(pdfText).toContain("/DCTDecode");
  });

  it("handles legacy proposals with no rooms gracefully without throwing", async () => {
    const legacy = buildCompleteQuotationData({
      proposal: {
        proposalCode: "PROP-0042",
        projectName: "Boutique Office",
        clientName: "Karan Sharma",
        proposedValue: 944000,
      },
    });
    const bytes = await generateProposalPdf(legacy);
    const pdfText = Buffer.from(bytes).toString("latin1");
    expect(pdfText.startsWith("%PDF-1.4")).toBe(true);
    expect(pdfText).toContain("(Boutique Office)");
    expect(pdfText).toContain("(Page 1 of 2)");
  });

  it("dynamically paginates overflow rooms and terms across 3+ pages with repeated headers", async () => {
    const manyRooms = Array.from({ length: 26 }, (_, i) => ({
      id: `room-${i + 1}`,
      roomName: `Floor ${Math.floor(i / 4) + 1} - Zone ${i + 1}`,
      woodwork: 150000 + i * 5000,
      accessories: i % 2 === 0 ? 25000 : 0,
      services: 35000,
      included: true,
    }));
    const manyTerms = Array.from(
      { length: 18 },
      (_, i) =>
        `Clause ${i + 1}: All bespoke joinery, laminate matching, and hardware installations follow strict site sign-off schedules agreed prior to manufacturing.`
    );

    const largeQuotation = buildCompleteQuotationData({
      proposal: {
        proposalCode: "QT-2026-0888",
        projectName: "Multi-Tower Clubhouse Fitout",
        clientName: "Crestline Properties",
      },
      existing: {
        rooms: manyRooms,
        termsAndConditions: manyTerms,
        gstPercent: 18,
      },
    });

    const bytes = await generateProposalPdf(largeQuotation);
    const pdfText = Buffer.from(bytes).toString("latin1");
    expect(pdfText).toContain("(ROOM-WISE SUMMARY \\(CONT.\\))");
    expect(pdfText).toContain("(Page 1 of ");
    expect(pdfText).toContain("(Page 3 of ");
  });

  it("contains zero hardcoded reference-template sample names inside PDF generator or calculations", () => {
    const pdfSrc = readFileSync(
      resolve(__dirname, "../lib/proposals/proposal-pdf-generator.ts"),
      "utf8"
    );
    const calcSrc = readFileSync(
      resolve(__dirname, "../lib/proposals/calculations.ts"),
      "utf8"
    );
    for (const forbidden of ["Studio Vastu", "Rohan Kapoor", "VastuVilla", "QT-2026-0142"]) {
      expect(pdfSrc).not.toContain(forbidden);
      expect(calcSrc).not.toContain(forbidden);
    }
  });
});
