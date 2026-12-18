import { useState } from "react";
import u from "../ui.module.css";
import { Empty, Figures, PageHead, SitePicker } from "../parts";
import { fmt, fmt0 } from "../format";
import {
  FACTORS,
  FACTOR_BY_KEY,
  PACK_LABEL,
  QUALITY,
  QUALITY_KEYS,
  type Quality,
} from "../factors";
import { entryTonnes, siteTotals, uid, update, useStore } from "../store";

const SCOPE_LABEL: Record<number, string> = {
  1: "Scope 1 — direct",
  2: "Scope 2 — purchased energy",
  3: "Scope 3 — value chain",
};

export function Inventory() {
  const st = useStore();
  const site = st.sites.find((s) => s.id === st.activeSite);

  const [factorKey, setFactorKey] = useState(FACTORS[0].key);
  const [qty, setQty] = useState("");
  const [quality, setQuality] = useState<Quality>("metered");
  const [note, setNote] = useState("");

  const factor = FACTOR_BY_KEY.get(factorKey);
  const totals = site ? siteTotals(st, site.id) : null;

  const rows = site
    ? st.entries
        .filter((e) => e.siteId === site.id)
        .map((e) => ({ entry: e, factor: FACTOR_BY_KEY.get(e.factorKey) }))
        .filter((r) => r.factor)
        .sort((a, b) => a.factor!.scope - b.factor!.scope)
    : [];

  if (!site) return null;

  const preview =
    factor && Number(qty) > 0
      ? (Number(qty) * factor.value[site.pack]) / 1000
      : 0;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(qty);
    if (!factor || !Number.isFinite(n) || n <= 0) return;
    update((d) => ({
      ...d,
      entries: [
        ...d.entries,
        { id: uid(), siteId: site.id, factorKey, qty: n, quality, note },
      ],
    }));
    setQty("");
    setNote("");
  };

  const remove = (id: string) =>
    update((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== id) }));

  return (
    <>
      <PageHead path="/inventory" title="Build the inventory, line by line." />
      <SitePicker />

      <p className={u.notice}>
        <b>Factors are indicative.</b> The pack carried here holds public
        reference values so the calculator works immediately — grid electricity
        for {PACK_LABEL[site.pack]} is {site.pack === "IN" ? "0.716" : "0.371"}{" "}
        kgCO₂e/kWh. Replace it with your licensed pack before anything is
        reported or verified.
      </p>

      <div className={u.cols}>
        <section className={u.panel} data-reveal>
          <div className={u.panelHead}>
            <h2 className={u.h2}>Activity data</h2>
            <p className={u.hint}>
              {totals?.lines ?? 0} line{totals?.lines === 1 ? "" : "s"} ·{" "}
              {fmt((totals?.evidenced ?? 0) * 100, 0)}% metered or invoiced
            </p>
          </div>

          {rows.length === 0 ? (
            <Empty>
              Nothing captured yet. Add your first line and it appears here
              with its factor, its evidence grade and its tonnes.
            </Empty>
          ) : (
            <div className={u.tableWrap}>
              <table className={u.table}>
                <thead>
                  <tr>
                    <th>Scope / category</th>
                    <th>Activity</th>
                    <th className={u.right}>Quantity</th>
                    <th className={u.right}>Factor</th>
                    <th>Evidence</th>
                    <th className={u.right}>tCO₂e</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ entry, factor: f }) => (
                    <tr key={entry.id}>
                      <td>
                        <strong>Scope {f!.scope}</strong>
                        <br />
                        <span className={u.figureLabel}>{f!.category}</span>
                      </td>
                      <td>
                        {f!.label}
                        {entry.note ? (
                          <>
                            <br />
                            <span className={u.figureLabel}>{entry.note}</span>
                          </>
                        ) : null}
                      </td>
                      <td className={`${u.num} ${u.right}`}>
                        {fmt0(entry.qty)} {f!.unit}
                      </td>
                      <td className={`${u.num} ${u.right}`}>
                        {f!.value[site.pack]}
                      </td>
                      <td>
                        <span
                          className={`${u.pill} ${
                            entry.quality === "metered" ||
                            entry.quality === "invoiced"
                              ? u.pillGood
                              : entry.quality === "estimated"
                                ? u.pillWarn
                                : u.pillBad
                          }`}
                        >
                          {QUALITY[entry.quality].label}
                        </span>
                      </td>
                      <td className={`${u.num} ${u.right}`}>
                        {fmt(entryTonnes(entry, site.pack))}
                      </td>
                      <td className={u.right}>
                        <button
                          type="button"
                          className={u.linkBtn}
                          onClick={() => remove(entry.id)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={u.panel} data-reveal>
          <div className={u.panelHead}>
            <h2 className={u.h2}>Add a line</h2>
          </div>
          <form onSubmit={add}>
            <div className={u.grid} style={{ gridTemplateColumns: "1fr" }}>
              <label className={u.field}>
                <span>Activity</span>
                <select
                  className={u.select}
                  value={factorKey}
                  onChange={(e) => setFactorKey(e.target.value)}
                >
                  {[1, 2, 3].map((scope) => (
                    <optgroup key={scope} label={SCOPE_LABEL[scope]}>
                      {FACTORS.filter((f) => f.scope === scope).map((f) => (
                        <option key={f.key} value={f.key}>
                          {f.label} ({f.unit})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>

              <label className={u.field}>
                <span>Quantity{factor ? ` (${factor.unit})` : ""}</span>
                <input
                  className={u.input}
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  placeholder="0"
                  required
                />
              </label>

              <label className={u.field}>
                <span>Evidence</span>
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

              <label className={u.field}>
                <span>Note (optional)</span>
                <input
                  className={u.input}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Meter ref, invoice number…"
                />
              </label>
            </div>

            {factor ? (
              <p className={u.hint} style={{ marginTop: 14 }}>
                {factor.value[site.pack]} kgCO₂e per {factor.unit} ·{" "}
                {factor.source}
                {preview > 0 ? (
                  <>
                    <br />
                    <strong>= {fmt(preview)} tCO₂e</strong>
                  </>
                ) : null}
              </p>
            ) : null}

            <div className={u.btnRow}>
              <button className={u.btn} type="submit">
                Add to inventory
              </button>
            </div>
          </form>
        </section>
      </div>

      <section className={u.panel} data-reveal>
        <div className={u.panelHead}>
          <h2 className={u.h2}>Totals</h2>
          <p className={u.hint}>
            {site.name} · {site.year} · {PACK_LABEL[site.pack]} factor pack
          </p>
        </div>
        <Figures
          items={[
            { value: fmt(totals?.byScope[1] ?? 0), label: "Scope 1 tCO₂e" },
            { value: fmt(totals?.byScope[2] ?? 0), label: "Scope 2 tCO₂e" },
            { value: fmt(totals?.byScope[3] ?? 0), label: "Scope 3 tCO₂e" },
            { value: fmt(totals?.total ?? 0), label: "Total tCO₂e" },
            {
              value:
                site.output > 0
                  ? fmt(((totals?.total ?? 0) / site.output) * 1000, 2)
                  : "—",
              label: `kgCO₂e per ${site.outputUnit}`,
            },
          ]}
        />
      </section>
    </>
  );
}
