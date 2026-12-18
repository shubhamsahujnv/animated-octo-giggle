import { useEffect, useRef } from "react";
import gsap from "gsap";
import s from "./Hero.module.css";
import { Nav } from "./Nav";
import * as THREE from "three";
import { createGlobe, type GlobeHandle } from "../lib/globe";
import earthMapUrl from "../assets/earth-mask.webp";

/* ── Motion constants (seconds) ───────────────────────────────────────── */
const COUNT_TO_100 = 0.8;
const ZOOM_DUR = 0.9;
const ZOOM_FROM = 2.6;
const PIXEL_DUR = 1.0;
const PIXEL_FROM = 64;
const COUNTER_FADE_AT = 0.85;
const COUNTER_FADE_DUR = 0.4;

const REVEAL_AT = {
  nav: 1.0,
  kicker: 1.15,
  headline: 1.3,
  lead: 2.0,
  badges: 2.2,
  bottomBar: 2.45,
  actionCopy: 2.65,
  cta: 2.8,
  hint: 3.1,
} as const;

const CHAR_STAGGER = 0.035;

const HEAD_A = "Every tonne";
const HEAD_B = "tells a story.";
const KICKER = "Carbon Intelligence Platform";

const BADGES = [
  "India + US factor packs",
  "ISO 14064-1 aligned",
  "GHG Protocol",
];

function splitChars(text: string) {
  return [...text].map((ch, i) => (
    <span className={s.char} key={`${ch}-${i}`}>
      {ch}
    </span>
  ));
}

export function Hero() {
  const heroRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const kickerRef = useRef<HTMLParagraphElement | null>(null);
  const lineARef = useRef<HTMLSpanElement | null>(null);
  const lineBRef = useRef<HTMLSpanElement | null>(null);
  const leadRef = useRef<HTMLParagraphElement | null>(null);
  const badgesRef = useRef<HTMLDivElement | null>(null);
  const actionCopyRef = useRef<HTMLParagraphElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLParagraphElement | null>(null);
  const counterNumRef = useRef<HTMLSpanElement | null>(null);
  const meterFillRef = useRef<HTMLDivElement | null>(null);
  const meterValueRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    if (!hero || !canvas) return;

    let cancelled = false;
    let raf = 0;
    let globe: GlobeHandle | null = null;
    let ctx: gsap.Context | null = null;
    let ro: ResizeObserver | null = null;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const fullCanopy = window.matchMedia("(hover: none)").matches;

    /* Preloader state, tweened by GSAP and read every frame. */
    const view = { zoom: reducedMotion ? 1 : ZOOM_FROM, pixel: reducedMotion ? 1 : PIXEL_FROM };
    const progress = { shown: 0 };
    let target = 0;

    const paintCounter = () => {
      const el = counterNumRef.current;
      if (!el) return;
      const v = Math.round(progress.shown * 100);
      el.textContent = String(v).padStart(2, "0");
    };

    const follow = gsap.quickTo(progress, "shown", {
      duration: 0.4,
      ease: "power1.out",
      onUpdate: paintCounter,
    });

    const bump = (value: number) => {
      target = Math.max(target, value);
      follow(target * 0.9);
    };

    paintCounter();

    /* ── Boot ─────────────────────────────────────────────────────────── */
    const boot = async () => {
      try {
        await Promise.all([
          document.fonts.load('700 1em "Space Grotesk"'),
          document.fonts.load('400 1em "DM Sans"'),
          document.fonts.load('500 1em "DM Sans"'),
          document.fonts.load('500 1em "IBM Plex Mono"'),
        ]);
      } catch {
        /* Fonts are a nicety — never block the page on them. */
      }
      if (cancelled) return;
      bump(0.3);

      // The world map is the one real download the hero waits on.
      let earth: THREE.Texture | null = null;
      try {
        earth = await new THREE.TextureLoader().loadAsync(earthMapUrl);
      } catch (err) {
        console.error("[greensolve] world map unavailable:", err);
      }
      if (cancelled) {
        earth?.dispose();
        return;
      }
      bump(0.58);

      // Let the browser paint the counter before the heavy WebGL init.
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      if (cancelled) return;

      try {
        globe = earth
          ? createGlobe(canvas, hero, { reducedMotion, fullCanopy, earth })
          : null;
        globe?.compile();
      } catch (err) {
        console.error("[greensolve] WebGL unavailable:", err);
        globe = null;
      }
      if (cancelled) return;
      bump(0.8);

      ro = new ResizeObserver(() => globe?.resize());
      ro.observe(hero);

      // One frame on screen before the intro starts.
      globe?.render(0, view.zoom, view.pixel);
      bump(1);

      await new Promise((r) => requestAnimationFrame(() => r(null)));
      if (cancelled) return;

      startIntro();
      startLoop();
    };

    /* ── Intro timeline ───────────────────────────────────────────────── */
    const startIntro = () => {
      ctx = gsap.context(() => {
        const tl = gsap.timeline();

        if (reducedMotion) {
          gsap.set(counterRef.current, { display: "none" });
          tl.to(
            [
              navRef.current,
              kickerRef.current,
              lineARef.current,
              lineBRef.current,
              leadRef.current,
              badgesRef.current,
              barRef.current,
              actionCopyRef.current,
              ctaRef.current,
              hintRef.current,
            ],
            { opacity: 1, duration: 0.4, ease: "power1.out" },
            0,
          );
          return;
        }

        tl.to(progress, {
          shown: 1,
          duration: COUNT_TO_100,
          ease: "power1.out",
          onUpdate: paintCounter,
          onStart: () => follow.tween?.kill(),
        }, 0);

        tl.to(view, { zoom: 1, duration: ZOOM_DUR, ease: "expo.out" }, 0);

        // Blocks halve at a steady rate: tween log2(size) linearly.
        const px = { l: Math.log2(PIXEL_FROM) };
        tl.to(
          px,
          {
            l: 0,
            duration: PIXEL_DUR,
            ease: "none",
            onUpdate: () => {
              view.pixel = Math.pow(2, px.l);
            },
          },
          0,
        );

        tl.to(
          counterRef.current,
          { opacity: 0, duration: COUNTER_FADE_DUR, ease: "power1.in" },
          COUNTER_FADE_AT,
        );

        tl.to(
          navRef.current,
          {
            opacity: 1,
            filter: "blur(0px)",
            duration: 0.5,
            ease: "power2.out",
            clearProps: "filter",
          },
          REVEAL_AT.nav,
        );

        for (const line of [lineARef.current, lineBRef.current]) {
          if (!line) continue;
          gsap.set(line, { opacity: 1 });
          tl.from(
            line.querySelectorAll(`.${s.char}`),
            {
              opacity: 0,
              filter: "blur(18px)",
              xPercent: -30,
              duration: 0.8,
              ease: "power2.out",
              stagger: CHAR_STAGGER,
              clearProps: "filter,transform",
            },
            REVEAL_AT.headline,
          );
        }

        const blurIn = (
          el: Element | null,
          at: number,
          blur = 10,
        ) => {
          if (!el) return;
          tl.fromTo(
            el,
            { opacity: 0, filter: `blur(${blur}px)` },
            {
              opacity: 1,
              filter: "blur(0px)",
              duration: 0.6,
              ease: "power2.out",
              clearProps: "filter",
            },
            at,
          );
        };

        blurIn(kickerRef.current, REVEAL_AT.kicker, 6);
        blurIn(leadRef.current, REVEAL_AT.lead);
        blurIn(badgesRef.current, REVEAL_AT.badges);
        blurIn(barRef.current, REVEAL_AT.bottomBar);
        blurIn(actionCopyRef.current, REVEAL_AT.actionCopy);
        blurIn(ctaRef.current, REVEAL_AT.cta);
        blurIn(hintRef.current, REVEAL_AT.hint, 6);
      }, hero);
    };

    /* ── Render loop ──────────────────────────────────────────────────── */
    const startLoop = () => {
      const t0 = performance.now();
      let shownRestore = -1;

      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        const t = (now - t0) / 1000;
        globe?.render(t, view.zoom, view.pixel);

        const r = globe?.getRestored() ?? 0;
        const pct = Math.round(r * 100);
        if (pct !== shownRestore) {
          shownRestore = pct;
          if (meterFillRef.current) meterFillRef.current.style.width = `${pct}%`;
          if (meterValueRef.current) meterValueRef.current.textContent = `${pct}%`;
        }
      };

      raf = requestAnimationFrame(frame);
    };

    /* ── Scroll parallax ──────────────────────────────────────────────── */
    let scrollRaf = 0;
    const applyScroll = () => {
      scrollRaf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / Math.max(window.innerHeight, 1)));
      hero.style.setProperty("--exit", p.toFixed(4));
      globe?.setScroll(p);
    };
    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(applyScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    applyScroll();

    /* ── Pointer ──────────────────────────────────────────────────────── */
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      globe?.setPointer(e.clientX, e.clientY);
    };
    const onLeave = (e: MouseEvent) => {
      if (e.relatedTarget === null) globe?.clearPointer();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseout", onLeave);

    void boot();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseout", onLeave);
      ro?.disconnect();
      ctx?.revert();
      follow.tween?.kill();
      globe?.dispose();
    };
  }, []);

  return (
    <section className={s.hero} id="top" ref={heroRef} data-cursor="paint">
      <canvas className={s.canvas} ref={canvasRef} aria-hidden="true" />
      <div className={s.vignette} aria-hidden="true" />

      <Nav navRef={navRef} />

      <p className={s.kicker} ref={kickerRef}>
        {KICKER}
      </p>

      <h1 className={s.headline} aria-label={`${HEAD_A} ${HEAD_B}`}>
        <span className={s.lineA} ref={lineARef} aria-hidden="true">
          {splitChars(HEAD_A)}
        </span>
        <span className={s.lineB} ref={lineBRef} aria-hidden="true">
          {splitChars(HEAD_B)}
        </span>
      </h1>

      <p className={s.lead} ref={leadRef}>
        One practical system to measure Scope 1–3 emissions, find reduction
        projects and prepare evidence that stands up to review.
      </p>

      <div className={s.badges} ref={badgesRef}>
        {BADGES.map((b) => (
          <span className={s.badge} key={b}>
            {b}
          </span>
        ))}
      </div>

      <div className={s.action}>
        <p className={s.actionCopy} ref={actionCopyRef}>
          Baseline turns factory data into defensible inventories, practical
          reduction plans and credible carbon-market decisions.
        </p>
        <div className={s.ctaRow} ref={ctaRef}>
          <a className={s.cta} href="#contact">
            Book a demo
          </a>
          <a className={s.ghost} href="#platform">
            See the platform
          </a>
        </div>
      </div>

      <div className={s.hint} ref={hintRef} aria-hidden="true">
        Move your cursor to regenerate the land
      </div>

      <div className={s.bottomBar} ref={barRef}>
        <a className={s.scroll} href="#platform">
          <span className={s.arrow} aria-hidden="true">
            ↓
          </span>
          <span>Scroll for the full system</span>
        </a>
        <span className={s.locale}>IN · US</span>
        <div className={s.meter}>
          <span className={s.meterLabel}>Canopy restored</span>
          <span className={s.meterTrack}>
            <span className={s.meterFill} ref={meterFillRef} />
          </span>
          <span className={s.meterValue} ref={meterValueRef}>
            0%
          </span>
        </div>
      </div>

      <p className={s.counter} ref={counterRef} aria-hidden="true">
        <span ref={counterNumRef}>00</span>
        <span className={s.pct}>%</span>
      </p>
    </section>
  );
}
