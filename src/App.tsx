import { lazy, Suspense, useEffect } from "react";
import { Hero } from "./components/Hero";
import { ScrollProgress } from "./components/ScrollProgress";
import {
  CallToAction,
  Eligibility,
  Footer,
  Journal,
  Marquee,
  Netlow,
  Platform,
  Process,
  Stats,
} from "./components/Sections";
import { useRoute } from "./app/useRoute";
import { ROUTE_BY_PATH } from "./app/routes";

/* The workspace is a second app behind the marketing page. It is split out so
   the hero still loads on its own, with nothing a visitor never opens. */
const Workspace = lazy(() =>
  import("./app/Workspace").then((m) => ({ default: m.Workspace })),
);

function Marketing() {
  return (
    <>
      <a className="sr-only" href="#platform">
        Skip to content
      </a>
      <ScrollProgress />
      <Hero />
      <main>
        <Marquee />
        <Platform />
        <Process />
        <Stats />
        <Eligibility />
        <Netlow />
        <Journal />
        <CallToAction />
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  const route = useRoute();
  const inWorkspace = route !== "/" && ROUTE_BY_PATH.has(route);

  // A route change is a page change: start at the top, as a navigation would.
  useEffect(() => {
    if (inWorkspace) window.scrollTo(0, 0);
  }, [route, inWorkspace]);

  if (!inWorkspace) return <Marketing />;

  return (
    <Suspense fallback={null}>
      <Workspace route={route} />
    </Suspense>
  );
}
