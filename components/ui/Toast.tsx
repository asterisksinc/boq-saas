"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import styles from "./Toast.module.css";

export type ToastTone = "success" | "error" | "info" | "loading";

interface ToastItem {
    id: number;
    tone: ToastTone;
    message: string;
}

/** null: stays up. An error waits to be dismissed, or for the user to leave the page. */
const DURATION: Record<ToastTone, number | null> = { success: 4500, info: 4500, error: null, loading: null };
const EMPTY: ToastItem[] = [];
const listeners = new Set<() => void>();
let items = EMPTY;
let nextId = 0;

function publish(next: ToastItem[]) {
    items = next;
    listeners.forEach((listener) => listener());
}

function dismiss(id: number) {
    publish(items.filter((item) => item.id !== id));
}

/** Pass the id returned by toast.loading() to turn that toast into its result. */
function show(tone: ToastTone, message: string, id?: number) {
    // A repeat of an error that is still up replaces it instead of stacking.
    id ??= (tone === "error" ? items.find((item) => item.tone === tone && item.message === message)?.id : undefined) ?? ++nextId;
    const item = { id, tone, message };
    publish(items.some((existing) => existing.id === id) ? items.map((existing) => (existing.id === id ? item : existing)) : [...items, item]);
    return id;
}

export const toast = {
    success: (message: string, id?: number) => show("success", message, id),
    error: (message: string, id?: number) => show("error", message, id),
    info: (message: string, id?: number) => show("info", message, id),
    loading: (message: string, id?: number) => show("loading", message, id),
    dismiss,
};

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info, loading: Loader2 };

function ToastCard({ id, tone, message }: ToastItem) {
    useEffect(() => {
        const duration = DURATION[tone];
        if (duration === null) return;
        const timer = window.setTimeout(() => dismiss(id), duration);
        return () => window.clearTimeout(timer);
    }, [id, tone, message]);

    const Icon = ICONS[tone];
    return (
        <div className={`${styles.toast} ${styles[tone]}`} role={tone === "error" ? "alert" : "status"}>
            <Icon size={18} className={styles.icon} aria-hidden="true" />
            <span className={styles.message}>{message}</span>
            <button type="button" className={styles.close} onClick={() => dismiss(id)} aria-label="Dismiss notification">
                <X size={16} />
            </button>
        </div>
    );
}

/** Mounted once, in app/layout.tsx. */
export default function Toaster() {
    const current = useSyncExternalStore(subscribe, () => items, () => EMPTY);
    const pathname = usePathname();
    const lastPathname = useRef(pathname);

    useEffect(() => {
        if (lastPathname.current === pathname) return;
        lastPathname.current = pathname;
        publish(items.filter((item) => item.tone !== "error"));
    }, [pathname]);

    return (
        <div className={styles.viewport}>
            {current.map((item) => <ToastCard key={item.id} {...item} />)}
        </div>
    );
}
