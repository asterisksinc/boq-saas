"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  getPresentationBaseCss,
  renderPresentationPageHtml,
} from "@/lib/mood-boards/presentation-html";
import { normalizeMoodBoard, type PresentationPage } from "@/lib/mood-boards/presentation";
import type { MoodBoard } from "@/lib/mood-boards/types";

export interface MoodBoardPresentationSheetProps {
  moodBoard: MoodBoard;
  page: PresentationPage;
  className?: string;
}

const A4_WIDTH_PX = 1122.52;
const A4_HEIGHT_PX = 793.7;

export default function MoodBoardPresentationSheet({
  moodBoard,
  page,
  className = "",
}: MoodBoardPresentationSheetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      if (el.clientWidth > 0) {
        const styles = window.getComputedStyle(el);
        const horizontalSpace = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight)
          + parseFloat(styles.borderLeftWidth) + parseFloat(styles.borderRightWidth);
        const verticalSpace = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom)
          + parseFloat(styles.borderTopWidth) + parseFloat(styles.borderBottomWidth);
        const contentWidth = Math.max(0, el.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight));
        const contentHeight = Math.max(0, el.clientHeight - parseFloat(styles.paddingTop) - parseFloat(styles.paddingBottom));
        const availableWidth = Math.max(0, el.getBoundingClientRect().width - horizontalSpace);
        const availableHeight = Math.max(0, el.getBoundingClientRect().height - verticalSpace);
        setScale(Math.min(
          Math.min(contentWidth, availableWidth) / A4_WIDTH_PX,
          availableHeight / A4_HEIGHT_PX
        ));
      }
    };

    updateScale();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(updateScale);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  const normalized = normalizeMoodBoard(moodBoard);
  const html = renderPresentationPageHtml(normalized, page);
  const css = getPresentationBaseCss();

  return (
    <div
      ref={containerRef}
      className={`mb-pres-viewport-frame ${className}`}
      style={{
        position: "relative",
        width: "100%",
        boxSizing: "border-box",
        aspectRatio: "297 / 210",
        overflow: "hidden",
        background: page.dark ? "var(--x-bg-1c1c1c)" : "var(--x-bg-f4f3ef)",
        borderRadius: 6,
        boxShadow: "0 10px 30px color-mix(in srgb, var(--shadow-ink) 14%, transparent)",
        border: "1px solid color-mix(in srgb, var(--ink-tint) 8%, transparent)",
      }}
    >
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div
        style={{
          width: `${A4_WIDTH_PX}px`,
          height: `${A4_HEIGHT_PX}px`,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          pointerEvents: "none",
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
