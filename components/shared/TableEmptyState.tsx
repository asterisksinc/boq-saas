"use client";

import type { ReactNode } from "react";
import { Inbox, Plus } from "lucide-react";
import BoqEmptyIllustration from "@/components/boqs/BoqEmptyIllustration";

/**
 * The one empty state for every list and table (Figma "No BOQs found"): illustration, "No … found" title, a line of
 * help text and an optional primary "+ New …" button. Pass `action` for anything other than a simple create button.
 */
export default function TableEmptyState({
    title, text, icon, actionLabel, onAction, action, compact, small,
}: {
    title: string;
    text?: ReactNode;
    /** Replaces the illustration with a subject icon. */
    icon?: ReactNode;
    actionLabel?: string;
    onAction?: () => void;
    action?: ReactNode;
    /** Shorter version for panels inside a page (tabs, drawers). */
    compact?: boolean;
    /** For cards and small panels: an icon, one line (`text`, else `title`) and an optional text link. */
    small?: boolean;
}) {
    if (small) {
        return (
            <div className="tes tes--small" role="status">
                <div className="tes-icon" aria-hidden="true">{icon ?? <Inbox size={20} />}</div>
                <p className="tes-sub">{text ?? title}</p>
                {actionLabel && onAction ? (
                    <button type="button" className="tes-link" onClick={onAction}>{actionLabel}</button>
                ) : null}
            </div>
        );
    }
    return (
        <div className={`tes${compact ? " tes--compact" : ""}`} role="status">
            {icon ? <div className="tes-icon" aria-hidden="true">{icon}</div> : <BoqEmptyIllustration />}
            <div className="tes-text">
                <h3 className="tes-title">{title}</h3>
                {text ? <p className="tes-sub">{text}</p> : null}
            </div>
            {action ?? (actionLabel && onAction ? (
                <button type="button" className="tes-btn" onClick={onAction}>
                    <Plus size={20} strokeWidth={2.5} aria-hidden="true" />
                    <span>{actionLabel}</span>
                </button>
            ) : null)}
        </div>
    );
}
