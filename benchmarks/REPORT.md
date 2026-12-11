# LedgerPulse Head-to-Head: Empirical UI Skill Benchmark

One product brief, four AI agent skills, four isolated builds, three evaluation layers. This report documents exactly what was run, what was measured, and where each skill won or lost, **including where UIFusion lost**.

> [!WARNING]
> **Read the bias disclosure first.** Tier 1 below is measured with UIFusion's own audit engine (`skills/uifusion/scripts/audit.mjs`), and the UIFusion builder ran that same engine during its build loop. A perfect Tier 1 score for UIFusion is therefore partly "trained to the test". Tiers 2 and 3 exist specifically to counterbalance this: Tier 2 scores every build against **Vercel's** rulebook, and Tier 3 is a **blinded** visual review.

## 1. Protocol

| Item | Value |
| :-- | :-- |
| Brief | [`PROMPT.md`](./PROMPT.md): LedgerPulse Payout & Settlement Console (React + TypeScript + Vite), identical word-for-word for all builders |
| Builders | 4 fresh `self` subagents, same model, launched in parallel at 2026-12-10 11:59:30Z, each reading **only** its own upstream skill |
| Starter | Identical neutral Vite 6 + React 18 + TS 5 starter; only `react`, `react-dom`, `lucide-react` available |
| Evaluation harness | [`evaluate.mjs`](./evaluate.mjs) (Tier 1 + functional journeys), [`vercel-crossaudit.mjs`](./vercel-crossaudit.mjs) (Tier 2) |
| Raw data | [`results/summary.json`](./results/summary.json), [`results/vercel-crossaudit.json`](./results/vercel-crossaudit.json), per-build `results/<id>/audit-report.json` |

### Upstream skills (exact commits)

| Build | Skill | Source @ commit |
| :-- | :-- | :-- |
| `01-anthropic-frontend-design` | Anthropic `frontend-design` | [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design) @ `c82f95b` |
| `02-ui-ux-pro-max` | NextLevelBuilder `ui-ux-pro-max` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) @ `95b29e8` (builder actually executed `search.py --design-system`) |
| `03-vercel-web-design-guidelines` | Vercel `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) @ `5a37a63` + [web-interface-guidelines `command.md`](https://github.com/vercel-labs/web-interface-guidelines) @ `434b7f9` |
| `04-uifusion` | UIFusion | this repo @ `95ff462` |

## 2. Headline Results

| Metric | Anthropic | ui-ux-pro-max | Vercel | UIFusion |
| :-- | :-: | :-: | :-: | :-: |
| Wall-clock build time | **10m 00s** | 10m 59s | 10m 57s | 15m 19s |
| `tsc --strict` + `vite build` | Pass | Pass | Pass | Pass |
| Production bundle (JS + CSS, gzip) | 66.3 KB | 71.1 KB | **66.1 KB** | 66.9 KB |
| Source LOC (`src/` + `index.html`) | 5,361 | 6,277 | **4,737** | 5,131 |
| Functional journeys (8 Playwright flows) | 8/8 | 8/8 | 8/8 | 8/8 |
| **Tier 1** universal DOM/a11y/stress: FAIL / WARN | 4 / 12 | 9 / 11 | 2 / 16 | **0 / 0** |
| **Tier 2** Vercel `command.md` mechanical checks | 11/27 | 16/27 | **26/27** | 17/27 |
| **Tier 3** blinded visual review (avg of 5, /10) | 8.22 (2nd) | 7.66 (3rd) | 7.30 (4th) | **8.58 (1st)** |
| UIFusion stylistic invariants (reported only, not scored) | 6 | 12 | 13 | 0 |

**One-line takeaway:** every skill produced a working, type-safe app. UIFusion led on rendered accessibility, stress resilience and the blinded visual review, but took ~45% longer and was beaten clearly by Vercel's skill on source-level engineering hygiene.

## 3. Tier 1: Universal Runtime Standards (UIFusion audit engine)

Run in headless Chromium at `1440×900` and `390×844`, with live `Tab` traversal, reduced-motion, a live audit of the **open** New Payout modal, and 4 active content-stress profiles (`unbroken`, `long-copy`, `numbers`, `vi-i18n`). UIFusion's opinionated taste rules (font budget, decorative chips, em-dashes, tiny labels) are separated out and **not** counted here.

| Build | Failures (real, verified) | Warnings |
| :-- | :-- | :-- |
| Anthropic | 3× `<th>` without `scope="col"`; pagination wrapper is a `<div aria-label>` with no `nav`/role, so the label is ignored by assistive tech | 5× `14m ago` not wrapped in `<time datetime>`, `$48.2K` without full-value disclosure, 6× missing `min-width: 0` |
| ui-ux-pro-max | Under content stress only: a 40-char unbroken token blows the featured KPI card past the viewport (+1,374px), overlapping its neighbour by 316×150px on desktop and mobile | `$48.2K` disclosure, 10× missing `min-width: 0` |
| Vercel | `Failed` status badge `#DC2626` on `#FEF2F2` measures **4.41:1** (AA needs 4.5:1) | 5× mobile sort buttons are 22px tall (WCAG 2.2 min 24px), `h1 → h3` heading skip, 10× missing `min-width: 0` |
| UIFusion | none | none |

Caveats: `scope="col"` is a best practice; browsers infer it for simple tables, so treat it as low impact. The stress profiles are synthetic worst cases; ui-ux-pro-max renders correctly with the brief's real data (see screenshots).

### Functional journeys (all 4 builds: 8/8)

Alert banner, `7d/30d/90d` chart switching, text search, `Failed` filter, column sort toggle, pagination, row → detail drawer, and the New Payout modal (negative amount rejected with `aria-invalid`, valid submit closes, `Esc` closes and restores focus). Only UIFusion used native `<dialog>.showModal()`; the other three used `role="dialog"` with hand-written focus traps, which also passed.

## 4. Tier 2: Cross-Audit With Vercel's Rulebook

[`vercel-crossaudit.mjs`](./vercel-crossaudit.mjs) checks the 27 rules from Vercel's `command.md` that can be verified mechanically from source. It tests presence, not correctness, so a pass means "the technique is used somewhere", not "used everywhere it should be".

| Vercel rule | Anthropic | ui-ux-pro-max | Vercel | UIFusion |
| :-- | :-: | :-: | :-: | :-: |
| `<meta name="theme-color">` | **Fail** | Pass | Pass | **Fail** |
| `color-scheme` declared | **Fail** | Pass | Pass | Pass |
| Skip link to main content | Pass | Pass | Pass | Pass |
| `scroll-margin-top` on anchors | **Fail** | Pass | Pass | Pass |
| `prefers-reduced-motion` | Pass | Pass | Pass | Pass |
| No `transition: all` | Pass | Pass | Pass | Pass |
| `tabular-nums` | Pass | Pass | Pass | Pass |
| `text-wrap: balance/pretty` | **Fail** | Pass | Pass | Pass |
| `…` not `...` in copy | Pass | **Fail** | Pass | Pass |
| `min-width: 0` on flex children | Pass | Pass | Pass | Pass |
| URL reflects filters/pagination | **Fail** | **Fail** | Pass | Pass |
| No click handlers on `<tr>`/`<div>` | **Fail** | **Fail** | **Fail** | **Fail** |
| `beforeunload` guard for unsaved form | **Fail** | **Fail** | Pass | **Fail** |
| `spellCheck={false}` on codes/refs | **Fail** | **Fail** | Pass | **Fail** |
| `autocomplete` on inputs | **Fail** | Pass | Pass | Pass |
| Inputs have `name` | Pass | Pass | Pass | Pass |
| `touch-action: manipulation` | **Fail** | Pass | Pass | **Fail** |
| `-webkit-tap-highlight-color` | **Fail** | **Fail** | Pass | **Fail** |
| `overscroll-behavior: contain` in overlays | **Fail** | **Fail** | Pass | Pass |
| `env(safe-area-inset-*)` | **Fail** | **Fail** | Pass | **Fail** |
| `translate="no"` on brand/IDs | **Fail** | **Fail** | Pass | **Fail** |
| Locale from `navigator.languages` | **Fail** | **Fail** | Pass | **Fail** |
| `Intl.NumberFormat/DateTimeFormat` | Pass | Pass | Pass | Pass |
| `aria-live` for async updates | Pass | Pass | Pass | Pass |
| Undo window for mutations | **Fail** | **Fail** | Pass | **Fail** |
| Zoom not disabled | Pass | Pass | Pass | Pass |
| Paste not blocked | Pass | Pass | Pass | Pass |
| **Total** | **11/27** | **16/27** | **26/27** | **17/27** |

### What this exposes in UIFusion

UIFusion's DOM audit cannot see these, and its build missed 10 of them: `theme-color`, `beforeunload`, `spellCheck`, `touch-action`, tap highlight, safe-area insets, `translate="no"`, `navigator.languages`, Undo, and clickable rows. The row case is the most interesting: builds 01–03 put `onClick` on `<tr>` but also render a real `<button>` inside the row as the keyboard path. UIFusion instead made the `<tr>` itself focusable (`tabIndex={0}` + `onKeyDown`) and added `aria-selected` without a `grid` role ([`App.tsx:918`](./04-uifusion/src/App.tsx#L918)). By Vercel's rule that is the weaker pattern, and UIFusion's own audit did not flag it.

## 5. Tier 3: Blinded Visual Review

Desktop opening, desktop footer, mobile opening and open-modal screenshots of each build were copied into anonymised folders. A fresh reviewer saw **only** those 16 images and `PROMPT.md`, with no skill names, paths or source.

Blind key: **Alpha** = Vercel, **Beta** = Anthropic, **Gamma** = UIFusion, **Delta** = ui-ux-pro-max.

| Candidate | Originality & craft | Typography & hierarchy | Data scannability | Modal & form | Mobile `390` | **Avg** |
| :-- | :-: | :-: | :-: | :-: | :-: | :-: |
| Gamma (UIFusion) | 8.9 | 8.8 | 8.4 | 7.9 | **8.9** | **8.58** |
| Beta (Anthropic) | 8.7 | 8.4 | 7.9 | **8.8** | 7.3 | 8.22 |
| Delta (ui-ux-pro-max) | 7.8 | 7.9 | **8.6** | 7.7 | 6.3 | 7.66 |
| Alpha (Vercel) | 6.4 | 7.4 | 6.9 | 8.2 | 7.6 | 7.30 |

Reviewer critiques (condensed, defects included for every candidate):

- **Gamma / UIFusion (1st).** Strengths: cleanest chart (round `$50K` steps, unobstructed target label, highlighted bar tied to a readout strip) and the best mobile header (segmented env control collapses to a dropdown, two rows, no clipping). Defects: exact `$48,214` hidden behind a hover-only dotted underline (poor on touch); **weakest modal of the top two**, with no `$` prefix, an unformatted `14500` placeholder that looks pre-filled, and tall single-column stacking; table headers not sticky; no counts on filter pills.
- **Beta / Anthropic (2nd).** Strengths: boldest desktop hierarchy (serif `$1,482,650` in a navy telemetry stage), actionable `Filter US -> JP` in the alert, and the **best modal** (visible focus ring, 2-column corridor + `$`-prefixed amount). Defects: the average-line label is occluded behind the last bar (`g $211.8K`), Y-axis ticks in thirds (`$116.7K`, `$233.3K`), and the mobile nav clips the `Sandbox` toggle at the right edge.
- **Delta / ui-ux-pro-max (3rd).** Strengths: richest operational telemetry (dual-series benchmark chart, `Data table` fallback, red stripes on failed rows, amber `US → JP` badges echoing the alert, exact UTC under every relative time). Defects: heavy vertical chrome (only one KPI card above the fold on mobile; table fully below the fold on desktop), neon-green contrast fatigue, mixed `→` / `->` glyphs.
- **Alpha / Vercel (4th).** Strengths: balanced 2-column modal with a live `Estimated rail fee` in the footer, clean table with explicit `Adjustment` sublabels. Defects: generic template look, a narrowed chart with ~25% dead space on each side, no visible active state on `7d/30d/90d`, and a misaligned `AMOUNT` header.

## 6. Evaluator Bugs Found and Fixed During the Benchmark

Running UIFusion's audit on code it did not write surfaced false positives. All were fixed in `skills/uifusion/scripts/` **before** the final run, `npm run test:calibration` stayed at 57/57 after each change, and **every fix raised competitors' scores, none raised UIFusion's**:

1. `pagination-non-keyboard-control` flagged `<span>` text inside a real `<button>`.
2. `form-input-unlabeled` rejected valid visually hidden `<label for>`.
3. `viewport-edge-bleed` flagged off-screen skip links.
4. `text-overlap` flagged wrapping inline `<strong>` + `<span>` siblings.
5. `focus-obscured-by-sticky` flagged skip links; favicon 404s counted as runtime errors.
6. `table-numeric-not-tabular` ignored `tabular-nums` on a child `<span>` (false WARN on 02 and 03).
7. `pagination-missing-context` missed `1–10 of 14` when `textContent` glued it onto `<select>` option text (false WARN on 01).
8. `alert-color-only` treated a chart hover readout with `aria-live` as an alert (false WARN on 03).
9. `focus-indicator-missing` ignored `:focus-within` rings on a parent and stroke changes on SVG chart bars (false FAILs on 01 and 03).

Harness bugs, also fixed: the first run leaked `NODE_ENV=development` from Vite's dev server into builds 02–04 (inflating their bundles to ~122 KB), and the modal probe matched a close button whose `aria-label` contained "schedule".

## 7. Limitations

- **Single run, single brief, single model.** Results come from one sample per skill. A different brief (marketing site, mobile-first app) or model could reorder them.
- **Tier 1 is UIFusion's engine** (see the warning at the top). Tier 2 is a presence check of Vercel's rules, not a full manual Vercel review.
- **The blinded reviewer is the same model family as the builders**, not a human panel.
- **Wall-clock time** includes model latency and is noisy, but UIFusion's extra ~4.5 minutes is consistent with its mandatory Chromium audit and screenshot-fix loop.

## 8. Conclusions

| If you care most about… | Best performer here |
| :-- | :-- |
| Lowest latency and least prompt overhead | Anthropic `frontend-design` |
| Source-level engineering hygiene (URL state, unsaved-change guards, i18n, touch details) | **Vercel `web-design-guidelines`**, by a wide margin |
| Rich, domain-informed operational telemetry | NextLevelBuilder `ui-ux-pro-max` |
| Rendered accessibility, stress resilience, mobile polish, overall visual craft | UIFusion |

The results support the combined workflow suggested in the README: **build and gate with UIFusion, then run Vercel's static review.** Run on UIFusion's `v1.0.0` output (`95ff462`), that review flagged 10 concrete gaps that no amount of DOM auditing would have caught.

## 9. Post-Benchmark Hardening (UIFusion `v1.1.0`)

To preserve the historical integrity of this experiment, `benchmarks/04-uifusion/` and the measured numbers above are **not** retroactively modified. Instead, every gap surfaced by Tiers 2 and 3 was patched directly into UIFusion (`v1.1.0`):

1. **New static source-hygiene linter ([`skills/uifusion/scripts/source-lint.mjs`](../skills/uifusion/scripts/source-lint.mjs)):** Runs in `< 100ms` with zero browser dependencies, emitting terse `file:line` findings for all 10 missed Vercel checks (`theme-color`, `beforeunload`, `spellCheck={false}`, `touch-action: manipulation`, `-webkit-tap-highlight-color`, `viewport-fit=cover` + `env(safe-area-inset-*)`, `overscroll-behavior: contain`, `translate="no"`, `navigator.languages` `Intl` locale, `Undo`/confirmation recovery, and clickable rows/divs without native `<button>`/`<a>`) plus `zoom-disabled`, `paste-blocked`, and ASCII `...` ellipsis (16 calibrated rules).
2. **3 new live DOM rules in [`audit-core.mjs`](../skills/uifusion/scripts/audit-core.mjs):** `table-row-focusable-no-grid` (forbids `<tr tabindex="0">` / `aria-selected` outside `role="grid"`), `zoom-disabled`, and `missing-theme-color` — expanding calibration coverage from `57/57` to **`76/76`**.
3. **Updated skill instructions (`SKILL.md` + 4 `references/*.md`):** Codified the 10 source-level checks, native primary-cell `<button>` table rows, touch-accessible exact KPI disclosure, and ergonomic modal field layouts (currency prefixes, muted placeholders, compact 2-column short-field pairs).
4. **Live-test enforcement (`live-tests/`):** Wired `source-lint.mjs --gate --strict` into `live-tests/run-one.mjs` and upgraded all 3 reference live-tests (including native row `<button>` triggers and live `Undo` toast recovery in `02-live-workspace`).

## 10. Empirical Re-Test: UIFusion `v1.1.0` (`05-uifusion-v1.1`)

To verify whether the `v1.1.0` patches actually change real agent output—rather than just adding unused rules—we scaffolded a fresh neutral starter (`benchmarks/05-uifusion-v1.1/`) and ran a new, isolated builder subagent with the exact same [`PROMPT.md`](./PROMPT.md), reading **only** `skills/uifusion/SKILL.md` (`v1.1.0`, commit `b3423ae`) and its `references/*.md` (strictly forbidden from reading `01`–`04`, `REPORT.md`, or `vercel-crossaudit.mjs`).

### 5-Way Comparison (`v1.0.0` preserved intact alongside `v1.1.0`)

| Metric | Anthropic | ui-ux-pro-max | Vercel | UIFusion `v1.0` | **UIFusion `v1.1`** |
| :-- | :-: | :-: | :-: | :-: | :-: |
| Wall-clock build time | **10m 00s** | 10m 59s | 10m 57s | 15m 19s | **19m 59s** *(slowest)* |
| Production bundle (JS + CSS, gzip) | 66.3 KB | 71.1 KB | **66.1 KB** | 66.9 KB | 69.3 KB |
| Source LOC (`src/` + `index.html`) | 5,361 | 6,277 | **4,737** | 5,131 | 6,087 |
| Functional journeys (8 Playwright flows) | 8/8 | 8/8 | 8/8 | 8/8 | 8/8 |
| **Tier 1** universal DOM/a11y/stress: FAIL / WARN | 4 / 12 | 9 / 11 | 2 / 16 | **0 / 0** *(v1.0 rules)* | **0 / 0** *(Light & Dark, incl. 3 new v1.1 DOM checks)* |
| **Tier 2** Vercel `command.md` mechanical checks | 11/27 | 16/27 | **26/27** | 17/27 | **26/27** *(+9 rules closed)* |
| **Tier 3** 5-way blinded visual review (avg /10) | 8.30 (3rd) | 7.96 (4th) | 7.20 (5th) | 8.66 (2nd) | **8.68 (1st)** |

### Tier 2 Proof (`17/27 → 26/27`)

Running [`vercel-crossaudit.mjs`](./vercel-crossaudit.mjs) across all 5 builds shows `05-uifusion-v1.1` organically passed **26/27**—matching Vercel's own build (`26/27`) and closing every one of the 9 missing requirement rules (`theme-color`, `beforeunload`, `spellCheck={false}`, `touch-action: manipulation`, `-webkit-tap-highlight-color`, `env(safe-area-inset-*)`, `translate="no"`, `navigator.languages`, and `Undo` toast recovery). Its single remaining `clickable-row` match ([`BatchesTable.tsx:314`](./05-uifusion-v1.1/src/components/BatchesTable.tsx#L314)) now follows the exact accessible pattern used by Vercel's own build: a native `<button>` inside `<th scope="row">` for keyboard/screen-reader activation plus pointer convenience `onClick` on `<tr>` that ignores text selection and nested controls (zero `<tr tabIndex={0}>` anti-pattern).

> [!NOTE]
> Matching Vercel's `26/27` confirms that `v1.1.0`'s new `source-lint.mjs` + updated instructions successfully enforce these source-level practices on an unassisted build. Credit for identifying those 10 blind spots belongs squarely to Vercel's `web-design-guidelines`.

### Tier 3 Proof (Fresh 5-Way Blinded Visual Review)

A fresh blind reviewer evaluated 20 anonymized screenshots (`Candidate-1` through `Candidate-5`, newly shuffled blind key: **1** = ui-ux-pro-max, **2** = UIFusion `v1.1`, **3** = Vercel, **4** = UIFusion `v1.0`, **5** = Anthropic):

| Candidate | Originality & craft | Typography & hierarchy | Data scannability | Modal & form | Mobile `390` | **Avg** |
| :-- | :-: | :-: | :-: | :-: | :-: | :-: |
| Candidate-2 (UIFusion `v1.1`) | 8.2 | 8.7 | 8.6 | **9.0** | **8.9** | **8.68 (1st)** |
| Candidate-4 (UIFusion `v1.0`) | **9.2** | **8.9** | 8.1 | 8.4 | 8.7 | 8.66 (2nd) |
| Candidate-5 (Anthropic) | 9.0 | 8.6 | 7.9 | 8.7 | 7.3 | 8.30 (3rd) |
| Candidate-1 (ui-ux-pro-max) | 8.0 | 8.1 | **8.9** | 8.3 | 6.5 | 7.96 (4th) |
| Candidate-3 (Vercel) | 6.6 | 7.4 | 6.8 | 7.6 | 7.6 | 7.20 (5th) |

**What improved empirically in `v1.1.0`:**
- **Modal & Form Ergonomics (`8.4 → 9.0`, 1st in cohort):** Pairing `Settlement corridor *` and `$`-prefixed `Payout amount (USD) *` in a compact 2-column row with muted placeholders and clear rail fee cards moved UIFusion from behind Anthropic (`8.7`) to #1 on modal craft.
- **Data Scannability (`8.1 → 8.6`) & Mobile Density (`8.7 → 8.9`, 1st in cohort):** Showing `Exact $48,214 in clearing queue` inline below `$48.2K` (eliminating hover-only gating), adding status counts (`All 14 / Settled 9 / Processing 3 / Failed 2`), pairing the volume chart with a reconciled 4-corridor clearing panel, and fitting all 4 KPIs cleanly above the `390×844` mobile fold lifted both dimensions.
- **Adaptive Light + Dark theme:** Passed `audit.mjs --mode workspace --gate --strict` with `0 FAIL, 0 WARN` in **both** Light default and `--dark` mode.

**Honest regressions & tradeoffs in `v1.1.0`:**
- **Wall-clock latency grew to `19m 59s`** (~2× Anthropic/Vercel/ui-ux-pro-max and ~4.5m slower than `v1.0.0`), because the builder verified `source-lint --strict`, Light + Dark `audit.mjs`, secondary views (`Merchants`, `Rules`), and E2E Playwright flows.
- **Larger code footprint:** `6,087 LOC` / `69.3 KB` gzip (vs `v1.0.0`'s `5,131 LOC` / `66.9 KB` and Vercel's lean `4,737 LOC` / `66.1 KB`).
- **Concrete visual blemishes caught by the blind critic:** Conventional cobalt palette scored lower on Visual Originality (`8.2`) than `v1.0.0`'s bespoke hunter-green (`9.2`); scrolling to the footer slices the table `<thead>` behind the sticky topbar (`05-uifusion-v1.1-desktop-footer`); and the chart's 30d subtitle (`$2,430,600 total in 30d`) does not visibly reconcile with the `$1,482,650` KPI card (even though the adjacent `Corridor clearing` panel does reconcile to `$1,482,650`).

## Reproduce

```powershell
npm install
node benchmarks/evaluate.mjs          # rebuilds all 5 apps, Tier 1 + functional journeys -> benchmarks/results/
node benchmarks/vercel-crossaudit.mjs # Tier 2 matrix across all 5 builds -> benchmarks/results/vercel-crossaudit.json
```

Key screenshots: [`screenshots/`](./screenshots/) (`<build>-desktop-opening.png`, `-mobile-opening.png`, `-modal-open.png`, `-desktop-stress.png`).
