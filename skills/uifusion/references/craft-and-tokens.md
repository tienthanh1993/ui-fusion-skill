# Craft, Optical Precision & Design Tokens

The difference between "generated UI" and "crafted product UI" lives in small geometric, optical, and structural decisions that every exacting designer notices instantly.

## 1. Restraint & Content Architecture (Product UI & Stages)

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
- **Nested radius formula:** For any shape sitting inside a rounded surface (pill inside field, card inside panel, icon tile inside button), pad evenly on all sides and match curvature:
  $$R_{\text{outer}} = R_{\text{inner}} + \text{padding}$$
  (`Card` exposes `--ss-card-inner` automatically.)
- **Optical text centering:** Capitals sit slightly low in standard CSS line boxes. On single-line badges, pills, avatars, icon+label buttons, and fields, apply `text-box: trim-both cap alphabetic` (or `.uf-opt-center`) so ink aligns on cap height and baseline.
- **Centered currency amounts:** Center the **digits**, never the combined `$45` string (which looks visually pushed right). Position the currency symbol at `right: 100%` outside the centered digit box; roll only the digits.
- **Progress rings & centered KPIs:** Draw one continuous track and one round-capped arc (never segmented dashes). Center numbers on proportional digits (`Roll`, not fixed-width `Count` which leaves `1` off-center) with `text-box: trim-both cap alphabetic`.
- **Control hugs content:** Never stretch a standalone button with `flex: 1` leaving its label stranded on one side (`lopsided`). Keep `flex: none` on icon buttons, avatars, and chips so flex rows never crush them (`squeezed`).
- **Reading-edge alignment:** A comment body or metadata block under an avatar+name row aligns to the **name's left edge**, not under the avatar (`avatar alignment`). Unread dots sit in a gutter or on the avatar `>= 6px` clear of text (`tight mark`).
- **Active trigger state:** Any trigger with an open popover or menu maintains its active/pressed look (`data-open` / `aria-expanded="true"`).
- **Tabular numeric alignment & mathematical consistency:** Right-align numeric columns (latency, prices, counts, deltas) inside tables and comparison rows with fixed tracks and `font-variant-numeric: tabular-nums`. Reconcile figures across hero stages, bento cards, charts, and tables so the entire page tells one mathematically consistent story. Give every dashboard chart explicit Y-axis scale units, real timestamps (never placeholder `"Start"`/`"Midpoint"`), and labeled SLO/target threshold lines.

## 3. Icons, Logos & Imagery Craft

- **One icon pack, one stroke weight, consistent even sizes** per surface (`14px` filled inline micro, `16px` UI controls/buttons, `20px–24px` nav/headers, `32px` feature spots). Never mix filled and thin outline glyphs in the same nav, toolbar, or list (`mixed icons`), and never hand-draw crude ad-hoc UI icons when a clean icon pack (Lucide, Phosphor, SF-style kit glyphs, Heroicons, Tabler) exists.
- **Icon accessibility (mandatory):** Mark decorative icons paired with visible labels as `aria-hidden="true"` (and `focusable="false"` on inline SVGs) so assistive technology does not read raw icon noise. Every standalone icon-only `<button>` or `<a href>` MUST carry an accessible name via `aria-label`, `aria-labelledby`, or `.sr-only` text (`icon-button-unlabeled`).
- **Small icons (`<= 14px`) use filled forms**; thin strokes turn wiry at small scales.
- **Opaque icon colors only.** Never color multi-stroke SVGs with `rgba(...)` translucent ink — crossing strokes double-blend (`onion skin`). Use opaque hex/token colors (`--ss-icon`, `--uf-ink-muted`) and fade the whole `<svg>` via `opacity` if needed.
- **Even glyphs in even boxes.** Placing an odd-dimensioned icon (`15px`) inside an even button (`32px`) causes sub-pixel snapping when motion stops.
- **Optical glyph nudging:** Shift directional triangles (play icon) ~1/6 width toward the point so they look centered.
- **Emoji are content, never UI icons.** Keep emoji strictly inside user messages and reactions.
- **Real brand marks only.** Use `BrandMark` (from `kit/brands/`) or genuine SVG marks in original proportions. Never synthesize a fake logo by dropping one letter inside a colored square (`invented mark`).

## 4. Color, Surface Depth & Dark Mode Craft

- **One neutral temperature per product.** Keep page canvas, sidebar, cards, and borders within one cohesive neutral family (cool slate, neutral carbon, architectural stone, warm ink). Never accidentally mix cool blue grays with warm taupe grays unless contrasting distinct materials.
- **Dark mode uses surface elevation, not black drop shadows.** Step surfaces cleanly upward:
  - Canvas/ground (`#0c0f0e`) -> Primary surface (`#141817`) -> Raised card/popover/satellite (`#1d2321`) + crisp `1px` `rgba(255,255,255,0.08)` top/outer hairline.
  - Set `color-scheme: dark` (or `light dark`) on `:root` so native scrollbars, form controls, and focus rings match the theme cleanly.
  - A light document or paper sheet resting over a dark workspace stays an unmistakably readable light surface with its own crisp edge.
- **No redundant tonal borders.** When a surface fill step already separates regions cleanly, skip redundant borders; add `1px` hairlines only where separation, focus, or product identity requires it.
- **No translucent overlap.** Never stack translucent avatars, chips, or cards on top of each other (`onion skin`); flatten stacked fills to opaque surface values (`Facepile`).
- **Focus rings belong only to focused controls.** Never paint a permanent glowing accent border around a hero card just to draw attention — lift it through scale, elevation, and typographic contrast.
- **Verify dark and light independently.** Passing light mode never proves dark mode; inspect every shipped color scheme explicitly (`--dark`).

## 5. Chrome, Document Head, Touch & Safe-Area Fidelity

- **Document head & browser chrome matching:** Always declare `<meta name="theme-color" content="...">` matching the page canvas ground (use `media="(prefers-color-scheme: ...)"` when supporting both schemes) and `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. **Never** disable pinch-to-zoom with `user-scalable=no` or `maximum-scale=1` (`zoom-disabled`).
- **Touch responsiveness & safe-area insets:** Apply `touch-action: manipulation` on interactive controls (`button, a, input, select, summary`) to eliminate mobile double-tap zoom delay, set `-webkit-tap-highlight-color` intentionally (transparent or subtle accent tint), and pad fixed/sticky headers, bottom bars, modals, and drawers with `env(safe-area-inset-top|right|bottom|left)` so notched/curved screens never clip UI.
- **Translation & typographic hygiene:** Wrap brand wordmarks, batch/order IDs, currency/corridor codes, and technical tokens in `translate="no"` so browser auto-translation never garbles identifiers. Use real typographic ellipsis (`…`), never three ASCII dots (`...`), in UI labels, loading states, and placeholders.
- **Chrome earns its presence.** Only draw browser address bars when the browser is part of the story. Use `Window` (browser, app, sidebar, terminal, glass, card, hairline) and `Phone` (`pro`, `silver`, `bezel`, `android`, `soft`, `clay`) from `kit/` — never hand-code fake traffic lights, iOS status bars, Dynamic Islands, or home indicators.
- **Full-height columns:** Sidebars run from top edge to bottom edge cleanly (`Window sidebar`); never leave an unaligned bottom seam.
- **Phone invariants:** Phones are lit from frame one (never black/dimmed); nothing sits under the Dynamic Island (sheets/grabbers begin cleanly below the status bar); use `LockScreen` for lock-screen/notification stories and never invent generic home-screen icon grids.
- **Use kit parts over lookalikes:** Inside `.ss-stage`, prefer `Row`, `Card`, `Button`, `Field`, `Segmented`, `Tabs`, `Toggle`, `Badge`, `Draft`, `Chip`, `Menu`, `Popover`, `Toast`, `Code`, `Chart` restyled via tokens over ad-hoc divs — they guarantee consistent padding, optical trim, and fluid resizing.

## 6. Mapping Tokens from an Existing Codebase

When illustrating or extending an existing product:
1. Read its real tokens first (`:root`, Tailwind config, theme JSON, or computed styles of a real button, input, menu, and card).
2. Map primary accent -> `--uf-accent` / `--ss-accent`, canvas/surface -> `--uf-bg` / `--ss-canvas` / `--ss-surface`, text ramp -> `--uf-ink*` / `--ss-text*`, font stack -> `--uf-font-sans` / `--ss-font`, radii -> `--uf-radius-*` / `--ss-radius-*`.
3. Never hardcode generic defaults when real brand tokens exist; verify by comparing side-by-side against the real product at 1:1 scale.
