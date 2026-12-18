import { useMemo, useState } from "react";
import u from "../ui.module.css";
import { Empty, PageHead } from "../parts";
import { CRITERIA, BASELINE_WEIGHT, BANDS } from "../scoring";
import { FACTORS, PACK_LABEL } from "../factors";
import { resetWorkspace } from "../store";

type Method = {
  name: string;
  body: string;
  scope: string;
  tags: string[];
};

/* What the numbers in this workspace are measured against. Descriptions are
   of what each standard covers — read the standard itself before relying on
   it, none of it is reproduced here. */
const METHODS: Method[] = [
  {
    name: "ISO 14064-1:2018",
    scope: "Organisational inventories",
    body: "Specification with guidance for quantifying and reporting greenhouse gas emissions and removals at organisation level. Sets how boundaries are drawn, how categories are structured and what an inventory report must contain.",
    tags: ["inventory", "reporting"],
  },
  {
    name: "ISO 14064-3:2019",
    scope: "Verification",
    body: "Specification with guidance for the verification and validation of greenhouse gas statements. This is the standard an accredited verifier works to when it checks the pack you prepare.",
    tags: ["assurance"],
  },
  {
    name: "GHG Protocol Corporate Standard",
    scope: "Scopes 1 and 2",
    body: "The accounting and reporting standard behind the scope structure used throughout this workspace, including the control and equity-share approaches to consolidation.",
    tags: ["inventory", "scope 1", "scope 2"],
  },
  {
    name: "GHG Protocol Scope 3 Standard",
    scope: "Scope 3, 15 categories",
    body: "Corporate value chain accounting and reporting. Defines the fifteen upstream and downstream categories and the calculation methods available for each.",
    tags: ["scope 3", "value chain"],
  },
  {
    name: "GHG Protocol Scope 2 Guidance",
    scope: "Purchased energy",
    body: "Location-based and market-based methods for purchased electricity, steam, heat and cooling, and the quality criteria contractual instruments have to meet.",
    tags: ["scope 2", "electricity"],
  },
  {
    name: "IPCC AR6",
    scope: "Global warming potentials",
    body: "Source of the 100-year global warming potentials applied to every non-CO₂ gas in this workspace, including the refrigerant factors.",
    tags: ["gwp", "factors"],
  },
  {
    name: "CCTS — Carbon Credit Trading Scheme",
    scope: "India, compliance market",
    body: "India's compliance carbon market framework, covering obligated entities, intensity targets and the issue and trading of carbon credit certificates.",
    tags: ["india", "compliance", "credits"],
  },
  {
    name: "SEBI BRSR",
    scope: "India, disclosure",
    body: "Business Responsibility and Sustainability Reporting, the disclosure format listed Indian companies report against, including its energy and emissions principles.",
    tags: ["india", "disclosure"],
  },
  {
    name: "CEA CO₂ Baseline Database",
    scope: "India, grid factors",
    body: "The Central Electricity Authority's published baseline database, the usual source for an Indian grid emission factor.",
    tags: ["india", "factors", "electricity"],
  },
  {
    name: "EPA eGRID",
    scope: "United States, grid factors",
    body: "The Emissions & Generation Resource Integrated Database, which gives US grid emission rates by subregion as well as a national average.",
    tags: ["united states", "factors", "electricity"],
  },
  {
    name: "Section 45Q",
    scope: "United States, tax credit",
    body: "The US tax credit for carbon oxide sequestration, relevant wherever a capture or storage project is being costed against credit revenue.",
    tags: ["united states", "credits"],
  },
  {
    name: "UK DESNZ conversion factors",
    scope: "Cross-border activity",
    body: "The annually published UK conversion factors, widely used as a fallback for transport, waste and water activities where no local factor exists.",
    tags: ["factors", "transport"],
  },
];

export function MethodologyLibrary() {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"standards" | "factors" | "scoring">("standards");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return METHODS;
    return METHODS.filter((m) =>
      [m.name, m.scope, m.body, ...m.tags].join(" ").toLowerCase().includes(needle),
    );
  }, [q]);

  const factors = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return FACTORS;
    return FACTORS.filter((f) =>
      [f.label, f.category, f.source, f.unit].join(" ").toLowerCase().includes(needle),
    );
  }, [q]);

  return (
    <>
      <PageHead path="/methodology" title="What every number here is measured against." />

      <section className={u.panel} data-reveal>
        <div className={u.panelHead}>
          <div className={u.btnRow} style={{ marginTop: 0 }}>
            {(["standards", "factors", "scoring"] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`${u.btn} ${tab === t ? "" : u.btnGhost}`}
                onClick={() => setTab(t)}
              >
                {t === "standards"
                  ? "Standards"
                  : t === "factors"
                    ? "Factor pack"
                    : "Scoring model"}
              </button>
            ))}
          </div>
          {tab !== "scoring" ? (
            <label className={u.field} style={{ minWidth: 230 }}>
              <span>Search</span>
              <input
                className={u.input}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="scope 3, india, electricity…"
              />
            </label>
          ) : null}
        </div>

        {tab === "standards" ? (
          filtered.length === 0 ? (
            <Empty>Nothing matches “{q}”.</Empty>
          ) : (
            <ul className={u.list}>
              {filtered.map((m) => (
                <li className={u.listItem} key={m.name}>
                  <span style={{ flex: 1 }}>
                    <div className={u.panelHead} style={{ marginBottom: 6 }}>
                      <strong>{m.name}</strong>
                      <span className={u.pill}>{m.scope}</span>
                    </div>
                    <span className={u.hint}>{m.body}</span>
                  </span>
                </li>
              ))}
            </ul>
          )
        ) : null}

        {tab === "factors" ? (
          <>
            <p className={u.notice}>
              <b>Indicative values.</b> Carried so the calculators work out of
              the box, with the source named on every line. They are not a
              licensed pack — replace them before anything is reported.
            </p>
            <div className={u.tableWrap}>
              <table className={u.table}>
                <thead>
                  <tr>
                    <th>Scope</th>
                    <th>Activity</th>
                    <th>Unit</th>
                    <th className={u.right}>{PACK_LABEL.IN}</th>
                    <th className={u.right}>{PACK_LABEL.US}</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {factors.map((f) => (
                    <tr key={f.key}>
                      <td className={u.num}>{f.scope}</td>
                      <td>
                        <strong>{f.label}</strong>
                        <br />
                        <span className={u.figureLabel}>{f.category}</span>
                      </td>
                      <td>{f.unit}</td>
                      <td className={`${u.num} ${u.right}`}>{f.value.IN}</td>
                      <td className={`${u.num} ${u.right}`}>{f.value.US}</td>
                      <td>
                        <span className={u.figureLabel}>{f.source}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}

        {tab === "scoring" ? (
          <>
            <p className={u.hint} style={{ marginBottom: 18 }}>
              Credit opportunities scores a project out of 100 from five
              inputs, then applies a haircut for how good the underlying data
              is. Nothing is weighted secretly.
            </p>
            <div className={u.tableWrap}>
              <table className={u.table}>
                <thead>
                  <tr>
                    <th>Criterion</th>
                    <th className={u.right}>Weight</th>
                    <th>Where it comes from</th>
                  </tr>
                </thead>
                <tbody>
                  {CRITERIA.map((c) => (
                    <tr key={c.key}>
                      <td>
                        <strong>{c.label}</strong>
                      </td>
                      <td className={`${u.num} ${u.right}`}>{c.weight}</td>
                      <td>
                        <span className={u.figureLabel}>{c.help}</span>
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td>
                      <strong>Baseline data strength</strong>
                    </td>
                    <td className={`${u.num} ${u.right}`}>{BASELINE_WEIGHT}</td>
                    <td>
                      <span className={u.figureLabel}>
                        Read from the inventory — the share of the site total
                        that is metered or invoiced. Not a slider.
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ul className={u.list} style={{ marginTop: 18 }}>
              {BANDS.map((b) => (
                <li className={u.listItem} key={b.name}>
                  <span className={u.num} style={{ minWidth: 48 }}>
                    {b.min}+
                  </span>
                  <span>
                    <strong>{b.name}</strong>
                    <br />
                    <span className={u.figureLabel}>{b.note}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
    </>
  );
}

const JOURNEY = [
  {
    step: "1",
    title: "Measure",
    href: "#/inventory",
    body: "Capture Scope 1, 2 and 3 activity data against the right factor pack for the country, with an evidence grade on every line. The grade is not decoration — it follows the number all the way to the credit score.",
    links: [
      { label: "GHG inventory", href: "#/inventory" },
      { label: "Documents", href: "#/documents" },
    ],
  },
  {
    step: "",
    title: "Compare",
    href: "#/baseline",
    body: "Put the calculated inventory next to whatever has already been reported, compute intensity against output, and run the screening checks that a verifier would run first.",
    links: [
      { label: "Baseline calculator", href: "#/baseline" },
      { label: "Portfolio", href: "#/portfolio" },
    ],
  },
  {
    step: "2",
    title: "Reduce",
    href: "#/add-project",
    body: "Add a capex project with its cost, its abatement and its operating saving. Payback and cost per tonne fall out immediately, before any credit revenue is assumed.",
    links: [{ label: "Add project", href: "#/add-project" }],
  },
  {
    step: "3",
    title: "Score the credit case",
    href: "#/credit-opportunities",
    body: "Methodology fit, additionality, monitoring and consents, weighted to 100, with the baseline's own data strength folded in and a haircut applied for estimated or proxy data.",
    links: [
      { label: "Credit opportunities", href: "#/credit-opportunities" },
      { label: "Permits & consents", href: "#/permits" },
    ],
  },
  {
    step: "4",
    title: "Verify",
    href: "#/tgs-review",
    body: "Run the readiness checks, close the gaps they expose, then hand the pack to a TGS reviewer and on to an accredited verifier under ISO 14064-3.",
    links: [{ label: "TGS review", href: "#/tgs-review" }],
  },
];

export function HowThisWorks() {
  return (
    <>
      <PageHead path="/how-this-works" title="Measure, compare, reduce, verify." />

      <p className={u.notice}>
        <b>Everything runs in this browser.</b> There is no account and no
        server: what you enter is saved to this device's local storage and
        goes nowhere else. Clearing it is one button, at the bottom of this
        page.
      </p>

      <ol className={u.list} style={{ counterReset: "none" }}>
        {JOURNEY.map((j) => (
          <li className={u.panel} data-reveal key={j.title} style={{ marginBottom: 18 }}>
            <div className={u.panelHead}>
              <h2 className={u.h2}>
                {j.step ? (
                  <span className={`${u.check} ${u.checkOn}`} style={{ marginRight: 10, display: "inline-grid" }}>
                    {j.step}
                  </span>
                ) : null}
                {j.title}
              </h2>
            </div>
            <p className={u.hint} style={{ maxWidth: "64ch" }}>
              {j.body}
            </p>
            <div className={u.btnRow}>
              {j.links.map((l, i) => (
                <a
                  key={l.href}
                  className={`${u.btn} ${i === 0 ? "" : u.btnGhost}`}
                  href={l.href}
                >
                  {l.label}
                </a>
              ))}
            </div>
          </li>
        ))}
      </ol>

      <section className={u.panel} data-reveal>
        <div className={u.panelHead}>
          <h2 className={u.h2}>Start over</h2>
        </div>
        <p className={u.hint}>
          Clears every site, line, project, document and permit from this
          device and restores the empty example site.
        </p>
        <div className={u.btnRow}>
          <button
            type="button"
            className={`${u.btn} ${u.btnGhost}`}
            onClick={() => {
              if (confirm("Clear the whole workspace on this device?")) {
                resetWorkspace();
              }
            }}
          >
            Clear workspace
          </button>
        </div>
      </section>
    </>
  );
}
