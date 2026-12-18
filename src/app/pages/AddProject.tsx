import { useState } from "react";
import u from "../ui.module.css";
import { Empty, PageHead, SitePicker } from "../parts";
import { fmt, fmt0 } from "../format";
import { QUALITY, QUALITY_KEYS, type Quality } from "../factors";
import { uid, update, useStore, type Project } from "../store";
import { abatementCost, payback } from "../scoring";

const CREDIT_PRICE = 0;

const EMPTY = {
  name: "",
  capex: "",
  abatement: "",
  saving: "",
  lifetime: "10",
  methodology: "",
};

export function AddProject() {
  const st = useStore();
  const site = st.sites.find((s) => s.id === st.activeSite);
  const [form, setForm] = useState(EMPTY);
  const [quality, setQuality] = useState<Quality>("estimated");

  if (!site) return null;

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const projects = st.projects.filter((p) => p.siteId === site.id);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const project: Project = {
      id: uid(),
      siteId: site.id,
      name: form.name.trim(),
      capex: Number(form.capex) || 0,
      abatement: Number(form.abatement) || 0,
      saving: Number(form.saving) || 0,
      lifetime: Number(form.lifetime) || 10,
      methodology: form.methodology.trim(),
      // Scored on the Credit opportunities page, not here.
      fit: 2,
      additionality: 2,
      monitoring: 2,
      consent: 1,
      quality,
    };
    update((d) => ({ ...d, projects: [...d.projects, project] }));
    setForm(EMPTY);
  };

  const preview: Project = {
    id: "preview",
    siteId: site.id,
    name: form.name,
    capex: Number(form.capex) || 0,
    abatement: Number(form.abatement) || 0,
    saving: Number(form.saving) || 0,
    lifetime: Number(form.lifetime) || 10,
    methodology: "",
    fit: 0,
    additionality: 0,
    monitoring: 0,
    consent: 0,
    quality,
  };
  const previewPayback = payback(preview, CREDIT_PRICE);
  const previewCost = abatementCost(preview);

  return (
    <>
      <PageHead path="/add-project" title="Cost it before you commit it." />
      <SitePicker />

      <div className={u.cols}>
        <section className={u.panel} data-reveal>
          <div className={u.panelHead}>
            <h2 className={u.h2}>Project details</h2>
          </div>
          <form onSubmit={add}>
            <div className={u.grid}>
              <label className={u.field} style={{ gridColumn: "1 / -1" }}>
                <span>Project name</span>
                <input
                  className={u.input}
                  value={form.name}
                  onChange={set("name")}
                  placeholder="Waste heat recovery on furnace 2"
                  required
                />
              </label>
              <label className={u.field}>
                <span>Capex</span>
                <input
                  className={u.input}
                  type="number"
                  min="0"
                  step="any"
                  value={form.capex}
                  onChange={set("capex")}
                  placeholder="0"
                />
              </label>
              <label className={u.field}>
                <span>Abatement (tCO₂e / year)</span>
                <input
                  className={u.input}
                  type="number"
                  min="0"
                  step="any"
                  value={form.abatement}
                  onChange={set("abatement")}
                  placeholder="0"
                />
              </label>
              <label className={u.field}>
                <span>Operating saving / year</span>
                <input
                  className={u.input}
                  type="number"
                  min="0"
                  step="any"
                  value={form.saving}
                  onChange={set("saving")}
                  placeholder="0"
                />
              </label>
              <label className={u.field}>
                <span>Asset life (years)</span>
                <input
                  className={u.input}
                  type="number"
                  min="1"
                  step="1"
                  value={form.lifetime}
                  onChange={set("lifetime")}
                />
              </label>
              <label className={u.field}>
                <span>Candidate methodology</span>
                <input
                  className={u.input}
                  value={form.methodology}
                  onChange={set("methodology")}
                  placeholder="e.g. energy efficiency, industrial"
                />
              </label>
              <label className={u.field}>
                <span>Data behind these numbers</span>
                <select
                  className={u.select}
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as Quality)}
                >
                  {QUALITY_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {QUALITY[k].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <p className={u.hint} style={{ marginTop: 16 }}>
              {previewCost !== null && previewCost < 0
                ? "Pays for itself: "
                : ""}
              Simple payback{" "}
              <strong>
                {previewPayback === null ? "—" : `${fmt(previewPayback, 1)} years`}
              </strong>{" "}
              · abatement cost{" "}
              <strong>
                {previewCost === null
                  ? "—"
                  : `${fmt0(Math.abs(previewCost))} per tCO₂e ${
                      previewCost < 0 ? "saved" : "abated"
                    } over ${preview.lifetime} years`}
              </strong>
              . Undiscounted, and with no credit revenue assumed — credit
              value is only worth adding once the pathway scores.
            </p>

            <div className={u.btnRow}>
              <button className={u.btn} type="submit">
                Add project
              </button>
              <a className={`${u.btn} ${u.btnGhost}`} href="#/credit-opportunities">
                Score the pathway →
              </a>
            </div>
          </form>
        </section>

        <section className={u.panel} data-reveal>
          <div className={u.panelHead}>
            <h2 className={u.h2}>Projects at this site</h2>
          </div>
          {projects.length === 0 ? (
            <Empty>Nothing yet.</Empty>
          ) : (
            <ul className={u.list}>
              {projects.map((p) => {
                const pb = payback(p, CREDIT_PRICE);
                return (
                  <li className={u.listItem} key={p.id}>
                    <span style={{ flex: 1 }}>
                      <strong>{p.name}</strong>
                      <br />
                      <span className={u.figureLabel}>
                        {fmt0(p.abatement)} tCO₂e/yr · capex {fmt0(p.capex)} ·
                        payback {pb === null ? "—" : `${fmt(pb, 1)} yr`}
                      </span>
                    </span>
                    <button
                      type="button"
                      className={u.linkBtn}
                      onClick={() =>
                        update((d) => ({
                          ...d,
                          projects: d.projects.filter((x) => x.id !== p.id),
                        }))
                      }
                    >
                      Remove
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
