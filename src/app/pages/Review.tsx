import { useState } from "react";
import u from "../ui.module.css";
import { Figures, PageHead, SitePicker } from "../parts";
import { fmt } from "../format";
import { siteTotals, uid, update, useStore } from "../store";
import { scoreProject } from "../scoring";

export function TgsReview() {
  const st = useStore();
  const site = st.sites.find((s) => s.id === st.activeSite);
  const [note, setNote] = useState("");

  if (!site) return null;

  const totals = siteTotals(st, site.id);
  const projects = st.projects.filter((p) => p.siteId === site.id);
  const docs = st.docs.filter((d) => d.siteId === site.id);
  const permits = st.permits.filter((p) => p.siteId === site.id);
  const scored = projects.filter(
    (p) => scoreProject(p, totals.evidenced).total >= 45,
  );

  const checks = [
    {
      ok: totals.lines >= 5,
      label: "Inventory covers more than a handful of lines",
      note: `${totals.lines} line${totals.lines === 1 ? "" : "s"} captured`,
    },
    {
      ok: totals.byScope[1] > 0 && totals.byScope[2] > 0,
      label: "Scope 1 and Scope 2 both present",
      note:
        totals.byScope[1] > 0 && totals.byScope[2] > 0
          ? "Both scopes have data"
          : "One of the two is empty",
    },
    {
      ok: totals.byScope[3] > 0,
      label: "Scope 3 started",
      note: totals.byScope[3] > 0 ? `${fmt(totals.byScope[3])} tCO₂e` : "Nothing yet",
    },
    {
      ok: totals.evidenced >= 0.6,
      label: "Evidence grade holds up",
      note: `${fmt(totals.evidenced * 100, 0)}% metered or invoiced`,
    },
    {
      ok: site.output > 0,
      label: "Output recorded for intensity",
      note: site.output > 0 ? `${fmt(site.output, 0)} ${site.outputUnit}` : "Not set",
    },
    {
      ok: docs.filter((d) => d.status === "accepted").length > 0,
      label: "At least some evidence accepted",
      note: `${docs.filter((d) => d.status === "accepted").length} of ${docs.length} accepted`,
    },
    {
      ok: projects.length === 0 || permits.length > 0,
      label: "Consents tracked for the projects",
      note:
        projects.length === 0
          ? "No projects to consent"
          : `${permits.length} permit${permits.length === 1 ? "" : "s"} tracked`,
    },
  ];
  const passed = checks.filter((c) => c.ok).length;
  const ready = passed === checks.length;

  const submissions = st.submissions.filter((s) => s.siteId === site.id);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    update((d) => ({
      ...d,
      submissions: [
        {
          id: uid(),
          siteId: site.id,
          at: new Date().toISOString(),
          note: note.trim(),
        },
        ...d.submissions,
      ],
    }));
    setNote("");
  };

  return (
    <>
      <PageHead path="/tgs-review" title="Hand over something complete." />
      <SitePicker />

      <Figures
        items={[
          { value: `${passed}/${checks.length}`, label: "Readiness checks passed" },
          { value: fmt(totals.total), label: "Total tCO₂e in the pack" },
          { value: String(projects.length), label: "Projects included" },
          { value: String(scored.length), label: "Projects scoring 45 or better" },
        ]}
      />

      <div className={u.cols} style={{ marginTop: 18 }}>
        <section className={u.panel} data-reveal>
          <div className={u.panelHead}>
            <h2 className={u.h2}>Readiness</h2>
            <span
              className={`${u.pill} ${ready ? u.pillGood : u.pillWarn}`}
            >
              {ready ? "Ready to send" : "Gaps to close"}
            </span>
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
              <h2 className={u.h2}>Prepare the pack</h2>
            </div>
            <p className={u.hint}>
              This marks the pack ready and records it below. Sending it to a
              TGS reviewer happens over email — the workspace has no server and
              nothing here leaves your browser.
            </p>
            <form onSubmit={submit}>
              <label className={u.field} style={{ marginTop: 14 }}>
                <span>Note for the reviewer</span>
                <input
                  className={u.input}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Scope 3 category 1 still partial"
                />
              </label>
              <div className={u.btnRow}>
                <button className={`${u.btn} ${ready ? "" : u.btnGhost}`} type="submit">
                  Mark pack ready
                </button>
                <a className={`${u.btn} ${u.btnGhost}`} href="#/#contact">
                  Contact TGS
                </a>
              </div>
            </form>
          </section>

          <section className={u.panel} data-reveal>
            <div className={u.panelHead}>
              <h2 className={u.h2}>Prepared packs</h2>
            </div>
            {submissions.length === 0 ? (
              <p className={u.empty}>Nothing prepared yet.</p>
            ) : (
              <ul className={u.list}>
                {submissions.map((sub) => (
                  <li className={u.listItem} key={sub.id}>
                    <span style={{ flex: 1 }}>
                      <strong>
                        {new Date(sub.at).toLocaleString("en-GB", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </strong>
                      <br />
                      <span className={u.figureLabel}>
                        {sub.note || "No note"}
                      </span>
                    </span>
                    <button
                      type="button"
                      className={u.linkBtn}
                      onClick={() =>
                        update((d) => ({
                          ...d,
                          submissions: d.submissions.filter((x) => x.id !== sub.id),
                        }))
                      }
                    >
                      Remove
                    </button>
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
