import { QUALITY, type Quality } from "./factors";
import type { Project } from "./store";

/* How a credit pathway is scored, stated openly so anyone can argue with it.
 * Five criteria, 0–4 each, weighted to 100, then a haircut for how good the
 * underlying data is. */
export const CRITERIA = [
  {
    key: "fit" as const,
    weight: 25,
    label: "Methodology fit",
    help: "Does an approved methodology cover this activity, at this scale, in this jurisdiction?",
    levels: [
      "No methodology covers it",
      "A methodology exists but the fit is poor",
      "Fits with deviations to justify",
      "Fits, with one open question",
      "Clean fit to an approved methodology",
    ],
  },
  {
    key: "additionality" as const,
    weight: 25,
    label: "Additionality",
    help: "Would this have happened anyway — on regulation, payback or common practice?",
    levels: [
      "Required by law or already standard practice",
      "Likely to happen without credits",
      "Marginal without credit revenue",
      "Unlikely without credit revenue",
      "Clearly dependent on credit revenue",
    ],
  },
  {
    key: "monitoring" as const,
    weight: 20,
    label: "Monitoring plan",
    help: "Can the abatement be measured, continuously, by something other than a spreadsheet?",
    levels: [
      "No plan",
      "Periodic manual readings only",
      "Partial metering",
      "Metered, with gaps in coverage",
      "Fully metered and logged",
    ],
  },
  {
    key: "consent" as const,
    weight: 15,
    label: "Consents & ownership",
    help: "Are permits held and is the right to the credit unambiguous?",
    levels: [
      "Neither in place",
      "Ownership unclear",
      "Applied for, not granted",
      "Granted, ownership being papered",
      "Held, ownership documented",
    ],
  },
] as const;

export const BASELINE_WEIGHT = 15;

export type Score = {
  total: number;
  /** Per-criterion contribution, before the haircut. */
  parts: { label: string; earned: number; weight: number }[];
  haircut: number;
  band: { name: string; note: string; tone: "high" | "mid" | "low" | "none" };
};

export const BANDS = [
  {
    min: 70,
    name: "Likely eligible",
    note: "A clear methodology fits, the baseline is defensible and additionality holds up.",
    tone: "high" as const,
  },
  {
    min: 45,
    name: "Conditionally eligible",
    note: "A pathway exists, but monitoring, consent or data gaps need closing first.",
    tone: "mid" as const,
  },
  {
    min: 20,
    name: "Unlikely eligible",
    note: "The project abates real emissions, yet the credit case is weak as scoped.",
    tone: "low" as const,
  },
  {
    min: 0,
    name: "Not a credit route",
    note: "Worth doing for the abatement. It is not worth taking to a registry as scoped.",
    tone: "none" as const,
  },
];

/** `evidenced` is the share of the site inventory that is metered or invoiced. */
export function scoreProject(project: Project, evidenced: number): Score {
  const parts: Score["parts"] = CRITERIA.map((c) => ({
    label: c.label,
    weight: c.weight,
    earned: (Math.min(4, Math.max(0, project[c.key])) / 4) * c.weight,
  }));

  // The baseline's own strength is not a slider — it comes from the inventory.
  parts.push({
    label: "Baseline data strength",
    weight: BASELINE_WEIGHT,
    earned: evidenced * BASELINE_WEIGHT,
  });

  const raw = parts.reduce((a, p) => a + p.earned, 0);
  const haircut = QUALITY[project.quality as Quality].haircut;
  const total = Math.round(raw * haircut);
  const band = BANDS.find((b) => total >= b.min) ?? BANDS[BANDS.length - 1];

  return { total, parts, haircut, band };
}

/** Simple, undiscounted payback in years. Null when it never pays back. */
export function payback(project: Project, creditPrice: number): number | null {
  const annual = project.saving + project.abatement * creditPrice;
  if (annual <= 0 || project.capex <= 0) return null;
  return project.capex / annual;
}

export function abatementCost(project: Project): number | null {
  const lifetimeAbatement = project.abatement * project.lifetime;
  if (lifetimeAbatement <= 0) return null;
  return (project.capex - project.saving * project.lifetime) / lifetimeAbatement;
}
