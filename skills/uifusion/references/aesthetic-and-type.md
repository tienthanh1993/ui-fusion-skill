# Art direction, typography and copy

**Start with a source, not a palette.** Look for a physical or digital detail people recognize: a proofreader's corrections, a climbing route's elevation profile, a timetable. Let it influence alignment, rhythm, imagery or a useful interaction in more than one place. Remove one competing treatment. Do the layout and type still say something distinctive when the accent is gray?

The numerical budgets and stylistic bans below define **house** direction. For a supplied brand, language, editorial hierarchy or user-specified reference, honor that contract and use `audit.mjs --policy product` for selected style advice. Preserve supplied copy. Never remove necessary navigation, status or access features for a style preference.

## Turn evidence into a repeatable visual rule

| Subject and constraint | Visible decision | Carry it through | Avoid |
|---|---|---|---|
| Printmaker's archive; texture matters | Let one uncropped print occupy most of the page. Align edition and technique in the margin like a plate caption. Pick a quiet ground from the paper edge. | Keep captions on the same edge in the index; move them beneath the print in portrait. A detail crop is clearly secondary to the full work. | A grid of identical cropped frames that loses the difference between a tall print and a small square one. |
| Audio restoration; compare the same moment | Two waveforms share a time ruler and amplitude scale. One contrasting playhead shows the instant heard. Use stable tabular times and an explicit original/restored control. | A compact view can switch the track at the same timestamp. Keep transport, time readout and keyboard access outside the waveform. | Decorative equalizer bars, color-only track identity, autoplay. |
| Community kitchen; directions read from a distance | Align dish and serving time like a daily board. Use a broad, legible face with strong digits. Group substitutions and allergen text with the dish. | Repeat the same ordering on a small phone and in print. Let the longest dish name wrap without pushing time out. | An oversized brand lockup or full-bleed stock photo consuming the reading area. |

These are alternative examples, not categories to combine. When the system is established, source the detail from its components. A familiar native control can be the best choice. See [design decisions](design-decisions.md) to compare structures before committing.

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
- **Test actual foreground/background pairs.** For WCAG AA use at least 4.5:1 for normal text and 3:1 for large text (18pt or 14pt bold, about 24 or 18.67 CSS px). Essential non-text visual information identifying active controls, states or graphical objects needs 3:1 against adjacent colors. A decorative hairline like `--uf-line` is not a sufficient input boundary on its own. Check focus, error, hover and selection against the surfaces where they actually appear, including media and dark mode. Token names and example values are not verification.
- **Limit competition.** Give the primary action one accent. Reserve state colors for genuine states and pair them with text, shape or a meaningful icon. On dark surfaces, use lighter elevation steps instead of heavy black shadows. A bold ground needs quiet controls; remove glows and colored shadows before adding a second highlight.

## 2. Typography

**Test the typesetting before choosing a family.** Set the actual headline, one dense row, the longest translated action and an error in both the preferred and fallback stack. Choose for distinctive forms *and* legibility: inspect `I l 1`, `0 O`, signs and decimal separators, stacked accents (`Đã chuyển tiền`), joining and missing glyphs in the supported scripts. Verify the font files and weights are licensed and available. A family name in CSS doesn't load it. Prefer local assets and existing stacks. Never trade glyph coverage for a font budget.

For dense screens keep text metrics stable across normal, active and pending states. For display work try one change in width, weight or scale beside the image; inspect wrapping at the intermediate width where a last word moves. Use `text-wrap: balance` for short headings when helpful. If the result fails, change the available measure or type role before hard-coding breaks. For localization and text scaling see [adaptive delivery](adaptive-delivery.md).

### Font family budget (house)

- **Maximum 2 primary families**, not counting necessary script fallbacks:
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
- **Case & tracking:** Prefer sentence case for UI in languages where appropriate. Preserve names, acronyms and script conventions. Use the typeface's default spacing; if large Latin display forms look loose, try a small negative adjustment and check collisions in every language and weight. Do not apply that treatment globally.

## 3. Anti-Clutter UI Laws

1. **Zero pre-heading eyebrows or kickers.** Start every hero and content section directly with its `<h1>` or `<h2>`. Never perch `.eyebrow`, `.kicker`, `ALL CAPS` micro-labels, or `"Location · Batch · Status"` strips above headings.
2. **Zero decorative badges, chips, or category tags.** Never attach non-interactive pills, capsules, or bordered rectangular tags above headings, over image corners, or inside marketing feature cards. Convey metadata through plain typographic hierarchy (weight + muted color + spacing). Reserve pill/bordered shapes strictly for:
   - Interactive controls (filter chips with remove `x`, segmented toggles, tabs), or
   - Genuine semantic status cells inside data tables, API specs, and product UI (e.g., `Healthy`, `Degraded`, `Paid`) — and say each status once.
3. **Avoid button walls.** Emphasize one action per decision. Keep necessary alternatives such as declining permission or cancelling a purchase visible and legible. Use the right semantics: links navigate, buttons perform actions, radios or `<select>` choose one value, checkboxes choose several. A segmented control can use real buttons. Keep an accessible equivalent for canvas interactions.
4. **Zero nested card cages.** Never nest a bordered card inside a bordered card. Group related information using whitespace, `1px` structural hairlines, or tonal surface steps.
5. **Zero decorative numbering or fake telemetry.** Never prefix headings with `01`, `02`, `[ 01 / 04 ]`, or Roman numerals unless the content is a true ordered procedure. Never add synthetic pulsing `"LIVE"` dots, `"SCROLL DOWN"` cues, or rotated margin text.
6. **Zero AI shorthand or invented logos.** No sparkles, wands, or stars for AI features (show what the feature actually does; a product's real mark is fine, generic AI sparkle decoration is not). No purple-gradient shimmer cards. No single-letter-in-colored-square fake logos — use a real SVG mark, `BrandMark`, or crisp typographic wordmark.

## 4. Customer-Facing Copy Hygiene

- **Lead with the fact that changes the decision.** “Compare two traces on your machine” describes a capability if supported. Preserve actual limits and prices where they matter. Never invent “instant”, safety guarantees, results, testimonials or urgency.
- **Ban AI buzzword filler:** Cut *"seamless"*, *"elevate"*, *"reimagined"*, *"unlock the power"*, *"supercharge"*, *"next-generation"*, *"effortlessly"*, stacked adjective chains before nouns, and fourth-wall commentary about the interface itself.
- **Whole headlines:** Never inject `<br><em>` italic mid-headline splits as a stylistic crutch.
- **Punctuation hygiene:** Avoid em-dashes (`—`) and spaced en-dashes (` – `) in generated copy; write crisp direct clauses separated by periods, colons, or commas. (Always preserve user-provided copy verbatim.)
- **Fit the slot to the content.** Use the product's real terminology, approved strings and representative extremes. Keep actions specific: “Save draft” versus “Send to editor”. For errors say what failed, what remains and what to do next. Example if local changes are retained: “Chưa gửi được bài. Bản nháp vẫn còn trên thiết bị này.” Action: “Gửi lại” only if safe. Do not shorten names, hide terms or alter data just to avoid wrapping.
