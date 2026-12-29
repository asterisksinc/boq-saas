import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { boqRoomSchema } from "../lib/api/validation";
import { describeRoom, dimensionsFromDescription, formatDimensions, roomMeasurements } from "../lib/boq/roomDimensions";

const read = (path: string) => readFileSync(path, "utf8");

describe("BOQ Add Room form", () => {
    it("calculates area and volume, and treats missing or invalid sides as 0", () => {
        expect(roomMeasurements({ length: "12", width: "10", height: "9" })).toEqual({ area: 120, volume: 1080 });
        expect(roomMeasurements({ length: "12.1", width: "10.3", height: "" })).toEqual({ area: 124.63, volume: 0 });
        expect(roomMeasurements({ length: "-4", width: "abc", height: "9" })).toEqual({ area: 0, volume: 0 });
    });

    it("writes the measurements as a description the rooms endpoint accepts", () => {
        const description = describeRoom({ length: "12", width: "10", height: "9" }, "ft");
        expect(description).toBe("L 12 × W 10 × H 9 ft · Area 120 sq.ft · Volume 1,080 cu.ft");
        expect(boqRoomSchema.safeParse({ name: "Guest Bedroom", description }).success).toBe(true);
        expect(describeRoom({ length: "4", width: "", height: "" }, "m")).toBe("L 4 m");
        expect(describeRoom({ length: "", width: "", height: "" }, "ft")).toBe("");
    });

    it("reads the dimensions back as one value, and ignores ordinary notes", () => {
        const back = (length: string, width: string, height: string, unit: "ft" | "m") => dimensionsFromDescription(describeRoom({ length, width, height }, unit));
        expect(back("12", "10", "9", "ft")).toBe("12 × 10 × 9 ft");
        expect(back("4.5", "", "", "m")).toBe("4.5 × - × - m");
        expect(back("", "3", "", "m")).toBe("- × 3 × - m");
        expect(back("5", "", "3", "ft")).toBe("5 × - × 3 ft");
        for (const note of [null, "", " ft", "Facing the garden", "Wardrobe is L 12 ft long", "L 12 feet"]) expect(dimensionsFromDescription(note)).toBe("");
    });

    it("formats project room dimensions the same way", () => {
        expect(formatDimensions(12, 10, 9, "ft")).toBe("12 × 10 × 9 ft");
        expect(formatDimensions(15, 11, null, "m")).toBe("15 × 11 × - m");
        expect(formatDimensions(null, null, null, "ft")).toBe("");
        expect(read("components/boqs/BoqDetailView.tsx")).toContain("/api/v1/projects/${projectId}/rooms");
    });

    it("previews the loaded BOQ without sending any request", () => {
        const preview = read("components/boqs/BoqPreviewModal.tsx");
        expect(preview).not.toMatch(/fetch\(|apiRequest|lib\/api/);
        expect(read("components/boqs/BoqDetailView.tsx")).toContain("Preview BOQ");
    });

    it("opens in a drawer instead of the inline name box", () => {
        const detail = read("components/boqs/BoqDetailView.tsx");
        expect(detail).toContain("<AddRoomDrawer");
        expect(detail).not.toContain("Room name (e.g.");
    });
});

describe("Marked-up layout changes", () => {
    it("shows the BOQ breadcrumb in the page header", () => {
        expect(read("app/boqs/page.tsx")).toContain('"boq-header-breadcrumb"');
        for (const view of ["BoqDetailView", "BoqRoomCategoryView"]) expect(read(`components/boqs/${view}.tsx`)).toContain("{headerSlot && createPortal(");
    });

    it("puts the project expense actions on the tab row", () => {
        const expenses = read("components/expenses/ProjectExpenses.tsx");
        expect(expenses).toContain('getElementById("po-tab-actions")');
        expect(expenses).not.toContain("pe-head\"");
    });
});
