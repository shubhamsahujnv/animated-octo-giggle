import type { ReactNode } from "react";
import { ROUTES } from "./routes";
import s from "./AppShell.module.css";
import { Logo } from "../components/Logo";
import { ScrollProgress } from "../components/ScrollProgress";
import { useReveal } from "../lib/useReveal";

const FOOT_COLS: { title: string; items: { label: string; href: string }[] }[] = [
  {
    title: "Measure",
    items: [
      { label: "Portfolio", href: "#/portfolio" },
      { label: "GHG inventory", href: "#/inventory" },
      { label: "Baseline calculator", href: "#/baseline" },
      { label: "Documents", href: "#/documents" },
    ],
  },
  {
    title: "Reduce & credit",
    items: [
      { label: "Add project", href: "#/add-project" },
      { label: "Credit opportunities", href: "#/credit-opportunities" },
      { label: "Permits & consents", href: "#/permits" },
      { label: "TGS review", href: "#/tgs-review" },
    ],
  },
  {
    title: "Reference",
    items: [
      { label: "Methodology library", href: "#/methodology" },
      { label: "How this works", href: "#/how-this-works" },
      { label: "The Baseline Journal", href: "#/#journal" },
      { label: "Back to the site", href: "#/" },
    ],
  },
];

export function AppShell({
  route,
  children,
}: {
  route: string;
  children: ReactNode;
}) {
  const mainRef = useReveal<HTMLElement>(70);

  return (
    <div className={s.shell}>
      <ScrollProgress />
      <header className={s.top}>
        <div className={s.topInner}>
          <div className={s.brandRow}>
            <a href="#/" aria-label="TheGreensolve, back to the home page">
              <Logo />
            </a>
            <span className={s.workspaceTag}>
              <b>Workspace</b>
              <span className={s.local}>
                <i aria-hidden="true" />
                Stored on this device
              </span>
            </span>
          </div>

          <nav className={s.tabs} aria-label="Workspace modules">
            {ROUTES.map((r) => (
              <a
                key={r.path}
                className={[
                  s.tab,
                  r.pin === "dark" ? s.tabDark : "",
                  r.pin === "gold" ? s.tabGold : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                href={`#${r.path}`}
                aria-current={r.path === route ? "page" : undefined}
              >
                {r.step ? (
                  <span className={s.badge} aria-hidden="true">
                    {r.step}
                  </span>
                ) : null}
                {r.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className={s.main} ref={mainRef} key={route}>
        {children}
      </main>

      <footer className={s.foot}>
        <div className={s.footInner}>
          <div className={s.footBrand}>
            <Logo />
            <p>
              Measure it, compare it, reduce it, get it reviewed. Every module
              here runs in your browser — nothing you enter is sent anywhere.
            </p>
          </div>
          {FOOT_COLS.map((col) => (
            <div className={s.footCol} key={col.title}>
              <h3>{col.title}</h3>
              <ul>
                {col.items.map((item) => (
                  <li key={item.label}>
                    <a href={item.href}>{item.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className={s.footNote}>
            <span>
              Factors carried here are indicative public reference values, not a
              licensed pack.
            </span>
            <span>Aligned to ISO 14064-1, the GHG Protocol and IPCC AR6.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
