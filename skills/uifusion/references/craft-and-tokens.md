# Craft, Optical Precision & Design Tokens

Read the host system first. Measurements and stylistic rules here are house starting points for visual refinement, not accessibility criteria. If a change improves a still but breaks text scaling, a keyboard path, localization or an established convention, revert it and address the underlying constraint.

## 1. Content architecture

**Working product.** Use the real data model. Group by what needs to be compared, align repeated fields and keep the action next to its consequence. Size with an ordinary record, a long localized record and missing data. Loading skeletons must give way to content, an error or a meaningful empty state. Never replace working content with filler to improve a screenshot.

**Illustrations only.** The following kit conventions apply inside `.ss-stage`, not to live controls or user records:

- **Budget real words, not elements.** On a mocked or illustrated screen, keep 3 to 7 real strings carrying the story (title, focal row, action, result) and use `Bar` placeholders for surrounding filler. Never strip away surrounding product anatomy (calendar week, sidebar, nav chrome) — simplify the words, not the context.
- **Lists use `Row` (or consistent grid tracks).** Every row shares one fixed column grid template (`grid-template-columns`). Optional content leaves its track empty; placeholder widths vary naturally (`60%`, `45%`, `70%`, `52%`).
- **Bars belong at the margins, never where the eye lands.** The focal subject is always real words and real values. Match labels and values: both words or both bars — never a blank gray pill next to a real control.
- **No filler bars inside compact popovers or cards.** Inside small surfaces (toast, popover, card, tile), every row is a crisp single line (avatar, name, value) with zero gray bars under real names.
- **Keep domain-defining content.** Music apps need real album art; messaging apps need real contact avatars; code tools need real syntax-highlighted snippets. Replacing signature content with generic bars turns any app into a wireframe.
- **Say each signal once.** Do not stamp the same status dot, badge, or label into the header, the satellite, and every list row.
- **No fictional masthead clutter.** Avoid slapping an invented monogram + brand name + full sidebar inside every small crop. Show brand chrome only where the real app shows it.
- **Space serves the payoff.** Never leave an empty mid-window void pushing the result toward the crop, never leave dead canvas below a phone's last row, and never stretch row gaps to fill height (`loose list`).

## 2. Spacing Rhythm, Grid, Optical Centering & Geometry

- **4px / 8px spacing scale & layout grids:** Build rhythm from a `4px` micro-step and `8px` primary grid (`--uf-space-1: 4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`, `64px`). Use a 12-column grid for multi-region macro page alignment where helpful, and pair it freely with CSS Grid (`minmax(0, 1fr)`), asymmetric splits, Bento compositions, and `@container` queries rather than forcing uniform 12-column wrappers onto every component.
- **Fit text before sizing boxes.** A control's `border-box` must hold content + padding + border cleanly (`line-height >= 1.3` for small text). Flex centering never fixes an under-sized box.
- **Consistent insets:**
  - Words keep `>= 12px` inset from any window, card, panel, or hovered row edge (under `8px` triggers `tight inset`).
  - Action buttons sit `8px–12px` clear of the field, rule, or edge above them (under `8px` triggers `tight control`).
  - Floating cards, popovers, and toasts pad evenly on all four sides measured to the outer edges of avatars and controls.
  - List rows use `12px` vertical padding (`8px` dense); a one-line row `>= 3×` taller than its words is a `fat row`.
  - A title over its subtitle sits `4px–6px` of ink apart (`line-height: 1.3` + `2px` gap); breathing room comes from row padding, not splitting the pair.
- **Zero accidental near-tangents.** Two edges `1px–3px` apart look broken: align them to the exact same pixel line, or separate them by at least one gutter (`>= 8px`).
- **Related curves:** For concentric rounded corners, the outer radius equals the inner radius plus the distance between the two edges (include any border). Apply this to parallel edges, not unrelated pills or full-bleed media.
- **Optical centering:** Start with the native line box. If Latin capitals look low on a single-line illustrated badge, try `text-box: trim-both cap alphabetic` (`.uf-opt-center`) as an enhancement. Verify the fallback, descenders and stacked accents. Avoid trimming multi-line content or live form fields.
- **Amounts:** Center a complete locale-formatted amount by default. A decorative stage can center the digits separately only if a long negative value, suffix currency, RTL and font swap still preserve the correct grouping, sign and reading order. Never float the currency symbol outside a clipped container.
- **Progress:** Use a continuous arc for a fraction and steps for actual discrete tasks. Put a readable value beside it. In a live product expose progress and a name to assistive tech; distinguish unknown duration from zero.
- **Control hugs content:** Never stretch a standalone button with `flex: 1` leaving its label stranded on one side (`lopsided`). Keep `flex: none` on icon buttons, avatars, and chips so flex rows never crush them (`squeezed`).
- **Reading-edge alignment:** A comment body or metadata block under an avatar+name row aligns to the **name's left edge**, not under the avatar (`avatar alignment`). Unread dots sit in a gutter or on the avatar `>= 6px` clear of text (`tight mark`).
- **Active trigger state:** Any trigger with an open popover or menu maintains its active/pressed look (`data-open` / `aria-expanded="true"`).
- **Comparable numbers:** Align numeric columns to the end of consistent tracks and use `font-variant-numeric: tabular-nums` where supported. Reconcile the same period, unit, filters and source across headings, charts and records. State differences in scope at the point of comparison. Label meaningful axes and units; only add a target or time axis when the data actually provides one.

## 3. Icons, Logos & Imagery Craft

- **One icon pack, one stroke weight, consistent even sizes** per surface (`14px` filled inline micro, `16px` UI controls/buttons, `20px–24px` nav/headers, `32px` feature spots). Never mix filled and thin outline glyphs in the same nav, toolbar, or list (`mixed icons`), and never hand-draw crude ad-hoc UI icons when a clean icon pack (Lucide, Phosphor, SF-style kit glyphs, Heroicons, Tabler) exists.
- **Icon accessibility (mandatory):** Mark decorative icons paired with visible labels as `aria-hidden="true"` (and `focusable="false"` on inline SVGs) so assistive technology does not read raw icon noise. Every standalone icon-only `<button>` or `<a href>` MUST carry an accessible name via `aria-label`, `aria-labelledby`, or `.sr-only` text (`icon-button-unlabeled`).
- **Small icons (`<= 14px`) use filled forms**; thin strokes turn wiry at small scales.
- **Opaque icon colors only.** Never color multi-stroke SVGs with `rgba(...)` translucent ink — crossing strokes double-blend (`onion skin`). Use opaque hex/token colors (`--ss-icon`, `--uf-ink-muted`) and fade the whole `<svg>` via `opacity` if needed.
- **Even glyphs in even boxes.** Placing an odd-dimensioned icon (`15px`) inside an even button (`32px`) causes sub-pixel snapping when motion stops.
- **Optical glyph nudging:** Shift directional triangles (play icon) ~1/6 width toward the point so they look centered.
- **Emoji are content, never UI icons.** Keep emoji strictly inside user messages and reactions.
- **Real brand marks only.** Import `BrandMark` from the [kit entry point](../kit/index.ts) (`kit/brands/` provides the asset data), or use approved SVG marks in their original proportions. Never synthesize a fake logo by dropping one letter inside a colored square (`invented mark`).

## 4. Color, Surface Depth & Dark Mode Craft

- **One neutral temperature per product.** Keep page canvas, sidebar, cards, and borders within one cohesive neutral family (cool slate, neutral carbon, architectural stone, warm ink). Never accidentally mix cool blue grays with warm taupe grays unless contrasting distinct materials.
- **Dark mode uses surface elevation, not black drop shadows.** Step surfaces cleanly upward:
  - Canvas/ground (`#0c0f0e`) -> Primary surface (`#141817`) -> Raised card/popover/satellite (`#1d2321`) + crisp `1px` `rgba(255,255,255,0.08)` top/outer hairline.
  - Set `color-scheme` on the theme container to `light` or `dark` to match its active palette. Use `light dark` only when following the system. Switch the scheme along with the tokens for a manual override, including in dialogs. See [native select colors](forms-modals-controls.md#native-selects-in-light-and-dark-themes).
  - A light document or paper sheet resting over a dark workspace stays an unmistakably readable light surface with its own crisp edge.
- **No redundant tonal borders.** When a surface fill step already separates regions cleanly, skip redundant borders; add `1px` hairlines only where separation, focus, or product identity requires it.
- **No translucent overlap.** Never stack translucent avatars, chips, or cards on top of each other (`onion skin`); flatten stacked fills to opaque surface values (`Facepile`).
- **Focus rings belong only to focused controls.** Never paint a permanent glowing accent border around a hero card just to draw attention — lift it through scale, elevation, and typographic contrast.
- **Verify dark and light independently.** Passing light mode never proves dark mode; inspect every shipped color scheme explicitly (`--dark`).

## 5. Chrome, Document Head, Touch & Safe-Area Fidelity

- **Document head & browser chrome matching:** Always declare `<meta name="theme-color" content="...">` matching the page canvas ground (use `media="(prefers-color-scheme: ...)"` when supporting both schemes) and `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. **Never** disable pinch-to-zoom with `user-scalable=no` or `maximum-scale=1` (`zoom-disabled`).
- **Touch and safe areas:** Preserve platform zoom and visible tap feedback. Use `touch-action: manipulation` only on controls where the gesture tradeoff is appropriate; it can disable double-tap zoom. Don't suppress the platform highlight without an equivalent visible pressed state. For edge-to-edge layouts, account for insets once (e.g. `padding-bottom: calc(1rem + env(safe-area-inset-bottom, 0px))` on a bottom action bar). Verify focus, scrolling and keyboard visibility on device.
- **Translation & typographic hygiene:** Wrap brand wordmarks, batch/order IDs, currency/corridor codes, and technical tokens in `translate="no"` so browser auto-translation never garbles identifiers. Use real typographic ellipsis (`…`), never three ASCII dots (`...`), in UI labels, loading states, and placeholders.
- **Chrome earns its presence.** Only draw browser address bars when the browser is part of the story. Use `Window` (browser, app, sidebar, terminal, glass, card, hairline) and `Phone` (`pro`, `silver`, `bezel`, `android`, `soft`, `clay`) from `kit/` — never hand-code fake traffic lights, iOS status bars, Dynamic Islands, or home indicators.
- **Full-height columns:** Sidebars run from top edge to bottom edge cleanly (`Window sidebar`); never leave an unaligned bottom seam.
- **Phone invariants:** Phones are lit from frame one (never black/dimmed); nothing sits under the Dynamic Island (sheets/grabbers begin cleanly below the status bar); use `LockScreen` for lock-screen/notification stories and never invent generic home-screen icon grids.
- **Illustrations only:** Prefer the kit's `Window`, `Phone`, `Row`, `Card`, `Button`, `Field` and related parts inside `.ss-stage`. Check the result at actual display scale; a component cannot guarantee fit at every size.

## 6. From existing tokens to a working component

Trace **source → semantic role → state → consumer**. Inspect the host theme and computed styles on a button, field and raised surface. Preserve the public API. Extend the smallest existing role that matches the intended meaning; do not change a global color to fix one disabled text label.

| State of a live save action | Token decision | Proof in context |
|---|---|---|
| Ready | Pair action fill with on-action text. Keep focus ink independent of fill. | Text remains readable and focus visible on a page, in a toolbar and in a dialog. |
| Pending | Keep the label and indicator in the action's space. Preserve a stable focus target. | Prevent repeat submission. The interface announces progress; longer translations can wrap without obscuring Cancel. |
| Failed | Restore the action. Use a separate danger role for the explanation, not the button color alone. | Input and context remain; explain whether retry is safe. |
| Saved | Use the confirmed record, with a text status and optional success color. | Close/reopen or reload the isolated fixture to check persistence when promised. |

Inspect actual pairs across supported themes, forced colors, zoom and coarse input. If a token is shared, retest a second unrelated consumer; document any necessary migration.

### Optional stage bridge

Use [the bridge stylesheet](../kit/uifusion-bridge.css) only for illustrations. Import it after the kit styles; give a parent of `<Stage>` the `uf-bridge` class. Bind the project's existing values once on that parent. Example **if the host defines these roles**:

```css
.uf-bridge {
  --uf-surface-subtle: var(--app-canvas);
  --uf-surface: var(--app-panel);
  --uf-ink: var(--app-text);
  --uf-ink-muted: var(--app-secondary);
  --uf-accent: var(--app-action);
  --uf-font-sans: var(--app-font);
}
```

Check computed `--ss-canvas`, `--ss-surface`, `--ss-text-strong`, `--ss-text`, `--ss-accent` and `--ss-font` on `.ss-stage`. `--uf-bg` does not feed `--ss-canvas`. Dark scenes use `--uf-dark-canvas`, `--uf-dark-surface`, `--uf-dark-ink` and related roles. Inline `tokens` or `accent` on `<Stage>` can override the bridge. Compare with the product at the rendered scale in both themes.
