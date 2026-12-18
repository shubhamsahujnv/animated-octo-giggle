import u from "../ui.module.css";
import { Figures, PageHead, SitePicker } from "../parts";
import { fmt } from "../format";
import { FACTOR_BY_KEY, PACK_LABEL } from "../factors";
import { siteTotals, update, useStore } from "../store";

/** The checks a baseline has to survive before anyone publishes it. */
function screen(args: {
  lines: number;
  evidenced: number;
  scope3: number;
  total: number;
  variance: number | null;
  hasOutput: boolean;
}) {
  const { lines, evidenced, scope3, total, variance, hasOutput } = args;
  return [
    {
      ok: lines > 0,
      label: "Inventory has activity data",
      note: lines > 0 ? `${lines} lines captured` : "Nothing captured yet",
    },
    {
      ok: evidenced >= 0.6,
      label: "Most of the total is metered or invoiced",
      note: `${fmt(evidenced * 100, 0)}% strong evidence — aim for 60% or better`,
    },
    {
      ok: total > 0 && scope3 / total > 0.05,
      label: "Scope 3 is actually represented",
      note:
        total > 0
          ? `${fmt((scope3 / total) * 100, 0)}% of the total is Scope 3`
          : "No total to judge yet",
    },
    {
      ok: hasOutput,
      label: "Output recorded, so intensity can be computed",
      note: hasOutput ? "Annual output set" : "Set annual output on the site",
    },
    {
      ok: variance === null ? false : Math.abs(variance) <= 10,
      label: "Calculated total agrees with what was reported",
      note:
        variance === null
          ? "Nothing reported to compare against"
          : `${variance > 0 ? "+" : ""}${fmt(variance, 1)}% against the reported figure`,
    },
  ];
}

export function Baseline() {
  const st = useStore();
  const site = st.sites.find((s) => s.id === st.activeSite);
  if (!site) return null;

  const totals = siteTotals(st, site.id);
  const variance =
    site.reported && site.reported > 0
      ? ((totals.total - site.reported) / site.reported) * 100
      : null;

  const checks = screen({
    lines: totals.lines,
    evidenced: totals.evidenced,
    scope3: totals.byScope[3],
    total: totals.total,
    variance,
    hasOutput: site.output > 0,
  });
  const passed = checks.filter((c) => c.ok).length;

  const biggest = st.entries
    .filter((e) => e.siteId === site.id)
    .map((e) => {
      const f = FACTOR_BY_KEY.get(e.factorKey);
      return {
        label: f?.label ?? "—",
        scope: f?.scope ?? 0,
        tonnes: f ? (e.qty * f.value[site.pack]) / 1000 : 0,
      };
    })
    .sort((a, b) => b.tonnes - a.tonnes)
    .slice(0, 5);

  return (
    <>
      <PageHead path="/baseline" title="The number you can defend." />
      <SitePicker />

      <Figures
        items={[
          { value: fmt(totals.total), label: "Calculated total tCO₂e" },
          {
            value: site.reported ? fmt(site.reported) : "—",
            label: "Reported tCO₂e",
          },
          {
            value: variance === null ? "—" : `${variance > 0 ? "+" : ""}${fmt(variance, 1)}%`,
            label: "Variance against reported",
          },
          {
            value:
              site.output > 0
                ? fmt((totals.total / site.output) * 1000, 2)
                : "—",
            label: `kgCO₂e per ${site.outputUnit}`,
          },
          { value: `${passed}/${checks.length}`, label: "Screening checks passed" },
        ]}
      />

      <div className={u.cols} style={{ marginTop: 18 }}>
        <section className={u.panel} data-reveal>
          <div className={u.panelHead}>
            <h2 className={u.h2}>Screening</h2>
            <p className={u.hint}>
              Expose the gaps before a verifier does.
            </p>
          </div>
          <ul className={u.list}>
            {checks.map((c) => (
              <li className={u.listItem} key={c.label}>
                <span
                  className={`${u.check} ${c.ok ? u.checkOn : ""}`}
                  aria-hidden="true"
                >
                  {c.ok ? "✓" : "!"}
                </span>
                <span>
                  <strong>{c.label}</strong>
                  <br />
                  <span className={u.figureLabel}>{c.note}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div>
          <section className={u.panel} data-reveal>
            <div className={u.panelHead}>
              <h2 className={u.h2}>Reporting year</h2>
            </div>
            <div className={u.grid} style={{ gridTemplateColumns: "1fr" }}>
              <label className={u.field}>
                <span>Reported total (tCO₂e)</span>
                <input
                  className={u.input}
                  type="number"
                  min="0"
                  step="any"
                  value={site.reported ?? ""}
                  placeholder="What has already been published"
                  onChange={(e) =>
                    update((d) => ({
                      ...d,
                      sites: d.sites.map((x) =>
                        x.id === site.id
                          ? {
                              ...x,
                              reported:
                                e.target.value === ""
                                  ? null
                                  : Number(e.target.value),
                            }
                          : x,
                      ),
                    }))
                  }
                />
              </label>
              <label className={u.field}>
                <span>Annual output ({site.outputUnit})</span>
                <input
                  className={u.input}
                  type="number"
                  min="0"
                  step="any"
                  value={site.output || ""}
                  onChange={(e) =>
                    update((d) => ({
                      ...d,
                      sites: d.sites.map((x) =>
                        x.id === site.id
                          ? { ...x, output: Number(e.target.value) || 0 }
                          : x,
                      ),
                    }))
                  }
                />
              </label>
              <label className={u.field}>
                <span>Reporting year</span>
                <input
                  className={u.input}
                  type="number"
                  value={site.year}
                  onChange={(e) =>
                    update((d) => ({
                      ...d,
                      sites: d.sites.map((x) =>
                        x.id === site.id
                          ? { ...x, year: Number(e.target.value) || x.year }
                          : x,
                      ),
                    }))
                  }
                />
              </label>
            </div>
            <p className={u.hint} style={{ marginTop: 14 }}>
              {PACK_LABEL[site.pack]} factor pack. Change it on the Portfolio
              page.
            </p>
          </section>

          <section className={u.panel} data-reveal>
            <div className={u.panelHead}>
              <h2 className={u.h2}>Largest lines</h2>
            </div>
            {biggest.length === 0 ? (
              <p className={u.empty}>Build the inventory first.</p>
            ) : (
              <ul className={u.list}>
                {biggest.map((b, i) => (
                  <li className={u.listItem} key={`${b.label}-${i}`}>
                    <span className={u.check} aria-hidden="true">
                      {b.scope}
                    </span>
                    <span style={{ flex: 1 }}>
                      <strong>{b.label}</strong>
                      <br />
                      <span className={u.figureLabel}>
                        {fmt(b.tonnes)} tCO₂e ·{" "}
                        {fmt((b.tonnes / Math.max(totals.total, 1)) * 100, 0)}%
                        of the total
                      </span>
                      <span className={u.bar} style={{ marginTop: 6, display: "block" }}>
                        <i
                          style={{
                            width: `${Math.round(
                              (b.tonnes / Math.max(biggest[0].tonnes, 1)) * 100,
                            )}%`,
                          }}
                        />
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
