"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./ActionMenu.module.css";

/** Takes every box style off the stand-in for the positioned wrapper, so only its classes (for selectors) remain. */
const FRAME = [
    "position:fixed", "display:block", "margin:0", "padding:0", "border:0", "background:none", "box-shadow:none",
    "transform:none", "filter:none", "backdrop-filter:none", "overflow:visible", "opacity:1", "right:auto", "bottom:auto",
    "min-width:0", "min-height:0", "max-width:none", "max-height:none", "z-index:99990",
].map((rule) => `${rule} !important`).join(";") + ";pointer-events:none";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/** True if an absolutely positioned child is laid out against this element. */
function holdsAbsolute(element: HTMLElement) {
    const style = getComputedStyle(element);
    return style.position !== "static" || style.transform !== "none" || style.filter !== "none"
        || style.perspective !== "none" || (style.backdropFilter || "none") !== "none" || /paint|layout|strict|content/.test(style.contain);
}

/**
 * Renders a row or card menu on document.body, so tables and neighbouring cards cannot clip or cover it.
 * Put it around the existing menu panel, inside the same wrapper as before:
 *
 *     {open && <ActionMenu><div className="x-menu">…</div></ActionMenu>}
 *
 * Nothing else has to change:
 * - The wrapper's class names are re-created around the panel, so page-scoped styles still match, and an
 *   absolutely positioned panel still lines up with its wrapper. It flips upwards if it would leave the screen.
 * - React events bubble as before. `mousedown` inside the menu does not reach document or window listeners,
 *   so "close on outside click" checks written with `ref.contains` still work.
 */
export default function ActionMenu({ children }: { children: ReactNode }) {
    const marker = useRef<HTMLSpanElement>(null);
    const [target, setTarget] = useState<{ tip: HTMLElement; frame: HTMLElement; box: HTMLElement; layer: HTMLElement } | null>(null);

    useLayoutEffect(() => {
        const parent = marker.current?.parentElement;
        if (!parent) return;

        let box: HTMLElement = parent;
        while (box.parentElement && box !== document.body && !holdsAbsolute(box)) box = box.parentElement;
        if (box === document.body) box = parent;

        const layer = document.createElement("div");
        layer.className = styles.layer;
        const chain: HTMLElement[] = [];
        for (let node: HTMLElement | null = parent; node && node !== document.body; node = node.parentElement) chain.unshift(node);

        let tip: HTMLElement = layer;
        let frame: HTMLElement = layer;
        for (const node of chain) {
            const tag = /^(A|BUTTON|FORM|LABEL)$/.test(node.tagName) ? "div" : node.tagName.toLowerCase();
            const copy = document.createElement(tag);
            copy.className = node.getAttribute("class") ?? "";
            copy.dataset.menuClone = "";
            if (node === box) {
                copy.style.cssText = FRAME;
                frame = copy;
            } else {
                copy.style.cssText = "display:contents !important";
            }
            tip.appendChild(copy);
            tip = copy;
        }

        // Inline styles on the wrappers are not copied, so carry over the text settings the panel inherited from them.
        const inherited = getComputedStyle(parent);
        for (const property of ["text-align", "white-space", "text-transform"]) tip.style.setProperty(property, inherited.getPropertyValue(property));

        const stop = (event: Event) => event.stopPropagation();
        layer.addEventListener("mousedown", stop);
        // The panel now sits at the end of the page, so keep Tab moving between the trigger and the menu.
        const trigger = parent.querySelector<HTMLElement>("button");
        const items = () => Array.from(tip.querySelectorAll<HTMLElement>(FOCUSABLE));
        const intoMenu = (event: KeyboardEvent) => {
            const first = items()[0];
            if (event.key !== "Tab" || event.shiftKey || !first) return;
            event.preventDefault();
            first.focus();
        };
        const outOfMenu = (event: KeyboardEvent) => {
            const list = items();
            if (event.key !== "Tab" || !trigger) return;
            if (event.shiftKey && event.target === list[0]) {
                event.preventDefault();
                trigger.focus();
            } else if (!event.shiftKey && event.target === list[list.length - 1]) {
                trigger.focus();
            }
        };
        parent.addEventListener("keydown", intoMenu);
        layer.addEventListener("keydown", outOfMenu);

        document.body.appendChild(layer);
        setTarget({ tip, frame, box, layer });
        return () => {
            parent.removeEventListener("keydown", intoMenu);
            layer.remove();
        };
    }, []);

    useLayoutEffect(() => {
        if (!target) return;
        const { tip, frame, box } = target;
        const place = () => {
            const rect = box.getBoundingClientRect();
            const top = rect.top + box.clientTop;
            const left = rect.left + box.clientLeft;
            frame.style.top = `${top}px`;
            frame.style.left = `${left}px`;
            frame.style.width = `${box.clientWidth || rect.width}px`;
            frame.style.height = `${box.clientHeight || rect.height}px`;

            const panel = tip.firstElementChild as HTMLElement | null;
            // A panel that positions itself against the viewport is left where it put itself.
            if (!panel || getComputedStyle(panel).position === "fixed") return;
            const menu = panel.getBoundingClientRect();
            if (!menu.height) return;
            const edge = 8;
            let down = 0;
            if (menu.bottom > window.innerHeight - edge) {
                const above = rect.top - menu.height - 4;
                down = above >= edge ? above - menu.top : Math.max(edge - menu.top, window.innerHeight - edge - menu.bottom);
            }
            const across = menu.right > window.innerWidth - edge ? window.innerWidth - edge - menu.right : menu.left < edge ? edge - menu.left : 0;
            frame.style.top = `${top + down}px`;
            frame.style.left = `${left + across}px`;
        };
        place();
        window.addEventListener("scroll", place, true);
        window.addEventListener("resize", place);
        return () => {
            window.removeEventListener("scroll", place, true);
            window.removeEventListener("resize", place);
        };
    });

    return (
        <>
            <span ref={marker} hidden />
            {target ? createPortal(children, target.tip) : null}
        </>
    );
}
