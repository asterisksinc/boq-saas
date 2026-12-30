"use client";

import { useEffect } from "react";

// The one motion script of the public website, mounted once per page by HomeNav. It only toggles classes and sets CSS
// variables; durations, easing and the hidden states live in app/motion.css, app/home.css (.rv-reveal) and app/illustrations.css.
//   1. Sections and cards fade up as they scroll into view.
//   2. [data-scene] illustrations play their entrance once, when a third of the scene is visible.
//   3. [data-parallax] elements get --p (-1 to 1) from their scroll position, only while on screen.
//   4. Scenes and [data-depth] elements get --mx / --my (-1 to 1) from the pointer, on devices with a mouse.
// Without JavaScript, with reduced motion, or for content already on screen at load, everything shows its final state.

const REVEAL = [
  ".rv-home section > .rv-container > *:not(ul):not(ol)",
  ".rv-home section.rv-container > *:not(ul):not(ol)",
  ".rv-home section > .rv-section-head",
  ".rv-home section :is(ul, ol) > li",
].join(", ");
const SKIP = "footer, .rv-nav, .mp-hero, .po-hero, .lp-hero, .rv-hero, .fx-hero, .pw, .il, [data-no-reveal]";

export default function MotionController() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".rv-home");
    if (!root || !("IntersectionObserver" in window)) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    const stop = new AbortController();
    const { signal } = stop;
    const fold = window.innerHeight * 0.92;
    const below = (el: Element) => el.getBoundingClientRect().top > fold;

    // 1. Section reveals. Only the outermost match moves, so a card and its own list items don't fade twice.
    const matches = Array.from(root.querySelectorAll<HTMLElement>(REVEAL)).filter((el) => !el.closest(SKIP));
    const picked = new Set(matches);
    const targets = matches.filter((el) => {
      for (let p = el.parentElement; p && p !== root; p = p.parentElement) if (picked.has(p)) return false;
      return true;
    });
    const scenes = Array.from(root.querySelectorAll<HTMLElement>("[data-scene]"));
    const parallax = Array.from(root.querySelectorAll<HTMLElement>("[data-parallax]"));

    // Read every position first, then write, so the page is laid out once.
    const revealBelow = targets.filter(below);
    const scenesBelow = scenes.filter(below);
    const order = new Map<Element, number>();
    for (const el of revealBelow) {
      const i = order.get(el.parentElement!) ?? 0;
      order.set(el.parentElement!, i + 1);
      el.style.setProperty("--rv-i", String(Math.min(i, 5)));
      el.classList.add("rv-reveal");
    }
    for (const el of scenesBelow) el.classList.add("is-armed");

    const once = (threshold: number, enter: (el: HTMLElement) => void) => {
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            enter(e.target as HTMLElement);
            io.unobserve(e.target);
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold },
      );
      return io;
    };
    const reveals = once(0.08, (el) => el.classList.add("is-in"));
    const plays = once(0.35, (el) => {
      el.classList.remove("is-armed");
      el.classList.add("is-in");
    });
    revealBelow.forEach((el) => reveals.observe(el));
    scenesBelow.forEach((el) => plays.observe(el));

    // 3. Parallax for elements on screen, at most once per frame.
    const visible = new Set<HTMLElement>();
    let frame = 0;
    const paint = () => {
      frame = 0;
      const h = window.innerHeight;
      const next = [...visible].map((el) => {
        const r = (el.parentElement ?? el).getBoundingClientRect();
        return [el, Math.max(-1, Math.min(1, (h / 2 - (r.top + r.height / 2)) / h))] as const;
      });
      for (const [el, p] of next) el.style.setProperty("--p", p.toFixed(3));
    };
    const queue = () => {
      if (visible.size && !frame) frame = requestAnimationFrame(paint);
    };
    const nearby = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target as HTMLElement);
        else visible.delete(e.target as HTMLElement);
      }
      queue();
    });
    if (window.matchMedia("(min-width: 768px)").matches) {
      parallax.forEach((el) => nearby.observe(el));
      window.addEventListener("scroll", queue, { passive: true, signal });
    }

    // 4. Pointer depth.
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let last: HTMLElement | null = null;
      const set = (el: HTMLElement, x: string, y: string) => {
        el.style.setProperty("--mx", x);
        el.style.setProperty("--my", y);
      };
      root.addEventListener(
        "pointermove",
        (e) => {
          const card = (e.target as Element).closest<HTMLElement>("li, article, [data-depth-area]");
          const el = card?.querySelector<HTMLElement>("[data-scene]") ? card : card?.closest<HTMLElement>("[data-depth-area]") ?? null;
          if (last && last !== el) set(last, "0", "0");
          last = el;
          if (!el) return;
          const r = el.getBoundingClientRect();
          set(el, (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(2), (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(2));
        },
        { passive: true, signal },
      );
    }

    const settle = () => {
      stop.abort();
      cancelAnimationFrame(frame);
      [reveals, plays, nearby].forEach((io) => io.disconnect());
    };
    // Someone who turns reduced motion on mid-visit gets the finished page at once.
    reduce.addEventListener(
      "change",
      () => {
        settle();
        revealBelow.forEach((el) => el.classList.add("is-in"));
        scenesBelow.forEach((el) => el.classList.remove("is-armed"));
      },
      { signal },
    );
    return settle;
  }, []);

  return null;
}
