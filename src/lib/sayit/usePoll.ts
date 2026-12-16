"use client";

import { useEffect, useRef } from "react";

/** Calls `fn` every `ms` while the page is visible, and once when it becomes visible again. */
export function usePoll(fn: () => void, ms = 10_000, enabled = true) {
  const saved = useRef(fn);
  useEffect(() => {
    saved.current = fn;
  }, [fn]);
  useEffect(() => {
    if (!enabled) return;
    const tick = () => document.visibilityState === "visible" && saved.current();
    const t = setInterval(tick, ms);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [ms, enabled]);
}
