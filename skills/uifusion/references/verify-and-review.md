# Unified Verification Gate, Visual Critique & Fresh-Eye Review

This is the **web release** workflow. For a targeted repair, reproduce and retest the affected route and a neighboring case. For specs, audits without runtime access or native surfaces follow the evidence boundaries in [SKILL.md](../SKILL.md). Never mark a skipped check as a pass. Protect private data in captures and reports.

Pick a policy and plan states before running. See [scenario audits](scenario-audits.md) for additional routes, assertions, limitations, examples and failure codes.

## 0. Stage 0 — Fast Static Source-Hygiene Lint (`scripts/source-lint.mjs`)

Run directly against your project directory (`< 100ms`, zero browser dependencies) to catch source-level engineering invariants that DOM audits cannot observe, outputting terse `file:line` diagnostics:

```sh
node skills/uifusion/scripts/source-lint.mjs "<project-dir>" --gate
# Add --strict to treat warnings as gate failures too; --out report.json to persist JSON
```

| Category | Rule ID | Severity | What it catches |
|---|---|---|---|
| **Document & Touch** | `zoom-disabled` | FAIL | Viewport meta sets `user-scalable=no` or `maximum-scale=1` (blocks pinch zoom) |
| | `missing-theme-color` | WARN | `<head>` lacks `<meta name="theme-color" content="...">` matching page background |
| | `missing-touch-action` | WARN | Interactive stylesheets omit `touch-action: manipulation` (mobile tap delay) |
| | `missing-tap-highlight` | WARN | Stylesheets omit intentional `-webkit-tap-highlight-color` |
| | `missing-safe-area-inset` | WARN | Fixed/sticky chrome lacks `env(safe-area-inset-*)` padding for notched screens |
| | `missing-viewport-fit-cover` | WARN | Fixed/sticky layout lacks `viewport-fit=cover` in viewport meta |
| | `missing-overscroll-contain` | WARN | Dialog/modal/drawer styles lack `overscroll-behavior: contain` |
| **Interactive Semantics** | `clickable-row-no-button` | FAIL | Explicit click handler on a native `<tr>` (including a guarded handler with child controls), or a focusable row outside `role="grid"`. The historical rule ID is unchanged. |
| | `clickable-div-no-control` | FAIL | Non-backdrop `<div onClick>` / `<span onClick>` without native `<button>`/`<a>` or ARIA role |
| **Forms & Recovery** | `paste-blocked` | FAIL | `onPaste` calls `preventDefault()`, blocking password managers and user copy/paste |
| | `missing-beforeunload-guard` | WARN | Stateful `<form onSubmit>` lacks a `beforeunload` guard for unsaved edits |
| | `missing-spellcheck-false` | WARN | Technical input (code, reference, ID, email, URL, batch) lacks `spellCheck={false}` |
| | `mutation-without-recovery` | WARN | Mutating/destructive state handler has no `Undo` recovery toast or confirmation dialog |
| **Locale & Copy** | `hardcoded-intl-locale` | WARN | `Intl` formatter hardcodes a fixed locale without detecting `navigator.languages` |
| | `missing-translate-no` | WARN | Brand mark, IDs, or technical codes lack `translate="no"` protection |
| | `ascii-ellipsis-in-ui` | WARN | UI copy or placeholders use three ASCII dots `...` instead of typographic `…` |

## 1. Stage 1 — Unified Automated Audit (`scripts/audit.mjs`)

Run against your live local server (Vite, Next.js, or HTTP server so web fonts and assets load cleanly):

```sh
# Mode A (Hero-led website / storefront / editorial):
node skills/uifusion/scripts/audit.mjs "http://127.0.0.1:5173/" --out shots/site --gate

# Mode B (Workspace / dashboard / console — permits 4th compact data-table type step):
node skills/uifusion/scripts/audit.mjs "http://127.0.0.1:5173/" --mode workspace --out shots/app --gate

# Mode C (Standalone stage / product illustration):
node skills/uifusion/scripts/audit.mjs "http://127.0.0.1:5173/" --mode stage --out shots/stage --gate

# Optional flags:
#   --policy product  Treat house style as advice (default: house)
#   --matrix          Additional reflow, tablet, text-spacing and forced-color checks
#   --scenarios plan.json   Additional routes, input steps and assertions on disposable fixtures
#   --ready main      Wait for a unique visible element in each new context
#   --dark            Emulate prefers-color-scheme: dark
#   --width 1440      Desktop viewport width (default 1440)
#   --height 900      Desktop viewport height (default 900)
#   --mobile 390      Mobile viewport width (default 390, height 844)
#   --no-stress       Skip active long/oversized content stress-test (enabled by default in hero/workspace modes)
#   --stress-profile  Comma list: unbroken,long-copy,numbers,vi-i18n (default: all four)
#   --strict          Treat warnings as gate failures too
```

### What `audit.mjs --gate` checks (house policy)

Initial mobile now checks shared semantics and contrast in addition to mobile-only sizing. Desktop navigation, hero and Tab traversal are separate. Color sampling includes an sRGB conversion fallback for modern CSS colors. Manually check media, gradients, transparency, wide gamut and focus in context. The gate identifies candidates for review, not a WCAG determination.

| Category | Rule ID | Severity | What it catches |
|---|---|---|---|
| **Document** | `document-language`, `document-title` | FAIL | Missing or blank root language or document title |
| | `image-alt` | FAIL | Image missing a text alternative or an explicit decorative designation |
| | `hidden-tab-stop` | FAIL | Focusable control under `aria-hidden` outside an inert subtree |
| | `positive-tabindex`, `aria-reference` | WARN | Positive tabindex or ambiguous/unresolved label, description or active error reference |
| **Coverage** | `audit-incomplete`, `scenario-incomplete` | FAIL | Could not complete a required capture or action; inspect the step and rerun |
| **Runtime & Media** | `runtime-error` | FAIL | `console.error`, uncaught `pageerror`, HTTP 4xx/5xx resource failures |
| | `broken-image` | FAIL | Any visible `<img>` with `naturalWidth === 0` or distorted aspect ratio without `object-fit: cover` |
| | `horizontal-overflow` | FAIL | `scrollWidth > innerWidth + 1` on Desktop (`1440`) or Mobile (`390`) |
| | `zoom-disabled` | FAIL | `<meta name="viewport">` contains `user-scalable=no` or `maximum-scale=1` (WCAG 1.4.4) |
| | `missing-theme-color` | WARN | Document `<head>` lacks `<meta name="theme-color" content="...">` matching page background |
| **Typography** | `font-budget` | FAIL | More than 2 distinct rendered page font families (excluding code/terminal & `.ss-stage`) |
| | `gratuitous-mono` | WARN | Monospace font used for prices/metrics/labels outside `<code>`/`<pre>`/`<kbd>`/terminal |
| | `body-size-discipline` | FAIL | More than 3 distinct body font sizes below hero (`> 4` in `--mode workspace`; hero `<h1>` & nav brand exempt) |
| | `tiny-atf-text` | FAIL | Any visible page text `< 13px` in opening desktop viewport |
| | `tiny-mobile-text` | FAIL | Any visible text `< 10px` at `390px` mobile |
| | `tracked-caps-label` | FAIL | Tracked-out `ALL CAPS` micro-label (`uppercase`, `letter-spacing >= 0.08em`, `<= 13px`) |
| **Nav & Opening** | `nav-wrap` | FAIL | Desktop navigation links wrapping onto multiple lines |
| | `weak-brand-mark` | WARN | Navbar brand wordmark not visually stronger (size or weight) than nav links |
| | `unseparated-sticky-nav` | FAIL | Fixed/sticky header remains fully transparent with zero border/backdrop when scrolled |
| | `hero-top-gap` | WARN | Hero-led opening surface fails to bleed to `y = 0` |
| | `hero-copy-bloat` | FAIL | Hero supporting copy exceeds 30 words (`> 25` warns) |
| | `split-hero-cliche` | WARN | Cliché `50/50` left-column trapped `<h1>` with bottom stat strip beside boxed media |
| | `hero-kpi-strip` | FAIL | 3–4 column KPI/spec strip bolted to hero bottom |
| **Anti-Clutter & Copy** | `pre-heading-eyebrow` | FAIL | Eyebrow/kicker label perched immediately above `<h1>` or `<h2>` |
| | `decorative-badge` | FAIL | Non-interactive decorative pill/chip/tag above headings, over images, or inside marketing cards |
| | `decorative-numbering` | FAIL | Heading prefixed with `01 `, `[ 01 / 04 ]`, or Roman numeral outside a true ordered sequence |
| | `fake-telemetry` | FAIL | Synthetic `"LIVE"` pulsing badge or `"SCROLL"` cue |
| | `button-wall` | WARN | Marketing section displaying 2+ competing bordered/filled CTA buttons side by side |
| | `nested-card-cage` | FAIL | Bordered card nested directly inside another bordered card |
| | `copy-em-dash` | FAIL | Em-dash (`—`) or spaced en-dash (` – `) in generated page copy |
| | `headline-italic-split` | FAIL | `<br><em>` italic split inside `<h1>` or `<h2>` |
| | `copy-ai-cliche` | WARN | Buzzword slop (*seamless*, *elevate your*, *reimagined*, *unlock the power*, *supercharge*) |
| **Color & Motion** | `wcag-contrast` | FAIL | Foreground/effective-background contrast `< 4.5:1` normal text or `< 3.0:1` large text, including the selected value of a native dropdown |
| | `select-option-contrast` | FAIL | Low computed contrast on an enabled option or group label with an opaque CSS background. Transparent or image-backed menu rows need manual review. This does not measure OS picker pixels. |
| | `transition-all` | FAIL | Computed `transition-property: all` on any visible element |
| | `reduced-motion-hidden` | FAIL | Visible section/headline stuck at `opacity: 0` under `prefers-reduced-motion: reduce` |
| **Box Fit & Stage** | `layout:*` | FAIL | Stageshow `auditLayout` findings: `control-block-fit`, `control-edge-inset`, `container-block-inset`, `nested-composition-crop` |
| | `stage-heading-leak` | FAIL | `<h1>`–`<h6>` used inside `.ss-stage` (use `<div>` to preserve host page outline) |
| | `unit-wrapped` | FAIL | Stat number and its unit wrapping onto separate lines |
| **Keyboard & Focus** | `focus-indicator-missing` | FAIL | Interactive control tested via live `Tab` removes outline without any visible replacement focus style |
| | `focus-indicator-low-contrast` | FAIL | Live `:focus-visible` outline or ring contrast `< 3.0:1` against adjacent effective background |
| | `clickable-not-keyboard-accessible` | FAIL | Non-native interactive role (`button`, `tab`, `checkbox`, `switch`, `option`, `link`) is not disabled yet unreachable (`tabIndex < 0`) |
| | `focus-obscured-by-sticky` | WARN | Live `Tab`-focused element sits underneath a fixed/sticky `<header>` without `scroll-margin-top` clearance |
| **Controls, Forms & Modals** | `icon-button-unlabeled` | FAIL | Standalone icon-only `<button>` or `<a href>` lacks `aria-label`, `aria-labelledby`, or accessible text |
| | `form-input-unlabeled` | FAIL | Visible `<input>`, `<select>`, or `<textarea>` lacks `<label for>`, wrapping `<label>`, `aria-label`, or `aria-labelledby` |
| | `form-label-orphan` | FAIL | Visible `<label for="id">` points to a non-existent element ID |
| | `dialog-missing-accessible-name` | FAIL | Open `<dialog[open]>` or visible `[role="dialog"]`/`[role="alertdialog"]` lacks `aria-labelledby` or `aria-label` |
| | `dialog-missing-close` | FAIL | Open `<dialog[open]>` or visible `[role="dialog"]` lacks a keyboard-focusable close/dismiss `<button>` |
| | `dialog-close-unlabeled` | FAIL | Close button (`×` or icon-only) inside an open dialog lacks an accessible name |
| | `nested-interactive` | FAIL | Interactive control (`<button>`, `<a href>`, `<input>`, `<select>`) is nested inside another `<button>` or `<a href>` |
| | `dropdown-trigger-missing-aria` | FAIL | Custom `[role="combobox"]` or `[aria-haspopup="listbox"|"menu"]` trigger lacks `aria-expanded` |
| | `heading-level-skip` | WARN | Host page skips a semantic heading level (e.g., `<h1>` straight to `<h3>`) outside `.ss-stage` |
| | `form-invalid-no-describedby` | WARN | Visible `[aria-invalid="true"]` input lacks `aria-describedby` or `aria-errormessage` linking to its error message |
| | `form-placeholder-only` | WARN | Non-search form input uses `placeholder` without a visible `<label>` element |
| | `fieldset-missing-legend` | WARN | Visible `<fieldset>` containing form inputs lacks a `<legend>` |
| | `small-touch-target` | WARN | Standalone interactive button/control on `390px` mobile renders smaller than `24×24px` (WCAG 2.2 SC 2.5.8) |
| **Tables & Pagination** | `table-missing-th` | FAIL | Visible data `<table>` (`>= 2` rows, outside `.ss-stage`) lacks `<th>` header cells |
| | `table-th-missing-scope` | FAIL | Visible `<thead> th` lacks explicit `scope="col"` |
| | `table-sort-not-interactive` | FAIL | `<th aria-sort>` lacks an interactive `<button>` or keyboard-focusable sort trigger inside |
| | `table-row-focusable-no-grid` | FAIL | Plain `<table>` row sets `tabindex="0"` or `aria-selected` without `role="grid"` (use a native `<button>`/`<a href>` inside the primary cell) |
| | `table-missing-default-sort` | WARN | Operational/sortable data table (`>= 6` rows or paginated) exposes no active `aria-sort="ascending|descending"` default column |
| | `table-missing-scroll-wrapper` | WARN | Wide overflowing `<table>` lacks a scrollable wrapper with `role="region"` / `tabIndex="0"` |
| | `table-numeric-not-tabular` | WARN | Numeric data cell (`<td>`) lacks `font-variant-numeric: tabular-nums` |
| | `pagination-missing-landmark` | FAIL | Pagination container lacks `<nav aria-label="...">` / `role="navigation"` landmark |
| | `pagination-missing-current` | FAIL | Numbered pagination controls exist with no `aria-current="page"` indicator |
| | `pagination-non-keyboard-control` | FAIL | Pagination item is rendered as a non-focusable `<span>`/`<div>` instead of `<button>` or `<a href>` |
| | `pagination-missing-context` | WARN | Offset/numbered pagination lacks a visible range context summary (e.g., `Showing 1–20 of 150`) |
| | `pagination-missing-default-sort` | WARN | Paginated table/list lacks a visible default sort indicator (`aria-sort` or sort selector) |
| **Data Formatting & Alerts** | `compact-number-no-disclosure` | WARN | Abbreviated compact number (`48.2k`, `$1.4M`) lacks `title`, expanded `aria-label`, or tooltip disclosure |
| | `relative-time-no-datetime` | WARN | Relative time string (`5m ago`, `2 hours ago`) is not wrapped in `<time dateTime="...">` |
| | `alert-missing-live-role` | FAIL | Visible alert/banner/toast lacks `role="alert"`, `role="status"`, or `aria-live` |
| | `alert-dismiss-unlabeled` | FAIL | Alert/toast dismiss button (`×` or icon-only) lacks an accessible `aria-label` / visible name |
| | `alert-color-only` | WARN | Visible `[role="alert"]`/`[role="status"]` conveys state by color alone without icon or clear text classification |
| **Content Resilience (Passive & Active Stress)** | `viewport-edge-bleed` | FAIL | Visible text or control bleeds outside viewport edge (even if hidden by `body { overflow-x: clip }`) |
| | `container-overflow` | FAIL | Child element overflows its non-scrollable parent container horizontally |
| | `silent-text-clip` | FAIL | Text overflows an `overflow: hidden/clip` box without intentional `ellipsis`, `-webkit-line-clamp`, or mask |
| | `critical-text-truncated` | FAIL | Primary `<h1>`, CTA button, or stat/price is clipped or truncated even with ellipsis |
| | `text-overlap` | FAIL | Sibling text or interactive control bounding boxes visually collide (`> 3px` overlap on both axes) |
| | `sibling-crushed` | FAIL | Flex-row icon, avatar, switch, or button is squeezed smaller than its authored/intrinsic width |
| | `diacritic-clip` | FAIL | Vietnamese/multi-script stacked diacritics sit inside `overflow-y: hidden/clip` with too-tight line-height/height |
| | `missing-min-width-zero` | WARN | Flex/grid text child sharing a row with siblings lacks defensive `min-width: 0` |
| | `ellipsis-no-disclosure` | WARN | Truncated `ellipsis` / `line-clamp` text lacks `title`, full `aria-label`, or expand control |

### Captured Artifacts Produced by `audit.mjs`
Inspect the artifact list in `audit-report.json` under `--out`. PNGs use 2× density. Mid/footer need a scrolling page; stress needs active profiles. Extra scenarios add named captures. Defaults:
- `desktop-opening.png` (`1440×900` opening viewport)
- `desktop-mid.png` (`1440×900` scrolled ~45% down, verifying scrolled sticky header & mid-page rhythm)
- `desktop-footer.png` (`1440×900` scrolled to bottom, verifying sustained craft & footer)
- `mobile-opening.png` (`390×844` mobile opening viewport)
- `mobile-full.png` (`390×844` full scrolled mobile page)
- `reduced-motion.png` (`1440×900` under `prefers-reduced-motion: reduce`)
- `desktop-stress.png` (`1440×900` full-page under active long/oversized content stress injection)
- `mobile-stress.png` (`390×844` full-page under active long/oversized content stress injection)

### Compare two audit runs (`scripts/compare.mjs`)

Use a reviewed **before** capture and a fresh **after** capture. Keep both `audit-report.json` files **and** their PNGs. Run the audit gate separately for each build; a pixel match does not clear failed checks. From the repository root:

```sh
# On the baseline build, then on the candidate build with the same route and flags:
node skills/uifusion/scripts/audit.mjs http://127.0.0.1:5173/ --mode workspace --policy product --ready main --out shots/before --gate
node skills/uifusion/scripts/audit.mjs http://127.0.0.1:5173/ --mode workspace --policy product --ready main --out shots/after --gate
# Choose a new output directory on every comparison, outside both inputs.
node skills/uifusion/scripts/compare.mjs shots/before shots/after --out shots/diff-01 --gate --threshold 0 --tolerance 0
```

**Make the capture repeatable.** Pin the browser, OS, fonts, viewport, pixel density, locale, time zone, theme, stress profiles and scenario plan. Seed the same disposable data, clock and random values. Wait for real content, fonts and media. Hold motion at the same frame in the fixture; test motion separately. Capture an unchanged build twice first. Investigate any noise before accepting a nonzero budget. The report cannot verify the full environment, readiness, step contents or data.

- **Pairing:** Only the `artifacts` map is used, by key (e.g. `desktopOpening`), not directory order or filename equality. Use local regular files with simple PNG basenames, no links or URLs. Each manifest can be up to 16 MiB with up to 1,024 artifacts. The CLI checks recorded mode, policy, theme, route (ignoring server origin), desktop/mobile viewports, stress settings and scenarios by ID. Enabled stress needs both `desktopStress` and `mobileStress`. Each `scenario-<id>` needs a matching completed scenario and vice versa, even when both runs have identical keys. Do not change manifests to hide missing coverage.
- **Pixels:** The offline comparator needs Node 20.19+ and no browser. It reads non-interlaced 8-bit RGB or grayscale PNGs with optional alpha (not palettes, `tRNS` or animation), up to 64 MiB and 33,554,432 pixels each. It compares decoded samples without resizing, color-profile conversion or alignment. A pixel counts once if **any** absolute RGBA channel delta exceeds `--tolerance` (integer 0–255). An image changes if `changedPixels / totalPixels` exceeds `--threshold` (0–1). Both default to 0. Equality stays within budget; images are never pooled.
- **Read the result:** `comparison-report.json` gives `status`, `errors`, input `auditStatus` and `comparisons` with each key, filenames, pixel counts, ratio, `changed` and relative `diff` path. Each diff shows counted pixels in magenta on a gray rendering of the candidate, even within budget. Use `bounds` to locate small changes (zero-based `x`, `y`, `width`, `height` in image pixels, not CSS pixels; `null` if none).
- **Exit codes:** `passed` exits 0; `changed` exits **1 with `--gate`**, otherwise 0. Invalid arguments or unsafe output exit **2** and may produce no report. Empty, missing, corrupt or inconsistent inputs, incomplete captures, incompatible settings or different image dimensions (including changed full-page height) mean **`inconclusive`, exit 2**, even if other pairs changed. Any partial diffs are diagnostic only. Inspect the errors and original captures, fix the setup if needed and rerun.

Review both originals at actual size alongside the diff. Check small but critical details such as a lost focus ring or clipped total, even if the overall ratio is tiny. A change says **where pixels differ**, not whether the design improved. Keep the baseline read-only; only a human review of intended changes and the other gates should lead to a separate baseline update. The CLI never approves or replaces it.

## 2. Stage 2 — Stage Rehearsal Gate (`scripts/film.mjs`)

Whenever the page contains one or more `.ss-stage` product illustrations or animated demos:
```sh
node skills/uifusion/scripts/film.mjs "<url>" --out shots/wide-loop.png --gate
node skills/uifusion/scripts/film.mjs "<url>" --out shots/mobile-loop.png --width 390 --gate
node skills/uifusion/scripts/film.mjs "<url>" --out shots/states.png --states --gate
# For a specific beat marked via act.mark('drop'):
node skills/uifusion/scripts/film.mjs "<url>" --out shots/drop.png --at drop --every 50 --count 20
# Long rAF jump scan & CSS clash audit:
node skills/uifusion/scripts/jumps.mjs "<url>" --ms 20000 --report shots/jumps.json
node skills/uifusion/scripts/class-clash.mjs <demo-dir>
```
**Gate rule:** Require both `rehearsal passed` and exit 0 on wide, `390`, and `--states`. A gap or incomplete sample (exit 2) does not establish success or a visual defect. Inspect the recording, rerun on a less loaded machine and report unresolved gaps. `--still` cannot prove motion. Clearing a finding by hiding the element or slapping `data-snap`/`data-crop` on a real fault is forbidden.

## 3. Stage 3 — Direct Visual Critique (What You See -> What You Do)

Inspect every captured PNG directly with your image-reading tool. Fix the **largest structural failure first** (opening/framing -> hierarchy/contrast -> motion -> optical polish):

| You see in the screenshot | You do |
|---|---|
| Cliché 50/50 split hero or cramped `<h1>` | Recompose to full-width centered monumental type, full-bleed takeover, or layered depth |
| Marketing banner hiding a dashboard/tool/docs | Remove the hero completely; open straight into live workspace/content |
| Floating whole window with even margins in a product shot | Bleed 15–35% off one or two edges with one consistent gutter, or fill cleanly |
| Generic 3-column card grid below the fold | Replace with asymmetric editorial spread, contrasting Bento grid, or live workbench |
| Empty void under a list/pane or stretched rows | Add real content rows running cleanly to the crop edge, tighten row pitch (`8–12px`) |
| Tiny unreadable text or shrunk desktop UI on `390px` mobile | Ship a real responsive reflow / `compact` (`358px`) Stage redesign |
| Stat number and unit stacked across two lines | Set `white-space: nowrap` and size cleanly, or move unit into the lead text |
| Muted text fading into ground or muddy dark scrim | Darken/lighten ink to hit `>= 4.5:1` WCAG AA; compose clean figure-ground space |
| Two competing CTA buttons or bordered badge noise | Keep 1 primary CTA; replace choice buttons with segmented controls; delete decorative pills |
| Elements popping in/out or shifting neighbors abruptly | Keep mounted through exit; animate height/width tracks (`Collapse`, `Roll`, `Follow`) |
| Missing focus ring, unaligned table numbers, raw `<div>` tables, or toast blocking CTAs | Add `:focus-visible` (`>= 3:1`) + `scroll-margin-top`; use semantic `<table>`/`<th scope="col">` with `aria-sort` & `tabular-nums`; wrap pagination in `<nav>` with context & `aria-current="page"`; classify alerts with icon + `role="alert"`/`role="status"` |
| Placeholder-only form inputs, unlabeled icon buttons, nested card links, or trapped custom modals | Add visible `<label for>` + `aria-invalid`/`aria-describedby` + `<fieldset>`/`<legend>`; label icon buttons (`aria-label`) & hide decorative SVGs (`aria-hidden="true"`); use CSS stretched-link titles on clickable cards; switch modals to native `<dialog>.showModal()` |

### Targeted live checks for real data surfaces

After the first working slice, exercise the relevant state changes before repeating the pattern elsewhere. Re-run these checks on affected routes before handoff, including secondary routes that actually contain the controls. The initial-route audit and scroll captures are not substitutes for these interactions.

| If present | Exercise it and record the evidence |
|---|---|
| Sticky column headings | Use enough rows to make the intended container scroll. At desktop and `390px`, inspect before, during, and near the end of that scroll; on wide tables also scroll sideways. Headers, sort controls, and focus rings stay whole and readable; body rows never bleed through. Check any overlap with fixed app bars and pinned columns. Save a scrolled frame. |
| KPI and chart | With known records, change the date/filter, then change just the table page. Record the expected and actual KPI and chart values. Shared-scope values reconcile before rounding; different scopes are labeled; paging alone does not change a whole-result aggregate. Check no matches and any exact-value disclosure on keyboard and touch. |
| [Native selects](forms-modals-controls.md#native-selects-in-light-and-dark-themes) | Compare light and `--dark` runs. Check app overrides separately: `--dark` emulates the system preference only. Open the menu in each theme, select with the keyboard and verify the value, outline and arrow remain visible. |
| Native row actions | Tab through the primary and secondary controls. Use `Enter` on links, `Enter` and `Space` on buttons, and tap/click each control. Each performs only its own action; clicking or selecting non-control row text does not open the record. If an action opens a dialog, close it and verify focus returns to its trigger. |

## 4. Stage 4 — Independent Fresh-Eye Review & `REHEARSAL.md`

For a launch, after the applicable gates, seek a **cold visual review** (ideally using a separate reviewer subagent who has NOT seen your planning rationale):

### Fresh-Eye Reviewer Brief
> You are reviewing a live frontend build someone else created. You receive **only** the rendered PNGs (`desktop-opening`, `desktop-mid`, `desktop-footer`, `mobile-opening`, `mobile-full`, `reduced-motion`, plus any contact sheets), the live URL, and a one-line product brief. Do NOT read the builder's plan or excuses.
>
> Judge like the most exacting design director you know — the one who screenshots the single awkward detail and asks "what is this?":
> 1. **First impression & format fit:** Does the opening screen immediately fit this exact subject and format, or does it look like an AI template?
> 2. **Framing, rhythm & below-the-fold craft:** Is the visual conviction sustained to the footer? Are product shots deliberately framed (never boxed/floating) and bento tiles varied?
> 3. **Typography, copy & restraint:** Clean hierarchy, zero eyebrows/decorative pills/em-dashes/button walls, crisp contrast, zero mobile crowding?
> 4. **Motion & polish:** Any awkward crops, alignment slips, uneven padding, icon mismatches, or broken reduced-motion states?
>
> Return a **ranked list** (framing/layout -> hierarchy/copy -> motion -> optical polish). Every finding MUST cite the exact screenshot file and a one-line concrete fix. Do not soften findings. If spotless, return `"nothing"` and list every frame inspected.

### Handover Log (`REHEARSAL.md`)
Record every verified deliverable beside the project or in `reports/`:
```md
# Rehearsal: <project-name>
Mode: <Mode A / Mode B / Mode C / Hybrid>
Direction: <palette, typography pairing, opening archetype>
Captured: desktop-opening (1440x900), desktop-mid, desktop-footer, mobile (390x844), reduced-motion[, wide-loop, mobile-loop, states]
Audit Gate: <exact final line of audit.mjs --gate>
Film Gate: <exact final line of film.mjs --gate, or N/A>
Fresh-Eye Findings -> Fixes:
- <finding + screenshot> -> <fix applied + re-verified>
Targeted Checks: <route, state change, expected vs. actual, and evidence where applicable>
Not Checked: <explicit list of anything not live-tested, e.g. real touch hardware>
```
