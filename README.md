# thegreensolve.com — 3D hero site

A single-page marketing site for **TheGreensolve (TGS)** and its carbon
intelligence platform, **Baseline**. The hero is a real-time WebGL planet: it
starts scorched and bare, and regenerates into canopy wherever the visitor
moves their cursor.

Built with Vite + React 19 + TypeScript, three.js and GSAP. No CSS framework —
design tokens plus CSS Modules.

## Run it

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build && npm run preview
```

## Brand

Colours, type and the `tgs` leaf mark are taken from the live
thegreensolve.com stylesheet, not invented:

| Token | Value | Role |
|---|---|---|
| `--tgs-teal` | `#02403D` | Primary brand teal |
| `--tgs-deep` | `#01302E` | Page background |
| `--tgs-gold` | `#E2FF4D` | Accent, CTAs, growth front |
| `--surface-2` | `#0A4E4A` | Raised cards |
| `--border` / `--border-strong` | `#155C57` / `#2A6F69` | Hairlines |
| `--ink` / `--ink-muted` / `--ink-faint` | `#F7F4EE` / `#D8CAC3` / `#A99B9C` | Text ladder |
| `--bg-light` / `--border-light` | `#FFFDF8` / `#E6DED6` | Light "How it works" section |

Type: **Space Grotesk** (display), **DM Sans** (body), **IBM Plex Mono**
(numbers, eyebrows, the preloader counter) — the same three families the live
site loads.

Logo: `public/tgs-cream.png` and `public/tgs-teal.png` are the site's own
lockup mark, trimmed. `src/components/Logo.tsx` pairs the mark with the
wordmark in Space Grotesk.

## The workspace

Everything behind `#/` is a second app: the modules from the product's tab
bar, each on its own route, sharing one state.

| Route | What it does |
| --- | --- |
| `#/portfolio` | Sites, their totals, intensity and evidence grade |
| `#/inventory` | Scope 1/2/3 activity data against a country factor pack |
| `#/baseline` | Calculated vs reported, intensity, and the screening checks |
| `#/documents` | Evidence register, with a status you click through |
| `#/add-project` | Capex, abatement, saving → payback and cost per tonne |
| `#/credit-opportunities` | Scores the credit pathway 0–100 |
| `#/tgs-review` | Readiness checks, then prepare the pack |
| `#/permits` | Consents, authority and expiry |
| `#/methodology` | The standards, the factor pack and the scoring model |
| `#/how-this-works` | The four steps, and the button that clears everything |

- **Same skin as the home page.** The canopy gradient, Space Grotesk display
  with the mono gold eyebrow, the card-gradient panels, the gold pill button
  and the scroll-reveals all come from the marketing side; only the tab bar's
  *shape* is borrowed from the product. `color-scheme: dark` on `html` keeps
  native selects, options and scrollbars in the same key.
- **Hash routes, not history routes.** `#/inventory` deep-links correctly from
  any static host, including one that cannot rewrite unknown paths.
- **Lazy-loaded.** The workspace is a separate chunk, so a visitor who only
  reads the marketing page never downloads it.
- **State lives in `localStorage`** under `tgs.workspace.v1`, shared across
  routes via `useSyncExternalStore`. There is no account and no server —
  nothing typed into it leaves the device, and every page says so.
- **The numbers connect.** Evidence grade on an inventory line feeds the
  site's evidence share; that share is 15 of the 100 points in the credit
  score, and it is not a slider. The data-quality haircut (×1 metered down to
  ×0.78 proxy) multiplies the result.
- **Factors are indicative** public reference values in `src/app/factors.ts`,
  with the source named per line, so the calculators work out of the box.
  They are not a licensed pack, and the UI says that on every screen that
  uses them.
- **The scoring model is open** — `src/app/scoring.ts` holds the five criteria,
  their weights and the bands, and the Methodology library renders them.

## The planet

`src/lib/globe.ts` + `src/lib/shaders.ts`.

- **The world is the real one.** `src/assets/earth-mask.webp` is a 2048×1024
  equirectangular map baked from Natural Earth (public domain) by
  `scripts/make-earth-texture.mjs`, with three channels packed into it:

  | channel | holds | used for |
  | --- | --- | --- |
  | R | land coverage | the coastline, and the barren/ocean split |
  | G | land blurred wide | the continental shelf, so the sea deepens offshore |
  | B | coastline | a hairline that keeps the edge of the land crisp |

  Land coverage is also read back on the CPU into an `aLand` vertex attribute,
  so continents stand proud of the sea without needing a vertex texture fetch.
  Re-bake with `npm run map`. That needs Playwright, whose headless Chromium
  does the rasterising (`PLAYWRIGHT_PATH=… npm run map` if it lives outside the
  project), and ImageMagick for the lossless WebP encode. The result is
  committed, so the site itself never touches either.
- **Everything else is procedural** — simplex noise (Ashima, MIT) gives the
  land its mottling, a dry belt over the tropics, ice toward the poles and the
  sheen on the water. The shape of the world is real; the texture on it is not.
- **The spin is not uniform.** A third of the globe is open Pacific, so the
  rotation eases over the continents and crosses the water faster. It never
  reverses — `spin + 0.5·sin(spin − 1.25)` has a derivative between 0.5 and
  1.5.
- **Regeneration** is a painted mask. The cursor is raycast onto the sphere,
  the hit UV becomes a brush stamp in a 512×256 mask canvas, and each stamp
  decays as `strength × e^(−age / 1.9s)`. The mask is rebuilt from the stamp
  list every frame rather than faded in place — fading a canvas with a
  translucent `destination-out` stalls at 10–50% because 8-bit alpha rounds
  small values back up, leaving a permanent ghost trail.
- Stamps near the poles are widened by `1 / sin(latitude)` to cancel the
  equirectangular squeeze, and drawn three times so the brush wraps the seam.
- **Canopy restored** is a small permanent floor the visitor earns by painting,
  capped at 34%, shown in the bottom bar meter.
- **Touch devices** (`hover: none`) get the full canopy with no mask — nothing
  to paint with.

### Intro

`t = 0` is when the three font faces have loaded and the WebGL scene has
compiled and drawn one frame. Then: the counter runs to 100 (0.8s), the camera
pulls back from 2.6× (0.9s, `expo.out`), and the scene un-pixelates from 64px
blocks to 1px over 1.0s by tweening `log2(blockSize)` linearly — the renderer
draws into a buffer `1/block` the size and CSS scales it up with
`image-rendering: pixelated`. Nav, headline (character by character), lead,
badges, bottom bar, copy and CTA then blur in, in that order.

`prefers-reduced-motion: reduce` drops the counter, zoom, pixelation and
rotation; everything fades in together over 0.4s. The cursor-driven
regeneration stays, since it follows the visitor's own movement.

## Layout scale

The hero is drawn in design pixels: `--u` is `min(100vw/1440, 100svh/760)` on
desktop and `min(100vw/415, 100svh/760)` below 1024px, so the hero scales with
the viewport and shrinks to fit short screens. Sections below the hero use a
fluid `clamp()` scale instead.

## Files

```
index.html                     fonts, meta, favicons
public/tgs-*.png               the TGS mark (cream for dark, teal for light)
src/styles/tokens.css          every colour, type and spacing token
src/styles/global.css          reset, cursor, shared scroll reveal
src/assets/earth-mask.webp     baked Natural Earth map (land / shelf / borders)
scripts/make-earth-texture.mjs re-bakes that map from the world-atlas data
src/lib/shaders.ts             GLSL: simplex noise, planet, atmosphere
src/lib/globe.ts               three.js scene, regeneration mask, pixelation
src/lib/useReveal.ts           IntersectionObserver stagger for sections
src/lib/useReducedMotion.ts    media-query hooks
src/components/Hero.tsx        hero layout + the GSAP intro timeline
src/components/Nav.tsx         glass pill nav + mobile sheet
src/components/Cursor.tsx      custom arrow cursor
src/components/Sections.tsx    everything below the hero
src/app/routes.ts              the workspace tab bar, in order
src/app/useRoute.ts            the hash router
src/app/store.ts               workspace state, localStorage-backed
src/app/factors.ts             indicative emission factors (India / US)
src/app/scoring.ts             the 0–100 credit scoring model
src/app/AppShell.tsx           workspace chrome: tab bar + footer
src/app/pages/*                one file per module
```

## Editing content

All copy lives at the top of `src/components/Sections.tsx` (`PILLARS`,
`STEPS`, `STATS`, `BANDS`, `TOPICS`, `FOOTER_COLS`, `STANDARDS`) and in the
JSX of `src/components/Hero.tsx`. Keep the headline to two short lines — the
hero layout is built around them.

The `STATS` figures describe platform coverage (scopes, Scope 3 categories,
factor packs, GWP basis) rather than client outcomes, so nothing on the page
claims a result that has not happened. Links point at on-page anchors and the
two real mailboxes; wire them to real routes when the rest of the site exists.
