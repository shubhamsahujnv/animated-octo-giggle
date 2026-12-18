import u from "./ui.module.css";
import { ROUTE_BY_PATH } from "./routes";
import { update, useStore } from "./store";

export function PageHead({ path, title }: { path: string; title: string }) {
  const route = ROUTE_BY_PATH.get(path);
  return (
    <header className={u.head} data-reveal>
      <span className={u.eyebrow}>
        {route?.step ? `Step ${route.step} · ` : ""}
        {route?.label ?? "Workspace"}
      </span>
      <h1 className={u.h1}>{title}</h1>
      {route?.blurb ? <p className={u.lead}>{route.blurb}</p> : null}
    </header>
  );
}

/** Which site every page is looking at. One control, shared state. */
export function SitePicker() {
  const st = useStore();
  if (st.sites.length <= 1) return null;
  return (
    <label className={u.field} style={{ maxWidth: 280, marginBottom: 18 }}>
      <span>Site</span>
      <select
        className={u.select}
        value={st.activeSite ?? ""}
        onChange={(e) =>
          update((d) => ({ ...d, activeSite: e.target.value || null }))
        }
      >
        {st.sites.map((site) => (
          <option key={site.id} value={site.id}>
            {site.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Figures({
  items,
}: {
  items: { value: string; label: string }[];
}) {
  return (
    <div className={u.figures} data-reveal>
      {items.map((f) => (
        <div className={u.figure} key={f.label}>
          <span className={u.figureValue}>{f.value}</span>
          <span className={u.figureLabel}>{f.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className={u.empty}>{children}</p>;
}
