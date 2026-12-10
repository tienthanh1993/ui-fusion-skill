# UIFusion Live-Test Rehearsal & Verification Log

Date: 2026-12-10
Skill package: `skills/uifusion/` (`SKILL.md`, 6 fused `references/*.md`, portable React/CSS `kit/` + `uifusion-bridge.css`, headless Chromium `scripts/audit.mjs` + Stageshow `film.mjs`/`layout.mjs`/`jumps.mjs`/`class-clash.mjs`)

---

## 0. Calibration Self-Test (`live-tests/calibration/slop.html`)

- **Purpose:** Verify `scripts/audit.mjs --gate` catches stereotypical AI-slop failures rather than rubber-stamping pages.
- **Result:** `audit failed (21 fail, 8 warn)`, exit code `1` — **17/17 expected rules hit**:
  `horizontal-overflow`, `unseparated-sticky-nav`, `font-budget`, `body-size-discipline`, `tiny-atf-text`, `tracked-caps-label`, `pre-heading-eyebrow`, `decorative-badge`, `decorative-numbering`, `fake-telemetry`, `nested-card-cage`, `copy-em-dash`, `headline-italic-split`, `hero-copy-bloat`, `hero-kpi-strip`, `wcag-contrast`, `transition-all`.

---

## 1. Upstream Skill Improvements Discovered During Live Testing

Live testing surfaced three real issues that were patched directly inside `skills/uifusion/` so every future agent benefits automatically:

1. **Async Webfont Clipping in `kit/motion/Roll.tsx`:** When host sites load Google Fonts (e.g. `Plus Jakarta Sans`), `Roll.tsx` previously locked initial rest width to fallback system metrics before web fonts finished loading, clipping trailing characters in `<Button>`, `<Badge>`, and `<Roll>` (`"Replay PF"`, `"Over ca"`). Added a `document.fonts.ready` re-measurement pass inside `RollNow`.
2. **Fixed Transparent Header Contrast Sampling in `scripts/audit-core.mjs`:** When a borderless `position: fixed` header floats over a full-bleed dark hero, ancestor-walking previously fell through to `body`'s light background color. Updated `effectiveBg()` to stop at transparent positioned roots and inspect `document.elementsFromPoint(cx, cy)` to sample the actual painted hero layer beneath.
3. **Fresh-Eye Craft Laws Added to `references/`:** Encoded mobile workspace sub-navigation preservation, single-focal-accent separation between navbar and hero CTA, tabular right-alignment + mathematical cross-section consistency, explicit dashboard chart Y-axis/SLO threshold lines, hiding `"Pause demo"` under `prefers-reduced-motion: reduce`, and `>= 1000ms` calm stage opening holds.

---

## 2. Work 1 — Kestrel (`live-tests/01-kinetic-saas`)

- **Mode:** Hybrid Mode A (Hero-Led Product Launch) + Mode C (Live Animated Stageshow Hero Workbench + Contrasting 5-Tile Bento Grid)
- **Direction:** Architectural mineral light (`#F3F4F1` / `#FFFFFF`), carbon dark contrast tile (`#131715`), drafting cobalt accent (`#0F52BA`), single sans family (`Plus Jakarta Sans`) + `JetBrains Mono` strictly in code/terminal, 3 body sizes (`36px / 16px / 14px`).
- **Captured:** `desktop-opening.png`, `desktop-mid.png`, `desktop-footer.png`, `mobile-opening.png`, `mobile-full.png`, `reduced-motion.png`, `stage-wide-loop.png`, `stage-mobile-loop.png`, `stage-states.png`.
- **Audit Gate:** `audit passed (0 warn)`
- **Film Gates:** Wide loop `rehearsal passed`; 390 compact loop `rehearsal passed`; `--states` `rehearsal passed`.
- **Interactions:** `INTERACTION PASS [01-kinetic-saas]: pause/play, workflow tabs, in-place copy`
- **Fresh-Eye Findings -> Fixes:**
  - Mobile popover colliding over row 2 + missing delta -> Reflowed compact (`358x340`) stage to inline expanding `<Collapse>` drawer + compact `Local gate` delta row (`will-change: transform`).
  - Desktop opening caught mid-fade popover -> Held calm initial frame for `1250ms` before first move; fixed popover horizontal anchor.
  - `Pause demo` visible under `prefers-reduced-motion: reduce` -> Hidden automatically via `useReducedMotion()`.
  - Unaligned numeric PR check column -> Fixed-width right-aligned tabular CSS grid tracks (`minmax(0, 1fr) 76px 88px`).
  - Dark bento widow & `+68 ms` vs `+158 ms` latency mismatch -> Tightened copy and reconciled `loadTaxRate() (+68 ms)` across hero, flamegraph, and PR check.

---

## 3. Work 2 — Meridian (`live-tests/02-live-workspace`)

- **Mode:** Mode B (Immediate-Entry Dark Operations Console, zero marketing hero)
- **Direction:** Architectural obsidian-pine dark theme (`#0B0E0D` -> `#121715` -> `#1A211E`), `color-scheme: dark`, emerald signal (`#34D399` / `#1D9A6C`), single `Inter` sans + `JetBrains Mono` for commit SHAs/logs, 4 workspace sizes (`24px / 16px / 14px / 13px`), semantic `@container` responsive table, native `<dialog>` slide-over inspector drawer.
- **Captured:** `desktop-opening.png`, `desktop-mid.png`, `desktop-footer.png`, `mobile-opening.png`, `mobile-full.png`, `reduced-motion.png`.
- **Audit Gate:** `audit passed (0 warn)`
- **Interactions:** `INTERACTION PASS [02-live-workspace]: region filter, chart range, native <dialog> drawer, rollback, Esc`
- **Fresh-Eye Findings -> Fixes:**
  - Dropped nav & environment selector on mobile -> Added compact mobile `Production` selector + scrollable `Deployments / Edge PoPs / Routing rules` sub-nav strip.
  - Unlabeled latency chart & dead upper void -> Added `0 / 20 / 40 / 60 ms` Y-axis ticks, dashed `35 ms SLO` line, real timestamps (`13:00`..`14:00`), full-height plot scaling.
  - Half-empty regional panel & SLO math contradiction -> Expanded to 5 PoPs including `eu-central (Frankfurt) 54 ms` in amber matching global `41 ms` (`Above 35 ms SLO`).
  - Mobile KPI height unevenness & desktop left-aligned table numbers -> Uniform `2x2` mobile KPI cards + right-aligned tabular table columns.

---

## 4. Work 3 — Fjordline Instruments (`live-tests/03-chromatic-editorial`)

- **Mode:** Mode A (Full-Bleed Chromatic Editorial Brand & Interactive Storefront)
- **Direction:** Baltic marine navy (`#0B1F33`) + gallery cool light (`#F5F7FA`) + international signal orange (`#C43912`), `Space Grotesk` display + `Inter` body (`tabular-nums`, zero 3rd monospace font), 3 body sizes (`36px / 16px / 14px`), custom studio photography (`hero-barometer.jpg`, `detail-casing.jpg`), interactive non-button configurator (segmented finish switcher, radio sensor packs, range slider driving a live SVG barometer dial).
- **Captured:** `desktop-opening.png`, `desktop-mid.png`, `desktop-footer.png`, `mobile-opening.png`, `mobile-full.png`, `reduced-motion.png`.
- **Audit Gate:** `audit passed (0 warn)`
- **Interactions:** `INTERACTION PASS [03-chromatic-editorial]: finish segmented control, radio pricing, live dial slider, reserve CTA`
- **Fresh-Eye Findings -> Fixes:**
  - Mobile hero `<h1>` overlapped illuminated silver hardware -> Recomposed mobile hero vertically (FL-4 framed cleanly in upper `310px`, typography below on solid Baltic navy).
  - Bare wireframe configurator circle -> Upgraded to machined CNC bezel reflecting selected finish (`Anodized Silver / Baltic Slate / Signal Orange`), numbered `960–1040 hPa` calibration scale, and burnt-orange storm-drop arc.
  - Blank left void beside configurator heading -> Placed heading full-width above top-aligned 2-column grid.
  - Desktop subcopy grazed hardware corner + competing orange nav button + missing footer mark -> Narrowed `.fl-hero__lead` to `39ch`, styled nav `Order FL-4` as translucent hairline so hero CTA owns burnt-orange, added circular brand mark to footer.

---

## 5. Additional Checks & Not Checked

- **TypeScript (`npx tsc --noEmit`):** `TYPECHECK_OK` across `skills/uifusion/kit` and all 3 live-test apps.
- **CSS Namespace Isolation (`scripts/class-clash.mjs`):** `no overlapping class namespaces detected`.
- **Not Checked:** Physical iOS/Android touch hardware (verified via headless Chrome `390x844` viewport emulation, keyboard navigation, and reduced-motion emulation); Safari/Firefox rendering engines (verified on locally installed Google Chrome via `playwright-core`).
