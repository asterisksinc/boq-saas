import { randomUUID } from "node:crypto";
import { lookup } from "node:dns/promises";
import { readFile } from "node:fs/promises";
import { BlockList, isIP } from "node:net";
import { resolve } from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "../supabase/admin";
import { settleWithLimit } from "./flow";
import {
  buildDefaultPresentationData,
  normalizeMoodBoard,
} from "./presentation";
import type {
  MoodBoard,
  MoodBoardDefaults,
  MoodBoardImage,
  MoodBoardPresentationData,
  MoodBoardStatus,
  MoodBoardThemeMode,
} from "./types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

export function isMissingMoodBoardColumnError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const msg = String(error.message || "").toLowerCase();
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    error.code === "42P01" ||
    msg.includes("column") ||
    msg.includes("does not exist") ||
    msg.includes("could not find")
  );
}

export const MOOD_BOARD_BASE_SELECT =
  "id,workspace_id,name,project_id,lead_id,description,status,mode,categories,images,cover_image,created_by,created_at,updated_at";

export const MOOD_BOARD_EXTENDED_SELECT = `${MOOD_BOARD_BASE_SELECT},project_name,client_name,client_subtitle,boq_reference,selected_template,subtitle,project_location,project_type,creation_date,reference_number,prepared_by,version_number,additional_notes,theme,presentation_data`;

export async function resolveMoodBoardDefaults(
  supabase: SupabaseClient,
  workspaceId: string,
  userId?: string | null
): Promise<MoodBoardDefaults> {
  const [wsRes, wpRes, settingsRes, userProfRes, projectsRes, leadsRes, membersRes] =
    await Promise.all([
      supabase
        .from("workspaces")
        .select("id,name,currency,country")
        .eq("id", workspaceId)
        .maybeSingle(),
      supabase
        .from("workspace_profiles")
        .select("*")
        .eq("workspace_id", workspaceId)
        .maybeSingle(),
      supabase
        .from("workspace_settings")
        .select("branding,boq_costing")
        .eq("workspace_id", workspaceId)
        .maybeSingle(),
      userId
        ? supabase
            .from("user_profiles")
            .select("display_name")
            .eq("user_id", userId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("projects")
        .select("id,name,project_code,client_name,location,project_type")
        .eq("workspace_id", workspaceId)
        .is("archived_at", null)
        .order("updated_at", { ascending: false })
        .limit(100),
      supabase
        .from("leads")
        .select("id,name")
        .eq("workspace_id", workspaceId)
        .is("archived_at", null)
        .order("updated_at", { ascending: false })
        .limit(100),
      supabase
        .from("workspace_memberships")
        .select("user_id")
        .eq("workspace_id", workspaceId)
        .eq("status", "active")
        .limit(50),
    ]);

  const memberIds = ((membersRes.data ?? []) as Array<{ user_id?: string }>)
    .map((m) => m.user_id)
    .filter((uid): uid is string => Boolean(uid));
  const memberProfilesRes = memberIds.length
    ? await supabase
        .from("user_profiles")
        .select("user_id,display_name")
        .in("user_id", memberIds)
    : { data: [] as Array<{ user_id: string; display_name?: string | null }> };

  const creatorSet = new Set<string>();
  const currentDisplayName = (userProfRes.data as { display_name?: string } | null)?.display_name?.trim();
  if (currentDisplayName) creatorSet.add(currentDisplayName);
  for (const prof of (memberProfilesRes.data ?? []) as Array<{ display_name?: string | null }>) {
    const label = prof.display_name?.trim();
    if (label) creatorSet.add(label);
  }

  const ws = (wsRes.data ?? {}) as Record<string, unknown>;
  const wp = (wpRes.data ?? {}) as Record<string, unknown>;
  const settingsData = (settingsRes.data ?? {}) as Record<string, unknown>;
  const branding = (settingsData.branding ?? {}) as Record<string, unknown>;
  const boqCosting = (settingsData.boq_costing ?? {}) as Record<string, unknown>;
  const businessInfo = (boqCosting.businessInfo ||
    boqCosting.business_info ||
    {}) as Record<string, unknown>;
  const storedProposalDefaults = (boqCosting.proposalDefaults ?? {}) as Record<
    string,
    any
  >;

  const companyName = String(
    businessInfo.tradeName ||
      businessInfo.legalName ||
      branding.companyName ||
      ws.name ||
      ""
  );

  const addrParts = [
    wp.address ? String(wp.address) : "",
    wp.state ? String(wp.state) : "",
    wp.postal_code ? String(wp.postal_code) : "",
  ].filter(Boolean);

  const companyLogo =
    String(
      branding.primaryLogo ||
        branding.logoUrl ||
        branding.lightLogo ||
        wp.logo_url ||
        ""
    ) || null;

  const projectRows = (projectsRes.data ?? []) as Array<Record<string, unknown>>;
  const clientMap = new Map<string, { id: string; name: string; subtitle?: string }>();
  for (const p of projectRows) {
    const cname = p.client_name ? String(p.client_name).trim() : "";
    if (!cname) continue;
    if (!clientMap.has(cname)) {
      clientMap.set(cname, {
        id: cname,
        name: cname,
        subtitle: p.project_type ? String(p.project_type) : undefined,
      });
    }
  }

  return {
    draftScope: userId ? `${workspaceId}:${userId}` : undefined,
    companyName,
    companyLogo,
    phone: String(
      storedProposalDefaults.company?.phone || wp.phone || ""
    ),
    website: String(
      storedProposalDefaults.company?.website || wp.website || ""
    ),
    email: String(
      storedProposalDefaults.company?.email || wp.business_email || ""
    ),
    address: String(
      storedProposalDefaults.company?.address || addrParts.join(", ") || ""
    ),
    tagline: String(
      storedProposalDefaults.tagline ||
        businessInfo.businessType ||
        "Thoughtful design. Meaningful spaces."
    ),
    preparedBy: currentDisplayName || "",
    projects: projectRows.map((p) => ({
      id: String(p.id),
      name: String(p.name || "Untitled Project"),
      projectCode: p.project_code ? String(p.project_code) : null,
      clientName: p.client_name ? String(p.client_name) : null,
      location: p.location ? String(p.location) : null,
      projectType: p.project_type ? String(p.project_type) : null,
    })),
    clients: Array.from(clientMap.values()),
    leads: ((leadsRes.data ?? []) as Array<Record<string, unknown>>).map(
      (l) => ({
        id: String(l.id),
        name: String(l.name || "Lead"),
      })
    ),
    creators: Array.from(creatorSet),
  };
}

function moodSnapshotStoragePath(workspaceId: string, boardId: string): string {
  return `${workspaceId}/mood-boards/${boardId}/presentation.json`;
}

export interface StoredMoodBoardSnapshot {
  projectId?: string;
  projectName?: string;
  clientId?: string;
  clientName?: string;
  clientSubtitle?: string;
  boqReference?: string;
  leadId?: string;
  leadName?: string;
  selectedTemplate?: string;
  subtitle?: string;
  projectLocation?: string;
  projectType?: string;
  creationDate?: string;
  referenceNumber?: string;
  preparedBy?: string;
  versionNumber?: string;
  additionalNotes?: string;
  theme?: MoodBoardThemeMode;
  presentation?: MoodBoardPresentationData;
}

export async function saveMoodBoardSnapshot(
  workspaceId: string,
  boardId: string,
  snapshot: StoredMoodBoardSnapshot
): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    const payload = Buffer.from(JSON.stringify(snapshot), "utf8");
    await admin.storage
      .from("workspace-documents")
      .upload(moodSnapshotStoragePath(workspaceId, boardId), payload, {
        contentType: "application/json",
        upsert: true,
      });
  } catch (err) {
    console.error("Failed to save mood board snapshot:", err);
  }
}

export async function loadMoodBoardSnapshot(
  workspaceId: string,
  boardId: string
): Promise<StoredMoodBoardSnapshot | null> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.storage
      .from("workspace-documents")
      .download(moodSnapshotStoragePath(workspaceId, boardId));
    if (error || !data) return null;
    const text = await data.text();
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object"
      ? (parsed as StoredMoodBoardSnapshot)
      : null;
  } catch {
    return null;
  }
}

/** Boards saved with their own presentation data don't need the older snapshot file. */
export async function loadMoodBoardSnapshots(
  workspaceId: string,
  rows: Array<Record<string, unknown>>
): Promise<Array<StoredMoodBoardSnapshot | null>> {
  return Promise.all(
    rows.map((row) =>
      row.presentation_data ? null : loadMoodBoardSnapshot(workspaceId, String(row.id))
    )
  );
}

/** The file behind a signed or public workspace-documents link, if it is one. */
export function storagePathFromUrl(url: string | null | undefined): string | null {
  const match = url?.match(
    /\/storage\/v1\/object\/(?:sign|public)\/workspace-documents\/([^?]+)/
  );
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

/** Every image file a saved board (row or snapshot) points to in its workspace. */
export function collectMoodBoardFilePaths(value: unknown, workspaceId: string): Set<string> {
  const prefix = `${workspaceId}/mood-boards/`;
  const found = new Set<string>();
  const visit = (node: unknown) => {
    if (typeof node === "string") {
      const path = node.startsWith(prefix) ? node : storagePathFromUrl(node);
      if (path?.startsWith(prefix)) found.add(path);
    } else if (Array.isArray(node)) {
      node.forEach(visit);
    } else if (node && typeof node === "object") {
      Object.values(node).forEach(visit);
    }
  };
  visit(value);
  return found;
}

/** Points a board at copied files. Rewritten links are signed again when the board is read. */
export function remapMoodBoardFilePaths<T>(value: T, moved: Map<string, string>): T {
  const visit = (node: unknown): unknown => {
    if (typeof node === "string") {
      if (moved.has(node)) return moved.get(node);
      const path = storagePathFromUrl(node);
      if (!path || !moved.has(path)) return node;
      const target = moved.get(path)!.split("/").map(encodeURIComponent).join("/");
      return node.replace(/(\/workspace-documents\/)[^?]+/, (_match, lead) => `${lead}${target}`);
    }
    if (Array.isArray(node)) return node.map(visit);
    if (node && typeof node === "object") {
      return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, visit(v)]));
    }
    return node;
  };
  return visit(value) as T;
}

/** Gives a duplicated board its own image files. Cleans up and throws if any copy fails. */
export async function copyMoodBoardFiles(
  paths: Iterable<string>,
  workspaceId: string,
  boardId: string
): Promise<Map<string, string>> {
  const storage = createSupabaseAdminClient().storage.from("workspace-documents");
  const moved = new Map<string, string>();
  const results = await settleWithLimit(Array.from(paths), 5, async (from) => {
    const fileName = from.split("/").pop()!.replace(/^[0-9a-f-]{36}-/i, "");
    const to = `${workspaceId}/mood-boards/${boardId}/${randomUUID()}-${fileName}`;
    const { error } = await storage.copy(from, to);
    if (error) throw error;
    moved.set(from, to);
  });
  const failed = results.find((r) => r.status === "rejected");
  if (failed) {
    if (moved.size) await storage.remove(Array.from(moved.values()));
    throw (failed as PromiseRejectedResult).reason;
  }
  return moved;
}

/**
 * Removes a deleted board's files, keeping any that another board still uses
 * (copies made before duplicates had their own files share them).
 */
export async function deleteMoodBoardFiles(
  supabase: SupabaseClient,
  workspaceId: string,
  boardId: string,
  ownPaths: Set<string>
): Promise<void> {
  try {
    const others = await supabase
      .from("mood_boards")
      .select("*")
      .eq("workspace_id", workspaceId)
      .neq("id", boardId);
    if (others.error) return;
    const rows = (others.data ?? []) as Array<Record<string, unknown>>;
    const snapshots = await loadMoodBoardSnapshots(workspaceId, rows);
    const inUse = collectMoodBoardFilePaths([rows, snapshots], workspaceId);

    const storage = createSupabaseAdminClient().storage.from("workspace-documents");
    const folder = `${workspaceId}/mood-boards/${boardId}`;
    const { data: files } = await storage.list(folder, { limit: 1000 });
    const candidates = new Set([...ownPaths, ...(files ?? []).map((f) => `${folder}/${f.name}`)]);
    const removable = Array.from(candidates).filter((path) => !inUse.has(path));
    if (removable.length) await storage.remove(removable);
  } catch (err) {
    console.error("Mood board files could not be cleaned up:", err);
  }
}

export async function refreshSignedStorageUrls(
  board: MoodBoard,
  workspaceId: string
): Promise<MoodBoard> {
  const paths = new Set<string>();
  const collectPath = (img?: MoodBoardImage | null) => {
    if (
      img?.storagePath &&
      img.storagePath.startsWith(`${workspaceId}/`)
    ) {
      paths.add(img.storagePath);
    }
  };

  const coverPath = storagePathFromUrl(board.coverImage);
  if (coverPath?.startsWith(`${workspaceId}/`)) paths.add(coverPath);

  (board.images || []).forEach(collectPath);
  (board.categories || []).forEach((c) => (c.images || []).forEach(collectPath));
  if (board.presentation) {
    collectPath(board.presentation.aboutStudio?.featuredImage);
    (board.presentation.materials?.items || []).forEach((m) =>
      collectPath(m.image)
    );
    collectPath(board.presentation.services?.featuredImage);
    (board.presentation.designProcess?.steps || []).forEach((s) =>
      collectPath(s.image)
    );
    (board.presentation.designProcess?.galleryImages || []).forEach(
      collectPath
    );
    (board.presentation.contact?.images || []).forEach(collectPath);
  }

  if (paths.size === 0) return board;

  const admin = createSupabaseAdminClient();
  const storage = admin.storage.from("workspace-documents");
  const pathList = Array.from(paths);

  const signedMap = new Map<string, string>();
  try {
    const { data } = await storage.createSignedUrls(
      pathList,
      60 * 60 * 24 * 30
    );
    for (const entry of data ?? []) {
      if (entry.path && entry.signedUrl) {
        signedMap.set(entry.path, entry.signedUrl);
      }
    }
  } catch {
    return board;
  }

  const updateImg = (img?: MoodBoardImage | null): MoodBoardImage | null | undefined => {
    if (!img) return img;
    if (img.storagePath && signedMap.has(img.storagePath)) {
      return { ...img, previewUrl: signedMap.get(img.storagePath)! };
    }
    return img;
  };

  const nextBoard: MoodBoard = {
    ...board,
    images: (board.images || []).map((img) => updateImg(img) as MoodBoardImage),
    categories: (board.categories || []).map((cat) => ({
      ...cat,
      images: (cat.images || []).map((img) => updateImg(img) as MoodBoardImage),
    })),
  };

  if (nextBoard.presentation) {
    const p = nextBoard.presentation;
    nextBoard.presentation = {
      ...p,
      aboutStudio: {
        ...p.aboutStudio,
        featuredImage: updateImg(p.aboutStudio.featuredImage) ?? null,
      },
      materials: {
        ...p.materials,
        items: (p.materials.items || []).map((m) => ({
          ...m,
          image: (updateImg(m.image) as MoodBoardImage) || m.image,
        })),
      },
      services: {
        ...p.services,
        featuredImage: updateImg(p.services.featuredImage) ?? null,
      },
      designProcess: {
        ...p.designProcess,
        steps: (p.designProcess.steps || []).map((s) => ({
          ...s,
          image: updateImg(s.image) ?? null,
        })),
        galleryImages: (p.designProcess.galleryImages || []).map(
          (img) => updateImg(img) as MoodBoardImage
        ),
      },
      contact: {
        ...p.contact,
        images: (p.contact.images || []).map(
          (img) => updateImg(img) as MoodBoardImage
        ),
      },
    };
  }

  // The cover is stored as a link that expires, so it is signed again on every read.
  if (coverPath && signedMap.has(coverPath)) {
    nextBoard.coverImage = signedMap.get(coverPath)!;
  }

  return nextBoard;
}

export async function resolveImageUrlToDataUri(
  url: string | null | undefined,
  storagePath?: string | null,
  workspaceId?: string
): Promise<string | null> {
  const cacheKey = storagePath || url || "";
  if (!cacheKey) return null;

  // 1. Already a data URL
  if (url && url.startsWith("data:image/")) {
    return url;
  }

  // 2. Direct Supabase Storage download when storagePath is present (bypasses URL expiry/auth issues)
  if (storagePath && (!workspaceId || storagePath.startsWith(`${workspaceId}/`))) {
    try {
      const admin = createSupabaseAdminClient();
      const { data, error } = await admin.storage
        .from("workspace-documents")
        .download(storagePath);
      if (!error && data) {
        const arrBuf = await data.arrayBuffer();
        const mime = data.type || inferMimeFromPath(storagePath);
        return `data:${mime};base64,${Buffer.from(arrBuf).toString("base64")}`;
      }
    } catch {
      // fall through to URL fetch
    }
  }

  if (!url) return null;

  // 3. Extract storage path from a workspace-documents signed URL if storagePath wasn't set
  const extractedPath = storagePathFromUrl(url);
  if (extractedPath && (!workspaceId || extractedPath.startsWith(`${workspaceId}/`))) {
    try {
      const admin = createSupabaseAdminClient();
      const { data, error } = await admin.storage
        .from("workspace-documents")
        .download(extractedPath);
      if (!error && data) {
        const arrBuf = await data.arrayBuffer();
        const mime = data.type || inferMimeFromPath(extractedPath);
        return `data:${mime};base64,${Buffer.from(arrBuf).toString("base64")}`;
      }
    } catch {
      // fall through to HTTP fetch
    }
  }

  // 4. Local public/ file path (e.g. /assets/...)
  if (url.startsWith("/") && !url.startsWith("//")) {
    try {
      const cleanRel = url.split("?")[0].replace(/^\/+/, "");
      const absPath = resolve(process.cwd(), "public", cleanRel);
      if (absPath.startsWith(resolve(process.cwd(), "public"))) {
        const buf = await readFile(absPath);
        const mime = inferMimeFromPath(cleanRel);
        return `data:${mime};base64,${buf.toString("base64")}`;
      }
    } catch {
      return null;
    }
  }

  // 5. Image hosted elsewhere, such as a studio logo
  return fetchPublicImageAsDataUri(url);
}

const MAX_REMOTE_IMAGE_BYTES = 15 * 1024 * 1024;

const PRIVATE_ADDRESSES = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) {
  PRIVATE_ADDRESSES.addSubnet(net, prefix, "ipv4");
}
for (const [net, prefix] of [
  ["::", 128], ["::1", 128], ["64:ff9b::", 96], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8],
] as const) {
  PRIVATE_ADDRESSES.addSubnet(net, prefix, "ipv6");
}

/** True when an address belongs to a private or internal network. IPv4-mapped IPv6 included. */
export function isPrivateAddress(address: string): boolean {
  const mapped = address.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)?.[1];
  const ip = mapped || address;
  const family = isIP(ip);
  if (!family) return true;
  if (family === 6 && /^::ffff:/i.test(ip)) return true;
  return PRIVATE_ADDRESSES.check(ip, family === 6 ? "ipv6" : "ipv4");
}

/** The link comes from the request, so only images on public https hosts are fetched. */
async function fetchPublicImageAsDataUri(url: string): Promise<string | null> {
  try {
    const target = new URL(url);
    if (target.protocol !== "https:") return null;
    const host = target.hostname.replace(/^\[|\]$/g, "");
    const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
    if (!addresses.length || addresses.some((a) => isPrivateAddress(a.address))) return null;

    const res = await fetch(target, {
      headers: { Accept: "image/*" },
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    const contentType = res.headers.get("content-type")?.split(";")[0] || "";
    const tooLarge = Number(res.headers.get("content-length") || 0) > MAX_REMOTE_IMAGE_BYTES;
    if (!res.ok || !contentType.startsWith("image/") || tooLarge) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_REMOTE_IMAGE_BYTES) return null;
    return `data:${contentType};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

function inferMimeFromPath(path: string): string {
  const lower = path.toLowerCase().split("?")[0];
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
}

export async function inlineMoodBoardImagesForPdf(
  board: MoodBoard,
  workspaceId?: string
): Promise<MoodBoard> {
  const normalized = normalizeMoodBoard(board);
  const resolvedCache = new Map<string, string>();

  const resolveImg = async (
    img?: MoodBoardImage | null
  ): Promise<MoodBoardImage | null | undefined> => {
    if (!img) return img;
    const key = `${img.storagePath || ""}::${img.previewUrl || ""}`;
    if (resolvedCache.has(key)) {
      return { ...img, previewUrl: resolvedCache.get(key)! };
    }
    const dataUri = await resolveImageUrlToDataUri(
      img.previewUrl,
      img.storagePath,
      workspaceId
    );
    if (dataUri) {
      resolvedCache.set(key, dataUri);
      return { ...img, previewUrl: dataUri };
    }
    return img;
  };

  const resolveUrl = async (url?: string | null): Promise<string | null | undefined> => {
    if (!url) return url;
    if (resolvedCache.has(url)) return resolvedCache.get(url)!;
    const dataUri = await resolveImageUrlToDataUri(url, null, workspaceId);
    if (dataUri) {
      resolvedCache.set(url, dataUri);
      return dataUri;
    }
    return url;
  };

  const [
    coverUrl,
    logoUrl,
    rootImages,
    categories,
    studioImg,
    materials,
    servicesImg,
    processSteps,
    processGallery,
    contactImages,
  ] = await Promise.all([
    resolveUrl(normalized.coverImage),
    resolveUrl(normalized.presentation?.general.companyLogo),
    Promise.all((normalized.images || []).map((img) => resolveImg(img) as Promise<MoodBoardImage>)),
    Promise.all(
      (normalized.categories || []).map(async (cat) => ({
        ...cat,
        images: await Promise.all(
          (cat.images || []).map((img) => resolveImg(img) as Promise<MoodBoardImage>)
        ),
      }))
    ),
    resolveImg(normalized.presentation?.aboutStudio.featuredImage),
    Promise.all(
      (normalized.presentation?.materials.items || []).map(async (m) => ({
        ...m,
        image: (await resolveImg(m.image)) as MoodBoardImage,
      }))
    ),
    resolveImg(normalized.presentation?.services.featuredImage),
    Promise.all(
      (normalized.presentation?.designProcess.steps || []).map(async (s) => ({
        ...s,
        image: (await resolveImg(s.image)) ?? null,
      }))
    ),
    Promise.all(
      (normalized.presentation?.designProcess.galleryImages || []).map(
        (img) => resolveImg(img) as Promise<MoodBoardImage>
      )
    ),
    Promise.all(
      (normalized.presentation?.contact.images || []).map(
        (img) => resolveImg(img) as Promise<MoodBoardImage>
      )
    ),
  ]);

  const p = normalized.presentation!;
  return {
    ...normalized,
    coverImage: coverUrl || undefined,
    images: rootImages,
    categories,
    presentation: {
      ...p,
      general: {
        ...p.general,
        companyLogo: logoUrl ?? null,
      },
      aboutStudio: {
        ...p.aboutStudio,
        featuredImage: studioImg ?? null,
      },
      materials: {
        ...p.materials,
        items: materials,
      },
      services: {
        ...p.services,
        featuredImage: servicesImg ?? null,
      },
      designProcess: {
        ...p.designProcess,
        steps: processSteps,
        galleryImages: processGallery,
      },
      contact: {
        ...p.contact,
        images: contactImages,
      },
    },
  };
}

export function buildMoodBoardDtoFromRow(
  row: Record<string, any>,
  options: {
    project?: Record<string, any> | null;
    lead?: Record<string, any> | null;
    creator?: Record<string, any> | null;
    snapshot?: StoredMoodBoardSnapshot | null;
    defaults?: MoodBoardDefaults | null;
  } = {}
): MoodBoard {
  const { project, lead, creator, snapshot, defaults } = options;

  const rawPresentation =
    (row.presentation_data as MoodBoardPresentationData | null | undefined) ||
    snapshot?.presentation ||
    undefined;

  const projectName =
    row.project_name ||
    snapshot?.projectName ||
    project?.name ||
    "Untitled Project";

  const clientName =
    row.client_name ||
    snapshot?.clientName ||
    project?.client_name ||
    "General Client";

  const clientSubtitle =
    row.client_subtitle ||
    snapshot?.clientSubtitle ||
    project?.project_type ||
    "";

  const boqReference =
    row.boq_reference ||
    snapshot?.boqReference ||
    project?.project_code ||
    undefined;

  const baseBoard: MoodBoard = {
    id: String(row.id),
    name: String(row.name || "Untitled Moodboard"),
    description: row.description ? String(row.description) : undefined,
    projectId: row.project_id
      ? String(row.project_id)
      : snapshot?.projectId || "",
    projectName: String(projectName),
    clientId: snapshot?.clientId || "",
    clientName: String(clientName),
    clientSubtitle: clientSubtitle ? String(clientSubtitle) : undefined,
    boqReference: boqReference ? String(boqReference) : undefined,
    leadId: row.lead_id
      ? String(row.lead_id)
      : snapshot?.leadId || undefined,
    leadName:
      lead?.name ||
      snapshot?.leadName ||
      undefined,
    mode: row.mode === "template" ? "template" : "blank",
    selectedTemplate:
      row.selected_template ||
      snapshot?.selectedTemplate ||
      "grid-4x4",
    categories: Array.isArray(row.categories) ? row.categories : [],
    images: Array.isArray(row.images) ? row.images : [],
    status: (row.status || "DRAFT") as MoodBoardStatus,
    createdBy:
      row.prepared_by ||
      snapshot?.preparedBy ||
      creator?.display_name ||
      defaults?.preparedBy ||
      "Team member",
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
    coverImage: row.cover_image ? String(row.cover_image) : undefined,
    subtitle: row.subtitle ?? snapshot?.subtitle,
    projectLocation:
      row.project_location ??
      snapshot?.projectLocation ??
      project?.location ??
      undefined,
    projectType:
      row.project_type ??
      snapshot?.projectType ??
      project?.project_type ??
      undefined,
    creationDate: row.creation_date ?? snapshot?.creationDate ?? undefined,
    referenceNumber:
      row.reference_number ??
      snapshot?.referenceNumber ??
      boqReference ??
      undefined,
    preparedBy:
      row.prepared_by ??
      snapshot?.preparedBy ??
      creator?.display_name ??
      defaults?.preparedBy ??
      undefined,
    versionNumber:
      row.version_number ?? snapshot?.versionNumber ?? undefined,
    additionalNotes:
      row.additional_notes ?? snapshot?.additionalNotes ?? undefined,
    theme: (row.theme || snapshot?.theme || "editorial") as MoodBoardThemeMode,
    presentation: rawPresentation,
  };

  baseBoard.presentation = buildDefaultPresentationData(defaults, baseBoard);
  return normalizeMoodBoard(baseBoard, defaults);
}
