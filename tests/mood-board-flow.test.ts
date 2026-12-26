import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  addImagesToRoom,
  countPdfImages,
  createNewBoardPresentation,
  mergeProjectRooms,
  nextBoardStatus,
  removeImageFromBoard,
  settleWithLimit,
  unplacedImages,
} from "../lib/mood-boards/flow";
import { isGenericImageName } from "../lib/mood-boards/helpers";
import { moodBoardPatchSchema } from "../lib/api/validation";
import { buildMoodBoardPresentationHtml } from "../lib/mood-boards/presentation-html";
import { buildPresentationPages } from "../lib/mood-boards/presentation";
import {
  collectMoodBoardFilePaths,
  isPrivateAddress,
  remapMoodBoardFilePaths,
  resolveImageUrlToDataUri,
} from "../lib/mood-boards/server";
import {
  clearDraftMoodBoard,
  loadDraftMoodBoard,
  saveDraftMoodBoard,
} from "../lib/mood-boards/storage";
import type { MoodBoard, MoodBoardCategory, MoodBoardImage } from "../lib/mood-boards/types";

const image = (id: string): MoodBoardImage => ({
  id,
  name: id,
  title: id,
  previewUrl: `https://x.test/${id}.jpg`,
});
const room = (id: string, extra: Partial<MoodBoardCategory> = {}): MoodBoardCategory => ({
  id,
  name: id,
  images: [],
  ...extra,
});
const board = (extra: Partial<MoodBoard>): MoodBoard => ({
  id: "b",
  name: "Board",
  projectId: "p",
  projectName: "Project",
  clientId: "",
  clientName: "",
  images: [],
  status: "DRAFT",
  createdBy: "",
  createdAt: "2026-12-25T00:00:00.000Z",
  updatedAt: "2026-12-25T00:00:00.000Z",
  ...extra,
});

describe("project rooms", () => {
  it("fills a new board with the project's rooms, in the project's order", () => {
    const merged = mergeProjectRooms([], [
      { id: "r1", name: "Foyer" },
      { id: "r2", name: "Pooja Room" },
    ]);
    expect(merged.map((c) => [c.name, c.sourceRoomId, c.position])).toEqual([
      ["Foyer", "r1", 0],
      ["Pooja Room", "r2", 1],
    ]);
    expect(merged[0].expanded).toBe(true);
  });

  it("switching project drops empty rooms of the old one but never rooms with work", () => {
    const current = [
      room("a", { name: "Foyer", sourceRoomId: "old1" }),
      room("b", { name: "Study", sourceRoomId: "old2", images: [image("i")] }),
      room("c", { name: "Terrace" }),
    ];
    const merged = mergeProjectRooms(current, [{ id: "n1", name: "Kitchen" }]);
    expect(merged.map((c) => c.name)).toEqual(["Kitchen", "Study", "Terrace"]);
    expect(merged[1].images).toHaveLength(1);
  });

  it("matches a room added by hand to the project's room of the same name", () => {
    const merged = mergeProjectRooms(
      [room("mine", { name: "kitchen ", images: [image("i")] })],
      [{ id: "n1", name: "Kitchen" }]
    );
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ id: "mine", sourceRoomId: "n1" });
  });
});

describe("what a new board contains", () => {
  it("prints only the cover, rooms and materials unless studio pages are switched on", () => {
    const pages = buildPresentationPages(
      board({
        categories: [room("Foyer", { images: [image("i")] })],
        presentation: createNewBoardPresentation(),
      }),
      { mode: "pdf" }
    );
    expect(pages.map((p) => p.kind)).toEqual(["cover", "room"]);
  });

  it("prints each image's title under it", () => {
    const { html } = buildMoodBoardPresentationHtml(
      board({
        categories: [room("Foyer", { images: [{ ...image("i"), title: "Walnut veneer" }] })],
        presentation: createNewBoardPresentation(),
      }),
      { mode: "pdf" }
    );
    expect(html).toContain("(I) Walnut veneer</div>");
  });

  it("counts only pictures that reach the PDF", () => {
    const presentation = createNewBoardPresentation();
    const categories = [
      room("a", { images: [image("1"), image("2")] }),
      room("b", { images: [image("3")], includeInPdf: false }),
    ];
    expect(countPdfImages(categories, presentation)).toBe(2);
    expect(countPdfImages([], presentation)).toBe(0);
  });
});

describe("saving and finishing", () => {
  it("an update never touches fields that were not sent", () => {
    expect(moodBoardPatchSchema.parse({ status: "ARCHIVED" })).toEqual({ status: "ARCHIVED" });
    expect(moodBoardPatchSchema.parse({ name: "New name" })).toEqual({ name: "New name" });
    expect(moodBoardPatchSchema.safeParse({ workspaceId: "x" }).success).toBe(false);
  });

  it("saving keeps the status; finishing completes; an archived board stays archived", () => {
    expect(nextBoardStatus("COMPLETED", "save")).toBe("COMPLETED");
    expect(nextBoardStatus(undefined, "save")).toBe("DRAFT");
    expect(nextBoardStatus("DRAFT", "finish")).toBe("COMPLETED");
    expect(nextBoardStatus("ARCHIVED", "finish")).toBe("ARCHIVED");
  });

  it("keeps each person's draft apart", () => {
    saveDraftMoodBoard({ name: "A" }, "ws1:user1");
    expect(loadDraftMoodBoard("ws1:user2")).toBeNull();
    expect(loadDraftMoodBoard()).toBeNull();
    clearDraftMoodBoard("ws1:user2");
    expect(loadDraftMoodBoard("ws1:user1")).toEqual({ name: "A" });
    clearDraftMoodBoard("ws1:user1");
  });
});

describe("images", () => {
  it("adds to the chosen room and keeps older unplaced images", () => {
    const b = board({
      images: [image("old"), image("in")],
      categories: [room("a", { images: [image("in")] }), room("b")],
    });
    expect(unplacedImages(b).map((i) => i.id)).toEqual(["old"]);
    const next = addImagesToRoom(b, "b", [image("new")]);
    expect(next.categories[1].images!.map((i) => i.id)).toEqual(["new"]);
    expect(next.images.map((i) => i.id)).toEqual(["in", "new", "old"]);
  });

  it("removes an image from the room and the board together", () => {
    const b = board({
      images: [image("x"), image("y")],
      categories: [room("a", { images: [image("x"), image("y")] })],
    });
    const next = removeImageFromBoard(b, "x");
    expect(next.categories[0]).toMatchObject({ imageCount: 1 });
    expect(next.images.map((i) => i.id)).toEqual(["y"]);
  });

  it("keeps the uploads that worked when one fails, and respects the limit", async () => {
    let running = 0;
    let peak = 0;
    const results = await settleWithLimit([1, 2, 3, 4, 5], 2, async (n) => {
      peak = Math.max(peak, ++running);
      await new Promise((r) => setTimeout(r, 2));
      running--;
      if (n === 3) throw new Error("too big");
      return n * 10;
    });
    expect(peak).toBe(2);
    expect(results.map((r) => (r.status === "fulfilled" ? r.value : "failed"))).toEqual([
      10, 20, "failed", 40, 50,
    ]);
  });

  it("does not turn camera names into titles", () => {
    for (const name of ["IMG_1234.jpg", "DSC00012.JPG", "WhatsApp Image 2026-12-01 at 10.22.33 AM.jpeg", "20261201_101112.jpg"]) {
      expect(isGenericImageName(name), name).toBe(true);
    }
    for (const name of ["walnut-veneer.jpg", "Image of sofa.png", "photo kitchen island.jpg"]) {
      expect(isGenericImageName(name), name).toBe(false);
    }
  });
});

describe("board files", () => {
  const link = (path: string) =>
    `https://x.supabase.co/storage/v1/object/sign/workspace-documents/${path}?token=t`;

  it("finds this workspace's files in rows, links and nested data, and nothing else", () => {
    const paths = collectMoodBoardFilePaths(
      {
        cover_image: link("ws/mood-boards/b1/c%20d.jpg"),
        categories: [{ images: [{ storagePath: "ws/mood-boards/b1/a.jpg" }] }],
        other: [link("other/mood-boards/b9/z.jpg"), "ws/documents/x.pdf", "ws/mood-boards text"],
      },
      "ws"
    );
    expect(Array.from(paths).sort()).toEqual(["ws/mood-boards/b1/a.jpg", "ws/mood-boards/b1/c d.jpg"]);
  });

  it("points a copy at its own files", () => {
    const moved = new Map([["ws/mood-boards/b1/a b.jpg", "ws/mood-boards/b2/n b.jpg"]]);
    const copy = remapMoodBoardFilePaths(
      {
        cover_image: link("ws/mood-boards/b1/a%20b.jpg"),
        images: [{ storagePath: "ws/mood-boards/b1/a b.jpg", position: 0 }],
        note: null,
      },
      moved
    );
    expect(copy.images[0]).toEqual({ storagePath: "ws/mood-boards/b2/n b.jpg", position: 0 });
    expect(copy.cover_image).toContain("/workspace-documents/ws/mood-boards/b2/n%20b.jpg?token=t");
    expect(copy.note).toBeNull();
  });
});

describe("server image fetching", () => {
  it("recognises private and internal addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.0.1", "::1", "fd00::1", "::ffff:10.0.0.1", "::ffff:a00:1", "nonsense"]) {
      expect(isPrivateAddress(ip), ip).toBe(true);
    }
    expect(isPrivateAddress("8.8.8.8")).toBe(false);
    expect(isPrivateAddress("2606:4700:4700::1111")).toBe(false);
  });

  it("never requests internal or plain http addresses", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    try {
      for (const url of ["http://169.254.169.254/latest/meta-data", "https://127.0.0.1/a.png", "https://[::1]/a.png", "https://localhost/a.png"]) {
        expect(await resolveImageUrlToDataUri(url, null, "ws")).toBeNull();
      }
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("bundled browser for the PDF", () => {
  it("ships with the server so production can print pictures", () => {
    expect(existsSync("node_modules/@sparticuz/chromium/bin/chromium.br")).toBe(true);
  });
});
