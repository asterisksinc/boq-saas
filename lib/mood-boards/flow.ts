import { buildDefaultPresentationData } from "./presentation";
import type {
  MoodBoard,
  MoodBoardCategory,
  MoodBoardDefaults,
  MoodBoardImage,
  MoodBoardPresentationData,
  MoodBoardStatus,
} from "./types";

export interface ProjectRoomRef {
  id: string;
  name: string;
}

/** A room with nothing the user made in it can be dropped or swapped safely. */
export function roomHasContent(room: MoodBoardCategory): boolean {
  return Boolean(
    room.images?.length || room.description?.trim() || room.designNotes?.trim()
  );
}

const sameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Applies a project's rooms to the moodboard: the project's rooms come first and in
 * the project's order, rooms already holding work are kept, and rooms the user added
 * by hand stay. Empty rooms that came from a previously chosen project are removed.
 */
export function mergeProjectRooms(
  current: MoodBoardCategory[],
  projectRooms: ProjectRoomRef[]
): MoodBoardCategory[] {
  const remaining = [...current];
  const fromProject = projectRooms
    .filter((room) => room.name?.trim())
    .map((room): MoodBoardCategory => {
      let index = remaining.findIndex((c) => c.sourceRoomId === room.id);
      if (index === -1) index = remaining.findIndex((c) => sameName(c.name, room.name));
      if (index !== -1) {
        const [match] = remaining.splice(index, 1);
        return { ...match, sourceRoomId: room.id };
      }
      return {
        id: `room-${room.id}`,
        sourceRoomId: room.id,
        name: room.name.trim(),
        expanded: false,
        imageCount: 0,
        images: [],
        layoutType: "layout-a",
        includeInPdf: true,
        categoryType: "room",
      };
    });

  const kept = remaining.filter((c) => !c.sourceRoomId || roomHasContent(c));
  const merged = [...fromProject, ...kept].map((c, position) => ({ ...c, position }));
  if (merged.length > 0 && !merged.some((c) => c.expanded)) {
    merged[0] = { ...merged[0], expanded: true };
  }
  return merged;
}

/** New boards hold the cover, rooms and materials; studio pages are opt-in. */
export function createNewBoardPresentation(
  defaults?: Partial<MoodBoardDefaults> | null
): MoodBoardPresentationData {
  const data = buildDefaultPresentationData(defaults, null);
  return {
    ...data,
    pdfSettings: {
      ...data.pdfSettings,
      includeAboutStudio: false,
      includeServices: false,
      includeDesignProcess: false,
      includeContact: false,
    },
  };
}

/** Pictures that will actually reach the client's PDF. */
export function countPdfImages(
  categories: MoodBoardCategory[],
  presentation?: MoodBoardPresentationData | null
): number {
  const rooms = categories
    .filter((c) => c.includeInPdf !== false)
    .reduce((sum, c) => sum + (c.images?.length || 0), 0);
  const materials =
    presentation && presentation.pdfSettings.includeMaterials !== false
      ? presentation.materials.items.filter((m) => m.image?.previewUrl).length
      : 0;
  return rooms + materials;
}

/** Saving keeps a board's status; only finishing it moves it to COMPLETED. */
export function nextBoardStatus(
  current: MoodBoardStatus | undefined,
  action: "save" | "finish"
): MoodBoardStatus {
  if (action === "save" || current === "ARCHIVED") return current || "DRAFT";
  return "COMPLETED";
}

const flatImages = (categories: MoodBoardCategory[]) =>
  categories.flatMap((c) => c.images || []);

/** Images saved on the board but in no room (added by older versions of the app). */
export function unplacedImages(board: MoodBoard): MoodBoardImage[] {
  const placed = new Set(flatImages(board.categories || []).map((i) => i.id));
  return (board.images || []).filter((i) => !placed.has(i.id));
}

/** Adds images to one room and keeps the board's flat image list in step. */
export function addImagesToRoom(
  board: MoodBoard,
  roomId: string,
  images: MoodBoardImage[]
): { categories: MoodBoardCategory[]; images: MoodBoardImage[] } {
  const existing = board.categories || [];
  const base = existing.length
    ? existing
    : [{ id: roomId, name: "General", images: [], includeInPdf: true } as MoodBoardCategory];
  const targetId = base.some((c) => c.id === roomId) ? roomId : base[0].id;
  const categories = base.map((c) => {
    if (c.id !== targetId) return c;
    const next = [...(c.images || []), ...images].map((img, position) => ({ ...img, position }));
    return { ...c, images: next, imageCount: next.length };
  });
  return { categories, images: [...flatImages(categories), ...unplacedImages(board)] };
}

export function removeImageFromBoard(
  board: MoodBoard,
  imageId: string
): { categories: MoodBoardCategory[]; images: MoodBoardImage[] } {
  const categories = (board.categories || []).map((c) => {
    const next = (c.images || []).filter((i) => i.id !== imageId);
    return { ...c, images: next, imageCount: next.length };
  });
  return {
    categories,
    images: [
      ...flatImages(categories),
      ...unplacedImages(board).filter((i) => i.id !== imageId),
    ],
  };
}

/**
 * Runs `task` over `items` a few at a time and reports each result on its own, so one
 * failed upload never discards the ones that worked. Results keep the input order.
 */
export async function settleWithLimit<T, R>(
  items: T[],
  limit: number,
  task: (item: T, index: number) => Promise<R>
): Promise<Array<PromiseSettledResult<R>>> {
  const results: Array<PromiseSettledResult<R>> = new Array(items.length);
  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const index = cursor++;
      try {
        results[index] = { status: "fulfilled", value: await task(items[index], index) };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(Math.max(1, limit), items.length) }, worker)
  );
  return results;
}
