# UIFusion

**The ultimate fused frontend design, product-stage choreography, and automated visual verification skill for AI Agents.**

UIFusion unifies the complementary strengths of two upstream open-source AI Agent skills into a single, zero-contradiction skill package with deterministic headless Chromium visual gating:

1. **Google Gemini — [`gemini-frontend-design`](https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md)** *(Apache-2.0)*: Tailored visual direction, anti-slop color palettes, strict 2-font / 3-size typography, opening format fit, non-split hero archetypes, art-directed imagery, anti-clutter UI invariants, and customer-facing copy hygiene.
2. **Benji Taylor — [`stageshow`](https://github.com/benjitaylor/skills/tree/main/stageshow)** *(MIT)*: Portable React/CSS Stage, Frames, Motion, and Small Parts kit (`kit/`), 17 framing/bleed/satellite layouts, Bento grid composition grammar, optical micro-typography, causal choreography, frame-by-frame rehearsal gating (`film.mjs`, `layout.mjs`, `jumps.mjs`, `class-clash.mjs`), and Fresh-Eye Review protocol.

## What UIFusion Adds Beyond Both Upstream Skills

- **Three-Mode Routing (`Mode A / B / C`)**: Eliminates tension between full-page websites (`Mode A`), immediate-entry live web apps/dashboards (`Mode B`), and embedded or standalone product stages/bento showcases (`Mode C`).
- **Semantic Token Bridge (`kit/uifusion-bridge.css`)**: Automatically synchronizes host-page `:root` tokens (`--uf-*`) into Stageshow kit tokens (`--ss-*`), keeping embedded product demos visually indistinguishable from the host page.
- **Unified Headless Chromium Audit & Stress-Test CLI (`scripts/audit.mjs` + `audit-core.mjs` + `stress-core.mjs`)**: Deterministically enforces WCAG AA contrast (including fixed transparent headers over dark heroes/media), live `Tab` keyboard focus visibility & contrast, accessible controls/forms/modals/dropdowns (`<label for>`, `<dialog>`, icon buttons, stretched-link cards, `aria-expanded`), semantic data tables (`<th>`/`scope`/`aria-sort`), accessible pagination (`<nav>`/`aria-current`), `Intl` compact-number & `<time datetime>` disclosure, ARIA live alerts/toasts (`role="alert"`/`role="status"` + labeled dismiss), font & body-size budgets, above-the-fold legibility floors, anti-clutter rules, mobile `390×844` overflow & touch targets, reduced-motion visibility, Stageshow box-fit checks, **plus Passive & Active Long/Oversized Content Stress-Testing** (`unbroken` tokens, 2.5×–3× `long-copy`, extreme `numbers`/currencies, and stacked-diacritic `vi-i18n` Vietnamese/German/CJK text across Desktop `1440` & Mobile `390`, catching `viewport-edge-bleed` even behind `body { overflow-x: clip }`, `container-overflow`, `silent-text-clip`, `critical-text-truncated`, `text-overlap`, `sibling-crushed`, and `diacritic-clip`).
- **Webfont Re-measurement Fix (`kit/motion/Roll.tsx`)**: Caught and fixed during live testing — re-measures `<Roll>` rest widths after `document.fonts.ready` so async Google Fonts never clip trailing characters on initial load inside `<Button>`, `<Badge>`, or `<Roll>`.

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
└── scripts/                         # audit.mjs, audit-core.mjs, stress-core.mjs, film.mjs, layout.mjs, jumps.mjs, class-clash.mjs

live-tests/                          # Live-tested benchmark suite across 4 verification suites
├── calibration/                     # Calibration fixtures: AI-slop (17/17) + overflow/stress (9/9) + data-UX (18/18) + controls/forms/modals (13/13)
├── 01-kinetic-saas/                 # Mode A + C: Kestrel (SaaS hero + live animated Stage + Bento grid)
├── 02-live-workspace/               # Mode B: Meridian (Dark ops console: sortable table, URL-synced pagination, Intl disclosure, ARIA alerts, native <dialog>)
├── 03-chromatic-editorial/          # Mode A: Fjordline (Full-bleed Baltic navy storefront + studio visuals + dial configurator)
└── reports/                         # Generated JSON audit reports, 2x PNG screenshots, contact sheets & REHEARSAL.md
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
npm run test:calibration     # Verify audit.mjs catches 57/57 AI-slop, overflow/stress, data-UX & controls/forms/modals faults
npm run test:live            # Run audit.mjs (incl. active stress-test & live Tab focus) + film.mjs across all 3 live works
npm run test:interactions    # Run live Playwright interactive & keyboard tests across all 3 works
```

Run `audit.mjs` on any live local frontend URL:

```sh
node skills/uifusion/scripts/audit.mjs "http://127.0.0.1:5173/" --out shots/site --gate
node skills/uifusion/scripts/audit.mjs "http://127.0.0.1:5173/" --mode workspace --dark --out shots/app --gate
# Disable active stress injection if needed: --no-stress
# Run specific stress profiles: --stress-profile unbroken,long-copy,numbers,vi-i18n
```
