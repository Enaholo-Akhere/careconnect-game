"use client";

import { useEffect, useRef } from "react";

/**
 * The final score. The real number is in the markup from the first render, so it
 * shows even if animation never runs (a throttled or backgrounded phone tab,
 * reduced motion). Counting up from 0 is only a visual extra on top.
 */
export function ScoreCount({ value, className, animate = true }: { value: number; className?: string; animate?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = (n: number) => Math.round(n).toLocaleString("en-US");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.textContent = text(value);
    if (!animate || value <= 0 || document.visibilityState !== "visible") return;

    const duration = 900;
    let raf = 0;
    let start = 0;
    const step = (t: number) => {
      if (!start) start = t;
      const p = Math.min((t - start) / duration, 1);
      el.textContent = text(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    // Whatever happens to the animation, the right number is on screen afterwards.
    const done = setTimeout(() => {
      cancelAnimationFrame(raf);
      el.textContent = text(value);
    }, duration + 150);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(done);
      el.textContent = text(value);
    };
  }, [value, animate]);

  return (
    <span ref={ref} className={`inline-block tabular-nums ${className ?? ""}`} aria-label={`${value} points`}>
      {text(value)}
    </span>
  );
}
