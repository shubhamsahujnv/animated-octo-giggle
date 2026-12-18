/** Every workspace module, in the order the tab bar shows them. */
export type Route = {
  /** Hash path, without the leading "#". */
  path: string;
  label: string;
  /** Position in the four-step credit journey, if it is one of them. */
  step?: 1 | 2 | 3 | 4;
  /** Pinned to the right of the bar, styled as an action. */
  pin?: "dark" | "gold";
  blurb: string;
};

export const ROUTES: Route[] = [
  { path: "/", label: "Home", blurb: "Back to thegreensolve.com" },
  {
    path: "/portfolio",
    label: "Portfolio",
    blurb: "Every site you measure, with its inventory, intensity and open gaps.",
  },
  {
    path: "/inventory",
    label: "GHG inventory",
    step: 1,
    blurb: "Scope 1, 2 and 3 activity data against country factors, with evidence on every line.",
  },
  {
    path: "/baseline",
    label: "Baseline calculator",
    blurb: "What the inventory says, against what has been reported, and where the two disagree.",
  },
  {
    path: "/documents",
    label: "Documents",
    blurb: "The evidence register behind the inventory.",
  },
  {
    path: "/add-project",
    label: "Add project",
    step: 2,
    blurb: "Cost, abatement and payback for a reduction project.",
  },
  {
    path: "/credit-opportunities",
    label: "Credit opportunities",
    step: 3,
    blurb: "Score a project's credit pathway from 0 to 100 before anyone funds it.",
  },
  {
    path: "/tgs-review",
    label: "TGS review",
    step: 4,
    blurb: "Check the pack is complete, then hand it to a reviewer.",
  },
  {
    path: "/permits",
    label: "Permits & consents",
    blurb: "What each project needs in hand before a credit can be issued.",
  },
  {
    path: "/methodology",
    label: "Methodology library",
    pin: "dark",
    blurb: "The standards and methodologies every number here is measured against.",
  },
  {
    path: "/how-this-works",
    label: "How this works",
    pin: "gold",
    blurb: "The four steps, end to end.",
  },
];

export const ROUTE_BY_PATH = new Map(ROUTES.map((r) => [r.path, r]));
