# Technical SEO audit: thegreensolve.com

**Audit date:** 21 Nov 2026
**Scope:** Every URL in `sitemap.xml` (16), plus every internal URL found by crawling them (18 in total). Also tested URL variants, error handling, headers, structured data, outbound links, rendering with and without JavaScript, mobile and desktop layouts, Lighthouse lab results and the contact form.

**Tools used:** a custom Python crawler (requests + BeautifulSoup, Googlebot user agent), headless Chromium through Playwright (Pixel 7 emulation, 1366px desktop, JavaScript off), Lighthouse 12.2.1 (mobile, throttled), and curl for headers and redirects.

---

## 1. Summary

The blog is in good technical shape. Its pages are rendered on the server, and each has one H1, a self-referencing canonical, Open Graph and Twitter tags, Article/FAQ/Breadcrumb schema, and Lighthouse scores of 95+ for performance and 100 for SEO. HTTPS, HSTS, trailing-slash handling, 404 status codes, robots.txt, the sitemap and asset caching are all set up correctly.

The main problems are on the **homepage**, which is the most important page:

1. **With JavaScript off, the homepage is a blank page.** Its content sits inside `display:none` until the scripts run. Crawlers that don't run JavaScript see nothing, including many AI and LLM crawlers and social preview bots. Google sees the content only after rendering, and it shows up late (mobile FCP 3.5 s, LCP 4.0 s).
2. **The "Contact us" / "Book a demo" form doesn't send anything.** Submitting it saves the message only in the visitor's own browser (`localStorage`). It makes zero network requests, but still shows "Message saved. We will reply…". **No leads are reaching TGS.**
3. **Staff sign-in credentials and the owner's personal email address are written into the public JavaScript.** This is a security issue rather than an SEO one, but it needs fixing urgently.

| Area | Status |
|---|---|
| HTTPS / HSTS / redirects | ✅ Good (one redirect chain, minor) |
| robots.txt / sitemap | ✅ Valid. 16 URLs, all return 200 and are indexable |
| Canonicals | ✅ Self-referencing on all indexable pages |
| Status codes / 404 | ✅ Real 404 status, branded page with `noindex` |
| Homepage renderability | ❌ Blank without JavaScript; slow LCP |
| Homepage H1 / title | ⚠️ H1 is just "Baseline"; brand and keywords are weak |
| Internal linking | ⚠️ The 5 newest long-form posts get only 2 internal links each |
| Images | ⚠️ Oversized, JPG/PNG only, no `srcset` |
| Structured data | ✅ Valid, with minor gaps |
| Mobile usability | ⚠️ Tap targets under 24px; some text under 12px |
| Lead capture (contact form) | ❌ Broken. Never submits |
| Security hygiene | ❌ Credentials in client-side JavaScript |

---

## 2. Test results

### 2.1 Lighthouse (mobile, simulated slow 4G)

| Page | Perf | A11y | Best Pr. | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` | **79** | 100 | 100 | 100 | **3.5 s** | **4.0 s** | 0 ms | 0 |
| `/blog` | 87 | 96 | 100 | 100 | 2.4 s | **3.6 s** | 0 ms | 0 |
| `/blog/carbon-accounting-mistakes` | 96 | 96 | 100 | 100 | 2.2 s | 2.2 s | 0 ms | 0 |
| `/blog/un-article-6-4-n2o-methodology` | 96 | 95 | 100 | 100 | 2.2 s | 2.2 s | 0 ms | 0 |
| `/netlow` | 91 | 100 | 96 | 66* | 2.8 s | 2.8 s | 30 ms | 0 |

\* `/netlow` sends `X-Robots-Tag: noindex, nofollow`. This looks intentional because it's an app page, so the SEO score of 66 is expected.

Google's "good" threshold for LCP is 2.5 s. The homepage and the blog index both fail it in lab conditions.

### 2.2 Rendering test (Playwright)

| Page | Visible words, JS on | Visible words, JS **off** | Console errors |
|---|---|---|---|
| `/` | 666 | **0 (blank page)** | none |
| `/blog` | 820 | 820 | none |
| Blog posts | 430–1,800 | same | none |
| `/netlow` | 36 | **0** | **React hydration error #418** |

- There was no horizontal overflow at 412px (mobile) or 1366px (desktop).
- CLS is 0 to 0.03 on every page.
- The only third-party hosts are Google Fonts. There are no trackers, which also means **no analytics is installed** (see 4.6).

### 2.3 Crawl and HTTP tests

| Test | Result |
|---|---|
| `http://thegreensolve.com/` | 301 → `https://thegreensolve.com/` ✅ |
| `http://www.thegreensolve.com/` | 301 → `https://www…` → 301 → apex ⚠️ **2 hops** |
| `/blog/` and `/blog/faq/` (trailing slash) | 301 → no slash ✅ |
| `/blog/index.html`, `/index.html` | 301 → clean URL ✅ |
| `/BLOG` (uppercase) | 404 ✅ (acceptable) |
| Unknown URL | 404 status + `noindex` page ✅ |
| `?utm_source=x` | 200 with canonical to clean URL ✅ |
| `/.git/config`, `/.env` | 403 ✅ |
| Compression | Brotli ✅ |
| Asset caching | Hashed or versioned JS/CSS: 1 year, `immutable` ✅. Images: 30 days ⚠️ |
| HTML caching | `no-cache` ✅ (fine for a static site) |
| `Content-Type` header | `text/html` **with no charset** ⚠️ |
| `llms.txt` | Present ✅ |
| `security.txt`, web manifest, RSS feed | Missing ⚠️ |
| Privacy policy / terms pages | **Missing** ⚠️ |
| OG images (all pages) | All return 200 ✅ |

### 2.4 Outbound link check (32 unique external links)

| Link | Result | Action |
|---|---|---|
| `linkedin.com/company/the-green-solve/` (also in Organization `sameAs`) | **404** | Open it while signed out. If the company page slug has changed, update the footer **and** the schema `sameAs`. |
| `ghgprotocol.org/scope-3-frequently-asked-questions` | Redirects to a Zendesk help centre | Link directly to the new URL. |
| `carbonbrief.org/...-says-iea/`, `cdp.net/press-releases/...` | Redirect (trailing slash / `/en/`) | Update to the final URLs (minor). |
| iea.org, iso.org, podimo.com, YouTube, LinkedIn profile | 403 / 429 / 999 | Bot protection, not broken links. Checked: no action needed. |

### 2.5 Contact form test

The test filled in name, email, company and message, then clicked **Send message**:

- The success message "Message saved. We will reply at the email you provided." was shown.
- **Network requests made: 0.**
- The data went only to the visitor's own browser (`localStorage`).

---

## 3. Issues by priority

### 🔴 Critical

**C1. The homepage is blank without JavaScript, and its content shows up late.**
- In the raw HTML, the whole site sits inside `<div class="app" style="display:none;">`. A script at the end of `<body>` (`showApp()` in `baseline-home-1.v1.js`) reveals it only after all 5 scripts (~370 KB uncompressed) have downloaded and run.
- **Impact:**
  - Crawlers that don't execute JavaScript see an empty page. That includes GPTBot, ClaudeBot, PerplexityBot, most SEO tools and social preview bots, and Bing in some cases.
  - Google renders the page, but the content is hidden in the initial HTML, so ranking signals are delayed.
  - First paint waits for JavaScript, which is why mobile FCP is 3.5 s and LCP is 4.0 s.
- **Fix:** Remove `style="display:none;"` from `.app` in the HTML, so the home view is visible from the first byte. Keep the two gate overlays hidden by default, as they already are. Load the scripts with `defer`. If the tool views must stay hidden, hide only those `section.view` elements, never the home view.

**C2. The contact / "Book a demo" form loses every lead.**
- The submit handler runs `localStorage.setItem(...)` and does nothing else. No email, API call or form service is involved.
- **Impact:** Every enquiry from organic traffic is lost, while the visitor is told it was saved.
- **Fix:** Post the form to a real endpoint, such as Formspree, a Hostinger mail/PHP handler or the existing `/api/public/...` backend. Show the success message only after a 2xx response. Until that's done, replace the form with a `mailto:info@thegreensolve.com` button.

**C3. Credentials and personal data in public JavaScript (security).**
- The staff sign-in is checked in client-side JavaScript, so the values it is compared against ship to every visitor. The bundle also contains a personal email address. (Exact locations were shared privately and are left out of this public file on purpose.)
- Client-side checks provide no protection.
- **Fix:** Change the password now. Move authentication to the server (Hostinger, Supabase or similar). Remove the personal email from the bundle.

### 🟠 High

**H1. The homepage H1 and title don't target the brand or the topic.**
- H1 = "Baseline". The actual headline, "Turn carbon data into business value.", is an H2.
- Title = "Baseline | TGS Carbon Intelligence". It doesn't include the brand name "TheGreensolve" or any search term (carbon accounting, Scope 1–3, ISO 14064).
- **Fix:**
  - Turn the hero headline into the H1, ideally with a keyword, for example *"Carbon accounting software for manufacturers: Scope 1–3, ISO 14064 & carbon credits"*.
  - Make "Baseline" in the header a `<div>` or `<p>`.
  - Example title: `Carbon Accounting Software for Manufacturers | TheGreensolve (TGS)` (about 60 characters).

**H2. Tool content is in the homepage HTML but has no URLs.**
- Methodology library, How this works, Permits & consent and the GHG inventory are `<button data-view>` tabs. Clicking one leaves the URL as `/`.
- 4,279 words are in the HTML, but only 666 are visible. Hidden tab text and 27 H2s dilute the homepage topic, and none of it can rank on its own.
- **Fix:** Give the content-rich views, starting with **Methodology library** and **How this works**, their own crawlable pages such as `/methodology-library` and `/how-it-works`. Use real `<a href>` links, unique titles and H1s, and add them to the sitemap.

**H3. Weak internal linking to the newest and longest posts.**
- The five 2,200–2,500-word posts published on 20 Nov get only **2 internal links each**: the blog index and the author page.
- The older 450–600-word posts get 7–10 internal links each.
- The homepage links to `/blog` but to no individual article.
- **Fix:**
  - Add a "Latest from the Journal" block on the homepage that links to the 3–5 newest posts.
  - Add 2–3 contextual links between related posts, for example *Scope 1, 2, 3 examples* ↔ *Scope 3 for manufacturers* ↔ *ISO 14064 baseline steps*.
  - Add a "Related posts" block at the end of each article.

**H4. Homepage performance (mobile LCP 4.0 s, blog index LCP 3.6 s).**
- Home: see C1. Also remove ~23 KB of unused JS and ~12 KB of unminified JS from `baseline-home-1/2`.
- Images:
  - The blog card images are the 1200px OG images, displayed at 478px or 272px.
  - The press images are 960px, displayed at 366px.
  - The logos are 360px PNGs, embedded as base64 data URIs, displayed at 27–80px.
  - The author photo is 256px, displayed at 80px.
- **Fix:** Generate 480w and 800w WebP/AVIF versions, serve them with `srcset`/`sizes`, and use `fetchpriority="high"` on the first card image. Replace the base64 logos with a small SVG.
- Add `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` on blog pages (Lighthouse estimates 300 ms saved), or self-host the fonts.

### 🟡 Medium

**M1. Thin pages.**
- Five posts are 430–600 words: *carbon-credits…*, *un-article-6-4…*, *what-jpmorgan…*, *scope-3…*, *india-and-us…*.
- `/blog/faq` shows 102 words; `/blog/authors` has 118.
- **Fix:** Expand the short posts to 1,200+ words with examples, data and sources, or merge them into related long-form guides with 301 redirects.

**M2. `www` redirect chain.** `http://www` → `https://www` → `https://` apex is 2 hops. Redirect every variant straight to `https://thegreensolve.com/` in one hop (Hostinger: force HTTPS + non-www rule).

**M3. Missing trust pages.** There is no Privacy Policy, Terms or About page, and the site collects names and emails through the visitor gate and contact form. These pages matter for E-E-A-T and for data-protection compliance (DPDP Act in India; US state laws). Add them and link them from the footer.

**M4. Mobile tap targets and small text.**
- 12–59 links per page are smaller than 24×24px. Examples: the blog header nav (Platform, Blog, Authors, FAQ, Net-Low) and the home header links (Net-Low, Sign in, Blog).
- The homepage has 14 text elements under 12px.
- Lighthouse flags a colour-contrast failure on the blog index and on posts.

**M5. `/netlow` is linked from all 16 pages but is `noindex, nofollow`, and it throws a React hydration error (#418).**
- Sitewide links pass link equity into a dead end.
- **Fix:** Keep the link in the main nav if needed, but fix the hydration mismatch. If Net-Low should be found in search, publish a public, indexable Net-Low landing page.

**M6. Organization `sameAs` points at a LinkedIn URL that returns 404.** See 2.4.

### 🟢 Low

- **L1.** Add `charset=utf-8` to the `Content-Type` header. Pages work because of `<meta charset>`, but non-browser parsers misread characters like "—" and "₂".
- **L2.** Image cache lifetime is 30 days. Version the image filenames and serve them with a 1-year `immutable` cache.
- **L3.** Ten blog-card images have `alt=""`. They're decorative next to their titles, which is acceptable, but descriptive alt text gives a small image-search benefit. Four homepage logo `<img>` tags have no `src` in the HTML (it's set by JavaScript). Put the logo `src` in the HTML.
- **L4.** Schema tidy-up:
  - The five new posts have no `publisher.logo`.
  - `HowTo` schema (ISO 14064 post) no longer produces rich results.
  - Since 2023, Google shows `FAQPage` rich results only for government and health sites.
  - Neither is harmful. Keep them for AI and answer engines, but don't expect rich snippets.
  - The posts have `BreadcrumbList` schema but no visible breadcrumb. Add a visible "Home › Blog › Post" trail.
- **L5.** Add an RSS/Atom feed at `/blog/rss.xml` for discovery and syndication, plus `/.well-known/security.txt` and a web manifest.
- **L6.** Sitemap `lastmod` for `/` is 2026-11-05, but the homepage was modified on 21 Nov. Generate `lastmod` from the real modification dates.
- **L7.** No analytics was detected: no GA4, GTM or other tracking script loads. Set up **Google Search Console** (submit the sitemap; check Page indexing and Core Web Vitals reports), **Bing Webmaster Tools**, and a privacy-friendly analytics tool, so you can measure the results of these fixes.

---

## 4. Order of fixes

1. **Today:** fix the contact form (C2), rotate the credentials and remove them from the JavaScript (C3).
2. **This week:**
   - Unhide the home view in the HTML and add `defer` (C1).
   - Fix the homepage H1 and title (H1).
   - Fix the LinkedIn `sameAs` link (M6).
   - Collapse the www redirect to one hop (M2).
3. **Next 2–4 weeks:**
   - Add the "Latest posts" block and contextual internal links (H3).
   - Add responsive WebP images (H4).
   - Add the Privacy and Terms pages (M3).
   - Fix tap targets and contrast (M4).
4. **Ongoing:**
   - Give the Methodology library and How-it-works their own pages (H2).
   - Expand the thin posts (M1).
   - Set up Search Console and analytics (L7), then re-run this audit.

---

## Appendix: per-page crawl data

| URL | Title length | Meta desc length | H1 | Words* | Schema | Internal links in |
|---|---|---|---|---|---|---|
| `/` | 34 | 149 | "Baseline" | 666 visible / 4,279 in HTML | Organization, WebSite | 15 |
| `/blog` | 48 | 141 | ✅ | 935 | FAQPage | 16 |
| `/blog/carbon-accounting-software-signs` | 63 | 152 | ✅ | 2,459 | Article, Breadcrumb, FAQ | **2** |
| `/blog/scope-1-2-3-emissions-examples` | 58 | 150 | ✅ | 2,293 | Article, Breadcrumb, FAQ | **2** |
| `/blog/iso-14064-carbon-baseline-steps` | 51 | 155 | ✅ | 2,196 | Article, Breadcrumb, FAQ, HowTo | **2** |
| `/blog/carbon-accounting-mistakes` | 56 | 152 | ✅ | 2,205 | Article, Breadcrumb, FAQ | **2** |
| `/blog/decarbonisation-strategies-manufacturers` | 65 | 150 | ✅ | 2,211 | Article, Breadcrumb, FAQ | **2** |
| `/blog/carbon-credits-are-not-just-for-big-companies` | 51 | 144 | ✅ | 596 | Article, FAQ | 9 |
| `/blog/un-article-6-4-n2o-methodology` | 48 | 134 | ✅ | 542 | Article, FAQ | 8 |
| `/blog/what-jpmorgan-buying-removals-tells-smes` | 54 | 132 | ✅ | 452 | Article, FAQ | 8 |
| `/blog/scope-3-for-manufacturers-without-a-data-team` | 51 | 138 | ✅ | 512 | Article, FAQ | 10 |
| `/blog/india-and-us-reporting-what-changes` | 58 | 124 | ✅ | 497 | Article, FAQ | 7 |
| `/blog/authors` | 37 | 120 | ✅ | 118 | CollectionPage | 16 |
| `/blog/author/ankita-patwa` | 48 | 147 | ✅ | 518 | Person | 8 |
| `/blog/author/tgs-editorial` | 48 | 135 | ✅ | 259 | Person | 6 |
| `/blog/faq` | 38 | 151 | ✅ | 323 | FAQPage | 16 |
| `/netlow` (noindex) | 17 | 88 | none in HTML | 0 without JS | none | 16 |

\* Words counted in the server HTML, excluding scripts and styles.
