import { useEffect, useRef } from "react";

/**
 * Counts up to `to` the first time the number scrolls into view. Falls back to
 * the final value immediately for reduced motion.
 */
export function Counter({ to, duration = 1100 }: { to: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = String(to);
      return;
    }

    let raf = 0;
    let started = false;

    const run = (t0: number) => {
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        // easeOutExpo
        const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
        el.textContent = String(Math.round(to * e));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || started) continue;
          started = true;
          io.disconnect();
          run(performance.now());
        }
      },
      { threshold: 0.4 },
    );

    el.textContent = "0";
    io.observe(el);

    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [to, duration]);

  return <span ref={ref}>{to}</span>;
}
