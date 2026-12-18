import { AppShell } from "./AppShell";
import { Portfolio } from "./pages/Portfolio";
import { Inventory } from "./pages/Inventory";
import { Baseline } from "./pages/Baseline";
import { Documents, Permits } from "./pages/Registers";
import { AddProject } from "./pages/AddProject";
import { CreditOpportunities } from "./pages/CreditOpportunities";
import { TgsReview } from "./pages/Review";
import { HowThisWorks, MethodologyLibrary } from "./pages/Reference";

const PAGES: Record<string, () => React.ReactElement | null> = {
  "/portfolio": Portfolio,
  "/inventory": Inventory,
  "/baseline": Baseline,
  "/documents": Documents,
  "/add-project": AddProject,
  "/credit-opportunities": CreditOpportunities,
  "/tgs-review": TgsReview,
  "/permits": Permits,
  "/methodology": MethodologyLibrary,
  "/how-this-works": HowThisWorks,
};

export function Workspace({ route }: { route: string }) {
  const Page = PAGES[route];
  return (
    <AppShell route={route}>{Page ? <Page /> : null}</AppShell>
  );
}
