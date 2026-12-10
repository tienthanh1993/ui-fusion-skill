# UIFusion

**The ultimate fused frontend design, product-stage choreography, and automated visual verification skill for AI Agents.**

UIFusion unifies the complementary strengths of two upstream open-source AI Agent skills into a single, zero-contradiction skill package with deterministic headless Chromium visual gating:

1. **Google Gemini — [`gemini-frontend-design`](https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md)** *(Apache-2.0)*: Tailored visual direction, anti-slop color palettes, strict 2-font / 3-size typography, opening format fit, non-split hero archetypes, art-directed imagery, anti-clutter UI invariants, and customer-facing copy hygiene.
2. **Benji Taylor — [`stageshow`](https://github.com/benjitaylor/skills/tree/main/stageshow)** *(MIT)*: Portable React/CSS Stage, Frames, Motion, and Small Parts kit (`kit/`), 17 framing/bleed/satellite layouts, Bento grid composition grammar, optical micro-typography, causal choreography, frame-by-frame rehearsal gating (`film.mjs`, `layout.mjs`, `jumps.mjs`, `class-clash.mjs`), and Fresh-Eye Review protocol.

## What UIFusion Adds Beyond Both Upstream Skills

- **Three-Mode Routing (`Mode A / B / C`)**: Eliminates tension between full-page websites (`Mode A`), immediate-entry live web apps/dashboards (`Mode B`), and embedded or standalone product stages/bento showcases (`Mode C`).
- **Semantic Token Bridge (`kit/uifusion-bridge.css`)**: Automatically synchronizes host-page `:root` tokens (`--uf-*`) into Stageshow kit tokens (`--ss-*`), keeping embedded product demos visually indistinguishable from the host page.
- **Fast Static Source-Hygiene Linter (`scripts/source-lint.mjs`)**: Zero-browser `< 100ms` static linter emitting terse `file:line` diagnostics across 16 source-level invariants that DOM audits cannot see (`<meta name="theme-color">`, `viewport-fit=cover` + `env(safe-area-inset-*)`, `zoom-disabled`, `paste-blocked`, `touch-action: manipulation`, `-webkit-tap-highlight-color`, `overscroll-behavior: contain`, `translate="no"`, `navigator.languages` `Intl` locale, `beforeunload` dirty-form guards, `spellCheck={false}`, `Undo`/confirmation recovery, typographic `…`, and native `<button>`/`<a>` inside clickable rows/controls).
- **Unified Headless Chromium Audit & Stress-Test CLI (`scripts/audit.mjs` + `audit-core.mjs` + `stress-core.mjs`)**: Deterministically enforces 60 calibrated runtime checks — WCAG AA contrast (including fixed transparent headers over dark heroes/media), live `Tab` keyboard focus visibility & contrast, accessible controls/forms/modals/dropdowns (`<label for>`, `<dialog>`, icon buttons, stretched-link cards, `aria-expanded`), semantic data tables (`<th>`/`scope`/`aria-sort`/no focusable `<tr>` outside `role="grid"`), accessible pagination (`<nav>`/`aria-current`), `Intl` compact-number & `<time datetime>` disclosure, ARIA live alerts/toasts (`role="alert"`/`role="status"` + labeled dismiss), viewport zoom & `theme-color`, font & body-size budgets, above-the-fold legibility floors, anti-clutter rules, mobile `390×844` overflow & touch targets, reduced-motion visibility, Stageshow box-fit checks, **plus Passive & Active Long/Oversized Content Stress-Testing** (`unbroken` tokens, 2.5×–3× `long-copy`, extreme `numbers`/currencies, and stacked-diacritic `vi-i18n` Vietnamese/German/CJK text across Desktop `1440` & Mobile `390`, catching `viewport-edge-bleed` even behind `body { overflow-x: clip }`, `container-overflow`, `silent-text-clip`, `critical-text-truncated`, `text-overlap`, `sibling-crushed`, and `diacritic-clip`).
- **Webfont Re-measurement Fix (`kit/motion/Roll.tsx`)**: Caught and fixed during live testing — re-measures `<Roll>` rest widths after `document.fonts.ready` so async Google Fonts never clip trailing characters on initial load inside `<Button>`, `<Badge>`, or `<Roll>`.

## How UIFusion Compares to Popular UI Skills

Different UI agent skills optimize for different tradeoffs — footprint, platform breadth, creative freedom, static code review, or live browser verification. The comparison below is based on each project's documented architecture so you can pick the right tool (or combination) for your workflow.

| Dimension | [Anthropic `frontend-design`](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | [NextLevelBuilder `ui-ux-pro-max`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | [Vercel `web-design-guidelines`](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) | **UIFusion** (this repo) |
|---|---|---|---|---|
| **Primary Focus** | Creative direction & breaking generic AI aesthetics | Multi-stack design-intelligence catalog & style synthesis | Static UI code review & compliance auditing | End-to-end web design, product stages & runtime visual gating |
| **Architecture & Footprint** | **Smallest:** ~70–80 lines in a single `SKILL.md` | Python stdlib BM25 `search.py` over structured CSV datasets | Thin `SKILL.md` fetching 100+ upstream Web Interface Guidelines | **Heaviest:** `SKILL.md` + 9 `references/*.md` + React `kit/` + Playwright CLI |
| **Runtime Dependencies** | **None** (pure Markdown prompt) | Python 3 stdlib only (no Node/browser) | **None** (needs network/upstream rules; no browser) | Node `>= 20.19`, `playwright-core`, and a local Chrome/Chromium binary |
| **Framework & Platform Breadth** | Stack-agnostic (web HTML/CSS/React/Vue) | **Broadest:** 22+ stacks incl. React, Vue, Svelte, Flutter, SwiftUI, Jetpack Compose | Stack-agnostic web codebases | Web-focused rules; bundled `kit/` is **React-only**; scripts audit web DOM only |
| **Style & Palette Guidance** | Principles-based (plan tokens & typography per brief) | **Largest catalog:** 80+ searchable UI styles, industry palettes, font pairings, charts | Compliance rules (contrast, spacing, typography hygiene) | Subject-derived anti-slop direction with strict token & 2-font / 3(+1)-size limits |
| **Verification Method** | LLM self-critique (`Plan -> Build -> Critique`) | Pre-delivery checklist (no live browser runner) | **Fast static source audit** emitting terse `file:line` violations | **Static + live Chromium gates:** 16 zero-browser `file:line` source-hygiene checks (`source-lint.mjs`) + 60 calibrated DOM/a11y/layout checks (`audit.mjs`), live `Tab` focus, 4-profile stress-test & motion filming |
| **Product Demos, Bento & Motion** | High-level motion & composition guidance | GSAP presets & chart taxonomy | Motion accessibility (`prefers-reduced-motion`) & interaction polish | Bundled zero-dep React stage `kit/`, `uifusion-bridge.css`, 17 framing layouts, rAF jump/drift scanner |
| **Speed & Creative Latitude** | **Fastest & most flexible**; minimal token/latency overhead | Fast local CSV lookup; broad aesthetic freedom across styles | Fast review without starting a dev server | Slower verification loop (15–60s+ per browser gate) and **high opinionation** (hard bans on eyebrows, decorative chips, em-dashes, >2 fonts) |

### Empirical Benchmark: LedgerPulse Head-to-Head

To go beyond documented architecture, we gave all four skills the **same brief** ([`benchmarks/PROMPT.md`](benchmarks/PROMPT.md): a React + TypeScript payout and settlement console). Each was built by an isolated agent running the same model and reading only its own upstream skill, then scored in three layers.

| Metric | Anthropic | ui-ux-pro-max | Vercel | **UIFusion** |
|---|:-:|:-:|:-:|:-:|
| Wall-clock build time | **10m 00s** | 10m 59s | 10m 57s | 15m 19s |
| Bundle (gzip) / source LOC | 66.3 KB / 5,361 | 71.1 KB / 6,277 | **66.1 KB / 4,737** | 66.9 KB / 5,131 |
| Functional journeys (8 Playwright flows) | 8/8 | 8/8 | 8/8 | 8/8 |
| Tier 1: runtime a11y / mobile / stress (FAIL / WARN)¹ | 4 / 12 | 9 / 11 | 2 / 16 | **0 / 0** |
| Tier 2: Vercel `command.md` mechanical checks | 11/27 | 16/27 | **26/27** | 17/27 |
| Tier 3: blinded visual review (avg /10) | 8.22 (2nd) | 7.66 (3rd) | 7.30 (4th) | **8.58 (1st)** |

¹ Tier 1 uses UIFusion's own audit engine, which the UIFusion builder also ran during its build, so its 0/0 is partly trained to the test. Tier 2 (Vercel's rulebook) and Tier 3 (anonymised screenshots, no skill names) are there to offset that.

**What the data says:**
- UIFusion led on rendered accessibility, stress resilience, mobile polish and the blinded visual review.
- UIFusion was ~45% slower, and its modal was rated weaker than Anthropic's.
- Vercel's skill clearly beat UIFusion on source-level hygiene. Run on UIFusion's own output (`v1.0.0`, commit `95ff462`), Vercel's rules flagged 10 gaps its DOM audit can't detect: `theme-color`, `beforeunload`, `spellCheck`, `touch-action`, safe-area insets, `translate="no"`, `navigator.languages`, Undo, tap highlight, and a focusable `<tr>` instead of an inner `<button>`.
- Running UIFusion's audit on other skills' code also exposed 9 false positives in the audit itself. All were fixed before the final run, and every fix raised competitors' scores.
- **Post-benchmark hardening (`v1.1.0`):** Rather than altering the historical benchmark snapshot (`benchmarks/04-uifusion`), all 10 source-level gaps and the blinded reviewer's modal/KPI feedback were patched into `skills/uifusion/` via the new static `scripts/source-lint.mjs` (16 rules), 3 new runtime DOM checks in `audit-core.mjs` (`76/76` calibrated rules total), updated skill references, and verified strictly across all `live-tests/`.

Full protocol, itemised findings, verbatim blind critiques, limitations and reproduction steps: **[`benchmarks/REPORT.md`](benchmarks/REPORT.md)**.

### Honest Tradeoffs — When to Choose Another Skill

- **Choose Anthropic [`frontend-design`](https://github.com/anthropics/skills/tree/main/skills/frontend-design)** when you want zero dependencies, minimal prompt overhead, fast iteration, or maximum creative freedom for avant-garde/brand-specific designs where UIFusion's strict invariants (2-font limit, 3-size body cap, hard anti-clutter bans) would feel overly prescriptive.
- **Choose NextLevelBuilder [`ui-ux-pro-max`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)** when building outside React/web (especially **Flutter, SwiftUI, Jetpack Compose, Vue, or Svelte**), or when you want a searchable library of industry-specific palettes, UI styles, and chart recommendations without installing Playwright/Chrome.
- **Choose Vercel [`web-design-guidelines`](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines)** when you want a fast, zero-browser pre-commit or PR review of existing UI source code with concise `file:line` findings and continuously updated upstream rules (including source-level details like request idempotency and input-blocking checks that DOM audits do not inspect).
- **Choose UIFusion** when you are shipping web apps, SaaS sites, dashboards, or interactive React product demos and want **deterministic runtime proof** — catching rendered contrast failures over media, broken keyboard focus rings, mobile `390px` touch-target/overflow bugs, long-copy/diacritic clipping under active stress-testing, and motion glitches before handoff.

### Using Them Together

These skills are not mutually exclusive:
- **UIFusion + Vercel `web-design-guidelines`**: Use UIFusion during build and live Chromium visual/a11y/stress verification, and run Vercel's static pass for terse `file:line` source-level engineering checks.
- **`ui-ux-pro-max` + UIFusion**: Use `ui-ux-pro-max` for non-React/native mobile stacks or initial domain-style exploration, and UIFusion's Playwright `audit.mjs` gate on any live web build regardless of which skill authored the code.

## Repository Structure

```text
skills/uifusion/                     # Portable AI Agent skill (installable as-is)
├── SKILL.md                         # Fused master instruction file (progressive disclosure)
├── references/
│   ├── aesthetic-and-type.md        # Direction, anti-slop palette, 2-font/3-size law, copy hygiene
│   ├── opening-and-layout.md        # Mode routing, non-split heroes, nav separation, imagery
│   ├── framing-and-bento.md         # 17 product-shot layouts, bleed/satellites, Bento grammar
│   ├── craft-and-tokens.md          # Optical precision, dark elevation steps, icons, looks
│   ├── content-resilience.md        # Long/oversized content defense, flex/grid guards, diacritics, stress profiles
│   ├── forms-modals-controls.md     # Buttons (6 states/targets), forms & validation, <dialog> modals, cards, selects/comboboxes
│   ├── interaction-data-feedback.md # Keyboard/focus, data tables, pagination, Intl formatting, 4-tier alerts
│   ├── motion-and-stage.md          # Two-tier motion physics, causal choreography, React kit map
│   └── verify-and-review.md         # Audit CLI, stress gate, film rehearsal gate, Fresh-Eye Review & REHEARSAL.md
├── kit/                             # Self-contained React + CSS stage/frames/motion/parts + uifusion-bridge.css
└── scripts/                         # source-lint.mjs, audit.mjs, audit-core.mjs, stress-core.mjs, film.mjs, layout.mjs, jumps.mjs, class-clash.mjs

live-tests/                          # Live-tested benchmark suite across 5 verification suites
├── calibration/                     # Calibration fixtures: AI-slop (17) + overflow/stress (9) + data-UX (21) + controls/forms/modals (13) + source-hygiene (16) = 76/76
├── 01-kinetic-saas/                 # Mode A + C: Kestrel (SaaS hero + live animated Stage + Bento grid)
├── 02-live-workspace/               # Mode B: Meridian (Dark ops console: sortable table, URL-synced pagination, Intl disclosure, ARIA alerts, native <dialog>)
├── 03-chromatic-editorial/          # Mode A: Fjordline (Full-bleed Baltic navy storefront + studio visuals + dial configurator)
└── reports/                         # Generated JSON audit reports, 2x PNG screenshots, contact sheets & REHEARSAL.md

benchmarks/                          # Reproducible head-to-head benchmark vs 3 popular UI skills
├── PROMPT.md                        # Identical brief given to all 4 isolated builders
├── 01-anthropic-frontend-design/    # Build produced with Anthropic frontend-design
├── 02-ui-ux-pro-max/                # Build produced with NextLevelBuilder ui-ux-pro-max
├── 03-vercel-web-design-guidelines/ # Build produced with Vercel web-design-guidelines
├── 04-uifusion/                     # Build produced with UIFusion
├── evaluate.mjs                     # Tier 1 runtime audit + 8 functional Playwright journeys
├── vercel-crossaudit.mjs            # Tier 2 cross-audit against Vercel's command.md
├── results/                         # summary.json, vercel-crossaudit.json, per-build audit reports
├── screenshots/                     # Key desktop/mobile/modal/stress screenshots
└── REPORT.md                        # Full methodology, findings, blind review & limitations
```

## Quick Start & Installing the Skill

### One-line install (Agent Skills CLI)

```sh
# Install globally across all projects:
npx skills add tienthanh1993/UIFusion --skill uifusion -g

# Or install into the current project only (.agents/skills/uifusion):
npx skills add tienthanh1993/UIFusion --skill uifusion
```

### Manual install
Copy `skills/uifusion/` into your agent's skill directory:
- **Workspace-scoped (Antigravity / Codex / Agent Skills standard):** `.agents/skills/uifusion/`
- **Global user-scoped:** `~/.agents/skills/uifusion/`

### Running Verification & Live Tests Locally

```sh
npm install
npm run test:calibration     # Verify 76/76 calibrated rules (60 DOM/a11y/stress + 16 static source-hygiene)
npm run test:live            # Run source-lint.mjs (--strict) + audit.mjs (incl. active stress-test & live Tab focus) + film.mjs across all 3 live works
npm run test:interactions    # Run live Playwright interactive, keyboard & Undo tests across all 3 works
npm run lint:source -- <dir> # Run instant zero-browser source-hygiene lint on any project directory
node benchmarks/evaluate.mjs          # Re-run the 4-skill benchmark (Tier 1 + functional journeys)
node benchmarks/vercel-crossaudit.mjs # Re-run the Vercel rulebook cross-audit (Tier 2)
```

Run `audit.mjs` on any live local frontend URL:

```sh
node skills/uifusion/scripts/audit.mjs "http://127.0.0.1:5173/" --out shots/site --gate
node skills/uifusion/scripts/audit.mjs "http://127.0.0.1:5173/" --mode workspace --dark --out shots/app --gate
# Disable active stress injection if needed: --no-stress
# Run specific stress profiles: --stress-profile unbroken,long-copy,numbers,vi-i18n
```
