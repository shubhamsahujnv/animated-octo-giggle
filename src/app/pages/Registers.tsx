import { useState } from "react";
import u from "../ui.module.css";
import { Empty, Figures, PageHead, SitePicker } from "../parts";
import { uid, update, useStore, type Doc, type Permit } from "../store";

const DOC_KINDS = [
  "Electricity invoice",
  "Fuel delivery note",
  "Meter log",
  "Production record",
  "Freight manifest",
  "Waste transfer note",
  "Refrigerant service sheet",
  "Supplier declaration",
  "Other",
];

const DOC_STATUS: Doc["status"][] = ["missing", "received", "in review", "accepted"];

const statusTone = (s: string) =>
  s === "accepted" || s === "held"
    ? u.pillGood
    : s === "missing" || s === "expired" || s === "not started"
      ? u.pillBad
      : u.pillWarn;

export function Documents() {
  const st = useStore();
  const site = st.sites.find((s) => s.id === st.activeSite);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState(DOC_KINDS[0]);
  const [period, setPeriod] = useState("");

  if (!site) return null;
  const docs = st.docs.filter((d) => d.siteId === site.id);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    update((d) => ({
      ...d,
      docs: [
        ...d.docs,
        {
          id: uid(),
          siteId: site.id,
          title: title.trim(),
          kind,
          period: period.trim(),
          status: "received",
        },
      ],
    }));
    setTitle("");
    setPeriod("");
  };

  const cycle = (doc: Doc) =>
    update((d) => ({
      ...d,
      docs: d.docs.map((x) =>
        x.id === doc.id
          ? {
              ...x,
              status:
                DOC_STATUS[(DOC_STATUS.indexOf(x.status) + 1) % DOC_STATUS.length],
            }
          : x,
      ),
    }));

  return (
    <>
      <PageHead path="/documents" title="The evidence behind every line." />
      <SitePicker />

      <p className={u.notice}>
        <b>This is a register, not a store.</b> Record what evidence exists,
        who holds it and whether it has been accepted. Nothing is uploaded —
        the workspace runs entirely in your browser.
      </p>

      <Figures
        items={[
          { value: String(docs.length), label: "Documents on the register" },
          {
            value: String(docs.filter((d) => d.status === "accepted").length),
            label: "Accepted",
          },
          {
            value: String(docs.filter((d) => d.status === "missing").length),
            label: "Still missing",
          },
        ]}
      />

      <div className={u.cols} style={{ marginTop: 18 }}>
        <section className={u.panel} data-reveal>
          <div className={u.panelHead}>
            <h2 className={u.h2}>Register</h2>
            <p className={u.hint}>Click a status to move it along.</p>
          </div>
          {docs.length === 0 ? (
            <Empty>Nothing recorded yet.</Empty>
          ) : (
            <div className={u.tableWrap}>
              <table className={u.table}>
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Kind</th>
                    <th>Period</th>
                    <th>Status</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {docs.map((doc) => (
                    <tr key={doc.id}>
                      <td>
                        <strong>{doc.title}</strong>
                      </td>
                      <td>{doc.kind}</td>
                      <td>{doc.period || "—"}</td>
                      <td>
                        <button
                          type="button"
                          className={`${u.pill} ${statusTone(doc.status)}`}
                          style={{ cursor: "pointer" }}
                          onClick={() => cycle(doc)}
                        >
                          {doc.status}
                        </button>
                      </td>
                      <td className={u.right}>
                        <button
                          type="button"
                          className={u.linkBtn}
                          onClick={() =>
                            update((d) => ({
                              ...d,
                              docs: d.docs.filter((x) => x.id !== doc.id),
                            }))
                          }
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
            <h2 className={u.h2}>Record a document</h2>
          </div>
          <form onSubmit={add}>
            <div className={u.grid} style={{ gridTemplateColumns: "1fr" }}>
              <label className={u.field}>
                <span>Reference</span>
                <input
                  className={u.input}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="MSEDCL invoice 44821"
                  required
                />
              </label>
              <label className={u.field}>
                <span>Kind</span>
                <select
                  className={u.select}
                  value={kind}
                  onChange={(e) => setKind(e.target.value)}
                >
                  {DOC_KINDS.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label className={u.field}>
                <span>Period covered</span>
                <input
                  className={u.input}
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  placeholder="Apr–Jun"
                />
              </label>
            </div>
            <div className={u.btnRow}>
              <button className={u.btn} type="submit">
                Add to register
              </button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}

const PERMIT_STATUS: Permit["status"][] = [
  "not started",
  "applied",
  "held",
  "expired",
];

export function Permits() {
  const st = useStore();
  const site = st.sites.find((s) => s.id === st.activeSite);
  const [name, setName] = useState("");
  const [authority, setAuthority] = useState("");
  const [expires, setExpires] = useState("");

  if (!site) return null;
  const permits = st.permits.filter((p) => p.siteId === site.id);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    update((d) => ({
      ...d,
      permits: [
        ...d.permits,
        {
          id: uid(),
          siteId: site.id,
          name: name.trim(),
          authority: authority.trim(),
          status: "not started",
          expires: expires.trim(),
        },
      ],
    }));
    setName("");
    setAuthority("");
    setExpires("");
  };

  return (
    <>
      <PageHead path="/permits" title="What has to be in hand first." />
      <SitePicker />

      <p className={u.notice}>
        A credit does not survive a missing consent. Track what each project
        needs, who grants it and when it lapses — <b>Consents & ownership</b> on
        the scoring page reads directly from how complete this is.
      </p>

      <Figures
        items={[
          { value: String(permits.length), label: "Permits tracked" },
          {
            value: String(permits.filter((p) => p.status === "held").length),
            label: "Held",
          },
          {
            value: String(
              permits.filter((p) => p.status === "expired" || p.status === "not started")
                .length,
            ),
            label: "Expired or not started",
          },
        ]}
      />

      <div className={u.cols} style={{ marginTop: 18 }}>
        <section className={u.panel} data-reveal>
          <div className={u.panelHead}>
            <h2 className={u.h2}>Register</h2>
            <p className={u.hint}>Click a status to move it along.</p>
          </div>
          {permits.length === 0 ? (
            <Empty>Nothing tracked yet.</Empty>
          ) : (
            <div className={u.tableWrap}>
              <table className={u.table}>
                <thead>
                  <tr>
                    <th>Permit or consent</th>
                    <th>Authority</th>
                    <th>Expires</th>
                    <th>Status</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {permits.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.name}</strong>
                      </td>
                      <td>{p.authority || "—"}</td>
                      <td>{p.expires || "—"}</td>
                      <td>
                        <button
                          type="button"
                          className={`${u.pill} ${statusTone(p.status)}`}
                          style={{ cursor: "pointer" }}
                          onClick={() =>
                            update((d) => ({
                              ...d,
                              permits: d.permits.map((x) =>
                                x.id === p.id
                                  ? {
                                      ...x,
                                      status:
                                        PERMIT_STATUS[
                                          (PERMIT_STATUS.indexOf(x.status) + 1) %
                                            PERMIT_STATUS.length
                                        ],
                                    }
                                  : x,
                              ),
                            }))
                          }
                        >
                          {p.status}
                        </button>
                      </td>
                      <td className={u.right}>
                        <button
                          type="button"
                          className={u.linkBtn}
                          onClick={() =>
                            update((d) => ({
                              ...d,
                              permits: d.permits.filter((x) => x.id !== p.id),
                            }))
                          }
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
            <h2 className={u.h2}>Track a consent</h2>
          </div>
          <form onSubmit={add}>
            <div className={u.grid} style={{ gridTemplateColumns: "1fr" }}>
              <label className={u.field}>
                <span>Permit or consent</span>
                <input
                  className={u.input}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Consent to operate"
                  required
                />
              </label>
              <label className={u.field}>
                <span>Authority</span>
                <input
                  className={u.input}
                  value={authority}
                  onChange={(e) => setAuthority(e.target.value)}
                  placeholder="State pollution control board"
                />
              </label>
              <label className={u.field}>
                <span>Expires</span>
                <input
                  className={u.input}
                  value={expires}
                  onChange={(e) => setExpires(e.target.value)}
                  placeholder="2029-03-31"
                />
              </label>
            </div>
            <div className={u.btnRow}>
              <button className={u.btn} type="submit">
                Add to register
              </button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
