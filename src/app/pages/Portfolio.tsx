import { useState } from "react";
import u from "../ui.module.css";
import { Figures, PageHead } from "../parts";
import { fmt, fmt0 } from "../format";
import { PACK_LABEL, type Pack } from "../factors";
import { siteTotals, uid, update, useStore } from "../store";

export function Portfolio() {
  const st = useStore();
  const [name, setName] = useState("");
  const [pack, setPack] = useState<Pack>("IN");
  const [output, setOutput] = useState("");
  const [outputUnit, setOutputUnit] = useState("tonne product");

  const rows = st.sites.map((site) => ({ site, totals: siteTotals(st, site.id) }));
  const groupTotal = rows.reduce((a, r) => a + r.totals.total, 0);
  const openGaps = rows.filter((r) => r.totals.lines === 0).length;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const id = uid();
    update((d) => ({
      ...d,
      activeSite: id,
      sites: [
        ...d.sites,
        {
          id,
          name: name.trim(),
          pack,
          output: Number(output) || 0,
          outputUnit: outputUnit.trim() || "unit",
          year: new Date().getFullYear() - 1,
          reported: null,
        },
      ],
    }));
    setName("");
    setOutput("");
  };

  const remove = (id: string) =>
    update((d) => {
      const sites = d.sites.filter((s) => s.id !== id);
      return {
        ...d,
        sites,
        entries: d.entries.filter((e) => e.siteId !== id),
        projects: d.projects.filter((p) => p.siteId !== id),
        docs: d.docs.filter((x) => x.siteId !== id),
        permits: d.permits.filter((x) => x.siteId !== id),
        activeSite: d.activeSite === id ? (sites[0]?.id ?? null) : d.activeSite,
      };
    });

  return (
    <>
      <PageHead path="/portfolio" title="Every site, one view." />

      <Figures
        items={[
          { value: String(st.sites.length), label: "Sites in the portfolio" },
          { value: fmt0(groupTotal), label: "Group total tCO₂e" },
          { value: String(st.projects.length), label: "Reduction projects" },
          { value: String(openGaps), label: "Sites with no inventory yet" },
        ]}
      />

      <section className={u.panel} data-reveal style={{ marginTop: 18 }}>
        <div className={u.panelHead}>
          <h2 className={u.h2}>Sites</h2>
          <p className={u.hint}>Select one to make it the active site everywhere.</p>
        </div>
        <div className={u.tableWrap}>
          <table className={u.table}>
            <thead>
              <tr>
                <th>Site</th>
                <th>Factor pack</th>
                <th className={u.right}>Lines</th>
                <th className={u.right}>tCO₂e</th>
                <th className={u.right}>Intensity</th>
                <th>Evidence</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ site, totals }) => (
                <tr key={site.id}>
                  <td>
                    <strong>{site.name}</strong>
                    <br />
                    <span className={u.figureLabel}>
                      Reporting year {site.year}
                    </span>
                  </td>
                  <td>{PACK_LABEL[site.pack]}</td>
                  <td className={`${u.num} ${u.right}`}>{totals.lines}</td>
                  <td className={`${u.num} ${u.right}`}>{fmt(totals.total)}</td>
                  <td className={`${u.num} ${u.right}`}>
                    {site.output > 0
                      ? `${fmt((totals.total / site.output) * 1000, 2)} kg/${site.outputUnit}`
                      : "—"}
                  </td>
                  <td>
                    <div className={u.bar} style={{ minWidth: 90 }}>
                      <i style={{ width: `${Math.round(totals.evidenced * 100)}%` }} />
                    </div>
                    <span className={u.figureLabel}>
                      {fmt(totals.evidenced * 100, 0)}% strong
                    </span>
                  </td>
                  <td className={u.right}>
                    {st.activeSite === site.id ? (
                      <span className={`${u.pill} ${u.pillGood}`}>Active</span>
                    ) : (
                      <button
                        type="button"
                        className={u.linkBtn}
                        onClick={() =>
                          update((d) => ({ ...d, activeSite: site.id }))
                        }
                      >
                        Select
                      </button>
                    )}
                    {st.sites.length > 1 ? (
                      <>
                        {" · "}
                        <button
                          type="button"
                          className={u.linkBtn}
                          onClick={() => remove(site.id)}
                        >
                          Remove
                        </button>
                      </>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={u.panel} data-reveal>
        <div className={u.panelHead}>
          <h2 className={u.h2}>Add a site</h2>
        </div>
        <form onSubmit={add}>
          <div className={u.grid}>
            <label className={u.field}>
              <span>Site name</span>
              <input
                className={u.input}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Pune forging plant"
                required
              />
            </label>
            <label className={u.field}>
              <span>Factor pack</span>
              <select
                className={u.select}
                value={pack}
                onChange={(e) => setPack(e.target.value as Pack)}
              >
                <option value="IN">India</option>
                <option value="US">United States</option>
              </select>
            </label>
            <label className={u.field}>
              <span>Annual output</span>
              <input
                className={u.input}
                type="number"
                min="0"
                step="any"
                value={output}
                onChange={(e) => setOutput(e.target.value)}
                placeholder="48000"
              />
            </label>
            <label className={u.field}>
              <span>Output unit</span>
              <input
                className={u.input}
                value={outputUnit}
                onChange={(e) => setOutputUnit(e.target.value)}
              />
            </label>
          </div>
          <div className={u.btnRow}>
            <button className={u.btn} type="submit">
              Add site
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
