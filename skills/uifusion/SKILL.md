---
name: uifusion
description: >-
  Ultimate fused frontend design, product-stage choreography, and automated visual
  verification skill for AI Agents. Use when building or redesigning websites, web
  apps, dashboards, editorial storefronts, interactive product stages, bento grids,
  or animated cursor walkthroughs. Combines bold art direction, strict typography,
  anti-slop copy/UI discipline, surgical product-shot framing, causal micro-motion,
  portable React stage primitives, and deterministic headless Chromium visual gating.
license: Apache-2.0 AND MIT
metadata:
  version: "1.1.0"
  fusion-of: "google-gemini/gemini-frontend-design + benjitaylor/stageshow"
---

# UIFusion

**One governing law:** Commit to an unmistakable visual point of view tailored to the subject, match the opening screen to the work's true format, frame every interface and product shot with editorial intent, give every motion a visible cause, and never hand off until live rendered frames pass automated gating and a cold visual review.

## 1. Route the Work First (Mode Selection)

Before writing a line of code, classify the brief into one primary mode (or hybrid):

| Mode | When to use | Opening screen | Core focus |
|---|---|---|---|
| **Mode A: Hero-Led Site** | SaaS launches, brands, storefronts, events, portfolios, long-form stories | Bold non-split hero bleeding to `y = 0`, `<= 25` words, 1 primary CTA, zero KPI strip | Full-page art direction + embedded Stageshow product stage / Bento feature grid |
| **Mode B: Live Workspace / Content** | Dashboards, consoles, web apps, tools, docs, blogs, news, directories, resumes | **Skip marketing hero.** Open directly into live workspace, data view, masthead, or sheet | Immediacy, strict `3(+1)` typography, dark/light surface depth, causal interactive motion |
| **Mode C: Product Stage / Bento / Demo** | Faux/mocked UI, feature-card shots, interactive walkthroughs, cursor animations, bento grids | Stage framed at 1:1 design size (`720x340` / `960x520` / `400x300`) + `compact` (`358px`) | Stageshow framing/bleed, restraint, `kit/` frames & motion parts, `film.mjs --gate` |

Read only the references your mode needs (progressive disclosure):
- Always read: [references/aesthetic-and-type.md](./references/aesthetic-and-type.md), [references/content-resilience.md](./references/content-resilience.md), and [references/verify-and-review.md](./references/verify-and-review.md)
- Mode A or B: [references/opening-and-layout.md](./references/opening-and-layout.md) and [references/craft-and-tokens.md](./references/craft-and-tokens.md)
- Mode B (and Mode A with interactive controls, forms, modals, cards, selects, tables, pagination, formatted metrics/dates, or notifications; exempt inside `.ss-stage`): [references/forms-modals-controls.md](./references/forms-modals-controls.md) and [references/interaction-data-feedback.md](./references/interaction-data-feedback.md)
- Mode C or any Mode A site with product shots / bento grids: [references/framing-and-bento.md](./references/framing-and-bento.md) and [references/motion-and-stage.md](./references/motion-and-stage.md)

**Start here:** Name the mode, the first useful thing users should see or do, and the route/state that proves it. For a live workspace, build one working slice first: for example, a date filter updates a scoped KPI and chart, and a native control in a table row opens its record. Choose what (if anything) must stay visible on scroll and identify its scroll container. See the [sticky table recipe](./references/interaction-data-feedback.md#sticky-column-headings-in-a-table-panel) and [targeted live checks](./references/verify-and-review.md#targeted-live-checks-for-real-data-surfaces).

## 2. Architecture & Aesthetic Invariants

### Visual Direction & Token Bridge
- **Derive palette from the subject's real materials and audience.** Never fall back on unprompted warm beige/terracotta or dark slate + neon purple glow. Explore deep roast/forest/marine/obsidian darks, architectural stone/silver, crisp gallery light, sunlit pastels, or bold chromatic color-blocking.
- **One semantic token source (`:root`).** Define `--uf-bg`, `--uf-surface`, `--uf-surface-subtle`, `--uf-surface-raised`, `--uf-ink`, `--uf-ink-muted` (WCAG AA `>= 4.5:1`), `--uf-line`, and one deliberate `--uf-accent`. Reserve status colors for genuine semantic states.
- **Bridge host tokens into embedded stages.** When embedding a React `Stage` (`kit/`) inside a site, import `kit/uifusion-bridge.css` and wrap with `.uf-bridge` (or `<Stage data-uf-bridge>`) so product demos speak the exact palette, typography, and radii of the page. On dark surfaces, build depth from lighter surface steps (`--uf-surface` -> `--uf-surface-raised`), never heavy drop shadows.

### Typography Discipline (Page vs. Embedded Stage)
- **At most 2 font families** across the project (1 versatile sans across weights, or a deliberate 2-font pairing loaded cleanly). Never add a 3rd monospace font for prices, metrics, or timers — use `font-variant-numeric: tabular-nums` unless building a code, docs, or terminal tool.
- **Strict 3-size body scale below the fold** (`--text-heading`, `--text-body`, `--text-sm`). Differentiate subheadings, buttons, and metadata with weight, color, and family instead of inventing intermediate sizes. Allow a 4th compact step **only** in Mode B dense dashboards/tables. Hero `<h1>` and navbar brand wordmark are exempt from the 3-size count.
- **Legibility floor:** Zero `< 13px` (`0.8125rem`) page text above the fold on desktop; zero `< 10px` text anywhere on `390px` mobile. Keep body prose & lists at one consistent size (`<= 65ch`), sentence-case UI labels (never tracked-out `ALL CAPS` micro-labels), and tight display tracking (`-0.02em` to `-0.05em`).
- **Outline isolation for product shots:** Inside a faux/embedded product stage (`.ss-stage`), use `<div>` (never `<h1>`–`<h6>`) so illustrations never pollute the host page's heading outline, and keep UI text at realistic 1:1 app scale (`11–15px`).

### Opening, Framing & Below-the-Fold Craft
- **Never use the cliché 50/50 split hero** (`left H1 + long paragraph + 2 buttons + divider + 3-4 KPI columns` beside a boxed right visual). On hero-led pages, choose monumental centered type over a wide interactive stage, full-bleed takeover from `y = 0` behind a borderless single-line nav, layered foreground occlusion, or wall-to-wall poster choreography.
- **Single-line desktop nav:** Brand wordmark visibly stronger (larger or bolder) than menu links; fixed headers gain crisp surface separation on scroll so content never collides behind links.
- **Sustain ambition below the fold:** Vary pacing across full-bleed stages, asymmetric editorial spreads, live interactive workbenches, and contrasting bento grids — never collapse into generic 3-column card rows after screen one.
- **Never box a product shot with even margins.** Crop 10–40% of a product window/phone off stage edges (`overflow: hidden`), keep one consistent gutter, crop **only filler** (keep actions, controls, and payoff whole), straddle satellites over chrome/margins with distinct shadow depth, and design a genuine `compact` layout for `358px`/`390px` mobile — never shrink desktop UI to unreadable miniature text.
- **Bento grids are one composed picture:** Only 1/3 to 1/2 of tiles show UI; alternate kinds like a checkerboard (hero UI, single-component crop, big-type stat, statement, object/diagram, collection); window chrome appears at most once; say every string/signal only once across the entire set; stat numbers and units never wrap (`white-space: nowrap`).

### Optical Craft & Anti-Slop Laws (Hard Rejections)
Every item below is a defect. Never ship any of them:
1. **No pre-heading eyebrows or decorative chips:** Start sections directly with `<h1>`/`<h2>`. Zero `.eyebrow`/`.kicker` labels, zero decorative non-interactive badges, pills, or category tags (rounded or square/bordered) above headings, over images, or inside marketing cards. Reserve bordered/capsule pills strictly for interactive controls or genuine semantic status cells inside data tables and app UI.
2. **No button walls or nested card cages:** Max 1 primary CTA button per marketing/content section. Use non-button controls (connected segmented toggles, tabs, radios, switches, sliders, `<select>`) for mode/filter/size choices. Group content with space, `1px` dividers, or subtle surface tint — never bordered cards inside bordered cards.
3. **No decorative numbering or fake telemetry:** Zero `01`/`02`/Roman prefixes unless steps are a genuine sequence; zero synthetic `"LIVE"` pulsing dots or `"SCROLL"` cues.
4. **Direct customer-facing copy:** Benefit-led headings (not raw specs), whole headlines (no `<br><em>` italic splits), zero em-dashes (`—`) or spaced en-dashes (` – `) in generated copy, zero AI buzzwords (*"seamless"*, *"elevate"*, *"reimagined"*, *"unlock the power"*). Preserve user-supplied text verbatim.
5. **No AI shorthand or invented marks:** Zero generic sparkle/wand/star AI icons, zero purple-gradient AI shimmer, zero single-letter-in-colored-square fake logos (use a real `BrandMark`, project SVG, or crisp wordmark), zero emoji used as UI icons.
6. **Optical precision & content resilience:** One icon pack + one stroke weight per surface (filled at `<= 14px`, opaque color only so strokes never onion-skin); nested radii obey `R_outer = R_inner + padding`; center short labels/badges/initials on letters (`text-box: trim-both cap alphabetic`); center currency amounts on digits with sign hung left; no near-tangents (align exactly or separate `>= 8px`). Protect every dynamic layout against oversized real data: `min-width: 0` on flex/grid text children, `flex: none` on sibling icons/buttons, `overflow-wrap: anywhere` or intentional `ellipsis`/`line-clamp` with disclosure (never silent clipping), `line-height >= 1.35` on clipped UI labels so Vietnamese/multi-script diacritics never clip, and never use fixed pixel heights on variable-copy cards ([references/content-resilience.md](./references/content-resilience.md)).

### Interactive Controls, Forms, Modals, Data & Feedback Discipline (Mode B & Real UI)
- **Buttons, forms & modals:** Use action-specific button labels with 6 full states (Default, Hover, Focus-visible, Active, Disabled/`aria-disabled`, Loading/`aria-busy`), WCAG 2.2 touch targets (`>= 24×24px` min, `>= 40–44px` mobile), `touch-action: manipulation`, intentional `-webkit-tap-highlight-color`, and `aria-label` on every icon-only control (`aria-hidden="true"` on decorative icons). Bind every form field with a visible `<label for>` (never placeholder-only), keep deterministic field order, set `spellCheck={false}` on codes/IDs/references/emails, never block paste, prefix currency inputs visually with clearly muted placeholders, pair short related fields in compact 2-column rows on desktop, group with `<fieldset>`/`<legend>`, validate on blur/submit with `aria-invalid="true"` + `aria-describedby` and immediate clear-on-fix, attach a `beforeunload` guard on dirty forms, and use native `<dialog>.showModal()` with `overscroll-behavior: contain`, `aria-labelledby`, labeled close control, safe initial focus, and `Esc`/backdrop focus restoration. Use CSS stretched-link titles for whole-card links (never nested interactive controls) and separate native `<select>` (`<optgroup>`), searchable `role="combobox"`, and `role="menu"` cleanly ([references/forms-modals-controls.md](./references/forms-modals-controls.md)).
- **Document head, touch & keyboard focus:** Declare `<meta name="theme-color">` matching the page ground, `viewport-fit=cover` (never `user-scalable=no` or `maximum-scale=1`), `env(safe-area-inset-*)` on fixed/sticky chrome and drawers, `translate="no"` on brand marks/IDs/codes, and typographic ellipsis `…` (never ASCII `...`). Use native interactive elements (`<button>`, `<a href>`, `<input>`, `<select>`) with exact WAI-ARIA key mapping (`Enter`+`Space` for buttons; `Enter` only for links; `Space` for checkboxes/switches). Never suppress `:focus-visible` without a `>= 3:1` contrast indicator, and apply `scroll-margin-top` so sticky headers never obscure focused targets.
- **Semantic tables & pagination:** Use `<table>` + `<thead>`/`<tbody>` + `<th scope="col">` + accessible `<caption>`/`aria-labelledby`. For row actions on a plain `<table>`, place a native `<button>` or `<a href>` inside the primary cell; keep `<tr>` free of click handlers even with a child control, and never add `tabIndex={0}` or `aria-selected` to a plain row. Operational tables expose a deterministic default sort via `<th aria-sort="..."><button>` and distinct empty vs. zero-match states. Wrap pagination in `<nav aria-label="...">` with `aria-current="page"`, range context (`Showing X–Y of Z`), Prev/Next, page-size control, smooth non-reload updates synced to URL query params, and automatic reset to page 1 on filter/sort/page-size changes. (Mode C `.ss-stage` mockups are exempt.)
- **International (`Intl`) formatting & accessible alerts:** Derive the default `Intl` locale from `navigator.languages?.[0] || navigator.language` (never silently hardcode `'en-US'`), format all numbers, currencies, percentages, dates, and relative times via `Intl`, wrap relative times in `<time dateTime="...">`, and give compact KPI numbers (`K/M/B`, never on exact invoices/balances) touch- and keyboard-accessible exact disclosure (inline secondary value or focusable disclosure control, never hover-only). Route feedback across 4 tiers (inline validation, inline banner, toast, modal `<dialog>`) using `role="alert"` (errors/urgent — never auto-dismissed) or `role="status"` (success/info — pause auto-dismiss on hover/focus), icon + color + accessible dismiss button, and provide an `Undo` toast window or confirmation `<dialog>` for mutating/destructive actions ([references/interaction-data-feedback.md](./references/interaction-data-feedback.md)).

### Two-Tier Causal Motion System
- **Tier 1 — Interactive UI Feedback:** `140ms–240ms`, smooth ease-out `cubic-bezier(0.22, 1, 0.36, 1)`. Animate only explicit GPU-friendly properties (`transform`, `opacity`, `clip-path`). Never `ease-in`, never `transition: all` / `transition-all`, no idle bobbing loops.
- **Tier 2 — Storytelling & Stage Choreography:** Unhurried travel `cubic-bezier(0.45, 0, 0.1, 1)`, arrival `cubic-bezier(0.25, 0.8, 0.25, 1)`. Nothing pops (keep elements mounted through exit); neighbors make room continuously (`Collapse`, `Roll`, `Count`, `Follow`, `Fly`); buttons mutate labels/icons in place without shoving neighbors; every loop reset has a visible cause or unseen snap; `poster` frame tells the whole story cleanly under `prefers-reduced-motion: reduce`.
- **Art-directed imagery:** When imagery earns its place, generate unique custom visuals matched to the container aspect ratio with clean figure-ground negative space, or craft crisp bespoke vector/canvas art. Never guess external URLs or paint muddy full-screen dark scrims.

## 3. Portable Kit & Scripts

`skills/uifusion/` bundles everything needed without runtime animation dependencies:
- **`kit/`**: Complete Stageshow React + CSS kit (`Stage`, `Window`, `Phone`, `LockScreen`, `Notification`, `Thread`, `Bubble`, `Collapse`, `Roll`, `Count`, `Swap`, `Fly`, `Follow`, `Popover`, `Camera`, `Scroll`, `Expand`, `Row`, `Card`, `Button`, `Field`, `Segmented`, `Tabs`, `Toggle`, `Badge`, `Chip`, `Chart`, `Code`, `BrandMark`, etc.) plus `kit/uifusion-bridge.css`. Copy `kit/` into any React project; needs `react`, `react-dom`, `lucide-react`.
- **`scripts/source-lint.mjs`**: Zero-browser static source-hygiene linter (`< 100ms`) emitting terse `file:line` diagnostics for `theme-color`, pinch-zoom lock, paste blocking, clickable non-button rows/divs, `touch-action: manipulation`, `-webkit-tap-highlight-color`, `env(safe-area-inset-*)`, `overscroll-behavior: contain`, `translate="no"`, `navigator.languages` `Intl` locale, `beforeunload` dirty-form guards, `spellCheck={false}`, `Undo`/confirmation recovery, and typographic ellipsis `…`.
- **`scripts/audit.mjs`**: Unified headless Chromium full-page + stage audit & capture CLI (desktop opening, scrolled sections, `390x844` mobile, reduced motion, contrast, typography budget, anti-clutter, layout fit, overflow, and auto-delegation to stage filming).
- **`scripts/film.mjs`, `layout.mjs`, `jumps.mjs`, `class-clash.mjs`**: Stageshow frame-by-frame motion rehearsal, contact-sheet filming, rAF jump/drift scanner, and CSS clash detector.

## 4. Mandatory Closed-Loop Verification Workflow

Keep the target's dev or preview server running. The commands below assume your current directory is `skills/uifusion/` (or the root of a standalone skill copy). From the UIFusion repo root, use `node skills/uifusion/scripts/<script>.mjs` instead. Pass the actual app source directory to the linter and a reachable route URL to the browser tools. Browser checks need `playwright-core` resolvable from the scripts and Chrome/Chromium (or Edge); set `CHROME_PATH` if browser discovery fails. See [verify-and-review.md](./references/verify-and-review.md) for gate details.

Never declare a frontend task complete from source code alone. Always run the live server and execute:

1. **Static Source-Hygiene Lint (instant, zero browser):**
   ```sh
   node scripts/source-lint.mjs "<project-dir>" --gate
   # Add --strict to also gate on source-hygiene warnings (recommended before final handoff).
   ```
2. **Automated Unified Audit & Stress-Test Gate (all modes):**
   ```sh
   node scripts/audit.mjs "<url>" --out shots/<name> --gate
   # Runs Passive checks + Active Content Stress-Test (unbroken tokens, 2.5x-3x long copy,
   # extreme numbers/currencies, Vietnamese diacritics) on Desktop 1440 and Mobile 390.
   # Add --mode workspace for Mode B dense dashboards/tools (allows 4th compact table step)
   # Add --mode stage for standalone Mode C stage captures (auto-skips DOM stress injection)
   # Add --dark to verify dark color-scheme adaptation
   # Add --no-stress only if explicitly running a quick non-stress pass
   ```
   Fix every `FAIL` finding until exit code is `0` (`audit passed`). Never mask a finding by hiding text, applying `overflow-x: clip` to hide blowout, or hacking selectors.
3. **Stage Motion Rehearsal Gate (whenever `.ss-stage` is present):**
   ```sh
   node scripts/film.mjs "<url>" --out shots/<name>/wide-loop.png --gate
   node scripts/film.mjs "<url>" --out shots/<name>/mobile-loop.png --width 390 --gate
   node scripts/film.mjs "<url>" --out shots/<name>/states.png --states --gate
   ```
   Every run must end `rehearsal passed`.
4. **Direct Visual Inspection & Targeted Live Checks:** Read the captured PNGs (`desktop-opening.png`, `desktop-mid.png`, `desktop-footer.png`, `mobile-opening.png`, `reduced-motion.png`, `desktop-stress.png`, `mobile-stress.png`, and any contact sheets) with your image-reading tool. Judge composition, rhythm, typography hierarchy, contrast, imagery fit, long-content resilience, and craft from pixels — not code. Where applicable, [prove sticky headings, data scope, and row actions in the live UI](./references/verify-and-review.md#targeted-live-checks-for-real-data-surfaces); a passing initial-route audit does not exercise every interaction or secondary route.
5. **Fresh-Eye Review:** For major builds or launches, pass ONLY the rendered screenshots, live URL, and a one-line brief (never your plan or excuses) to a fresh reviewer (`references/verify-and-review.md`). Fix the highest-impact visual faults first, re-run the gates, and record outcomes in `REHEARSAL.md`.
