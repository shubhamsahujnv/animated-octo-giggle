import { useEffect, useRef, useState } from "react";
import s from "./Nav.module.css";
import { Logo } from "./Logo";
import { NAV_LINKS } from "../lib/navLinks";

export function Nav({ navRef }: { navRef: React.Ref<HTMLElement> }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef}>
      <nav className={s.nav} ref={navRef} aria-label="Main">
        <a href="#top" aria-label="TheGreensolve home">
          <Logo className={s.logo} />
        </a>

        <div className={s.pill}>
          {NAV_LINKS.filter((l) => !l.cta).map((l) => (
            <a key={l.label} className={s.link} href={l.href}>
              {l.label}
            </a>
          ))}
        </div>

        <div className={s.right}>
          {NAV_LINKS.filter((l) => l.cta).map((l) => (
            <a key={l.label} className={s.cta} href={l.href}>
              {l.label}
            </a>
          ))}
          <button
            type="button"
            className={`${s.menu} ${open ? s.open : ""}`}
            aria-expanded={open}
            aria-controls="nav-sheet"
            onClick={() => setOpen((v) => !v)}
          >
            <span className={s.burger} aria-hidden="true">
              <span />
              <span />
            </span>
            menu
          </button>
        </div>
      </nav>

      {open && (
        <div className={s.sheet} id="nav-sheet">
          {NAV_LINKS.map((l, i) => (
            <a
              key={l.label}
              className={s.sheetLink}
              href={l.href}
              onClick={() => setOpen(false)}
            >
              <span>{l.label}</span>
              <span>{String(i + 1).padStart(2, "0")}</span>
            </a>
          ))}
          <a
            className={s.sheetLink}
            href="mailto:info@thegreensolve.com"
            onClick={() => setOpen(false)}
          >
            <span>Book a demo</span>
            <span>↗</span>
          </a>
        </div>
      )}
    </div>
  );
}
