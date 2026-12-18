/*
 * Bakes the equirectangular Earth texture the globe shader samples.
 *
 *   node scripts/make-earth-texture.mjs
 *
 * Source data is Natural Earth (public domain) by way of the `world-atlas`
 * TopoJSON bundles. Three channels come out of it:
 *
 *   R  land coverage, antialiased          → where the coastline is
 *   G  land blurred wide                   → continental shelf / ocean depth
 *   B  country borders + coastline, thin   → the graticule-free "map" read
 *
 * The result is written to src/assets/earth-mask.webp and committed, so the
 * site itself never needs the data packages or a network call. WebP is encoded
 * losslessly — the three channels are data, and lossy chroma would bleed them
 * into each other.
 *
 * Needs Playwright (its headless Chromium does the rasterising) and
 * ImageMagick (`convert`) for the final lossless encode. Playwright is not a
 * dependency of this project — point PLAYWRIGHT_PATH at an install if it is
 * not resolvable from here.
 */
import { writeFileSync, readFileSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
const require_ = createRequire(import.meta.url);
// Playwright lives outside the project here; resolve it wherever it is.
const { chromium } = require_(process.env.PLAYWRIGHT_PATH || "playwright");
import { feature, mesh } from "topojson-client";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const W = 2048;
const H = 1024;

const landTopo = JSON.parse(
  readFileSync(join(root, "node_modules/world-atlas/land-50m.json"), "utf8"),
);
const countryTopo = JSON.parse(
  readFileSync(join(root, "node_modules/world-atlas/countries-50m.json"), "utf8"),
);

const land = feature(landTopo, landTopo.objects.land);
// Interior borders only: a === b would also draw every coastline twice.
const borders = mesh(countryTopo, countryTopo.objects.countries, (a, b) => a !== b);
const coast = mesh(landTopo, landTopo.objects.land);

const browser = await chromium.launch();
const page = await browser.newPage();

const dataUrl = await page.evaluate(
  ({ W, H, land, borders, coast }) => {
    const make = () => {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      return c;
    };

    // Equirectangular: lon -180..180 → 0..W, lat 90..-90 → 0..H.
    const trace = (ctx, geom) => {
      ctx.beginPath();
      const ring = (coords) => {
        coords.forEach(([lon, lat], i) => {
          const x = ((lon + 180) / 360) * W;
          const y = ((90 - lat) / 180) * H;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
      };
      const walk = (g) => {
        if (g.type === "GeometryCollection") return g.geometries.forEach(walk);
        if (g.type === "FeatureCollection") return g.features.forEach((f) => walk(f.geometry));
        if (g.type === "Feature") return walk(g.geometry);
        if (g.type === "Polygon") return g.coordinates.forEach(ring);
        if (g.type === "MultiPolygon") return g.coordinates.forEach((p) => p.forEach(ring));
        if (g.type === "LineString") return ring(g.coordinates);
        if (g.type === "MultiLineString") return g.coordinates.forEach(ring);
      };
      walk(geom);
    };

    // R — the land itself.
    const landCanvas = make();
    const lc = landCanvas.getContext("2d");
    lc.fillStyle = "#fff";
    trace(lc, land);
    lc.fill("evenodd");

    // G — the same shape blurred, which reads as the shelf falling away.
    const shelfCanvas = make();
    const sc = shelfCanvas.getContext("2d");
    sc.filter = "blur(14px)";
    sc.drawImage(landCanvas, 0, 0);

    // B — national borders and the coastline, hairline.
    const lineCanvas = make();
    const bc = lineCanvas.getContext("2d");
    bc.strokeStyle = "#fff";
    bc.lineJoin = "round";
    bc.lineCap = "round";
    bc.lineWidth = 1.15;
    trace(bc, borders);
    bc.stroke();
    bc.lineWidth = 1.4;
    trace(bc, coast);
    bc.stroke();

    const r = lc.getImageData(0, 0, W, H).data;
    const g = sc.getImageData(0, 0, W, H).data;
    const b = bc.getImageData(0, 0, W, H).data;

    const out = make();
    const oc = out.getContext("2d");
    const img = oc.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      img.data[i * 4] = r[i * 4 + 3];
      // Posterised: the shelf only ever feeds a smooth mix, and flat steps
      // keep the PNG an order of magnitude smaller than a true gradient.
      img.data[i * 4 + 1] = Math.round(g[i * 4 + 3] / 24) * 24;
      img.data[i * 4 + 2] = b[i * 4 + 3];
      img.data[i * 4 + 3] = 255;
    }
    oc.putImageData(img, 0, 0);
    return out.toDataURL("image/png");
  },
  { W, H, land, borders, coast },
);

await browser.close();

const png = Buffer.from(dataUrl.split(",")[1], "base64");
const tmp = join(root, "src/assets/.earth-mask.tmp.png");
const dest = join(root, "src/assets/earth-mask.webp");
writeFileSync(tmp, png);
execFileSync("convert", [tmp, "-define", "webp:lossless=true", dest]);
unlinkSync(tmp);

const { size } = await import("node:fs").then((fs) => fs.statSync(dest));
console.log(`wrote ${dest} — ${W}x${H}, ${(size / 1024).toFixed(1)} kB`);
