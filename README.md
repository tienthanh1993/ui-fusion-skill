# UIFusion

**An agent skill for designing interfaces, building real task flows and checking the rendered result.**

## Dùng nhanh · v1.3.0

Khi đề bài còn mở, [UIFusion](skills/uifusion/SKILL.md) thử hai bố cục với **cùng nội dung**, rồi chọn theo thao tác khó nhất trên màn hình hẹp. Thử cả lúc gặp lỗi và cách quay lại. Nếu chỉ cần sửa một lỗi hoặc bám mẫu, giữ nguyên những phần đang hoạt động tốt.

> Dùng UIFusion rà soát màn hình đặt lịch trên điện thoại. Giữ màu thương hiệu và nội dung hiện có. Kiểm tra lúc chọn giờ, khi khung giờ vừa hết chỗ và khi người dùng quay lại. Chỉ báo lỗi kèm cách tái hiện, chưa sửa mã.

[Ví dụ chọn bố cục](skills/uifusion/references/design-decisions.md) · [Hướng dẫn theo tác vụ](skills/uifusion/references/surface-recipes.md) · [Nền tảng và khả năng tiếp cận](skills/uifusion/references/adaptive-delivery.md) · [Kiểm tra chuyển động](skills/uifusion/references/motion-and-stage.md) · [Cài, cập nhật và đóng gói](#quick-start--installing-the-skill)

### So ảnh trước và sau khi sửa

Tại thư mục gốc của repo, dùng Node 20.19+, `npm ci` và Chrome/Edge (hoặc đặt `CHROME_PATH`). Chạy ứng dụng thử nghiệm với dữ liệu giả. Giữ nguyên trình duyệt, phông chữ, dữ liệu, thời gian hiển thị và cấu hình chụp. Các lệnh kiểm tra trình duyệt chỉ áp dụng cho web.

```sh
npm run audit -- http://127.0.0.1:5173/ --mode workspace --policy product --matrix --out shots/before --gate
# Sau khi sửa, mở lại đúng trạng thái ban đầu rồi chụp lần hai:
npm run audit -- http://127.0.0.1:5173/ --mode workspace --policy product --matrix --out shots/after --gate
npm run compare -- shots/before shots/after --out shots/diff --gate
```

```text
node skills/uifusion/scripts/compare.mjs <before-dir> <after-dir> --out <fresh-dir> [--gate] [--threshold <ratio 0..1>] [--tolerance <0..255>]
```

Nếu đã có ảnh, `compare` chỉ cần Node 20.19+ để ghép PNG theo khóa trong hai tệp `audit-report.json`. Chọn thư mục đầu ra **chưa tồn tại**, ngoài hai thư mục đầu vào. Xem PNG đánh dấu khác biệt và `comparison-report.json`. Một điểm ảnh khác nếu có kênh lệch hơn `--tolerance` (số nguyên); một ảnh đổi khi tỉ lệ điểm khác vượt `--threshold`. Cả hai mặc định là 0.

- `0`: `passed`, hoặc `changed` nếu không bật `--gate`. `1`: `changed` với `--gate`.
- `2`: tham số sai hoặc không đủ dữ liệu để so (`inconclusive`), kể cả khi có ảnh khác nhau.

Đọc cả kết quả `audit` và thử lại thao tác. So ảnh không kết luận thiết kế tốt hơn hay đạt WCAG. Với hai phương án, dùng [bài thử tác vụ và phiếu so sánh giấu tên](docs/design-lab.md) để ghi nhận lỗi, khả năng phục hồi và cả trường hợp hòa. Xem thêm [cách đọc kết quả](skills/uifusion/references/verify-and-review.md), [kịch bản chụp](skills/uifusion/references/scenario-audits.md) và [ví dụ Meridian](live-tests/02-live-workspace/scenarios.json).

`--policy product` keeps house style advisory for existing brands; `--policy house` is the audit default. `--matrix` adds 320px, tablet, text-spacing and forced-color checks. `--scenarios plan.json` adds route and interaction captures. [Research and evaluation limits for v1.2](docs/research-1.2.md) are historical.

## Origins

UIFusion builds on two upstream skills:

1. **Google Gemini — [`gemini-frontend-design`](https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md)** *(Apache-2.0)*: Tailored visual direction, anti-slop color palettes, strict 2-font / 3-size typography, opening format fit, non-split hero archetypes, art-directed imagery, anti-clutter UI invariants, and customer-facing copy hygiene.
2. **Benji Taylor — [`stageshow`](https://github.com/benjitaylor/skills/tree/main/stageshow)** *(MIT)*: Portable React/CSS Stage, Frames, Motion, and Small Parts kit (`kit/`), 17 framing/bleed/satellite layouts, Bento grid composition grammar, optical micro-typography, causal choreography, frame-by-frame rehearsal gating (`film.mjs`, `layout.mjs`, `jumps.mjs`, `class-clash.mjs`), and Fresh-Eye Review protocol.

[Compare the five LedgerPulse builds](#ledgerpulse-screenshot-comparison) · [Install UIFusion](#quick-start--installing-the-skill)

## What UIFusion Adds Beyond Both Upstream Skills

- **Three-Mode Routing (`Mode A / B / C`)**: Eliminates tension between full-page websites (`Mode A`), immediate-entry live web apps/dashboards (`Mode B`), and embedded or standalone product stages/bento showcases (`Mode C`).
- **Semantic Token Bridge (`kit/uifusion-bridge.css`)**: Automatically synchronizes host-page `:root` tokens (`--uf-*`) into Stageshow kit tokens (`--ss-*`), keeping embedded product demos visually indistinguishable from the host page.
- **Fast Static Source-Hygiene Linter (`scripts/source-lint.mjs`)**: Zero-browser `< 100ms` static linter emitting terse `file:line` diagnostics across 16 source-level invariants that DOM audits cannot see (`<meta name="theme-color">`, `viewport-fit=cover` + `env(safe-area-inset-*)`, `zoom-disabled`, `paste-blocked`, `touch-action: manipulation`, `-webkit-tap-highlight-color`, `overscroll-behavior: contain`, `translate="no"`, `navigator.languages` `Intl` locale, `beforeunload` dirty-form guards, `spellCheck={false}`, `Undo`/confirmation recovery, typographic `…`, and table row actions). The current linter rejects a click handler on `<tr>` even when it contains a button; put the action on the native `<button>` or `<a>` instead.
- **Unified Headless Chromium Audit & Stress-Test CLI (`scripts/audit.mjs` + `audit-core.mjs` + `stress-core.mjs`)**: Includes 60 originally calibrated runtime checks plus scenario and semantic checks — sampled text contrast (review media and gradients manually), live `Tab` keyboard focus visibility & contrast, accessible controls/forms/modals/dropdowns (`<label for>`, `<dialog>`, icon buttons, stretched-link cards, `aria-expanded`), semantic data tables (`<th>`/`scope`/`aria-sort`/no focusable `<tr>` outside `role="grid"`), accessible pagination (`<nav>`/`aria-current`), `Intl` compact-number & `<time datetime>` disclosure, ARIA live alerts/toasts (`role="alert"`/`role="status"` + labeled dismiss), viewport zoom & `theme-color`, font & body-size budgets, above-the-fold legibility floors, anti-clutter rules, mobile `390×844` overflow & touch targets, reduced-motion visibility, Stageshow box-fit checks, **plus Passive & Active Long/Oversized Content Stress-Testing** (`unbroken` tokens, 2.5×–3× `long-copy`, extreme `numbers`/currencies, and stacked-diacritic `vi-i18n` Vietnamese/German/CJK text across Desktop `1440` & Mobile `390`, catching `viewport-edge-bleed` even behind `body { overflow-x: clip }`, `container-overflow`, `silent-text-clip`, `critical-text-truncated`, `text-overlap`, `sibling-crushed`, and `diacritic-clip`).
- **Webfont Re-measurement Fix (`kit/motion/Roll.tsx`)**: Caught and fixed during live testing — re-measures `<Roll>` rest widths after `document.fonts.ready` so async Google Fonts never clip trailing characters on initial load inside `<Button>`, `<Badge>`, or `<Roll>`.

## How UIFusion Compares to Popular UI Skills

Different UI agent skills optimize for different tradeoffs — footprint, platform breadth, creative freedom, static code review, or live browser verification. The comparison below is based on each project's documented architecture so you can pick the right tool (or combination) for your workflow.

| Dimension | [Anthropic `frontend-design`](https://github.com/anthropics/skills/tree/main/skills/frontend-design) | [NextLevelBuilder `ui-ux-pro-max`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | [Vercel `web-design-guidelines`](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) | **UIFusion** (this repo) |
|---|---|---|---|---|
| **Primary Focus** | Creative direction & breaking generic AI aesthetics | Multi-stack design-intelligence catalog & style synthesis | Static UI code review & compliance auditing | End-to-end web design, product stages & runtime visual gating |
| **Architecture & Footprint** | **Smallest:** ~70–80 lines in a single `SKILL.md` | Python stdlib BM25 `search.py` over structured CSV datasets | Thin `SKILL.md` fetching 100+ upstream Web Interface Guidelines | `SKILL.md` + 13 on-demand references + React `kit/` + Playwright CLI |
| **Runtime Dependencies** | **None** (pure Markdown prompt) | Python 3 stdlib only (no Node/browser) | **None** (needs network/upstream rules; no browser) | Node `>= 20.19`, `playwright-core`, and a local Chrome/Chromium binary |
| **Framework & Platform Breadth** | Stack-agnostic (web HTML/CSS/React/Vue) | **Broadest:** 22+ stacks incl. React, Vue, Svelte, Flutter, SwiftUI, Jetpack Compose | Stack-agnostic web codebases | Web-focused rules; bundled `kit/` is **React-only**; scripts audit web DOM only |
| **Style & Palette Guidance** | Principles-based (plan tokens & typography per brief) | **Largest catalog:** 80+ searchable UI styles, industry palettes, font pairings, charts | Compliance rules (contrast, spacing, typography hygiene) | Subject-derived direction; strict house style or product-specific policy |
| **Verification Method** | LLM self-critique (`Plan -> Build -> Critique`) | Pre-delivery checklist (no live browser runner) | **Fast static source audit** emitting terse `file:line` violations | **Static + live Chromium gates:** 16 zero-browser `file:line` source-hygiene checks (`source-lint.mjs`) + 60 calibrated DOM/a11y/layout checks (`audit.mjs`), live `Tab` focus, 4-profile stress-test & motion filming |
| **Product Demos, Bento & Motion** | High-level motion & composition guidance | GSAP presets & chart taxonomy | Motion accessibility (`prefers-reduced-motion`) & interaction polish | Bundled React stage `kit/`, `uifusion-bridge.css`, 17 framing layouts, rAF jump/drift scanner |
| **Speed & Creative Latitude** | **Fastest & most flexible**; minimal token/latency overhead | Fast local CSV lookup; broad aesthetic freedom across styles | Fast review without starting a dev server | Choose focused or full browser checks; opt into product policy to keep house style advisory |

### Empirical Benchmark: LedgerPulse Head-to-Head

Historical builds through v1.1, not a benchmark of v1.2 or v1.3.

To go beyond documented architecture, we gave all four skills the **same brief** ([`benchmarks/PROMPT.md`](benchmarks/PROMPT.md): a React + TypeScript payout and settlement console). Each was built by an isolated agent running the same model and reading only its own upstream skill, then scored in three layers. After patching the 10 gaps uncovered in `v1.0.0`, we ran a fresh isolated `UIFusion v1.1.0` re-test ([`benchmarks/05-uifusion-v1.1/`](benchmarks/05-uifusion-v1.1/)) from the identical neutral starter and prompt.

| Metric | Anthropic | ui-ux-pro-max | Vercel | UIFusion v1.0 | **UIFusion v1.1** |
|---|:-:|:-:|:-:|:-:|:-:|
| Wall-clock build time | **10m 00s** | 10m 59s | 10m 57s | 15m 19s | 19m 59s |
| Bundle (gzip) / source LOC | 66.3 KB / 5,361 | 71.1 KB / 6,277 | **66.1 KB / 4,737** | 66.9 KB / 5,131 | 69.3 KB / 6,087 |
| Functional journeys (8 Playwright flows) | 8/8 | 8/8 | 8/8 | 8/8 | 8/8 |
| Tier 1: runtime a11y / mobile / stress (FAIL / WARN)¹ | 4 / 12 | 9 / 11 | 2 / 16 | **0 / 0** | **0 / 0** |
| Tier 2: Vercel `command.md` mechanical checks² | 11/27 | 16/27 | **26/27** | 17/27 | **26/27** |
| Tier 3: blinded visual review (avg /10)³ | 8.30 (3rd) | 7.96 (4th) | 7.20 (5th) | 8.66 (2nd) | **8.68 (1st)** |

¹ Tier 1 uses UIFusion's own audit engine, which both UIFusion builders also ran during their builds, so their `0 / 0` is partly trained to the test (`UIFusion v1.1.0` passes `0 / 0` in both default Light mode and adaptive Dark mode, including the 3 new `v1.1.0` DOM checks). Tier 2 (Vercel's rulebook) and Tier 3 (anonymised screenshots, no skill names) are there to offset that.

² **Tier 2 bias disclosure:** `UIFusion v1.1.0` embeds `scripts/source-lint.mjs` covering those source-hygiene checks, so its jump from `17/27` to `26/27` (tying Vercel's own build) proves the patch works end-to-end on a fresh build rather than independent superiority over Vercel's rulebook.

³ One reviewer scored 20 shuffled, anonymised PNGs in the five-way pass. The 0.02-point difference between the UIFusion builds is that reviewer's judgment on this brief. Original 4-way scores: UIFusion `v1.0` `8.58`, Anthropic `8.22`, ui-ux-pro-max `7.66`, Vercel `7.30`. In the 5-way pass, `v1.1.0` improved Modal from `8.4 → 9.0` (1st) and Mobile to `8.9` (1st), while blind critiques still caught a sliced `<thead>` peeking behind the sticky header on scroll, a more conventional cobalt palette (`8.2` originality vs `v1.0.0`'s `9.2`), and a chart 30d subtitle (`$2,430,600`) that does not reconcile with the `$1,482,650` KPI.

**What the data says:**
- UIFusion led on rendered accessibility, stress resilience, mobile polish and the blinded visual review (`v1.0` 1st in the 4-way pass; `v1.1` 1st and `v1.0` 2nd in the 5-way pass).
- On `v1.0`, UIFusion was ~45% slower (`15m 19s`), and its modal was rated weaker than Anthropic's.
- Vercel's skill clearly beat UIFusion `v1.0` on source-level hygiene. Run on UIFusion's `v1.0.0` output (commit `95ff462`), Vercel's rules flagged 10 gaps its DOM audit can't detect: `theme-color`, `beforeunload`, `spellCheck`, `touch-action`, safe-area insets, `translate="no"`, `navigator.languages`, Undo, tap highlight, and a focusable `<tr>` instead of an inner `<button>`.
- Running UIFusion's audit on other skills' code also exposed 9 false positives in the audit itself. All were fixed before the final run, and every fix raised competitors' scores.
- **Post-benchmark hardening (`v1.1.0`):** Rather than altering the historical benchmark snapshot ([`benchmarks/04-uifusion/`](benchmarks/04-uifusion/)), all 10 source-level gaps and the blinded reviewer's modal/KPI feedback were patched into `skills/uifusion/` via the new static `scripts/source-lint.mjs` (16 rules), 3 new runtime DOM checks in `audit-core.mjs` (`76/76` calibrated rules total), updated skill references, and verified strictly across all `live-tests/`.
- **Fresh isolated `v1.1.0` re-test ([`benchmarks/05-uifusion-v1.1/`](benchmarks/05-uifusion-v1.1/)):** Passed 9 of the 10 checks v1.0 missed (`17/27 → 26/27`, tying Vercel); a click handler on the table row remained. It also took 1st in modal (`9.0`) & mobile (`8.9`) in the 5-way blind review (`8.68/10`), while passing Light & Dark Tier 1 audits at `0 / 0`. Honest tradeoffs: slowest build time at `19m 59s` (~2× competitors, due to `source-lint --strict`, Light & Dark `audit.mjs`, secondary routes, and E2E checks), a larger codebase (`6,087` LOC, `69.3 KB` gzip), and remaining blind defects (sliced `<thead>` on scroll, conventional cobalt `8.2` originality vs `v1.0.0`'s `9.2`, and the `$2,430,600` chart subtitle reconciliation nit).

Full protocol, itemised findings, verbatim blind critiques, limitations and reproduction steps: **[`benchmarks/REPORT.md`](benchmarks/REPORT.md)**.

### LedgerPulse screenshot comparison

Each row shows the same build at the top of the settlement console, before scrolling or opening a dialog. Compare the placement of the US → JP delay notice, then check how many payout metrics remain visible on mobile. Select a preview to open the original 2× PNG, or [browse the modal and desktop stress-test captures](benchmarks/screenshots/).

| Build | Desktop opening · 1440 × 900 | Mobile opening · 390 × 844 |
| :-- | :--: | :--: |
| [Anthropic `frontend-design`](benchmarks/01-anthropic-frontend-design/) | [<img src="benchmarks/screenshots/01-anthropic-desktop-opening.png" width="480" alt="Anthropic desktop: a large serif settlement total on a navy panel">](benchmarks/screenshots/01-anthropic-desktop-opening.png) | [<img src="benchmarks/screenshots/01-anthropic-mobile-opening.png" width="139" alt="Anthropic mobile: the navigation and corridor alert above the navy settlement panel">](benchmarks/screenshots/01-anthropic-mobile-opening.png) |
| [`ui-ux-pro-max`](benchmarks/02-ui-ux-pro-max/) | [<img src="benchmarks/screenshots/02-ui-ux-pro-max-desktop-opening.png" width="480" alt="ui-ux-pro-max desktop: green-accented metric cards and a dual-series chart on a dark background">](benchmarks/screenshots/02-ui-ux-pro-max-desktop-opening.png) | [<img src="benchmarks/screenshots/02-ui-ux-pro-max-mobile-opening.png" width="139" alt="ui-ux-pro-max mobile: one featured metric card fits in the opening viewport">](benchmarks/screenshots/02-ui-ux-pro-max-mobile-opening.png) |
| [Vercel `web-design-guidelines`](benchmarks/03-vercel-web-design-guidelines/) | [<img src="benchmarks/screenshots/03-vercel-desktop-opening.png" width="480" alt="Vercel desktop: a corridor alert and a row of metric cards above the settlement chart">](benchmarks/screenshots/03-vercel-desktop-opening.png) | [<img src="benchmarks/screenshots/03-vercel-mobile-opening.png" width="139" alt="Vercel mobile: the console heading, production ledger label and corridor delay notice">](benchmarks/screenshots/03-vercel-mobile-opening.png) |
| [UIFusion v1.0.0](benchmarks/04-uifusion/) | [<img src="benchmarks/screenshots/04-uifusion-desktop-opening.png" width="480" alt="UIFusion v1.0 desktop: settlement metrics above a bar chart with a labeled target">](benchmarks/screenshots/04-uifusion-desktop-opening.png) | [<img src="benchmarks/screenshots/04-uifusion-mobile-opening.png" width="139" alt="UIFusion v1.0 mobile: a two-row header with the environment selector condensed to a dropdown">](benchmarks/screenshots/04-uifusion-mobile-opening.png) |
| [UIFusion v1.1.0](benchmarks/05-uifusion-v1.1/) | [<img src="benchmarks/screenshots/05-uifusion-v1.1-desktop-opening.png" width="480" alt="UIFusion v1.1 desktop: a settlement volume chart beside a four-corridor clearing panel">](benchmarks/screenshots/05-uifusion-v1.1-desktop-opening.png) | [<img src="benchmarks/screenshots/05-uifusion-v1.1-mobile-opening.png" width="139" alt="UIFusion v1.1 mobile: four metrics with the exact $48,214 clearing amount below the abbreviated value">](benchmarks/screenshots/05-uifusion-v1.1-mobile-opening.png) |

### Honest Tradeoffs — When to Choose Another Skill

- **Choose Anthropic [`frontend-design`](https://github.com/anthropics/skills/tree/main/skills/frontend-design)** when you want zero dependencies, minimal prompt overhead, fast iteration, or maximum creative freedom for avant-garde/brand-specific designs where UIFusion's strict invariants (2-font limit, 3-size body cap, hard anti-clutter bans) would feel overly prescriptive.
- **Choose NextLevelBuilder [`ui-ux-pro-max`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)** when building outside React/web (especially **Flutter, SwiftUI, Jetpack Compose, Vue, or Svelte**), or when you want a searchable library of industry-specific palettes, UI styles, and chart recommendations without installing Playwright/Chrome.
- **Choose Vercel [`web-design-guidelines`](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines)** when you want a fast, zero-browser pre-commit or PR review of existing UI source code with concise `file:line` findings and continuously updated upstream rules (including source-level details like request idempotency and input-blocking checks that DOM audits do not inspect).
- **Choose UIFusion** when you are shipping web apps, SaaS sites, dashboards, or interactive React product demos and want **runtime evidence** — detecting sampled contrast failures, broken keyboard focus rings, mobile `390px` touch-target/overflow bugs, long-copy/diacritic clipping under active stress-testing, and motion glitches before handoff.

### Using Them Together

These skills are not mutually exclusive:
- **UIFusion + Vercel `web-design-guidelines`**: Use UIFusion during build and live Chromium visual/a11y/stress verification, and run Vercel's static pass for terse `file:line` source-level engineering checks.
- **`ui-ux-pro-max` + UIFusion**: Use `ui-ux-pro-max` for non-React/native mobile stacks or initial domain-style exploration, and UIFusion's Playwright `audit.mjs` gate on any live web build regardless of which skill authored the code.

## Repository Structure

```text
skills/uifusion/                     # Portable AI Agent skill (installable as-is)
├── SKILL.md                         # Fused master instruction file (progressive disclosure)
├── references/
│   ├── adaptive-delivery.md         # Platform checks, locale, input, layout and performance
│   ├── design-decisions.md          # Variants, critique, visual matching and system changes
│   ├── surface-recipes.md           # Task-specific composition and recovery paths
│   ├── scenario-audits.md           # Multi-state JSON plans and coverage boundaries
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
└── scripts/                         # source-lint.mjs, audit.mjs, compare.mjs, film.mjs, layout.mjs, jumps.mjs, class-clash.mjs and helpers

tools/pack-skill.py                  # Local ZIP builder and byte-for-byte check (repo only)

live-tests/                          # Live-tested benchmark suite across 5 verification suites
├── calibration/                     # Calibration fixtures: AI-slop (17) + overflow/stress (9) + data-UX (21) + controls/forms/modals (13) + source-hygiene (16) = 76/76
├── 01-kinetic-saas/                 # Mode A + C: Kestrel (SaaS hero + live animated Stage + Bento grid)
├── 02-live-workspace/               # Mode B: Meridian (Dark ops console: sortable table, URL-synced pagination, Intl disclosure, ARIA alerts, native <dialog>)
├── 03-chromatic-editorial/          # Mode A: Fjordline (Full-bleed Baltic navy storefront + studio visuals + dial configurator)
└── reports/                         # Generated JSON audit reports, 2x PNG screenshots, contact sheets & REHEARSAL.md

benchmarks/                          # Reproducible head-to-head benchmark vs 3 popular UI skills
├── PROMPT.md                        # Identical brief given to all 5 isolated builders
├── 01-anthropic-frontend-design/    # Build produced with Anthropic frontend-design
├── 02-ui-ux-pro-max/                # Build produced with NextLevelBuilder ui-ux-pro-max
├── 03-vercel-web-design-guidelines/ # Build produced with Vercel web-design-guidelines
├── 04-uifusion/                     # Build produced with UIFusion v1.0.0
├── 05-uifusion-v1.1/                # Fresh isolated UIFusion v1.1.0 re-test build
├── evaluate.mjs                     # Tier 1 runtime audit + 8 functional Playwright journeys
├── vercel-crossaudit.mjs            # Tier 2 cross-audit against Vercel's command.md
├── results/                         # summary.json, vercel-crossaudit.json, per-build audit reports
├── screenshots/                     # Key desktop/mobile/modal/stress screenshots
└── REPORT.md                        # Full methodology, findings, blind review & limitations
```

## Quick Start & Installing the Skill

**Cập nhật bản cục bộ:** Dùng thư mục `skills/uifusion/` của bản đang sửa hoặc giải nén ZIP vào thư mục trống. Sao lưu bản cũ và tùy chỉnh ở ngoài thư mục skill. Chép toàn bộ thư mục `uifusion/` mới vào `.agents/skills/` của dự án đích, tránh lồng thêm một cấp. Kiểm tra `.agents/skills/uifusion/SKILL.md` có `version: "1.3.0"`, giữ các tệp giấy phép, rồi mở phiên agent mới và kiểm tra đường dẫn skill được nạp. Các lệnh cài từ GitHub bên dưới không lấy thay đổi chưa công bố.

### Đóng gói tại máy

Từ gốc repo, dùng Python 3.8+ (thư viện chuẩn). Nếu máy dùng `python3` hoặc `py -3`, thay `python` trong các lệnh sau:

```sh
python tools/pack-skill.py          # hoặc npm run pack:skill
python tools/pack-skill.py --check  # so từng byte với bản dựng lại trong bộ nhớ
```

Script đối chiếu phiên bản và kiểm tra các tệp của `test:skill` có mặt, **không chạy kiểm thử**. Kết quả là `dist/uifusion-1.3.0.zip` và mã SHA-256. Nếu đã có ZIP, chuyển bản cũ đi trước khi đóng gói lại. Để so sánh giữa hai máy, giữ nguyên cả kiểu xuống dòng của mã nguồn.

ZIP chỉ chứa các tệp thuộc `skills/uifusion/` được liệt kê trong [script đóng gói](tools/pack-skill.py), cùng `LICENSE` và `NOTICE.md` ở gốc. Cả hai lệnh đều dừng nếu thiếu tệp trong [danh mục SVG](skills/uifusion/kit/brands/SOURCES.md) hoặc `kit/brands/index.ts` tham chiếu hình ngoài danh mục. ZIP không kèm `node_modules`, trình duyệt hay bộ kiểm thử. Dùng `node .agents/skills/uifusion/scripts/compare.mjs --help` từ dự án đã cài; các lệnh `npm run` ở đây dành cho bản repo.

### One-line install (Agent Skills CLI)

```sh
# Install globally across all projects:
npx skills add tienthanh1993/ui-fusion-skill --skill uifusion -g

# Or install into the current project only (.agents/skills/uifusion):
npx skills add tienthanh1993/ui-fusion-skill --skill uifusion
```

### Manual install

```sh
git clone https://github.com/tienthanh1993/ui-fusion-skill.git
cd ui-fusion-skill
```

From the repository root, copy [`skills/uifusion/`](skills/uifusion/) into your agent's skill directory:
- **Workspace-scoped (Antigravity / Codex / Agent Skills standard):** `.agents/skills/uifusion/`
- **Global user-scoped:** `~/.agents/skills/uifusion/`

## Usage Examples

### 1. Prompting an AI Agent with UIFusion

Once installed, invoke UIFusion naturally by naming the format and verification bar — UIFusion routes automatically to Mode A, B, or C:

- **Mode A — Hero-Led Site or Storefront (with embedded stage):**
  > Use `uifusion` to build the launch site for **Kestrel**, a local latency-replay CLI for backend teams. Cool architectural stone palette, crisp single-line header, monumental centered opening, an embedded animated product stage showing a PR trace diff, and a contrasting bento grid below the fold. Run `source-lint.mjs --gate --strict`, `audit.mjs --gate`, and `film.mjs --gate` before handing off.
- **Mode B — Live Web App / Operations Dashboard:**
  > Use `uifusion` (Mode B) to build a dark-mode deployment and payout operations console in React + TypeScript. Open directly into the live workspace (no marketing hero) with a sortable/paginated table synced to URL params, native `<dialog>` creation modal with blur/submit validation and `beforeunload` guard, `Intl` formatting from `navigator.languages`, and `Undo` toasts. Verify with `source-lint.mjs --gate --strict` and `audit.mjs --mode workspace --dark --gate`.
- **Mode C — Standalone Animated Product Demo / Feature Card:**
  > Use `uifusion` (Mode C) and its React `kit/` to build a `920×420` animated cursor walkthrough (plus `358px` compact mobile layout) showing a user selecting an invoice anomaly, opening a popover, and applying a fix. Sync colors via `uifusion-bridge.css` and gate with `film.mjs --gate` (wide, `390`, `--states`).
- **Auditing & Fixing an Existing Frontend Repo:**
  > Run UIFusion's `source-lint.mjs` and `audit.mjs --gate` against our running app at `http://127.0.0.1:5173/`, inspect the captured desktop/mobile/stress screenshots, fix every accessibility, contrast, mobile overflow, and source-hygiene failure, then re-run both gates until clean.

### 2. Running the Verification CLIs on Any Local Frontend

Use Node 20.19+ and Chromium, Chrome or Edge (`CHROME_PATH` for a custom executable). Browser tools resolve `playwright-core` beside the skill first, then in the trusted current project. From a clone use `npm ci`. Static lint uses Node only and scans HTML/CSS/SCSS/JS/TS/JSX/TSX plus Vue/Svelte/Astro templates heuristically. No supported files returns 2. Browser audits use the rendered DOM, regardless of framework.

```sh
# Stage 0: Instant static source-hygiene lint (< 100ms, zero browser)
node skills/uifusion/scripts/source-lint.mjs ./my-app --gate --strict

# Stage 1 (Mode A): Full-page headless Chromium audit + 4-profile active stress-test
node skills/uifusion/scripts/audit.mjs "http://127.0.0.1:5173/" --out shots/site --gate

# Stage 1 (Mode B): Dense dark dashboard/workspace audit (permits 4th compact table type step)
node skills/uifusion/scripts/audit.mjs "http://127.0.0.1:5173/" --mode workspace --dark --out shots/app --gate

# Optional stress controls (run a subset of profiles or skip active stress during quick iteration)
node skills/uifusion/scripts/audit.mjs "http://127.0.0.1:5173/" --stress-profile unbroken,vi-i18n --out shots/i18n --gate
node skills/uifusion/scripts/audit.mjs "http://127.0.0.1:5173/" --no-stress --out shots/quick --gate

# Stage 2 (embedded .ss-stage): use a trusted, repeatable demo and cover the whole loop.
npm run film -- http://127.0.0.1:5173/ --every 800 --count 14 --out shots/wide.png --report shots/wide.json --gate
npm run film -- http://127.0.0.1:5173/ --width 390 --every 1000 --count 10 --out shots/mobile.png --report shots/mobile.json --gate
npm run film -- http://127.0.0.1:5173/ --states --states-for 10000 --out shots/states.png --report shots/states.json --gate
node skills/uifusion/scripts/jumps.mjs "http://127.0.0.1:5173/" --ms 15000 --report shots/jumps.json
node skills/uifusion/scripts/class-clash.mjs ./my-app/src
```

**Nếu `film` thiếu mẫu (mã 2):** Xem từng ảnh và báo cáo JSON của lần quay đó. Khoảng trống trùng lúc chụp ảnh hoặc đo bố cục chưa chứng minh nguyên nhân. Có thể mở lại trang thử nghiệm trong một lần đo riêng với đúng **một** `.ss-stage` đang hiển thị, cùng kích thước và khoảng thời gian, ví dụ cho bản rộng:

```sh
npm run film -- http://127.0.0.1:5173/ --timing-probe --select ".ss-stage" --every 800 --count 14 --report shots/probe.json
```

`--timing-probe` chỉ đo nhịp `requestAnimationFrame`, không chụp hay kiểm tra hình học. **Mã 2 kể cả khi nhịp đều**. Đóng bớt ứng dụng nặng rồi chạy lại lệnh `--gate` bị thiếu mẫu; lần đo riêng không thay thế kết quả quay. [Chi tiết kiểm tra chuyển động](skills/uifusion/references/motion-and-stage.md).

### 3. Embedding a Token-Synced React Product Stage (`kit/`)

Copy `skills/uifusion/kit/` into your React project (requires only `react`, `react-dom`, `lucide-react`), import `uifusion-bridge.css` once so `--uf-*` page tokens flow automatically into `--ss-*` stage tokens, and compose a choreographed `<Stage>`:

```tsx
import './kit/uifusion-bridge.css'
import { Badge, Button, Count, Roll, Stage, Window, type Act } from './kit'

type S = { fixed: boolean; p95: number }
const initial: S = { fixed: false, p95: 94 }
const poster: S = { fixed: true, p95: 26 }
const REST = { wide: { x: 560, y: 120 }, compact: { x: 250, y: 108 } }

async function script(a: Act<S>) {
  await a.wait(1200)
  a.mark('apply-fix')
  await a.move({ at: 'apply-btn', x: 0.5, y: 0.5 })
  await a.wait(220)
  await a.click()
  await a.set({ fixed: true, p95: 26 })
  await a.move(REST[a.layout])
  await a.wait(2200)

  // Visible-cause reset on the same button
  await a.move({ at: 'apply-btn', x: 0.5, y: 0.5 })
  await a.click()
  await a.set({ fixed: false, p95: 94 })
  await a.move(REST[a.layout])
  await a.wait(800)
}

export function LatencyDemo() {
  return (
    <div className="uf-bridge">
      <Stage
        width={920}
        height={420}
        compact={{ below: 620, width: 358, height: 340 }}
        initial={initial}
        poster={poster}
        script={script}
        cursor={{ at: REST, ripple: true }}
        greys="cool"
        accent="#0f52ba"
      >
        {(s) => (
          <Window
            title="PR #418 Trace Diff"
            toolbar={
              <Button data-target="apply-btn" size="small" variant="primary">
                {s.fixed ? 'Applied' : 'Apply fix'}
              </Button>
            }
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 16 }}>
              <Count value={s.p95} format={(v) => `${Math.round(v)} ms`} />
              <Badge tone={s.fixed ? 'success' : 'danger'} dot>
                <Roll>{s.fixed ? 'Within cap' : 'Over cap'}</Roll>
              </Badge>
            </div>
          </Window>
        )}
      </Stage>
    </div>
  )
}
```

### 4. Working Reference Builds in This Repo

- **Mode A + C (SaaS Hero + Animated Stage + Bento):** [`live-tests/01-kinetic-saas/`](live-tests/01-kinetic-saas/)
- **Mode B (Dark Ops Console with Table, Pagination, Dialog & Undo):** [`live-tests/02-live-workspace/`](live-tests/02-live-workspace/)
- **Mode A (Full-Bleed Editorial Storefront + Interactive Dial):** [`live-tests/03-chromatic-editorial/`](live-tests/03-chromatic-editorial/)
- **Benchmark App (`LedgerPulse`):** [`benchmarks/04-uifusion/`](benchmarks/04-uifusion/) (`v1.0.0`) & [`benchmarks/05-uifusion-v1.1/`](benchmarks/05-uifusion-v1.1/) (fresh `v1.1.0` re-test; see [`benchmarks/REPORT.md`](benchmarks/REPORT.md))

### Running Verification & Live Tests Locally

```sh
npm ci
export UIFUSION_REPORT_DIR=.audit-tmp/reports  # Bash: keep generated calibration/live reports separate
npm run test:skill           # Adaptive → motion (includes PNG comparisons) → calibration, fail fast
# Or select a suite:
npm run test:adaptive        # Policy, CLI, reference links, metadata, scenario fixtures
npm run test:motion          # All of live-tests/motion.test.mjs (includes Chromium fixtures)
npm run test:compare         # Just the “stage PNG comparison” cases in that file; no browser
npm run test:calibration     # Deliberately broken fixtures: 60 runtime and 16 source checks
# These check the tools, not the motion of your app. Review the live films separately.

# Separate live checks, not included in test:skill:
npm run test:live            # Calibration, lint & audit on three demos, film for Kestrel stages only.
npm run test:interactions    # Run live Playwright interactive, keyboard & Undo tests across all 3 works
npm run lint:source -- <dir> # Run instant zero-browser source-hygiene lint on any project directory
node benchmarks/evaluate.mjs          # Re-run the 5-build benchmark (Tier 1 + functional journeys)
node benchmarks/vercel-crossaudit.mjs # Re-run the Vercel rulebook cross-audit (Tier 2)
```

`test:live` requires complete film coverage. A missing animation sample (film exit 2) now makes the suite non-green rather than printing a misleading pass. Inspect gaps, close competing workloads and rerun the take. For a separate DOM/flow run without animation, use `node live-tests/run-one.mjs live-tests/02-live-workspace meridian --mode workspace --dark --scenarios`. This does not verify motion.
