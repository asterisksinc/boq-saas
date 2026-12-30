import { describe, expect, it } from "vitest";
import { buildCompleteQuotationData } from "../lib/proposals/calculations";
import { generateProposalPdf } from "../lib/proposals/proposal-pdf-generator";

describe("proposal PDF room table (figma #142)", () => {
  it("shows the number of items instead of the three amount columns", async () => {
    const data = buildCompleteQuotationData({});
    const line = { name: "Panel", category: "Carpentry", mappedBucket: "woodwork" as const, quantity: 1, rate: 10, amount: 10, included: true };
    data.rooms = [{ id: "r1", roomName: "Kitchen", woodwork: 30, accessories: 0, services: 0, included: true, items: [line, line, { ...line, included: false }] }];
    const text = Buffer.from(await generateProposalPdf(data)).toString("latin1");
    expect(text).toContain("(No. of Items)");
    expect(text).not.toContain("(Accessories)");
    expect(text).toContain("(2)");
  });
});
