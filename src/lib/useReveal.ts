import { useEffect, useRef } from "react";

/**
 * Adds `is-in` to every `[data-reveal]` descendant as it scrolls into view,
 * staggered by its index within the section.
 */
export function useReveal<T extends HTMLElement>(stagger = 90) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const targets = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal]"),
    );
    if (targets.length === 0) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const el of targets) el.classList.add("is-in");
      return;
    }

    // `data-reveal="raw"` elements bring their own hidden state in CSS.
    for (const el of targets) {
      if (el.dataset.reveal !== "raw") el.classList.add("reveal");
    }

    const timers = new Set<number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          const index = targets.indexOf(el);
          const id = window.setTimeout(
            () => el.classList.add("is-in"),
            Math.max(0, index) * stagger,
          );
          timers.add(id);
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
    );

    for (const el of targets) io.observe(el);

    return () => {
      io.disconnect();
      for (const id of timers) window.clearTimeout(id);
    };
  }, [stagger]);

  return ref;
}
