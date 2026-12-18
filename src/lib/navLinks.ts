export type NavLink = { label: string; href: string; cta?: boolean };

export const NAV_LINKS: NavLink[] = [
  { label: "Platform", href: "#platform" },
  { label: "Baseline", href: "#baseline" },
  { label: "Net-Low", href: "#netlow" },
  { label: "Eligibility", href: "#eligibility" },
  { label: "Process", href: "#process" },
  { label: "Journal", href: "#journal" },
  { label: "Contact", href: "#contact" },
  // Into the workspace, which is its own app behind the marketing page.
  { label: "Open workspace", href: "#/portfolio", cta: true },
];
