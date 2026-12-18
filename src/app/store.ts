/* The workspace's whole state.
 *
 * Everything lives in this browser — there is no account and no server, so
 * nothing you type here leaves the device. Reload-safe via localStorage,
 * shared across pages with useSyncExternalStore. */
import { useSyncExternalStore } from "react";
import { FACTOR_BY_KEY, type Pack, type Quality, type Scope } from "./factors";

const KEY = "tgs.workspace.v1";

export type Site = {
  id: string;
  name: string;
  pack: Pack;
  /** Production over the reporting year, for intensity. */
  output: number;
  outputUnit: string;
  year: number;
  /** What the business has published or reported so far, tCO2e. */
  reported: number | null;
};

export type Entry = {
  id: string;
  siteId: string;
  factorKey: string;
  qty: number;
  quality: Quality;
  note: string;
};

export type Project = {
  id: string;
  siteId: string;
  name: string;
  /** Capital cost in the site's currency, nominal. */
  capex: number;
  /** tCO2e avoided or removed each year. */
  abatement: number;
  /** Operating saving per year, same currency as capex. */
  saving: number;
  lifetime: number;
  methodology: string;
  /** Scored inputs, 0–4 each. */
  fit: number;
  additionality: number;
  monitoring: number;
  consent: number;
  quality: Quality;
};

export type Doc = {
  id: string;
  siteId: string;
  title: string;
  kind: string;
  period: string;
  status: "received" | "in review" | "accepted" | "missing";
};

export type Permit = {
  id: string;
  siteId: string;
  name: string;
  authority: string;
  status: "held" | "applied" | "not started" | "expired";
  expires: string;
};

export type State = {
  sites: Site[];
  entries: Entry[];
  projects: Project[];
  docs: Doc[];
  permits: Permit[];
  activeSite: string | null;
  /** Review packs the user has submitted, newest first. */
  submissions: { id: string; siteId: string; at: string; note: string }[];
};

export const uid = () => Math.random().toString(36).slice(2, 10);

function seed(): State {
  const siteId = uid();
  return {
    sites: [
      {
        id: siteId,
        name: "Plant 1 — example",
        pack: "IN",
        output: 48000,
        outputUnit: "tonne product",
        year: new Date().getFullYear() - 1,
        reported: null,
      },
    ],
    entries: [],
    projects: [],
    docs: [],
    permits: [],
    activeSite: siteId,
    submissions: [],
  };
}

function load(): State {
  if (typeof localStorage === "undefined") return seed();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw) as Partial<State>;
    const base = seed();
    return {
      ...base,
      ...parsed,
      sites: parsed.sites?.length ? parsed.sites : base.sites,
      activeSite: parsed.activeSite ?? (parsed.sites?.[0]?.id ?? base.activeSite),
    };
  } catch {
    return seed();
  }
}

let state: State = load();
const listeners = new Set<() => void>();

function emit() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* Private mode, quota — the session still works, it just won't persist. */
  }
  for (const fn of listeners) fn();
}

export function update(fn: (draft: State) => State) {
  state = fn(state);
  emit();
}

export function resetWorkspace() {
  state = seed();
  emit();
}

export function useStore(): State {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
    () => state,
  );
}

/* ── Derived ──────────────────────────────────────────────────────────── */

export type ScopeTotals = Record<Scope, number>;

/** tCO2e for one entry. Factors are kgCO2e per unit. */
export function entryTonnes(entry: Entry, pack: Pack): number {
  const factor = FACTOR_BY_KEY.get(entry.factorKey);
  if (!factor) return 0;
  return (entry.qty * factor.value[pack]) / 1000;
}

export function siteTotals(st: State, siteId: string): {
  byScope: ScopeTotals;
  total: number;
  lines: number;
  /** Share of the total that is metered or invoiced. */
  evidenced: number;
} {
  const site = st.sites.find((s) => s.id === siteId);
  const byScope: ScopeTotals = { 1: 0, 2: 0, 3: 0 };
  let total = 0;
  let strong = 0;
  let lines = 0;
  if (!site) return { byScope, total, lines, evidenced: 0 };

  for (const e of st.entries) {
    if (e.siteId !== siteId) continue;
    const factor = FACTOR_BY_KEY.get(e.factorKey);
    if (!factor) continue;
    const t = entryTonnes(e, site.pack);
    byScope[factor.scope] += t;
    total += t;
    lines += 1;
    if (e.quality === "metered" || e.quality === "invoiced") strong += t;
  }
  return { byScope, total, lines, evidenced: total > 0 ? strong / total : 0 };
}
