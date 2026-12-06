"use client";

import { useEffect } from "react";

// Fades marketing sections and cards up as they scroll into view. Mounted once per page by HomeNav.
// Content stays visible without JavaScript, for reduced-motion users, and for anything already on screen at load.
// Styles: app/home.css (.rv-reveal).

const SELECTOR = [
  ".rv-home section > .rv-container > *:not(ul):not(ol)",
  ".rv-home section.rv-container > *:not(ul):not(ol)",
  ".rv-home section > .rv-section-head",
  ".rv-home section :is(ul, ol) > li",
].join(", ");

export default function ScrollReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.querySelector<HTMLElement>(".rv-home");
    if (!root) return;

    const all = Array.from(root.querySelectorAll<HTMLElement>(SELECTOR)).filter(
      (el) => !el.closest("footer, .rv-nav, .mp-hero, .po-hero, .lp-hero, .rv-hero, [data-no-reveal]"),
    );
    const picked = new Set(all);
    // Animate the outermost match only, so a card and its own list items don't fade twice.
    const targets = all.filter((el) => {
      for (let p = el.parentElement; p && p !== root; p = p.parentElement) if (picked.has(p)) return false;
      return true;
    });

    const fold = window.innerHeight;
    const pending = targets.filter((el) => el.getBoundingClientRect().top > fold * 0.92);
    const siblingIndex = new Map<Element, number>();
    for (const el of pending) {
      const parent = el.parentElement!;
      const i = siblingIndex.get(parent) ?? 0;
      siblingIndex.set(parent, i + 1);
      el.style.setProperty("--rv-delay", `${Math.min(i, 5) * 80}ms`);
      el.classList.add("rv-reveal");
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    pending.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return null;
}
