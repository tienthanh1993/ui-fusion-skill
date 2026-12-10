# Long & Oversized Content Resilience

Real production data rarely fits clean 3-word demo placeholders. Names run long, URLs and tokens lack spaces, localized Vietnamese/German/Japanese strings expand 1.5x–3x, numbers grow to billions, and uneven card copy sits side by side in the same grid. Every UIFusion interface must stay intact, legible, and usable under hostile real-world content without silent clipping, sibling overlap, or horizontal blowout.

## 1. Core CSS Resilience Patterns

### Flex & Grid Blowout Defense
Flex and grid children default to `min-width: auto`, which lets a single long unbroken token or wide text block expand past its column, shove sibling controls off-screen, or trigger page-wide horizontal overflow.
- Put `min-width: 0` on every flex child and use `minmax(0, 1fr)` on every CSS grid track that holds dynamic text, titles, links, lists, or tables.
- Put `flex: none` (`flex-shrink: 0`) on fixed-geometry siblings (icons, avatars, switches, action buttons, status pills, timestamps) so expanding text never crushes them (`sibling-crushed`).

```css
.row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.row__text {
  flex: 1 1 auto;
  min-width: 0;               /* Mandatory: allows shrinking & wrapping/ellipsis */
  overflow-wrap: anywhere;    /* Breaks long URLs, emails, and IDs cleanly */
}

.row__action,
.row__icon {
  flex: none;                 /* Never crushed when sibling text expands */
}
```

### Graceful Wrapping vs. Intentional Truncation
Choose one deliberate overflow strategy for every dynamic text slot — **never** rely on bare `overflow: hidden` that silently slices letters mid-character (`silent-text-clip`):

| Slot Type | Required Strategy | Anti-Pattern to Avoid |
|---|---|---|
| **Headings (`h1`, `h2`, `h3`) & prose** | Natural wrap + `overflow-wrap: anywhere` + `min-width: 0`. Never clip or ellipsis primary `h1` titles. | Fixed height + `overflow: hidden` or `white-space: nowrap` blowing out viewport. |
| **Action buttons & CTAs** | Allow concise wrapping (`white-space: normal; text-wrap: balance; min-height`) or shorten copy cleanly; never silently clip button labels (`critical-text-truncated`). | Fixed `height` + `overflow: hidden` slicing CTA words on 390px mobile. |
| **Single-line identifiers** (paths, emails, repo slugs, table cells) | `overflow: hidden; text-overflow: ellipsis; white-space: nowrap` **plus** `title` / tooltip / inspect drawer for full disclosure (`ellipsis-no-disclosure`), OR `overflow-wrap: anywhere` inside multi-line detail panels. | Unwrapped token breaking card borders or silent clip with no ellipsis. |
| **Multi-line card excerpts** | `-webkit-line-clamp` (with `display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden`) + full view affordance, OR let cards grow intrinsically (`min-height`, never fixed `height`). | Fixed pixel card height truncating paragraph mid-line. |
| **Metrics, KPIs & currencies** | `font-variant-numeric: tabular-nums`, fluid sizing (`clamp()`), and room for multi-billion / currency values (e.g. `1,248,930,450 VND`). Never split number and unit across lines (`unit-wrapped`) unless unit moves to the label line. | Rigid `56px` font overflowing a 320px card on large figures. |
| **Data tables** | Wrap in `<div role="region" tabindex="0" class="table-wrap">` with `overflow-x: auto; max-inline-size: 100%` and `@container` stacked card fallback on narrow viewports. | Wide table forcing page horizontal scroll or squishing cells to 1 character per line. |
| **Navigation & tab bars** | Concise desktop labels; on narrow viewports provide a scrollable tab rail (`overflow-x: auto; scrollbar-width: thin`) or menu drawer — never let nav links collide or silently disappear. | Hiding essential workspace nav on mobile or overlapping adjacent nav links. |

### Vietnamese Diacritics & Multi-Script Line-Height Safety
Stacked diacritics (Vietnamese `ắ`, `ệ`, `ử`, `ở`, `Đ`, Thai tone marks) and deep descenders (`g`, `p`, `q`, `y`) extend above the standard Latin cap-height and below the baseline:
- Never combine `overflow: hidden` (single-line ellipsis, pills, buttons, tabs, clamped titles) with tight `line-height < 1.2` on body/UI text (`diacritic-clip`).
- Use `line-height >= 1.35` for body/labels/buttons, `>= 1.15` for display headings (with subtle `padding-block: 1px–2px` when clipping), and test explicitly with stacked Vietnamese text.

### Do Not Hide Layout Blowout with `body { overflow-x: clip }`
Applying `overflow-x: clip` on `body` hides the browser scrollbar while still letting wide cards, unbroken URLs, or fixed-width elements bleed off the viewport edge invisibly. Always fix the root cause (`min-width: 0`, `max-width: 100%`, `overflow-wrap: anywhere`, responsive grid tracks). `audit.mjs` checks **element-level bounding rects against both container and viewport edges** (`container-overflow` / `viewport-edge-bleed`), so `overflow-x: clip` cannot mask real blowout.

## 2. Automated Stress-Test Profiles (`audit.mjs`)

By default (`--gate`, disable only with `--no-stress`), `audit.mjs` runs **both** passive overflow checks on live content **and** an active headless Chromium **Content Stress-Test** across Desktop (`1440x900`) and Mobile (`390x844`), injecting four real-world hostile profiles into real page UI (outside `.ss-stage` fixed illustrations):

1. **`unbroken`**: Long space-free tokens (URLs, paths, service identifiers, emails) to catch flex/grid blowout, horizontal overflow, and sibling crushing.
2. **`long-copy`**: 2.5x–3x expanded card titles, descriptions, buttons, and table cells (applied selectively to mix long and short siblings inside the same grid) to catch fixed-height clipping, button cutoffs, and uneven collapse.
3. **`numbers`**: Extreme figures and currencies (`1,248,930,450 VND`, `99,482,190 req/s`) to catch stat overflow, unit wrapping, and column collisions.
4. **`vi-i18n`**: Stacked-diacritic Vietnamese + long German/CJK text to catch vertical diacritic clipping, tight line-height bugs, and international text expansion.

Use `--stress-profile unbroken,long-copy,numbers,vi-i18n` to run a subset, and always inspect the generated `desktop-stress.png` and `mobile-stress.png` screenshots directly.

## 3. Severity Policy (FAIL vs. WARN)

- **FAIL (blocks `--gate`):**
  - `horizontal-overflow` — page `scrollWidth > innerWidth` on desktop or mobile (normal or stressed).
  - `viewport-edge-bleed` / `container-overflow` — visible text or control extends past its container or viewport edge without scrollable overflow.
  - `silent-text-clip` — text overflows a non-scrollable `overflow: hidden/clip` box without intentional `ellipsis`, `-webkit-line-clamp`, or edge mask.
  - `critical-text-truncated` — an `<h1>`, CTA button, or primary stat/price is clipped or truncated even with ellipsis.
  - `text-overlap` — two sibling text/control boxes visually collide (`> 3px` overlap on both axes).
  - `sibling-crushed` — an icon, avatar, switch, or button in a flex row is squeezed narrower than its intrinsic/minimum size.
  - `diacritic-clip` — stacked Vietnamese/multi-script diacritics sit inside an `overflow-y: hidden/clip` container with dangerously tight `line-height` or box height.
- **WARN (advisory unless `--strict`):**
  - `missing-min-width-zero` — flex/grid text container with siblings lacks `min-width: 0` defensive guard.
  - `ellipsis-no-disclosure` — intentionally truncated text (`ellipsis` / `line-clamp`) lacks a `title`, full `aria-label`, or expandable disclosure.

