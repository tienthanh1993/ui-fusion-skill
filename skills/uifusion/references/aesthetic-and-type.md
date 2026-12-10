# Aesthetic Direction, Typography & Anti-Slop Discipline

Strong frontend work commits to an unmistakable visual point of view drawn from the subject's real materials, environment, and audience, then lets typography, proportion, color, imagery, and motion carry the experience without decorative UI chrome.

## 1. Visual Direction & Palette

- **Honor explicit style requests; otherwise derive from the subject.** If the brief asks for brutalist, Swiss editorial, dark technical, sunlit consumer, or tactile glass, commit wholeheartedly. When open, pull color, material, and density from the subject's physical world.
- **Break LLM palette reflexes.** Never default automatically to warm beige/cream + rust/terracotta (even on words like *craft*, *warm*, *food*, or *vintage*) or dark slate + neon purple glow. Explore:
  - Crisp gallery white or cool architectural stone/silver + deep carbon ink + one signal accent (cobalt, vermilion, emerald, cobalt-blue).
  - Deep roast, pine/forest, marine navy, or obsidian darks with tonal surface elevation steps (`--uf-bg` -> `--uf-surface` -> `--uf-surface-raised`).
  - Bold chromatic color-blocking, sunlit pastels, or high-contrast editorial ink on uncoated off-white.
- **One semantic token architecture (`:root`).** Define tokens before styling components:
  ```css
  :root {
    --uf-bg: #f4f5f3;
    --uf-surface: #ffffff;
    --uf-surface-subtle: #ebede9;
    --uf-surface-raised: #ffffff;
    --uf-well: #e6e8e3;
    --uf-ink: #121413;
    --uf-ink-muted: #4b504d;       /* >= 4.5:1 WCAG AA on --uf-bg and --uf-surface */
    --uf-ink-faint: #676d69;       /* >= 4.5:1 on --uf-surface for readable metadata */
    --uf-line: rgba(18, 20, 19, 0.10);
    --uf-line-faint: rgba(18, 20, 19, 0.06);
    --uf-accent: #c93b1d;
    --uf-accent-ink: #ffffff;
    /* Explicit 4-role semantic palette (pair with icons/text — never color alone) */
    --uf-status-success: #15803d;
    --uf-status-warning: #b45309;
    --uf-status-error: #b91c1c;
    --uf-status-info: #1d4ed8;
    --uf-font-display: 'Plus Jakarta Sans', system-ui, sans-serif;
    --uf-font-sans: 'Plus Jakarta Sans', system-ui, sans-serif;
    --uf-font-mono: 'JetBrains Mono', ui-monospace, monospace;
    --uf-radius-sm: 6px;
    --uf-radius-md: 8px;
    --uf-radius-lg: 12px;
    --uf-radius-window: 14px;
  }
  ```
- **Respect existing codebases.** Inside an existing repo, map its established CSS variables or Tailwind `@theme` tokens instead of introducing a parallel system.
- **Token bridge for product stages.** Import `kit/uifusion-bridge.css` and wrap embedded Stageshow demos in `.uf-bridge` (or `<Stage data-uf-bridge>`). Every window, field, menu, and badge inside the stage automatically reflects the host page's exact grays, accent, font, and radius scale.
- **Purposeful contrast and grounds.** Keep quiet text legible (`>= 4.5:1` WCAG AA normal, `>= 3.0:1` large text `>= 24px` or `>= 18.66px` bold) AND keep **non-text UI components** (input borders, checkboxes, interactive icons, focus rings) at **`>= 3.0:1` WCAG 1.4.11 contrast** against adjacent surfaces. Keep one focal `--uf-accent` rather than competing multi-accent palettes; reserve `--uf-status-success`, `--uf-status-warning`, `--uf-status-error`, and `--uf-status-info` strictly for genuine semantic states (always paired with icon or text per WCAG 1.4.1). On dark surfaces, separate elevation with lighter surface steps rather than heavy black shadows. A gradient or glow earns its place or gets deleted; a vivid ground never pairs with vivid controls, colored shadows, and glow all at once.

## 2. Strict Typography System

### Font Family Budget
- **Maximum 2 font families** across the entire project:
  - 1 versatile sans family across weights (400 / 500 / 600 / 700), OR
  - 1 deliberate 2-font pairing (e.g., editorial serif or geometric display + crisp neo-grotesk sans).
- Load web fonts cleanly (`<link rel="preconnect">`, `@font-face`, or `next/font`) with sensible fallback stacks.
- **No gratuitous 3rd monospace font.** Never load a monospace font just for prices, metrics, countdowns, or stat counters — set `font-variant-numeric: tabular-nums` on the body sans. Reserve monospace strictly for code blocks, CLI commands, identifiers, commit SHAs, logs, and terminal UI.
- **Avoid reflex serif+sans pairing.** Match typeface character to the subject; neo-grotesk, humanist, or geometric sans display faces often outperform generic display serifs on technical, utility, or modern consumer sites.

### 3-Size Body Discipline (Page) vs. Miniature UI Scale (Stage)
- **Below the fold on the page, lock at most 3 distinct body font sizes:**
  1. `--text-heading` (section `<h2>`, e.g. `clamp(1.75rem, 2.8vw, 2.375rem)`)
  2. `--text-body` (all paragraphs, body lists, primary UI text, `1rem`–`1.0625rem` / `16px–17px`)
  3. `--text-sm` (secondary metadata, table headers, compact labels, `0.875rem` / `14px`)
- Differentiate `<h3>` subheadings, card titles, buttons, and captions using **font weight, font family, and text color** rather than creating random `19px`, `21px`, `24px`, `12px`, `11px` steps.
- **Sequential heading outline:** Keep one primary `<h1>` per page and advance heading levels sequentially (`<h1>` -> `<h2>` -> `<h3>`) without skipping levels (`heading-level-skip`) outside `.ss-stage`.
- **Allowed exemptions:**
  - Opening hero `<h1>` and navbar brand wordmark are exempt from the 3-size count so they can carry bold architectural scale.
  - Mode B dense dashboards or multi-column data consoles may add a **4th compact step** (`0.8125rem` / `13px`) for dense table/inspector rows.
  - Embedded Stageshow product illustrations (`.ss-stage`) run at 1:1 realistic application UI scale (`11px–15px`, never `< 10px` on phone `390px`) and use `<div>` instead of `<h1>`–`<h6>` so they never break the page's semantic outline.
- **Above-the-fold floor:** Never render `< 13px` (`0.8125rem`) page text inside the opening desktop viewport.
- **Consistent prose & lists:** Keep consecutive paragraphs and bullet/numbered lists at the exact same `--text-body` scale (no oversized `.lead` paragraph above tiny body copy; no caption-sized bullets). Keep prose lines `<= 65ch`.
- **Case & tracking:** Use **sentence case** for UI labels, buttons, nav links, and table headers (never tracked-out `ALL CAPS` micro-labels unless a real emulated product explicitly uses them). Tighten display headlines (`-0.02em` to `-0.05em`).

## 3. Anti-Clutter UI Laws

1. **Zero pre-heading eyebrows or kickers.** Start every hero and content section directly with its `<h1>` or `<h2>`. Never perch `.eyebrow`, `.kicker`, `ALL CAPS` micro-labels, or `"Location · Batch · Status"` strips above headings.
2. **Zero decorative badges, chips, or category tags.** Never attach non-interactive pills, capsules, or bordered rectangular tags above headings, over image corners, or inside marketing feature cards. Convey metadata through plain typographic hierarchy (weight + muted color + spacing). Reserve pill/bordered shapes strictly for:
   - Interactive controls (filter chips with remove `x`, segmented toggles, tabs), or
   - Genuine semantic status cells inside data tables, API specs, and product UI (e.g., `Healthy`, `Degraded`, `Paid`) — and say each status once.
3. **Zero button walls.** Give each marketing or content section **at most one primary CTA button**. Do not pair every primary CTA with a secondary ghost button or underlined link unless two distinct user intents truly demand it. For choosing between modes, views, plans, sizes, or filters, use **non-button controls**: connected segmented toggles, tabs, radios, switches, sliders, `<select>`, or direct canvas manipulation.
4. **Zero nested card cages.** Never nest a bordered card inside a bordered card. Group related information using whitespace, `1px` structural hairlines, or tonal surface steps.
5. **Zero decorative numbering or fake telemetry.** Never prefix headings with `01`, `02`, `[ 01 / 04 ]`, or Roman numerals unless the content is a true ordered procedure. Never add synthetic pulsing `"LIVE"` dots, `"SCROLL DOWN"` cues, or rotated margin text.
6. **Zero AI shorthand or invented logos.** No sparkles, wands, or stars for AI features (show what the feature actually does; a product's real mark is fine, generic AI sparkle decoration is not). No purple-gradient shimmer cards. No single-letter-in-colored-square fake logos — use a real SVG mark, `BrandMark`, or crisp typographic wordmark.

## 4. Customer-Facing Copy Hygiene

- **Lead with concrete user benefits, never raw specs or manifestos.** Write `"Instant local traces"` instead of `"256 GB Ring Buffer Tier"` or `"Reimagining observability for modern teams"`.
- **Ban AI buzzword filler:** Cut *"seamless"*, *"elevate"*, *"reimagined"*, *"unlock the power"*, *"supercharge"*, *"next-generation"*, *"effortlessly"*, stacked adjective chains before nouns, and fourth-wall commentary about the interface itself.
- **Whole headlines:** Never inject `<br><em>` italic mid-headline splits as a stylistic crutch.
- **Punctuation hygiene:** Avoid em-dashes (`—`) and spaced en-dashes (` – `) in generated copy; write crisp direct clauses separated by periods, colons, or commas. (Always preserve user-provided copy verbatim.)
- **Fit copy to the slot:** Unless the brief fixes exact strings, choose realistic names, emails, and figures whose length fits the layout cleanly without clipped chips or ragged wraps.
