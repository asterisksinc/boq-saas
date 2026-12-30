"use client";

import { useEffect, type RefObject } from "react";

const EDGE = 90;
const MAX_STEP = 18;

/**
 * Figma #8, #22: while a card is dragged near the left or right edge of a board,
 * the row of stages scrolls that way.
 */
export function useDragEdgeScroll(ref: RefObject<HTMLElement | null>, dragging: boolean) {
    useEffect(() => {
        const board = ref.current;
        if (!dragging || !board) return;
        let step = 0;
        let frame = 0;
        const snap = board.style.scrollSnapType;
        board.style.scrollSnapType = "none";

        const onDragOver = (event: DragEvent) => {
            const { left, right, top, bottom } = board.getBoundingClientRect();
            const { clientX: x, clientY: y } = event;
            step = 0;
            if (y < top || y > bottom) return;
            if (x < left + EDGE) step = -Math.ceil((Math.min(EDGE, left + EDGE - x) / EDGE) * MAX_STEP);
            else if (x > right - EDGE) step = Math.ceil((Math.min(EDGE, x - (right - EDGE)) / EDGE) * MAX_STEP);
        };
        const tick = () => {
            if (step) board.scrollLeft += step;
            frame = requestAnimationFrame(tick);
        };

        // Capture phase: the cards stop dragover from bubbling
        window.addEventListener("dragover", onDragOver, true);
        frame = requestAnimationFrame(tick);
        return () => {
            window.removeEventListener("dragover", onDragOver, true);
            cancelAnimationFrame(frame);
            board.style.scrollSnapType = snap;
        };
    }, [ref, dragging]);
}
