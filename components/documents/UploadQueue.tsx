"use client";

import { Check, X } from "lucide-react";
import "./upload-queue.css";

export interface UploadQueueItem {
    name: string;
    status: "waiting" | "uploading" | "done" | "cancelled";
    percent: number;
}

interface UploadQueueProps {
    items: UploadQueueItem[];
    onCancel: (index: number) => void;
    onCancelAll: () => void;
}

/** Figma #180: every file in the upload, each with its own cancel. */
export default function UploadQueue({ items, onCancel, onCancelAll }: UploadQueueProps) {
    const active = items.filter((i) => i.status !== "cancelled").length;

    return (
        <aside className="workspace-doc-upload-progress" role="status" aria-live="polite">
            <div className="workspace-doc-upload-progress-header">
                <strong>{items.length === 0 ? "Preparing upload…" : `Uploading ${active} ${active === 1 ? "item" : "items"}`}</strong>
                <button type="button" onClick={onCancelAll} aria-label="Cancel upload">
                    Cancel
                </button>
            </div>
            <ul className="workspace-doc-upload-list">
                {items.map((item, index) => (
                    <li key={`${index}-${item.name}`} className={item.status}>
                        <div className="workspace-doc-upload-progress-copy">
                            <span title={item.name}>{item.name}</span>
                            <span>
                                {item.status === "done" ? <Check size={16} aria-label="Uploaded" /> : item.status === "cancelled" ? "Cancelled" : item.status === "waiting" ? "Waiting" : `${item.percent}%`}
                            </span>
                            {(item.status === "waiting" || item.status === "uploading") && (
                                <button type="button" aria-label={`Cancel ${item.name}`} onClick={() => onCancel(index)}>
                                    <X size={14} />
                                </button>
                            )}
                        </div>
                        {item.status === "uploading" && (
                            <div className="workspace-doc-upload-progress-track" role="progressbar" aria-label={item.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={item.percent}>
                                <span style={{ width: `${item.percent}%` }} />
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </aside>
    );
}
