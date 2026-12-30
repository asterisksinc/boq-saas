"use client";

import type { ReactNode } from "react";
import { CheckSquare } from "lucide-react";
import styles from "./BulkActionBar.module.css";

export interface BulkAction {
    label: string;
    icon?: ReactNode;
    onClick: () => void;
    danger?: boolean;
}

interface BulkActionBarProps {
    count: number;
    noun: string;
    plural?: string;
    onClear: () => void;
    /** Only actions that work. A table with none shows just the count and Deselect All. */
    actions?: BulkAction[];
}

export default function BulkActionBar({ count, noun, plural = `${noun}s`, onClear, actions = [] }: BulkActionBarProps) {
    if (count === 0) return null;

    return (
        <div className={styles.bar} role="region" aria-label="Bulk actions">
            <div className={styles.count} aria-live="polite">
                <CheckSquare size={16} />
                <span>{count} {count === 1 ? noun : plural} selected</span>
            </div>
            <div className={styles.actions}>
                {actions.map((action) => (
                    <button
                        key={action.label}
                        type="button"
                        className={action.danger ? `${styles.button} ${styles.danger}` : styles.button}
                        onClick={action.onClick}
                    >
                        {action.icon}
                        <span>{action.label}</span>
                    </button>
                ))}
                <button type="button" className={styles.button} onClick={onClear}>
                    <span>Deselect All</span>
                </button>
            </div>
        </div>
    );
}
