import { generateId } from "./helpers";
import type {
  MoodBoard,
  MoodBoardAboutStudio,
  MoodBoardCategory,
  MoodBoardContactSection,
  MoodBoardDefaults,
  MoodBoardDesignFocusItem,
  MoodBoardGeneralInfo,
  MoodBoardImage,
  MoodBoardMaterial,
  MoodBoardMaterialsSection,
  MoodBoardPdfSettings,
  MoodBoardPresentationData,
  MoodBoardProcessSection,
  MoodBoardProcessStep,
  MoodBoardRoomLayout,
  MoodBoardServiceItem,
  MoodBoardServicesSection,
  MoodBoardThemeMode,
} from "./types";

export const ROOM_PRESETS = [
  "Living Room",
  "Bedroom",
  "Kitchen",
  "Dining Room",
  "Bathroom",
  "Office",
  "Exterior",
  "Landscape",
] as const;

export const MATERIAL_CATEGORIES = [
  "Stone",
  "Wood",
  "Concrete",
  "Metal",
  "Fabric",
  "Glass",
  "Tiles",
  "Paint",
  "Custom",
] as const;

export const DEFAULT_DESIGN_FOCUS_SUGGESTIONS = [
  "Residential Architecture",
  "Interior Architecture",
  "Spatial Planning",
  "Sustainable Design",
  "Landscape Design",
  "Commercial Interiors",
];

export const DEFAULT_SERVICES_SUGGESTIONS: Array<{ number: string; name: string; description?: string }> = [
  { number: "01", name: "Architectural Design" },
  { number: "02", name: "Interior Architecture" },
  { number: "03", name: "Concept Development" },
  { number: "04", name: "Spatial Planning" },
  { number: "05", name: "3D Visualization" },
  { number: "06", name: "Design Consultation" },
];

export function toRomanNumeral(num: number): string {
  const n = Math.max(1, Math.floor(num));
  const map: Array<[number, string]> = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let rem = n;
  let out = "";
  for (const [val, sym] of map) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

export function formatRomanLabel(num: number): string {
  return `(${toRomanNumeral(num)})`;
}

export function formatPageBadge(pageNumber: number): string {
  return `Page. ${String(pageNumber).padStart(2, "0")}`;
}

export function createDefaultDesignFocusItems(): MoodBoardDesignFocusItem[] {
  return [
    { id: "focus-1", label: "Residential Architecture", displayOrder: 0 },
    { id: "focus-2", label: "Interior Architecture", displayOrder: 1 },
    { id: "focus-3", label: "Spatial Planning", displayOrder: 2 },
    { id: "focus-4", label: "Sustainable Design", displayOrder: 3 },
  ];
}

export function createDefaultServicesItems(): MoodBoardServiceItem[] {
  return DEFAULT_SERVICES_SUGGESTIONS.map((item, idx) => ({
    id: `srv-${idx + 1}`,
    number: item.number,
    name: item.name,
    description: "",
    displayOrder: idx,
  }));
}

export function createDefaultProcessSteps(): MoodBoardProcessStep[] {
  return [
    {
      id: "proc-1",
      number: "01",
      title: "RESEARCH",
      description:
        "Understanding the site, client needs, environmental conditions, and project objectives.",
      image: null,
      displayOrder: 0,
    },
    {
      id: "proc-2",
      number: "02",
      title: "CONCEPT",
      description:
        "Developing the initial design direction, spatial relationships, and architectural language.",
      image: null,
      displayOrder: 1,
    },
    {
      id: "proc-3",
      number: "03",
      title: "DEVELOPMENT",
      description:
        "Refining layouts, materials, proportions, and technical design details.",
      image: null,
      displayOrder: 2,
    },
    {
      id: "proc-4",
      number: "04",
      title: "RESOLUTION",
      description:
        "Coordinating design documentation and preparing the project for implementation.",
      image: null,
      displayOrder: 3,
    },
  ];
}

export function createDefaultPdfSettings(
  theme: MoodBoardThemeMode = "editorial"
): MoodBoardPdfSettings {
  return {
    theme,
    accentColor: "#1C1C1C",
    typographyPreset: "architectural",
    includeCover: true,
    includeAboutStudio: true,
    includeMaterials: true,
    includeServices: true,
    includeDesignProcess: true,
    includeContact: true,
    showPageNumbers: true,
    showHeader: true,
    showFooter: false,
    footerText: "",
    pageSize: "A4",
  };
}

export function buildDefaultPresentationData(
  defaults?: Partial<MoodBoardDefaults> | null,
  existing?: Partial<MoodBoard> | null
): MoodBoardPresentationData {
  const cur = existing?.presentation;
  const companyName =
    cur?.general?.companyName ||
    defaults?.companyName ||
    "";
  const companyLogo =
    cur?.general?.companyLogo ??
    defaults?.companyLogo ??
    null;

  const general: MoodBoardGeneralInfo = {
    companyName,
    companyLogo,
    subtitle:
      cur?.general?.subtitle ??
      existing?.subtitle ??
      "DESIGNING SPACES WITH PURPOSE.",
    coverSubtitle:
      cur?.general?.coverSubtitle ??
      existing?.description ??
      "",
    projectLocation:
      cur?.general?.projectLocation ??
      existing?.projectLocation ??
      "",
    projectType:
      cur?.general?.projectType ??
      existing?.projectType ??
      existing?.clientSubtitle ??
      "",
    creationDate:
      cur?.general?.creationDate ??
      existing?.creationDate ??
      (existing?.createdAt ? existing.createdAt.slice(0, 10) : new Date().toISOString().slice(0, 10)),
    referenceNumber:
      cur?.general?.referenceNumber ??
      existing?.referenceNumber ??
      existing?.boqReference ??
      "",
    preparedBy:
      cur?.general?.preparedBy ??
      existing?.preparedBy ??
      defaults?.preparedBy ??
      existing?.createdBy ??
      "",
    versionNumber:
      cur?.general?.versionNumber ??
      existing?.versionNumber ??
      "v1.0",
    additionalNotes:
      cur?.general?.additionalNotes ??
      existing?.additionalNotes ??
      "",
    coverImagePosition: cur?.general?.coverImagePosition ?? { x: 50, y: 50, zoom: 1 },
  };

  const aboutStudio: MoodBoardAboutStudio = {
    heading: cur?.aboutStudio?.heading ?? "ABOUT THE STUDIO",
    paragraph1: cur?.aboutStudio?.paragraph1 ?? "",
    paragraph2: cur?.aboutStudio?.paragraph2 ?? "",
    approachHeading: cur?.aboutStudio?.approachHeading ?? "OUR APPROACH",
    approachDescription: cur?.aboutStudio?.approachDescription ?? "",
    focusHeading: cur?.aboutStudio?.focusHeading ?? "DESIGN FOCUS",
    focusItems:
      Array.isArray(cur?.aboutStudio?.focusItems) && cur.aboutStudio.focusItems.length > 0
        ? cur.aboutStudio.focusItems
        : createDefaultDesignFocusItems(),
    featuredImage: cur?.aboutStudio?.featuredImage ?? null,
  };

  const materials: MoodBoardMaterialsSection = {
    title: cur?.materials?.title ?? "Materials",
    showDetails: cur?.materials?.showDetails ?? false,
    items: Array.isArray(cur?.materials?.items) ? cur.materials.items : [],
  };

  const services: MoodBoardServicesSection = {
    heading: cur?.services?.heading ?? "OUR SERVICES",
    subtitle: cur?.services?.subtitle ?? "WHAT WE OFFER:",
    description:
      cur?.services?.description ??
      "EACH SERVICE IS SHAPED AROUND THE PROJECT'S CONTEXT, FUNCTION, AND VISION.",
    featuredImage: cur?.services?.featuredImage ?? null,
    items:
      Array.isArray(cur?.services?.items) && cur.services.items.length > 0
        ? cur.services.items
        : createDefaultServicesItems(),
  };

  const designProcess: MoodBoardProcessSection = {
    heading: cur?.designProcess?.heading ?? "DESIGN PROCESS",
    steps:
      Array.isArray(cur?.designProcess?.steps) && cur.designProcess.steps.length > 0
        ? cur.designProcess.steps
        : createDefaultProcessSteps(),
    galleryImages: Array.isArray(cur?.designProcess?.galleryImages)
      ? cur.designProcess.galleryImages
      : [],
  };

  const contact: MoodBoardContactSection = {
    heading: cur?.contact?.heading ?? "LET'S CREATE SPACES THAT MATTER.",
    description:
      cur?.contact?.description ??
      "Every project begins with a conversation. We welcome opportunities to collaborate, explore new ideas, and create thoughtful architectural experiences.",
    phone: cur?.contact?.phone ?? defaults?.phone ?? "",
    website: cur?.contact?.website ?? defaults?.website ?? "",
    email: cur?.contact?.email ?? defaults?.email ?? "",
    address: cur?.contact?.address ?? defaults?.address ?? "",
    companyName: cur?.contact?.companyName ?? companyName,
    tagline:
      cur?.contact?.tagline ??
      defaults?.tagline ??
      "Thoughtful design. Meaningful spaces.",
    images: Array.isArray(cur?.contact?.images) ? cur.contact.images : [],
    overrideCompanyProfile: cur?.contact?.overrideCompanyProfile ?? false,
  };

  const basePdfSettings = createDefaultPdfSettings(existing?.theme || "editorial");
  const pdfSettings: MoodBoardPdfSettings = {
    ...basePdfSettings,
    ...(cur?.pdfSettings || {}),
    theme: cur?.pdfSettings?.theme ?? existing?.theme ?? basePdfSettings.theme,
    pageSize: "A4",
  };

  return {
    general,
    aboutStudio,
    materials,
    services,
    designProcess,
    contact,
    pdfSettings,
  };
}

export function normalizeMoodBoard(
  board: MoodBoard,
  defaults?: Partial<MoodBoardDefaults> | null
): MoodBoard {
  const presentation = buildDefaultPresentationData(defaults, board);
  const categories: MoodBoardCategory[] = (board.categories || []).map((cat, idx) => ({
    ...cat,
    layoutType: cat.layoutType || (idx === 2 ? "layout-b" : mapTemplateToRoomLayout(board.selectedTemplate, idx)),
    includeInPdf: cat.includeInPdf !== false,
    images: (cat.images || []).map((img, imgIdx) => ({
      ...img,
      position: img.position ?? imgIdx,
      cropSettings: img.cropSettings || { x: 50, y: 50, zoom: 1 },
    })),
  }));

  // Preserve root images if board has no categories with images yet
  const hasCategoryImages = categories.some((c) => (c.images?.length || 0) > 0);
  if (!hasCategoryImages && board.images && board.images.length > 0 && categories.length === 0) {
    categories.push({
      id: generateId("room"),
      name: board.name || "Design Concept",
      description: board.description || "",
      expanded: true,
      layoutType: "layout-a",
      includeInPdf: true,
      images: board.images.map((img, idx) => ({
        ...img,
        position: img.position ?? idx,
        cropSettings: img.cropSettings || { x: 50, y: 50, zoom: 1 },
      })),
      position: 0,
    });
  }

  return {
    ...board,
    categories,
    subtitle: board.subtitle ?? presentation.general.subtitle,
    projectLocation: board.projectLocation ?? presentation.general.projectLocation,
    projectType: board.projectType ?? presentation.general.projectType,
    creationDate: board.creationDate ?? presentation.general.creationDate,
    referenceNumber: board.referenceNumber ?? presentation.general.referenceNumber,
    preparedBy: board.preparedBy ?? presentation.general.preparedBy,
    versionNumber: board.versionNumber ?? presentation.general.versionNumber,
    additionalNotes: board.additionalNotes ?? presentation.general.additionalNotes,
    theme: presentation.pdfSettings.theme,
    presentation,
  };
}

function mapTemplateToRoomLayout(
  selectedTemplate?: string,
  index = 0
): MoodBoardRoomLayout {
  if (selectedTemplate === "split") return "layout-b";
  if (selectedTemplate === "grid-4x4") return index % 3 === 2 ? "layout-b" : "layout-a";
  return index % 3 === 2 ? "layout-b" : "layout-a";
}

export type PresentationPageKind =
  | "cover"
  | "about-studio"
  | "room"
  | "materials"
  | "services"
  | "design-process"
  | "contact";

export interface PresentationPage {
  id: string;
  kind: PresentationPageKind;
  label: string;
  pageNumber: number;
  totalPages: number;
  dark: boolean;
  // Payload for each page type
  room?: MoodBoardCategory;
  roomImages?: MoodBoardImage[];
  roomLayout?: MoodBoardRoomLayout;
  roomStartIndex?: number;
  roomPagePart?: number;
  roomTotalParts?: number;
  materials?: MoodBoardMaterial[];
  materialStartIndex?: number;
  services?: MoodBoardServiceItem[];
  serviceStartIndex?: number;
  processSteps?: MoodBoardProcessStep[];
  processStartIndex?: number;
  processGallery?: MoodBoardImage[];
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  if (size <= 0) return [arr];
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

export function collectAllBoardImages(board: MoodBoard): MoodBoardImage[] {
  const seen = new Set<string>();
  const list: MoodBoardImage[] = [];
  const pushUnique = (img?: MoodBoardImage | null) => {
    if (!img || !img.previewUrl) return;
    const key = img.id || img.previewUrl;
    if (seen.has(key)) return;
    seen.add(key);
    list.push(img);
  };

  (board.images || []).forEach(pushUnique);
  (board.categories || []).forEach((c) => (c.images || []).forEach(pushUnique));
  const p = board.presentation;
  if (p) {
    pushUnique(p.aboutStudio?.featuredImage);
    (p.materials?.items || []).forEach((m) => pushUnique(m.image));
    pushUnique(p.services?.featuredImage);
    (p.designProcess?.steps || []).forEach((s) => pushUnique(s.image));
    (p.designProcess?.galleryImages || []).forEach(pushUnique);
    (p.contact?.images || []).forEach(pushUnique);
  }
  return list;
}

export function buildPresentationPages(
  rawBoard: MoodBoard,
  options: { mode?: "preview" | "pdf" } = {}
): PresentationPage[] {
  const mode = options.mode || "preview";
  const board = normalizeMoodBoard(rawBoard);
  const p = board.presentation!;
  const settings = p.pdfSettings;
  const theme = settings.theme || "editorial";

  const pages: Array<Omit<PresentationPage, "pageNumber" | "totalPages">> = [];

  const isDarkFor = (defaultDark: boolean): boolean => {
    if (theme === "dark") return true;
    if (theme === "light") return false;
    return defaultDark;
  };

  // 1. Cover Page
  if (settings.includeCover !== false) {
    pages.push({
      id: "page-cover",
      kind: "cover",
      label: "Cover",
      dark: true,
    });
  }

  // 2. About the Studio
  const hasStudioContent = Boolean(
    p.aboutStudio.paragraph1?.trim() ||
      p.aboutStudio.paragraph2?.trim() ||
      p.aboutStudio.approachDescription?.trim() ||
      (p.aboutStudio.focusItems?.length || 0) > 0 ||
      p.aboutStudio.featuredImage
  );
  if (settings.includeAboutStudio !== false && (mode === "preview" || hasStudioContent)) {
    pages.push({
      id: "page-about-studio",
      kind: "about-studio",
      label: p.aboutStudio.heading || "About Studio",
      dark: isDarkFor(false),
    });
  }

  // 3. Room / Space Moodboard Sections
  const rooms = (board.categories || []).filter((c) => c.includeInPdf !== false);
  const hasAnyRoomImages = rooms.some((r) => (r.images?.length || 0) > 0);

  // If board has root images but no room images, fall back cleanly
  const effectiveRooms: MoodBoardCategory[] =
    hasAnyRoomImages || rooms.length > 0
      ? rooms
      : board.images?.length
      ? [
          {
            id: "room-fallback",
            name: board.name || "Concept Palette",
            description: board.description,
            images: board.images,
            layoutType: "layout-a",
            includeInPdf: true,
          },
        ]
      : [];

  effectiveRooms.forEach((room, roomIdx) => {
    const imgs = (room.images || []).slice().sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
    const hasNotes = Boolean(room.description?.trim() || room.designNotes?.trim());

    if (mode === "pdf" && imgs.length === 0 && !hasNotes) {
      return;
    }

    const layout: MoodBoardRoomLayout =
      room.layoutType || (roomIdx % 3 === 2 ? "layout-b" : "layout-a");

    const perPage =
      layout === "layout-b"
        ? 2
        : layout === "layout-a"
        ? 4
        : layout === "split"
        ? 6
        : 8;

    if (imgs.length === 0) {
      pages.push({
        id: `page-room-${room.id}-0`,
        kind: "room",
        label: room.name || `Room ${roomIdx + 1}`,
        dark: isDarkFor(false),
        room,
        roomImages: [],
        roomLayout: layout,
        roomStartIndex: 0,
        roomPagePart: 1,
        roomTotalParts: 1,
      });
    } else {
      const chunks = chunkArray(imgs, perPage);
      chunks.forEach((chunk, chunkIdx) => {
        pages.push({
          id: `page-room-${room.id}-${chunkIdx}`,
          kind: "room",
          label:
            chunks.length > 1
              ? `${room.name || `Room ${roomIdx + 1}`} (${chunkIdx + 1}/${chunks.length})`
              : room.name || `Room ${roomIdx + 1}`,
          dark: isDarkFor(false),
          room,
          roomImages: chunk,
          roomLayout: layout,
          roomStartIndex: chunkIdx * perPage,
          roomPagePart: chunkIdx + 1,
          roomTotalParts: chunks.length,
        });
      });
    }
  });

  // 4. Materials Section (4 columns x 3 rows = 12 per page)
  const materialsList = (p.materials.items || []).slice().sort((a, b) => a.displayOrder - b.displayOrder);
  if (settings.includeMaterials !== false && (mode === "preview" || materialsList.length > 0)) {
    if (materialsList.length === 0) {
      pages.push({
        id: "page-materials-0",
        kind: "materials",
        label: p.materials.title || "Materials",
        dark: isDarkFor(true),
        materials: [],
        materialStartIndex: 0,
      });
    } else {
      const matChunks = chunkArray(materialsList, 12);
      matChunks.forEach((chunk, chunkIdx) => {
        pages.push({
          id: `page-materials-${chunkIdx}`,
          kind: "materials",
          label:
            matChunks.length > 1
              ? `${p.materials.title || "Materials"} (${chunkIdx + 1}/${matChunks.length})`
              : p.materials.title || "Materials",
          dark: isDarkFor(true),
          materials: chunk,
          materialStartIndex: chunkIdx * 12,
        });
      });
    }
  }

  // 5. Services Section
  const serviceItems = (p.services.items || []).slice().sort((a, b) => a.displayOrder - b.displayOrder);
  const hasServicesContent = Boolean(serviceItems.length > 0 || p.services.description?.trim());
  if (settings.includeServices !== false && (mode === "preview" || hasServicesContent)) {
    const srvChunks = serviceItems.length > 0 ? chunkArray(serviceItems, 10) : [[]];
    srvChunks.forEach((chunk, chunkIdx) => {
      pages.push({
        id: `page-services-${chunkIdx}`,
        kind: "services",
        label:
          srvChunks.length > 1
            ? `${p.services.heading || "Services"} (${chunkIdx + 1}/${srvChunks.length})`
            : p.services.heading || "Services",
        dark: isDarkFor(false),
        services: chunk,
        serviceStartIndex: chunkIdx * 10,
      });
    });
  }

  // 6. Design Process Section (4 columns per page)
  const processSteps = (p.designProcess.steps || []).slice().sort((a, b) => a.displayOrder - b.displayOrder);
  if (settings.includeDesignProcess !== false && (mode === "preview" || processSteps.length > 0)) {
    const stepChunks = processSteps.length > 0 ? chunkArray(processSteps, 4) : [[]];
    const galleryImages = p.designProcess.galleryImages || [];
    stepChunks.forEach((chunk, chunkIdx) => {
      pages.push({
        id: `page-process-${chunkIdx}`,
        kind: "design-process",
        label:
          stepChunks.length > 1
            ? `${p.designProcess.heading || "Design Process"} (${chunkIdx + 1}/${stepChunks.length})`
            : p.designProcess.heading || "Design Process",
        dark: isDarkFor(true),
        processSteps: chunk,
        processStartIndex: chunkIdx * 4,
        processGallery:
          chunkIdx === 0
            ? galleryImages.length > 0
              ? galleryImages
              : (chunk.map((s) => s.image).filter(Boolean) as MoodBoardImage[])
            : (chunk.map((s) => s.image).filter(Boolean) as MoodBoardImage[]),
      });
    });
  }

  // 7. Contact / Closing Page
  const hasContactContent = Boolean(
    p.contact.heading?.trim() ||
      p.contact.phone?.trim() ||
      p.contact.email?.trim() ||
      p.contact.website?.trim() ||
      p.contact.address?.trim() ||
      p.contact.companyName?.trim()
  );
  if (settings.includeContact !== false && (mode === "preview" || hasContactContent)) {
    pages.push({
      id: "page-contact",
      kind: "contact",
      label: "Contact",
      dark: isDarkFor(false),
    });
  }

  // Guarantee at least 1 page
  if (pages.length === 0) {
    pages.push({
      id: "page-cover",
      kind: "cover",
      label: "Cover",
      dark: true,
    });
  }

  const totalPages = pages.length;
  return pages.map((page, idx) => ({
    ...page,
    pageNumber: idx + 1,
    totalPages,
  }));
}
