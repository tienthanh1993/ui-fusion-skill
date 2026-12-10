# Opening Screen, Page Architecture & Art-Directed Imagery

Every layout decision begins with one question: **what does the visitor came here to see or do in the first two seconds?**

## 1. Match the Opening Screen to the Format

### Mode B: Immediate Entry (Skip the Marketing Hero)
Never hide live utility or editorial content behind a `100vh` marketing banner. Open **directly into the live surface** for:
- Dashboards, analytics consoles, telemetry/ops tools, IDE/developer workspaces
- Documentation hubs, API references, searchable directories, catalogs
- News front pages, editorial magazines, blogs, minimalist resumes/CVs

Let a crisp compact header/masthead, strong typographic hierarchy, immediate live controls/filters, and real structured content command the first viewport (`1440x900` and `390x844`).

### Mode A: Bold Hero When Earned
Use a full opening hero for product launches, SaaS marketing sites, consumer brands, storefronts, events, portfolios, and long-form narrative pages.

- **Abandon the cliché 50/50 split hero.** Never trap `<h1>` in a half-width left column with a multi-sentence paragraph, two buttons, a horizontal rule, and 3–4 bottom KPI columns beside a boxed right visual. That template shrinks the headline's authority and makes every site feel identical.
- **Keep hero copy razor-sharp:**
  - Oversized display `<h1>` (`clamp(3.25rem, 7vw, 7.5rem)`, line-height `0.92–1.05`, tracking `-0.03em` to `-0.05em`).
  - **At most 1–2 concise lines of supporting copy (`<= 25` words).**
  - **One clear primary action** (or direct entry into an interactive canvas).
  - **Zero** 3–4 column KPI/spec footer strips bolted to the hero floor.
  - Bleed the hero surface, image, or gradient seamlessly to `y = 0` behind a borderless header bar.

### Four Hero Spatial Archetypes (Adapt or Combine Freely)
1. **Centered Monumental Headline + Wide Interactive Stage:** Wide centered `<h1>` spanning `70%–92%` of the viewport (optionally embedding a crisp inline visual token or animated indicator between words), 1–2 short centered lines + one primary button, sitting directly above a wide (`80%–100%`) interactive Stageshow product workbench or preview visible above the fold.
2. **Full-Bleed Photographic or Living-Canvas Takeover:** Edge-to-edge (`100%` width, `100dvh` min-height) art-directed photography, portrait, or interactive Canvas/SVG scene starting at `top: 0` behind a borderless header, placing display type and CTA inside a clean high-contrast negative-space clearing (lower third or center) without muddy full-screen dark scrims.
3. **Layered Depth & Foreground Occlusion:** Ultra-wide monumental display lettering spanning edge-to-edge *behind* a sculpted central product, cutout subject, or tactile hardware illustration (`z-index` layering), with title/action cleanly anchored along the lower horizon.
4. **Wall-to-Wall Poster or Corner-to-Corner Choreography:** Tightly stacked oversized poster type commanding the viewport over bold chromatic color-blocking, crisp editorial rules, bleeding geometric forms, or diagonal corner-to-corner tension across open ground.

### Expressive & Kinetic Hero Typography
Where it elevates the opening, add purposeful typographic motion: staggered line/word entrance (`<= 500ms` total settle), curved `<svg><textPath>` motifs, or subtle variable-weight/tracking interaction. **Invariant:** headlines must render visibly and legibly at rest (never stuck at `opacity: 0` on initial paint or scroll) and collapse cleanly under `@media (prefers-reduced-motion: reduce)`.

## 2. Navigation & Scrolled Header Separation

- **Single-line desktop navigation:** Keep top navigation compact on one horizontal line (`56px–68px` tall). Never wrap nav links onto two lines at desktop widths (`>= 1024px`).
- **Strong brand hierarchy:** Give the brand wordmark/masthead visibly stronger presence (larger font size or heavier weight) than menu links.
- **Borderless at `y = 0`, separated on scroll:** On hero-led pages, let the hero ground bleed behind a borderless header. If the header is `position: sticky` or `fixed`, apply a clean surface fill (solid or high-density `backdrop-filter: blur(12px)` + subtle `1px` hairline) once scrolled (`scrollY > 12`) so scrolling content never collides unreadably behind nav text.
- **Mobile navigation (`390x844`):** Keep the bar uncluttered — wordmark left, single primary action or compact menu trigger right. Never cram 5 wrapping desktop links into a 390px header, and on **Mode B workspaces**, never drop essential workspace tabs or environment selectors on mobile without exposing a compact scrollable sub-nav strip or switcher.
- **Single focal accent above the fold:** Never paint both a top-right navbar button and the hero primary CTA in the exact same high-chroma accent fill simultaneously — keep the navbar action quiet (translucent hairline or neutral ink) so the hero primary CTA clearly owns the focal accent.

## 3. Sustained Below-the-Fold Rhythm

Carry the exact conviction, palette discipline, and craft of the first screen all the way to the footer:
- **Never collapse into generic 3-column icon-card grids after the hero.**
- Alternate spatial pacing across sections:
  - Full-bleed interactive workbench or wide product stage
  - Contrasting asymmetric Bento feature grid (planned via `references/framing-and-bento.md`)
  - Asymmetric editorial split (large focal visual/diagram paired with tight `<= 60ch` prose + non-button mode switcher)
  - High-contrast full-width typographic statement or focused live interactive configurator
  - Crisp, restrained footer without bloated link graveyards
- **Content-driven scroll moments:** Use purposeful scroll-linked reveals (`animation-timeline: view()` with fallback or lightweight `IntersectionObserver` / `rAF`) only when they clarify narrative progression (e.g., stepping a live diagram). Keep scrolling completely native and immediate on tools, dashboards, docs, tables, and news feeds. Never trap elements at `opacity: 0` if JS or scroll triggers fail.

## 4. Art-Directed Imagery & Visual Assets

- **Skip decorative photography inside dense workspaces** where imagery competes with data and controls.
- **When imagery earns its place:**
  - If an image-generation tool (`image-generator` / `generate_image`) is available, generate **one unique visual per item** saved locally inside the project with relative paths. Match the generated aspect ratio (`16:9`, `4:5`, `3:2`, `1:1`) to the CSS container so nothing distorts or crops awkwardly.
  - Keep lighting direction, lens tone, and color palette consistent across the image set. Describe real materials and negative space in 1–3 plain sentences so overlaid typography hits WCAG AA contrast cleanly without murky full-screen black overlays.
  - Without an image generator, craft bespoke high-precision inline SVGs, procedural Canvas diagrams, or real UI product stages (`kit/`). **Never** guess external image URLs, hotlink stock domains, or fake a photograph with lumpy CSS/SVG scenery.
- **Responsive media & intrinsic ratios:** Always declare explicit `aspect-ratio` or `width`/`height` attributes to eliminate Cumulative Layout Shift (`CLS`), use `object-fit: cover` purposefully, and inspect imagery at its smallest mobile width (`390px`).

## 5. Responsive Adaptation (Desktop `1440x900` -> Mobile `390x844`)

- **Zero horizontal overflow** at any width (`documentElement.scrollWidth <= window.innerWidth`).
- **Reflow and recompose, never crush:** Stack multi-column grids cleanly; swap wide embedded product stages to their `compact` (`358px`) composition; wrap dense data tables in an accessible horizontal scroll region with sticky key column or card reflow while keeping header semantics intact (`<th scope="col">`).
- **Touch target & legibility hygiene:** Interactive controls keep comfortable tap targets (`>= 40px` height on mobile) with clear focus-visible outlines (`outline: 2px solid var(--uf-accent); outline-offset: 2px`) and readable `>= 14px` body copy (`>= 10px` floor inside miniature product stages).
