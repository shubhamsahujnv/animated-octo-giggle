import { useState } from "react";
import u from "../ui.module.css";
import { Empty, Figures, PageHead, SitePicker } from "../parts";
import { fmt, fmt0 } from "../format";
import { QUALITY, QUALITY_KEYS, type Quality } from "../factors";
import { siteTotals, update, useStore } from "../store";
import { BANDS, CRITERIA, abatementCost, payback, scoreProject } from "../scoring";

export function CreditOpportunities() {
  const st = useStore();
  const site = st.sites.find((s) => s.id === st.activeSite);
  const projects = st.projects.filter((p) => p.siteId === st.activeSite);
  const [selected, setSelected] = useState<string | null>(null);
  const [price, setPrice] = useState("0");

  if (!site) return null;

  const evidenced = siteTotals(st, site.id).evidenced;
  const project = projects.find((p) => p.id === selected) ?? projects[0];

  const setScore = (key: (typeof CRITERIA)[number]["key"], value: number) =>
    update((d) => ({
      ...d,
      projects: d.projects.map((p) =>
        p.id === project?.id ? { ...p, [key]: value } : p,
      ),
    }));

  return (
    <>
      <PageHead path="/credit-opportunities" title="Score a project before you fund it." />
      <SitePicker />

      {projects.length === 0 ? (
        <section className={u.panel}>
          <Empty>
            No projects at this site yet. <a href="#/add-project">Add one</a>{" "}
            and it can be scored here.
          </Empty>
        </section>
      ) : null}

      {project ? (
        <>
          <section className={u.panel}>
            <div className={u.panelHead}>
              <h2 className={u.h2}>Project</h2>
              <p className={u.hint}>
                Baseline data strength is read from the inventory —{" "}
                {fmt(evidenced * 100, 0)}% of this site's total is metered or
                invoiced.
              </p>
            </div>
            <div className={u.grid}>
              <label className={u.field}>
                <span>Scoring</span>
                <select
                  className={u.select}
                  value={project.id}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={u.field}>
                <span>Data behind the project</span>
                <select
                  className={u.select}
                  value={project.quality}
                  onChange={(e) =>
                    update((d) => ({
                      ...d,
                      projects: d.projects.map((p) =>
                        p.id === project.id
                          ? { ...p, quality: e.target.value as Quality }
                          : p,
                      ),
                    }))
                  }
                >
                  {QUALITY_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {QUALITY[k].label} (×{QUALITY[k].haircut})
                    </option>
                  ))}
                </select>
              </label>
              <label className={u.field}>
                <span>Assumed credit price (per tCO₂e)</span>
                <input
                  className={u.input}
                  type="number"
                  min="0"
                  step="any"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </label>
            </div>
          </section>

          <Score project={project} evidenced={evidenced} price={Number(price) || 0} />

          <section className={u.panel}>
            <div className={u.panelHead}>
              <h2 className={u.h2}>Criteria</h2>
              <p className={u.hint}>
                Four judgements, 0 to 4 each. Nothing here is hidden — the
                weights are on the right.
              </p>
            </div>
            <ul className={u.list}>
              {CRITERIA.map((c) => (
                <li key={c.key} style={{ padding: "16px 0", borderBottom: "1px solid var(--border-light)" }}>
                  <div className={u.panelHead} style={{ marginBottom: 8 }}>
                    <strong>{c.label}</strong>
                    <span className={u.pill}>{c.weight} points</span>
                  </div>
                  <p className={u.hint} style={{ marginBottom: 10 }}>{c.help}</p>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={1}
                    value={project[c.key]}
                    onChange={(e) => setScore(c.key, Number(e.target.value))}
                    style={{ width: "100%", accentColor: "var(--tgs-teal)" }}
                    aria-label={c.label}
                  />
                  <p className={u.hint} style={{ marginTop: 6 }}>
                    <strong>{project[c.key]}/4</strong> — {c.levels[project[c.key]]}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}

      <section className={u.panel}>
        <div className={u.panelHead}>
          <h2 className={u.h2}>The bands</h2>
        </div>
        <ul className={u.list}>
          {BANDS.map((b) => (
            <li className={u.listItem} key={b.name}>
              <span className={u.num} style={{ minWidth: 72 }}>
                {b.min}–
                {b.min === 70 ? 100 : (BANDS[BANDS.indexOf(b) - 1]?.min ?? 101) - 1}
              </span>
              <span>
                <strong>{b.name}</strong>
                <br />
                <span className={u.figureLabel}>{b.note}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function Score({
  project,
  evidenced,
  price,
}: {
  project: ReturnType<typeof useStore>["projects"][number];
  evidenced: number;
  price: number;
}) {
  const score = scoreProject(project, evidenced);
  const pb = payback(project, price);
  const cost = abatementCost(project);

  return (
    <>
      <section className={u.panel}>
        <div className={u.panelHead}>
          <h2 className={u.h2}>{project.name}</h2>
          <span
            className={`${u.pill} ${
              score.band.tone === "high"
                ? u.pillGood
                : score.band.tone === "mid"
                  ? u.pillWarn
                  : u.pillBad
            }`}
          >
            {score.band.name}
          </span>
        </div>

        <div className={u.figureValue} style={{ fontSize: "clamp(3rem, 7vw, 5rem)" }}>
          {score.total}
          <span style={{ fontSize: "0.3em", color: "var(--ink-dark-muted)" }}> / 100</span>
        </div>
        <div className={u.bar} style={{ height: 12, margin: "12px 0 16px" }}>
          <i style={{ width: `${score.total}%` }} />
        </div>
        <p className={u.hint}>
          {score.band.note} A ×{score.haircut} haircut is applied for{" "}
          {QUALITY[project.quality].label.toLowerCase()} data.
        </p>

        <div className={u.tableWrap} style={{ marginTop: 18 }}>
          <table className={u.table}>
            <thead>
              <tr>
                <th>Criterion</th>
                <th className={u.right}>Earned</th>
                <th className={u.right}>Weight</th>
                <th aria-label="Share" />
              </tr>
            </thead>
            <tbody>
              {score.parts.map((p) => (
                <tr key={p.label}>
                  <td>{p.label}</td>
                  <td className={`${u.num} ${u.right}`}>{fmt(p.earned, 1)}</td>
                  <td className={`${u.num} ${u.right}`}>{p.weight}</td>
                  <td style={{ width: "34%" }}>
                    <span className={u.bar} style={{ display: "block" }}>
                      <i style={{ width: `${(p.earned / p.weight) * 100}%` }} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={u.panel}>
        <div className={u.panelHead}>
          <h2 className={u.h2}>If the credits land</h2>
        </div>
        <Figures
          items={[
            { value: fmt0(project.abatement), label: "tCO₂e abated each year" },
            {
              value: fmt0(project.abatement * project.lifetime),
              label: `tCO₂e over ${project.lifetime} years`,
            },
            {
              value: price > 0 ? fmt0(project.abatement * price) : "—",
              label: "Credit revenue per year at the assumed price",
            },
            { value: pb === null ? "—" : `${fmt(pb, 1)} yr`, label: "Simple payback" },
            {
              // A project that saves more than it costs has a negative
              // abatement cost. Saying "net cost: −1,032" reads as an error.
              value: cost === null ? "—" : fmt0(Math.abs(cost)),
              label:
                cost === null
                  ? "Net cost per tCO₂e abated"
                  : cost < 0
                    ? "Net saving per tCO₂e abated"
                    : "Net cost per tCO₂e abated",
            },
          ]}
        />
      </section>
    </>
  );
}
