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
