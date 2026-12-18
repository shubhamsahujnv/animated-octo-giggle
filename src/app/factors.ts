/* Emission factors.
 *
 * These are INDICATIVE public reference values, carried so the calculators
 * work out of the box. They are not a licensed factor pack and they are not
 * the numbers TheGreensolve maintains for clients — every screen that uses
 * them says so. Swap this file for your own pack and nothing else changes.
 *
 * Units are kgCO2e per unit of activity. Sources are named per factor so a
 * reviewer can trace any line back.
 */

export type Pack = "IN" | "US";
export type Scope = 1 | 2 | 3;

export type Factor = {
  key: string;
  scope: Scope;
  category: string;
  label: string;
  unit: string;
  /** kgCO2e per unit. */
  value: Record<Pack, number>;
  source: string;
};

export const PACK_LABEL: Record<Pack, string> = {
  IN: "India",
  US: "United States",
};

export const FACTORS: Factor[] = [
  /* ── Scope 1 — direct ─────────────────────────────────────────────── */
  {
    key: "diesel",
    scope: 1,
    category: "Stationary & mobile combustion",
    label: "Diesel",
    unit: "litre",
    value: { IN: 2.68, US: 2.68 },
    source: "IPCC AR6 / DEFRA-equivalent, indicative",
  },
  {
    key: "petrol",
    scope: 1,
    category: "Stationary & mobile combustion",
    label: "Petrol / gasoline",
    unit: "litre",
    value: { IN: 2.31, US: 2.31 },
    source: "IPCC AR6 / DEFRA-equivalent, indicative",
  },
  {
    key: "natural-gas",
    scope: 1,
    category: "Stationary combustion",
    label: "Natural gas",
    unit: "m³",
    value: { IN: 2.02, US: 2.02 },
    source: "IPCC AR6 default, indicative",
  },
  {
    key: "lpg",
    scope: 1,
    category: "Stationary combustion",
    label: "LPG",
    unit: "litre",
    value: { IN: 1.51, US: 1.51 },
    source: "IPCC AR6 default, indicative",
  },
  {
    key: "furnace-oil",
    scope: 1,
    category: "Stationary combustion",
    label: "Furnace oil",
    unit: "litre",
    value: { IN: 3.17, US: 3.17 },
    source: "IPCC AR6 default, indicative",
  },
  {
    key: "coal",
    scope: 1,
    category: "Stationary combustion",
    label: "Coal, bituminous",
    unit: "kg",
    value: { IN: 2.42, US: 2.42 },
    source: "IPCC AR6 default, indicative",
  },
  {
    key: "refrigerant-r410a",
    scope: 1,
    category: "Fugitive emissions",
    label: "Refrigerant R-410A top-up",
    unit: "kg",
    value: { IN: 2256, US: 2256 },
    source: "IPCC AR6 GWP100, indicative",
  },

  /* ── Scope 2 — purchased energy ───────────────────────────────────── */
  {
    key: "grid-electricity",
    scope: 2,
    category: "Purchased electricity",
    label: "Grid electricity",
    unit: "kWh",
    value: { IN: 0.716, US: 0.371 },
    source: "CEA CO2 baseline (IN) / EPA eGRID national average (US), indicative",
  },
  {
    key: "purchased-steam",
    scope: 2,
    category: "Purchased heat & steam",
    label: "Purchased steam",
    unit: "kWh",
    value: { IN: 0.27, US: 0.25 },
    source: "GHG Protocol Scope 2 guidance, indicative",
  },

  /* ── Scope 3 — value chain ────────────────────────────────────────── */
  {
    key: "freight-road",
    scope: 3,
    category: "4 · Upstream transport & distribution",
    label: "Road freight, HGV",
    unit: "tonne-km",
    value: { IN: 0.11, US: 0.11 },
    source: "UK DESNZ-equivalent, indicative",
  },
  {
    key: "freight-rail",
    scope: 3,
    category: "4 · Upstream transport & distribution",
    label: "Rail freight",
    unit: "tonne-km",
    value: { IN: 0.028, US: 0.028 },
    source: "UK DESNZ-equivalent, indicative",
  },
  {
    key: "freight-sea",
    scope: 3,
    category: "4 · Upstream transport & distribution",
    label: "Sea freight, container",
    unit: "tonne-km",
    value: { IN: 0.016, US: 0.016 },
    source: "UK DESNZ-equivalent, indicative",
  },
  {
    key: "freight-air",
    scope: 3,
    category: "4 · Upstream transport & distribution",
    label: "Air freight",
    unit: "tonne-km",
    value: { IN: 0.6, US: 0.6 },
    source: "UK DESNZ-equivalent, indicative",
  },
  {
    key: "business-travel-air",
    scope: 3,
    category: "6 · Business travel",
    label: "Air travel, short haul",
    unit: "passenger-km",
    value: { IN: 0.15, US: 0.15 },
    source: "UK DESNZ-equivalent, indicative",
  },
  {
    key: "commuting-car",
    scope: 3,
    category: "7 · Employee commuting",
    label: "Car commute, average",
    unit: "passenger-km",
    value: { IN: 0.17, US: 0.19 },
    source: "UK DESNZ / EPA-equivalent, indicative",
  },
  {
    key: "waste-landfill",
    scope: 3,
    category: "5 · Waste generated in operations",
    label: "Mixed waste to landfill",
    unit: "tonne",
    value: { IN: 450, US: 450 },
    source: "IPCC waste model default, indicative",
  },
  {
    key: "water-supply",
    scope: 3,
    category: "1 · Purchased goods & services",
    label: "Water supply",
    unit: "m³",
    value: { IN: 0.15, US: 0.15 },
    source: "UK DESNZ-equivalent, indicative",
  },
  {
    key: "steel",
    scope: 3,
    category: "1 · Purchased goods & services",
    label: "Steel, primary",
    unit: "tonne",
    value: { IN: 2200, US: 1850 },
    source: "Worldsteel-equivalent industry average, indicative",
  },
  {
    key: "cement",
    scope: 3,
    category: "1 · Purchased goods & services",
    label: "Cement, OPC",
    unit: "tonne",
    value: { IN: 700, US: 820 },
    source: "GCCA-equivalent industry average, indicative",
  },
];

export const FACTOR_BY_KEY = new Map(FACTORS.map((f) => [f.key, f]));

/** Evidence strength per line, and the haircut it earns in credit scoring. */
export const QUALITY = {
  metered: { label: "Metered", haircut: 1 },
  invoiced: { label: "Invoiced", haircut: 0.96 },
  estimated: { label: "Estimated", haircut: 0.9 },
  proxy: { label: "Proxy / industry average", haircut: 0.78 },
} as const;

export type Quality = keyof typeof QUALITY;
export const QUALITY_KEYS = Object.keys(QUALITY) as Quality[];
