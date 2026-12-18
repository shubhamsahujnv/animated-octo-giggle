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

export default function App() {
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
