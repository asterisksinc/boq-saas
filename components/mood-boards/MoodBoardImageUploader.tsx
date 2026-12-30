"use client";

import React, { useState, useRef, useEffect } from "react";
import { UploadCloud, X, AlertCircle, Loader2 } from "lucide-react";
import { MoodBoardImage } from "@/lib/mood-boards/types";
import { settleWithLimit } from "@/lib/mood-boards/flow";
import {
  processUploadedImage,
  validateMoodBoardImageFile,
} from "@/lib/mood-boards/image-utils";

interface PendingUploadItem {
  id: string;
  file: File;
  name: string;
  progress: number;
  status: "queued" | "uploading" | "done" | "error";
  error?: string;
}

interface MoodBoardImageUploaderProps {
  isOpen: boolean;
  moodBoardId?: string;
  onClose: () => void;
  /** Rooms the images can go into. */
  rooms?: Array<{ id: string; name: string }>;
  onAddImages: (newImages: MoodBoardImage[], roomId: string) => void | Promise<void>;
}

export default function MoodBoardImageUploader({
  isOpen,
  moodBoardId,
  rooms = [],
  onClose,
  onAddImages,
}: MoodBoardImageUploaderProps) {
  const [pendingFiles, setPendingFiles] = useState<PendingUploadItem[]>([]);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chosenRoomId, setChosenRoomId] = useState("");
  const roomId = rooms.some((r) => r.id === chosenRoomId) ? chosenRoomId : rooms[0]?.id || "";

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setPendingFiles([]);
      setPreviews({});
      setError(null);
      setIsUploading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isUploading) onClose();
    }
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isUploading, onClose]);

  if (!isOpen) return null;

  const handleFiles = (files: FileList | File[]) => {
    setError(null);
    const added: PendingUploadItem[] = [];

    Array.from(files).forEach((file) => {
      const validationMsg = validateMoodBoardImageFile(file);
      if (validationMsg) {
        setError(validationMsg);
        return;
      }

      const tempId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      added.push({
        id: tempId,
        file,
        name: file.name,
        progress: 0,
        status: "queued",
      });

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setPreviews((prev) => ({ ...prev, [tempId]: reader.result as string }));
        }
      };
      reader.readAsDataURL(file);
    });

    if (added.length > 0) {
      setPendingFiles((prev) => [...prev, ...added]);
    }
  };

  const handleRemovePending = (id: string) => {
    setPendingFiles((prev) => prev.filter((p) => p.id !== id));
  };

  const handleConfirm = async () => {
    if (pendingFiles.length === 0 || isUploading) return;
    setIsUploading(true);
    setError(null);

    const updateItem = (id: string, patch: Partial<PendingUploadItem>) =>
      setPendingFiles((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));

    const results = await settleWithLimit(pendingFiles, 3, async (item, i) => {
      updateItem(item.id, { status: "uploading", progress: 10 });
      return processUploadedImage(item.file, i, {
        moodBoardId,
        sectionRole: "room",
        onProgress: (progress) => updateItem(item.id, { progress }),
      });
    });

    const uploaded = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    const failed = pendingFiles.flatMap((item, i) => {
      const result = results[i];
      if (result.status === "fulfilled") return [];
      const message = result.reason?.message || `Failed to upload "${item.name}".`;
      return [{ ...item, status: "error" as const, progress: 0, error: message }];
    });

    if (uploaded.length > 0) await onAddImages(uploaded, roomId);
    setIsUploading(false);
    // Images that failed stay listed so they can be tried again.
    setPendingFiles(failed);
    if (failed.length > 0) {
      setError(`${failed.length} of ${results.length} images did not upload. ${failed[0].error}`);
    } else {
      onClose();
    }
  };

  return (
    <div
      className="mb-modal-overlay"
      onClick={() => !isUploading && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-images-title"
    >
      <div
        className="mb-modal-card"
        style={{ maxWidth: 640 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-modal-header">
          <div>
            <h2 id="upload-images-title" className="mb-modal-title">
              Add images
            </h2>
            <p className="mb-modal-subtitle">
              They go into the room you choose and appear in the PDF.
            </p>
          </div>
          <button
            type="button"
            className="mb-modal-close"
            onClick={() => !isUploading && onClose()}
            aria-label="Close modal"
            disabled={isUploading}
          >
            <X size={20} />
          </button>
        </div>

        <div className="mb-modal-body">
          {rooms.length > 0 && (
            <div className="mb-editor-field">
              <label htmlFor="mb-upload-room" className="mb-editor-label">
                <span>Add to room</span>
              </label>
              <select
                id="mb-upload-room"
                className="mb-editor-select"
                value={roomId}
                disabled={isUploading}
                onChange={(e) => setChosenRoomId(e.target.value)}
              >
                {rooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div
            className={`mb-dropzone ${isDragging ? "is-dragging" : ""}`}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (!isUploading && e.dataTransfer.files) handleFiles(e.dataTransfer.files);
            }}
          >
            <UploadCloud size={32} className="mb-dropzone-icon" />
            <span className="mb-dropzone-text">
              Drag and drop images here, or click to browse
            </span>
            <span className="mb-dropzone-hint">
              JPG, PNG, WEBP, GIF, or SVG up to 15MB each
            </span>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
              style={{ display: "none" }}
              onChange={(e) => {
                if (e.target.files) handleFiles(e.target.files);
              }}
            />
          </div>

          {error && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "var(--danger-bg)",
                border: "1px solid var(--danger-border)",
                borderRadius: 6,
                padding: "8px 12px",
                color: "var(--danger-fg)",
                fontSize: 13,
              }}
            >
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          {pendingFiles.length > 0 && (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "var(--text-primary)",
                }}
              >
                <span>Selected Images ({pendingFiles.length})</span>
                {!isUploading && (
                  <button
                    type="button"
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "var(--text-tertiary)",
                      fontSize: 12,
                      cursor: "pointer",
                      textDecoration: "underline",
                    }}
                    onClick={() => {
                      setPendingFiles([]);
                      setPreviews({});
                    }}
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))",
                  gap: 10,
                  maxHeight: 220,
                  overflowY: "auto",
                  padding: 4,
                }}
              >
                {pendingFiles.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      position: "relative",
                      borderRadius: 6,
                      overflow: "hidden",
                      border: "1px solid var(--border-default)",
                      background: "var(--surface-2)",
                      aspectRatio: "1/1",
                    }}
                  >
                    {previews[p.id] && (
                      <img
                        src={previews[p.id]}
                        alt={p.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    )}
                    {p.status === "uploading" && (
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          background: "color-mix(in srgb, var(--scrim-ink) 55%, transparent)",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "var(--on-brand)",
                          fontSize: 11,
                          gap: 4,
                        }}
                      >
                        <Loader2 size={16} className="animate-spin" />
                        <span>{p.progress}%</span>
                      </div>
                    )}
                    {!isUploading && (
                      <button
                        type="button"
                        onClick={() => handleRemovePending(p.id)}
                        style={{
                          position: "absolute",
                          top: 4,
                          right: 4,
                          background: "color-mix(in srgb, var(--scrim-ink) 75%, transparent)",
                          color: "var(--on-brand)",
                          border: "none",
                          borderRadius: "50%",
                          width: 20,
                          height: 20,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                        }}
                      >
                        <X size={12} />
                      </button>
                    )}
                    <span
                      style={{
                        position: "absolute",
                        bottom: 0,
                        left: 0,
                        right: 0,
                        background: "color-mix(in srgb, var(--scrim-black) 60%, transparent)",
                        color: "var(--on-brand)",
                        fontSize: 10,
                        padding: "2px 4px",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {p.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mb-modal-footer">
          <button
            type="button"
            className="mb-btn mb-btn-secondary"
            onClick={onClose}
            disabled={isUploading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="mb-btn mb-btn-primary"
            disabled={pendingFiles.length === 0 || isUploading}
            onClick={handleConfirm}
          >
            {isUploading ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Uploading...</span>
              </>
            ) : (
              <span>
                Add {pendingFiles.length} {pendingFiles.length === 1 ? "Image" : "Images"}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
