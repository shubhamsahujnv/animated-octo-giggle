import { useEffect, useRef } from "react";
import s from "./Cursor.module.css";

/** Fraction of the remaining distance covered per 60 fps frame. */
const FOLLOW = 0.3;

export function Cursor() {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let seen = false;
    let raf = 0;
    let last = performance.now();

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!seen) {
        seen = true;
        x = tx;
        y = ty;
        el.classList.add(s.visible);
      }
    };

    const onOut = (e: MouseEvent) => {
      if (e.relatedTarget === null) el.classList.remove(s.visible);
    };

    const onOver = () => {
      if (seen) el.classList.add(s.visible);
    };

    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const k = 1 - Math.pow(0.7, dt / 16.67);
      x += (tx - x) * k * (FOLLOW / 0.3);
      y += (ty - y) * k * (FOLLOW / 0.3);
      const half = el.offsetWidth / 2;
      el.style.transform = `translate3d(${x - half}px, ${y - half}px, 0)`;
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseout", onOut);
    document.addEventListener("mouseover", onOver);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseout", onOut);
      document.removeEventListener("mouseover", onOver);
    };
  }, []);

  return <div ref={ref} className={s.cursor} aria-hidden="true" />;
}
