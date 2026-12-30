/** Figma #61: the changes under the approval stat cards, counted from the approvals themselves. */
export interface TrendApproval {
    status: string;
    createdAt: string;
    dueDate?: string | null;
    decidedAt?: string | null;
}

/** Local calendar day as yyyy-mm-dd; a plain date is taken as written */
function day(value: string | null | undefined): string {
    if (!value) return "";
    if (value.length === 10) return value;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function approvalTrends(approvals: TrendApproval[], now = new Date()) {
    const at = (year: number, month: number, date: number) => day(new Date(year, month, date).toISOString());
    const today = at(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = at(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const thisMonth = today.slice(0, 7);
    const lastMonth = at(now.getFullYear(), now.getMonth() - 1, 1).slice(0, 7);

    const change = (dayOf: (a: TrendApproval) => string, current: string, previous: string) =>
        approvals.reduce((sum, a) => {
            const d = dayOf(a);
            return sum + (d.startsWith(current) ? 1 : 0) - (d.startsWith(previous) ? 1 : 0);
        }, 0);

    // The due date of an approval that was still undecided after it passed
    const missed = (a: TrendApproval) => {
        const due = day(a.dueDate);
        const decided = day(a.decidedAt);
        if (!due || due >= today || a.status === "cancelled" || (decided && decided <= due)) return "";
        return due;
    };

    return {
        total: change((a) => day(a.createdAt), thisMonth, lastMonth),
        overdue: change(missed, thisMonth, lastMonth),
        inReview: change((a) => (a.status === "in_review" || a.status === "sent" ? day(a.createdAt) : ""), today, yesterday),
        approved: change((a) => (a.status === "approved" ? day(a.decidedAt) : ""), thisMonth, lastMonth),
    };
}
