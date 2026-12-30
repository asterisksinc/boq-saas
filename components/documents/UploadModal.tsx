"use client";

import React, { useEffect, useRef, useState } from "react";
import { Trash2, Upload, X } from "lucide-react";
import { FolderItem, formatSize } from "./types";
import { getApiErrorMessage } from "@/lib/api/client";
import { toast } from "@/components/ui/Toast";
import UploadQueue, { type UploadQueueItem } from "./UploadQueue";

interface UploadModalProps {
    folders: FolderItem[];
    selectedFolder: FolderItem | null;
    onClose: () => void;
    onUploaded: (count: number) => void;
}

/** Sends one file with XMLHttpRequest, which reports progress and can be stopped. */
function sendFile(
    file: File,
    folderId: string,
    xhrRef: React.MutableRefObject<XMLHttpRequest | null>,
    onProgress: (percent: number) => void,
) {
    return new Promise<void>((resolve, reject) => {
        const form = new FormData();
        form.append("folderId", folderId);
        form.append("file", file);
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;
        xhr.open("POST", "/api/v1/documents/upload");
        xhr.withCredentials = true;
        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable && event.total > 0) {
                onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
            }
        };
        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) return resolve();
            let message = "";
            try {
                message = JSON.parse(xhr.responseText)?.error?.message || "";
            } catch {}
            reject(new Error(message || `Failed to upload ${file.name}.`));
        };
        xhr.onerror = () => reject(new Error(`Failed to upload ${file.name}.`));
        xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
        xhr.send(form);
    });
}

export default function UploadModal({
    folders,
    selectedFolder,
    onClose,
    onUploaded,
}: UploadModalProps) {
    const [folderId, setFolderId] = useState(
        selectedFolder?.id || folders[0]?.id || "",
    );
    const [files, setFiles] = useState<File[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const [loading, setLoading] = useState(false);
    const [queue, setQueue] = useState<UploadQueueItem[]>([]);
    const xhrRef = useRef<XMLHttpRequest | null>(null);
    const cancelledRef = useRef<Set<number>>(new Set());
    const savedRef = useRef(0);
    // The page can move to another folder during an upload: always call its latest handler
    const onUploadedRef = useRef(onUploaded);
    useEffect(() => {
        onUploadedRef.current = onUploaded;
    });
    const [error, setError] = useState("");

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const dropped = Array.from(e.dataTransfer.files);
            setFiles((prev) => [...prev, ...dropped]);
        }
    };

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const selected = Array.from(e.target.files);
            setFiles((prev) => [...prev, ...selected]);
        }
    };

    const removeFile = (index: number) => {
        setFiles((prev) => prev.filter((_, i) => i !== index));
    };

    const setItem = (index: number, change: Partial<UploadQueueItem>) =>
        setQueue((prev) => prev.map((item, i) => (i === index ? { ...item, ...change } : item)));

    /** Closing after some files were saved still has to refresh the folder. */
    const close = () => (savedRef.current > 0 ? onUploadedRef.current(savedRef.current) : onClose());

    const cancelFile = (index: number) => {
        cancelledRef.current.add(index);
        // Only the file in flight has a request to stop
        if (queue[index]?.status === "uploading") xhrRef.current?.abort();
        setItem(index, { status: "cancelled" });
    };

    const cancelAll = () => {
        files.forEach((_, index) => cancelledRef.current.add(index));
        xhrRef.current?.abort();
    };

    async function submit(event: React.FormEvent) {
        event.preventDefault();
        if (files.length === 0 || !folderId) {
            setError("Please select a target folder and choose at least one file to upload.");
            return;
        }

        cancelledRef.current = new Set();
        setQueue(files.map((file) => ({ name: file.name, status: "waiting", percent: 0 })));
        setLoading(true);
        setError("");

        for (let i = 0; i < files.length; i++) {
            if (cancelledRef.current.has(i)) continue;
            setItem(i, { status: "uploading" });
            try {
                await sendFile(files[i], folderId, xhrRef, (percent) => setItem(i, { percent }));
                savedRef.current += 1;
                setItem(i, { status: "done", percent: 100 });
            } catch (sendError) {
                if (cancelledRef.current.has(i)) continue;
                // Back to the dialog with only the files that still need sending
                setFiles(files.filter((_, index) => index >= i && !cancelledRef.current.has(index)));
                setError(getApiErrorMessage(sendError));
                setLoading(false);
                return;
            }
        }

        if (savedRef.current === 0) toast.info("Upload cancelled.");
        close();
    }

    if (loading) {
        return <UploadQueue items={queue} onCancel={cancelFile} onCancelAll={cancelAll} />;
    }

    return (
        <div className="doc-modal-backdrop" onClick={close}>
            <form
                className="doc-modal upload-modal"
                onSubmit={submit}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="upload-modal-title"
            >
                <div className="doc-modal-header">
                    <h2 id="upload-modal-title" className="doc-modal-title">Upload Files</h2>
                    <button
                        type="button"
                        className="doc-modal-close"
                        onClick={close}
                        aria-label="Close dialog"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="doc-modal-inner">
                    {error && (
                        <div className="doc-error-banner" style={{ width: "100%", margin: 0 }}>
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="doc-form-group">
                        <label htmlFor="upload-folder-select" className="doc-field-label">
                            Upload to <span className="doc-field-required">*</span>
                        </label>
                        <select
                            id="upload-folder-select"
                            className="doc-field-select"
                            value={folderId}
                            onChange={(event) => setFolderId(event.target.value)}
                        >
                            {folders.map((folder) => (
                                <option key={folder.id} value={folder.id}>
                                    {folder.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="doc-form-group">
                        <div
                            className={`doc-upload-drop ${isDragging ? "dragging" : ""}`}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                        >
                            <input
                                type="file"
                                multiple
                                onChange={handleFileInput}
                                aria-label="Choose files to upload"
                            />
                            <div className="doc-upload-icon-sq">
                                <Upload size={20} color="var(--text-tertiary)" />
                            </div>
                            <div className="doc-upload-text">
                                <strong>Drop files here</strong>
                                <small>or click to browse your computer</small>
                            </div>
                        </div>

                        {files.length > 0 && (
                            <div className="doc-upload-file-list" aria-label="Selected files">
                                {files.map((file, idx) => (
                                    <div key={`${file.name}-${idx}`} className="doc-upload-file-item">
                                        <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                                            <span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                                {file.name}
                                            </span>
                                            <span style={{ fontSize: 11, color: "var(--text-tertiary)" }}>
                                                {formatSize(file.size)}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => removeFile(idx)}
                                            aria-label={`Remove ${file.name}`}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="doc-modal-actions">
                    <button
                        type="button"
                        className="doc-modal-btn-cancel"
                        onClick={close}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="doc-modal-btn-primary"
                        disabled={files.length === 0 || !folderId}
                    >
                        Save & Upload
                    </button>
                </div>
            </form>
        </div>
    );
}
