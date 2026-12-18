import { useCallback, useRef } from "react";
import s from "./Sections.module.css";
import { useReveal } from "../lib/useReveal";
import { useMagnetic } from "../lib/useMagnetic";
import { Counter } from "./Counter";
import { Logo } from "./Logo";

/* ── Content ──────────────────────────────────────────────────────────── */

const STANDARDS = [
  "ISO 14064-1:2018",
  "GHG Protocol",
  "IPCC AR6",
  "CCTS",
  "SEBI BRSR",
  "EPA eGRID",
  "Section 45Q",
  "CEA factors",
  "UK DESNZ",
  "ISO 14064-3",
];

const PILLARS = [
  {
    n: "01",
    title: "Carbon accounting",
    body: "Capture Scope 1, 2 and 3 activity data with country-specific factors, evidence attached and data quality tracked on every line.",
    link: "Build inventory",
    href: "#contact",
  },
  {
    n: "02",
    title: "Baseline screening",
    body: "Compare reported emissions against the calculated inventory and expose missing, stale or inconsistent data before anyone else finds it.",
    link: "Compare baseline",
    href: "#contact",
  },
  {
    n: "03",
    title: "Net-Low",
    body: "Connect employees to measurable sustainability activities — evidence, challenges and company reporting in one loop.",
    link: "Open Net-Low",
    href: "#netlow",
  },
  {
    n: "04",
    title: "TGS review",
    body: "Submit the draft, resolve discrepancies with our reviewers and move approved information toward a client-ready report.",
    link: "Submit for review",
    href: "#contact",
  },
  {
    n: "05",
    title: "The Baseline Journal",
    body: "Field notes on measurement, credit eligibility and reporting, written by TGS and invited voices from industry. Contributors welcome.",
    link: "Read the journal",
    href: "#journal",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Measure",
    body: "Collect bills, fuel logs, process data and value-chain inputs against the right emission factors for each site.",
  },
  {
    n: "02",
    title: "Compare",
    body: "Check totals, data quality, intensity and reporting gaps — so the number you publish is the number you can defend.",
  },
  {
    n: "03",
    title: "Reduce",
    body: "Connect capex projects to cost, abatement and credit potential, with payback, NPV and IRR modelled both ways.",
  },
  {
    n: "04",
    title: "Verify",
    body: "Send evidence and draft outputs through TGS review, then on to an accredited verifier under ISO 14064-3.",
  },
];

const STATS: {
  value: string;
  count?: number;
  sup?: string;
  label: string;
}[] = [
  { value: "1–3", label: "Emission scopes captured in a single connected inventory" },
  { value: "15", count: 15, label: "Scope 3 categories covered, not just the convenient ones" },
  { value: "2", count: 2, label: "Full factor packs maintained for India and the United States" },
  { value: "AR6", sup: "IPCC", label: "100-year global warming potentials throughout" },
];

const BANDS = [
  {
    score: "70–100",
    from: 70,
    to: 100,
    name: "Likely eligible",
    note: "A clear methodology fits, the baseline is defensible and additionality holds up.",
    tone: "high",
  },
  {
    score: "45–69",
    from: 45,
    to: 69,
    name: "Conditionally eligible",
    note: "A pathway exists, but monitoring, consent or data gaps need closing first.",
    tone: "mid",
  },
  {
    score: "20–44",
    from: 20,
    to: 44,
    name: "Unlikely eligible",
    note: "The project abates real emissions, yet the credit case is weak as scoped.",
    tone: "low",
  },
  {
    score: "0–19",
    from: 0,
    to: 19,
    name: "No pathway found",
    note: "No approved methodology covers it today. We say so, instead of billing you to find out.",
    tone: "low",
  },
];

const TOPICS = [
  {
    meta: "Measurement",
    title: "What a defensible inventory actually contains",
    body: "Activity data, factor provenance, uncertainty and the evidence trail a verifier will ask for.",
  },
  {
    meta: "Credit eligibility",
    title: "Reading a methodology before you build",
    body: "How baselines, additionality and monitoring plans decide a project's credit case years in advance.",
  },
  {
    meta: "Reporting",
    title: "BRSR, CCTS and the US stack",
    body: "What changes between reporting regimes, and what stays the same once the data is clean.",
  },
];

const FOOTER_COLS = [
  {
    title: "Workspace",
    links: [
      ["Portfolio", "#/portfolio"],
      ["GHG inventory", "#/inventory"],
      ["Baseline calculator", "#/baseline"],
      ["Documents", "#/documents"],
      ["Permits & consents", "#/permits"],
    ],
  },
  {
    title: "Credits",
    links: [
      ["Add project", "#/add-project"],
      ["Credit opportunities", "#/credit-opportunities"],
      ["TGS review", "#/tgs-review"],
      ["Methodology library", "#/methodology"],
      ["How this works", "#/how-this-works"],
    ],
  },
  {
    title: "Journal",
    links: [
      ["The Baseline Journal", "#journal"],
      ["Authors", "#journal"],
      ["Blog FAQ", "#journal"],
      ["Write for us", "#journal"],
    ],
  },
  {
    title: "Company",
    links: [
      ["About TheGreensolve", "#platform"],
      ["Partners", "#platform"],
      ["Book a demo", "#contact"],
      ["How it works", "#process"],
    ],
  },
  {
    title: "Contact",
    links: [
      ["info@thegreensolve.com", "mailto:info@thegreensolve.com"],
      ["media@thegreensolve.com", "mailto:media@thegreensolve.com"],
    ],
  },
] as const;

const YEAR = new Date().getFullYear();

/* ── Pieces ───────────────────────────────────────────────────────────── */

function ArrowIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
      <path
        d="M2.5 10.5 10.5 2.5M4 2.5h6.5V9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SectionHead({
  eyebrow,
  lead,
  trail,
  deck,
}: {
  eyebrow: string;
  lead: string;
  trail: string;
  deck: string;
}) {
  return (
    <div className={s.head}>
      <div>
        <p className={s.eyebrow} data-reveal>
          {eyebrow}
        </p>
        <h2 className={s.h2}>
          <span className={s.line} data-reveal="raw">
            <span className={s.lineInner}>{lead}</span>
          </span>
          <span className={`${s.line} ${s.lineMuted}`} data-reveal="raw">
            <span className={s.lineInner}>{trail}</span>
          </span>
        </h2>
      </div>
      <p className={s.deck} data-reveal>
        {deck}
      </p>
    </div>
  );
}

export function Marquee() {
  const row = (
    <span className={s.marqueeItem} aria-hidden="true">
      {STANDARDS.map((x) => (
        <span key={x}>{x}</span>
      ))}
    </span>
  );
  return (
    <div className={s.marquee}>
      <div className={s.marqueeTrack}>
        {row}
        {row}
      </div>
      <p className="sr-only">
        Aligned to {STANDARDS.join(", ")}.
      </p>
    </div>
  );
}

export function Platform() {
  const ref = useReveal<HTMLElement>(70);
  const calm = useRef<boolean | null>(null);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (calm.current === null) {
      calm.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    if (calm.current || e.pointerType === "touch") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -6;
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 6;
    el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(6px)`;
  }, []);

  const onPointerLeave = useCallback((e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.transform = "";
  }, []);

  return (
    <section className={`${s.section} ${s.platform}`} id="platform" ref={ref}>
      <div className={s.inner}>
        <SectionHead
          eyebrow="The platform"
          lead="One platform."
          trail="Five connected actions."
          deck="Built for manufacturers that need clear calculations, connected actions and reviewable evidence — not another disconnected dashboard."
        />
        <div className={`${s.cards} ${s.cards5}`}>
          {PILLARS.map((p) => (
            <article
              className={s.card}
              key={p.n}
              data-reveal
              onPointerMove={onPointerMove}
              onPointerLeave={onPointerLeave}
            >
              <span className={s.cardNum}>{p.n}</span>
              <h3 className={s.cardTitle}>{p.title}</h3>
              <p className={s.cardBody}>{p.body}</p>
              <a className={s.cardLink} href={p.href}>
                {p.link} <ArrowIcon />
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Process() {
  const ref = useReveal<HTMLElement>(110);
  return (
    <section
      className={`${s.section} ${s.process}`}
      id="process"
      ref={ref}
      data-surface="light"
    >
      <div className={s.inner}>
        <SectionHead
          eyebrow="How it works"
          lead="From raw data"
          trail="to verified action."
          deck="Four steps, one thread. Every number keeps its source, its factor and its reviewer from the first bill to the final report."
        />
        <div className={s.steps}>
          {STEPS.map((st) => (
            <div className={s.step} key={st.n} data-reveal>
              <span className={s.stepIndex}>{st.n}</span>
              <h3 className={s.stepTitle}>{st.title}</h3>
              <p className={s.stepBody}>{st.body}</p>
              <div className={s.stepBar} aria-hidden="true">
                <i />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Stats() {
  const ref = useReveal<HTMLElement>(90);
  return (
    <section className={`${s.section} ${s.stats}`} id="baseline" ref={ref}>
      <div className={s.inner}>
        <div className={s.statGrid}>
          {STATS.map((st) => (
            <div className={s.stat} key={st.label} data-reveal>
              <span className={s.statValue}>
                {st.count !== undefined ? <Counter to={st.count} /> : st.value}
                {st.sup ? <sup>{st.sup}</sup> : null}
              </span>
              <span className={s.statLabel}>{st.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Eligibility() {
  const ref = useReveal<HTMLElement>(80);
  return (
    <section className={`${s.section} ${s.eligibility}`} id="eligibility" ref={ref}>
      <div className={s.inner}>
        <SectionHead
          eyebrow="Credit opportunities"
          lead="Score a project"
          trail="before you fund it."
          deck="Add a capex project and the calculator scores its credit pathway from 0 to 100, with the haircuts applied for estimated or proxy data."
        />
        <div className={s.bands}>
          {BANDS.map((b) => (
            <div className={s.band} key={b.name} data-reveal>
              <span className={s.bandScore}>{b.score}</span>
              <div>
                <h3 className={s.bandName}>{b.name}</h3>
                <p className={s.bandNote}>{b.note}</p>
              </div>
              <span className={s.bandDot} data-tone={b.tone} aria-hidden="true" />
              <span
                className={s.bandBar}
                aria-hidden="true"
                style={
                  {
                    "--from": `${b.from}%`,
                    "--span": `${b.to - b.from}%`,
                  } as React.CSSProperties
                }
              />
            </div>
          ))}
        </div>
        <p className={s.disclaimer} data-reveal>
          This is a screening aid, not a legal or regulatory determination.
          Factor sources and programme rules last verified August 2026.
        </p>
      </div>
    </section>
  );
}

export function Journal() {
  const ref = useReveal<HTMLElement>(90);
  return (
    <section className={`${s.section} ${s.journal}`} id="journal" ref={ref}>
      <div className={s.inner}>
        <SectionHead
          eyebrow="The Baseline Journal"
          lead="Field notes"
          trail="from the shop floor."
          deck="What we keep writing about: measurement that survives audit, credit eligibility before capex, and reporting across two regimes."
        />
        <div className={s.posts}>
          {TOPICS.map((t) => (
            <article className={s.post} key={t.title} data-reveal>
              <span className={s.postMeta}>{t.meta}</span>
              <h3 className={s.postTitle}>{t.title}</h3>
              <p className={s.postBody}>{t.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Netlow() {
  const ref = useReveal<HTMLElement>(90);
  return (
    <section className={`${s.section} ${s.eligibility}`} id="netlow" ref={ref}>
      <div className={s.inner}>
        <SectionHead
          eyebrow="Net-Low"
          lead="Reporting that"
          trail="reaches the floor."
          deck="Targets set in a boardroom are met on a shop floor. Net-Low connects employees to measurable activities, collects the evidence, and feeds it straight back into company reporting."
        />
        <div className={s.cards}>
          {[
            ["Activities", "Measurable actions per site, scoped to what that team actually controls."],
            ["Evidence", "Photos, readings and logs captured at source, timestamped and attributable."],
            ["Challenges", "Teams and sites compared on intensity, not on who shouts loudest."],
            ["Reporting", "Verified participation data flows into the same inventory as everything else."],
          ].map(([title, body], i) => (
            <article className={s.card} key={title} data-reveal>
              <span className={s.cardNum}>{String(i + 1).padStart(2, "0")}</span>
              <h3 className={s.cardTitle}>{title}</h3>
              <p className={s.cardBody}>{body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CallToAction() {
  const ref = useReveal<HTMLElement>(110);
  const magnet = useMagnetic(0.22);
  return (
    <section className={`${s.section} ${s.cta}`} id="contact" ref={ref}>
      <div className={s.ctaInner}>
        <h2 className={s.ctaTitle} data-reveal>
          Tell us your sector,
          <br />
          <em>sites and reporting year.</em>
        </h2>
        <p className={s.ctaCopy} data-reveal>
          We will identify what data to collect first, which factor pack applies,
          and where your inventory is most likely to fail review.
        </p>
        <div className={s.ctaRow} data-reveal>
          <a
            className={s.btn}
            href="mailto:info@thegreensolve.com?subject=Book%20a%20demo"
            {...magnet}
          >
            Book a demo
          </a>
          <a className={`${s.btn} ${s.btnGhost}`} href="#platform" {...magnet}>
            Start carbon accounting
          </a>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <div className={s.footerGrid}>
          <div className={s.footerBrand}>
            <Logo className={s.footerLogo} word="thegreensolve" />
            <p className={s.footerTag}>
              Baseline by TheGreensolve — carbon intelligence for manufacturers
              in India and the United States.
            </p>
          </div>
          {FOOTER_COLS.map((col) => (
            <div className={s.footerCol} key={col.title}>
              <h3>{col.title}</h3>
              <ul>
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <a href={href}>{label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className={s.footerBase}>
          <p className={s.note}>
            Carbon credits do not eliminate emissions and should be used as part
            of a broader decarbonisation strategy.
          </p>
          <p>© {YEAR} TheGreensolve. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
