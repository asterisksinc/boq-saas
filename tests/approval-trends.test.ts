import { describe, expect, it } from "vitest";
import { approvalTrends } from "../lib/activities/approvalTrends";

const now = new Date(2027, 0, 15, 12);
const on = (y: number, m: number, d: number) => new Date(y, m, d, 10).toISOString();

describe("approval stat card changes (figma #61)", () => {
  it("is all zero with no approvals", () => {
    expect(approvalTrends([], now)).toEqual({ total: 0, overdue: 0, inReview: 0, approved: 0 });
  });

  it("compares this month with last month, across a year boundary", () => {
    const rows = [
      { status: "approved", createdAt: on(2027, 0, 2), decidedAt: on(2027, 0, 3) },
      { status: "draft", createdAt: on(2027, 0, 4) },
      { status: "approved", createdAt: on(2026, 11, 5), decidedAt: on(2026, 11, 9) },
    ];
    expect(approvalTrends(rows, now)).toMatchObject({ total: 1, approved: 0 });
  });

  it("counts a missed due date only if it was not decided in time", () => {
    const rows = [
      { status: "sent", createdAt: on(2027, 0, 1), dueDate: "2027-01-10" },
      { status: "approved", createdAt: on(2027, 0, 1), dueDate: "2027-01-10", decidedAt: on(2027, 0, 9) },
      { status: "sent", createdAt: on(2027, 0, 14), dueDate: "2027-01-20" },
    ];
    expect(approvalTrends(rows, now)).toMatchObject({ overdue: 1, inReview: -1 });
  });
});
