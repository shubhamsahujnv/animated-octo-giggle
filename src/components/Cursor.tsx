import { useEffect, useRef } from "react";
import s from "./Cursor.module.css";

/** Fraction of the remaining distance covered per 60 fps frame. */
const FOLLOW = 0.32;
/** Degrees of tilt at full speed, so the arrow leans into its travel. */
const MAX_TILT = 9;

export function Cursor() {
  const ref = useRef<HTMLDivElement | null>(null);
  const arrowRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    const arrow = arrowRef.current;
    if (!el || !arrow) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let tilt = 0;
    let seen = false;
    let raf = 0;
    let last = performance.now();

    const setState = (target: EventTarget | null) => {
      const node = target instanceof Element ? target : null;
      el.classList.toggle("" + s.link, !!node?.closest("a[href], button"));
      el.classList.toggle("" + s.paint, !!node?.closest("[data-cursor='paint']"));
      el.classList.toggle("" + s.onLight, !!node?.closest("[data-surface='light']"));
    };

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!seen) {
        seen = true;
        x = tx;
        y = ty;
        el.classList.add("" + s.visible);
      }
      setState(e.target);
    };

    // Scrolling moves the page under a still cursor, so re-test what is
    // beneath it; otherwise the hover state goes stale.
    let scrollRaf = 0;
    const onScroll = () => {
      if (scrollRaf || !seen) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        setState(document.elementFromPoint(tx, ty));
      });
    };

    const onOut = (e: MouseEvent) => {
      if (e.relatedTarget === null) el.classList.remove("" + s.visible);
    };
    const onOver = () => {
      if (seen) el.classList.add("" + s.visible);
    };

    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const k = 1 - Math.pow(1 - FOLLOW, dt / 16.67);
      const dx = tx - x;
      x += dx * k;
      y += (ty - y) * k;

      if (!calm) {
        const want = Math.max(-MAX_TILT, Math.min(MAX_TILT, dx * 0.45));
        tilt += (want - tilt) * 0.12;
      }

      el.style.transform = `translate3d(${x - 4}px, ${y - 3}px, 0) rotate(${tilt.toFixed(2)}deg)`;
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseout", onOut);
    document.addEventListener("mouseover", onOver);

    return () => {
      cancelAnimationFrame(raf);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", onOut);
      document.removeEventListener("mouseover", onOver);
    };
  }, []);

  return (
    <div ref={ref} className={s.cursor} aria-hidden="true">
      <span className={s.ring} />
      <svg
        ref={arrowRef}
        className={s.arrow}
        viewBox="0 0 26 30"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path className={s.fill} d="M3 1.6 21.4 16.2h-8.1l-3.1 8.6z" />
        <path className={s.edge} d="M3 1.6 21.4 16.2h-8.1l-3.1 8.6z" />
      </svg>
    </div>
  );
}
