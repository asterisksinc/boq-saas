"use client";

import { useEffect, useRef, useState } from "react";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts from the previous value to the next one. Renders the final value on the server, without JS and with reduced motion. */
export function useCount(value: number) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const origin = from.current;
    from.current = value;
    if (origin === value || still()) {
      setShown(value);
      return;
    }
    let frame = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / 600);
      setShown(origin + (value - origin) * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

/** Steps from 0 to `steps` while the element is on screen, then stops. Pauses under the pointer or keyboard focus. */
export function useSteps(steps: number, everyMs: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current || still()) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!seen || step >= steps) return;
    const timer = setInterval(() => {
      if (!ref.current?.matches(":hover, :focus-within")) setStep((s) => s + 1);
    }, everyMs);
    return () => clearInterval(timer);
  }, [seen, step, steps, everyMs]);
  return { ref, step };
}
