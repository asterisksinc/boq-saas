import { formatFilenameToTitle, generateId, isGenericImageName } from "./helpers";
import type { MoodBoardImage } from "./types";
import { apiRequest } from "@/lib/api/client";

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

const ALLOWED_IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp", "gif", "svg"]);

export const MAX_MOODBOARD_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB

/** The host refuses request bodies over 4.5 MB, so what we send stays under 4 MB. */
export const MAX_UPLOAD_REQUEST_BYTES = 4 * 1024 * 1024;

export function validateMoodBoardImageFile(file: File): string | null {
  const mime = (file.type || "").toLowerCase();
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (!ALLOWED_IMAGE_MIMES.has(mime) && !ALLOWED_IMAGE_EXTS.has(ext)) {
    return `"${file.name}" is not a supported image format (JPG, PNG, WebP, GIF, SVG).`;
  }
  if (file.size < 1) {
    return `"${file.name}" appears to be empty.`;
  }
  if (file.size > MAX_MOODBOARD_IMAGE_BYTES) {
    return `"${file.name}" exceeds the 15 MB upload limit.`;
  }
  return null;
}

const USE_API_UPLOAD =
  typeof window !== "undefined" &&
  process.env.NODE_ENV !== "test" &&
  !process.env.VITEST &&
  process.env.NEXT_PUBLIC_MOOD_BOARDS_BACKEND !== "local";

/**
 * Optimizes huge images while keeping high print resolution (max 2200px)
 * so PDFs remain crisp without multi-megabyte bloat.
 */
export async function optimizeImageFileForUpload(file: File): Promise<File> {
  if (
    typeof window === "undefined" ||
    file.type === "image/svg+xml" ||
    file.name.toLowerCase().endsWith(".svg") ||
    file.type === "image/gif" ||
    file.size < 1.2 * 1024 * 1024
  ) {
    return file;
  }

  return new Promise<File>((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(file);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(file);
      img.onload = () => {
        const maxDim = 2200;
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (width <= maxDim && height <= maxDim && file.size < 2.8 * 1024 * 1024) {
          resolve(file);
          return;
        }
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const targetMime =
          file.type === "image/png"
            ? "image/png"
            : file.type === "image/webp"
            ? "image/webp"
            : "image/jpeg";
        const encode = (mime: string, quality?: number) =>
          new Promise<Blob | null>((done) => canvas.toBlob(done, mime, quality));
        void (async () => {
          let blob = await encode(targetMime, targetMime === "image/png" ? undefined : 0.88);
          let mime = targetMime;
          if (Math.min(blob?.size ?? Infinity, file.size) > MAX_UPLOAD_REQUEST_BYTES) {
            // Large PNG photographs only fit the upload limit as JPG.
            ctx.globalCompositeOperation = "destination-over";
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, width, height);
            blob = await encode("image/jpeg", 0.85);
            mime = "image/jpeg";
          }
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const name =
            mime === file.type ? file.name : `${file.name.replace(/\.[^/.]+$/, "")}.jpg`;
          resolve(new File([blob], name, { type: mime, lastModified: Date.now() }));
        })().catch(() => resolve(file));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export interface UploadMoodBoardImageOptions {
  moodBoardId?: string;
  sectionRole?: string;
  position?: number;
  onProgress?: (percent: number) => void;
}

async function uploadWithRetry(
  file: File,
  options: UploadMoodBoardImageOptions,
  retries = 2
): Promise<{
  id: string;
  url: string;
  storagePath: string;
  fileType: string;
  size: number;
}> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const form = new FormData();
      form.append("file", file);
      if (options.moodBoardId) form.append("moodBoardId", options.moodBoardId);
      if (options.sectionRole) form.append("sectionRole", options.sectionRole);

      const result = await new Promise<{
        id: string;
        url: string;
        storagePath: string;
        fileType: string;
        size: number;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/v1/mood-boards/upload-image");
        xhr.withCredentials = true;

        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable && options.onProgress) {
            options.onProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        };

        xhr.onload = () => {
          let payload: any = {};
          try {
            payload = JSON.parse(xhr.responseText || "{}");
          } catch {
            payload = {};
          }
          if (xhr.status >= 200 && xhr.status < 300 && payload?.data?.url) {
            resolve(payload.data);
          } else {
            const msg = payload?.error?.message || `Upload failed (${xhr.status})`;
            const err = new Error(msg);
            (err as any).status = xhr.status;
            reject(err);
          }
        };

        xhr.onerror = () => reject(new Error("Network error during upload."));
        xhr.send(form);
      });

      return result;
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error("Upload failed.");
      // Don't retry 4xx validation/auth errors
      if (err?.status && err.status >= 400 && err.status < 500) {
        throw lastError;
      }
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  throw lastError || new Error("Image upload failed.");
}

export async function processUploadedImage(
  file: File,
  position = 0,
  options: UploadMoodBoardImageOptions = {}
): Promise<MoodBoardImage> {
  const validationError = validateMoodBoardImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  // A camera name such as IMG_1234 is left blank so it never prints as a title.
  const suggestedTitle = isGenericImageName(file.name) ? "" : formatFilenameToTitle(file.name);
  const optimizedFile = await optimizeImageFileForUpload(file);
  if (USE_API_UPLOAD && optimizedFile.size > MAX_UPLOAD_REQUEST_BYTES) {
    throw new Error(`"${file.name}" is too large to upload. Save it as a JPG or make it smaller, then try again.`);
  }

  if (USE_API_UPLOAD) {
    const uploaded = await uploadWithRetry(optimizedFile, {
      ...options,
      position,
    });
    return {
      id: uploaded.id || generateId("img"),
      name: suggestedTitle,
      title: suggestedTitle,
      originalFileName: file.name,
      previewUrl: uploaded.url,
      storagePath: uploaded.storagePath,
      fileType: uploaded.fileType || optimizedFile.type || "image/jpeg",
      size: uploaded.size || optimizedFile.size,
      position,
      sectionRole: options.sectionRole,
      cropSettings: { x: 50, y: 50, zoom: 1 },
      uploadedAt: new Date().toISOString(),
    };
  }

  // Fallback for offline/unit-test environments: persistent base64 data URL (never temporary blob URL)
  const dataUrl = await readFileAsOptimizedDataUrl(optimizedFile);
  return {
    id: generateId("img"),
    name: suggestedTitle,
    title: suggestedTitle,
    originalFileName: file.name,
    previewUrl: dataUrl,
    fileType: optimizedFile.type || "image/jpeg",
    size: optimizedFile.size,
    position,
    sectionRole: options.sectionRole,
    cropSettings: { x: 50, y: 50, zoom: 1 },
    uploadedAt: new Date().toISOString(),
  };
}

export async function deleteUploadedMoodBoardImage(storagePath?: string): Promise<void> {
  if (!storagePath || !USE_API_UPLOAD) return;
  await apiRequest("/api/v1/mood-boards/delete-image", {
    method: "POST",
    body: JSON.stringify({ storagePath }),
  }).catch(() => null);
}

export function readFileAsOptimizedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || typeof FileReader === "undefined") {
      resolve("");
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.onload = () => {
      const result = reader.result as string;

      if (file.type === "image/svg+xml" || file.name.endsWith(".svg")) {
        resolve(result);
        return;
      }

      if (file.size < 400 * 1024) {
        resolve(result);
        return;
      }

      try {
        const img = new Image();
        img.onerror = () => resolve(result);
        img.onload = () => {
          const maxDim = 1600;
          let width = img.width;
          let height = img.height;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(result);
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const mime = file.type === "image/png" ? "image/png" : "image/jpeg";
          const quality = mime === "image/jpeg" ? 0.85 : undefined;
          const optimized = canvas.toDataURL(mime, quality);
          resolve(optimized);
        };
        img.src = result;
      } catch {
        resolve(result);
      }
    };

    reader.readAsDataURL(file);
  });
}
