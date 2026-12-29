export type RoomUnit = "ft" | "m";
export type RoomSides = { length: string; width: string; height: string };

const side = (value: string) => { const n = Number(value); return Number.isFinite(n) && n > 0 ? n : 0; };
const round = (value: number) => Math.round(value * 100) / 100;

/** Area is length x width; volume also needs the height. A missing side gives 0. */
export function roomMeasurements(sides: RoomSides) {
    const floor = side(sides.length) * side(sides.width);
    return { area: round(floor), volume: round(floor * side(sides.height)) };
}

/** BOQ rooms have no dimension columns, so the measurements are kept as text in the description. */
export function describeRoom(sides: RoomSides, unit: RoomUnit): string {
    const parts = ([["L", sides.length], ["W", sides.width], ["H", sides.height]] as const)
        .filter(([, value]) => side(value))
        .map(([letter, value]) => `${letter} ${side(value)}`);
    if (!parts.length) return "";
    const { area, volume } = roomMeasurements(sides);
    return [
        `${parts.join(" × ")} ${unit}`,
        area ? `Area ${area.toLocaleString("en-IN")} sq.${unit}` : "",
        volume ? `Volume ${volume.toLocaleString("en-IN")} cu.${unit}` : "",
    ].filter(Boolean).join(" · ");
}

type Side = string | number | null | undefined;

/** "12 × 10 × 9 ft" as length × width × height, with "-" for a missing side. Empty when nothing was measured. */
export function formatDimensions(length: Side, width: Side, height: Side, unit: string | null | undefined): string {
    const sides = [length, width, height].map((value) => side(String(value ?? "")));
    return sides.some(Boolean) ? `${sides.map((value) => value || "-").join(" × ")} ${unit || "ft"}` : "";
}

/** Reads back what describeRoom wrote. Any other text is a note, not dimensions, and gives "". */
export function dimensionsFromDescription(description: string | null | undefined): string {
    const n = "(\\d+(?:\\.\\d+)?)";
    const match = new RegExp(`^(?:L ${n})?(?:(?:^| × )W ${n})?(?:(?:^| × )H ${n})? (ft|m)(?: · |$)`).exec(description ?? "");
    return match ? formatDimensions(match[1], match[2], match[3], match[4]) : "";
}
