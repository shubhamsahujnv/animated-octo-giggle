import { useCallback, useRef } from "react";

/**
 * Pulls an element a little way toward the pointer while it is hovered, then
 * lets it spring back. Returns handlers to spread onto the element.
 */
export function useMagnetic(strength = 0.3) {
  const calm = useRef<boolean | null>(null);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (calm.current === null) {
        calm.current = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
      }
      if (calm.current || e.pointerType === "touch") return;
      const el = e.currentTarget;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.style.translate = `${(dx * strength).toFixed(1)}px ${(dy * strength).toFixed(1)}px`;
    },
    [strength],
  );

  const onPointerLeave = useCallback((e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.translate = "";
  }, []);

  return { onPointerMove, onPointerLeave };
}
