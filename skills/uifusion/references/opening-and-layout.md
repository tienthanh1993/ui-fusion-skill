# Opening Screen, Page Architecture & Art-Directed Imagery

**What must stay visible when space runs out?** Start with the actual words and the smallest meaningful view of the subject. Sketch the order without panels: entry point → evidence → action → what follows. If you have to write an explanation of what the first visual represents, reconsider the visual. Use the numerical examples here as house defaults, not device requirements.

## 1. Match the Opening Screen to the Format

### Mode B: Immediate Entry (Skip the Marketing Hero)
Never hide live utility or editorial content behind a `100vh` marketing banner. Open **directly into the live surface** for:
- Dashboards, analytics consoles, telemetry/ops tools, IDE/developer workspaces
- Documentation hubs, API references, searchable directories, catalogs
- News front pages, editorial magazines, blogs, minimalist resumes/CVs

Let a crisp compact header/masthead, strong typographic hierarchy, immediate live controls/filters, and real structured content command the first viewport (`1440x900` and `390x844`).

### Mode A: Bold Hero When Earned
The following are house-style defaults, not requirements for a campaign with a supplied composition. On a shop, use A for the campaign, B for the catalog, cart and checkout.

Use a full opening hero when one promise and its visual proof help the visitor decide to continue. A launch, portfolio or public event can earn one; a returning customer choosing a pickup time probably needs Mode B. Let the content determine the height, especially in short windows and at zoom.

- **Abandon the cliché 50/50 split hero.** Never trap `<h1>` in a half-width left column with a multi-sentence paragraph, two buttons, a horizontal rule, and 3–4 bottom KPI columns beside a boxed right visual. That template shrinks the headline's authority and makes every site feel identical.
- **Keep hero copy razor-sharp:**
  - Size the display heading against the actual words and the subject. A fluid scale can start at `clamp(2rem, 1rem + 5vw, 7.5rem)`. Inspect the narrowest supported width, enlarged text, stacked accents and fallback font. Increase leading if lines collide.
  - Aim for one or two concise lines of supporting copy in the primary locale. Let translations wrap. Preserve essential terms and facts.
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

- **Size to content:** Start with one compact desktop row. Collapse secondary navigation into a labeled disclosure before translated links collide. Verify its open state, Escape, focus return and direct links. At zoom let the header grow or stop sticking instead of clipping text or obscuring content.
- **Strong brand hierarchy:** Give the brand wordmark/masthead visibly stronger presence (larger font size or heavier weight) than menu links.
- **Borderless at `y = 0`, separated on scroll:** On hero-led pages, let the hero ground bleed behind a borderless header. If the header is `position: sticky` or `fixed`, apply a clean surface fill (solid or high-density `backdrop-filter: blur(12px)` + subtle `1px` hairline) once scrolled (`scrollY > 12`) so scrolling content never collides unreadably behind nav text.
- **Mobile navigation (`390x844`):** Keep the bar uncluttered — wordmark left, single primary action or compact menu trigger right. Never cram 5 wrapping desktop links into a 390px header, and on **Mode B workspaces**, never drop essential workspace tabs or environment selectors on mobile without exposing a compact scrollable sub-nav strip or switcher.
- **Single focal accent above the fold:** Never paint both a top-right navbar button and the hero primary CTA in the exact same high-chroma accent fill simultaneously — keep the navbar action quiet (translucent hairline or neutral ink) so the hero primary CTA clearly owns the focal accent.

## 3. Sustained Below-the-Fold Rhythm

Let the next unanswered question determine the next section. Reuse a meaningful alignment, material or type relationship from the opening. Increase density where people compare; allow quiet around a decision. Keep repeatable records predictable. A grid suits a catalog of peers, not every sequence of unrelated features.

**Example: exhibition campaign.** Start with one work and the visiting dates. “What else is there?” calls for a short sequence of works with aligned captions. “Can I visit?” needs opening hours, price, access and directions, then a booking path with available dates. End with practical contact details. On narrow screens move the visit summary near the first action. Skip any section with no distinct question or evidence. The booking route itself opens directly on the decision.

- Use a [bento or product stage](framing-and-bento.md) only where simultaneous views make the product easier to understand. Follow any illustrative proof with a real destination.
- **Content-driven scroll moments:** Use purposeful scroll-linked reveals (`animation-timeline: view()` with fallback or lightweight `IntersectionObserver` / `rAF`) only when they clarify narrative progression (e.g., stepping a live diagram). Keep scrolling completely native and immediate on tools, dashboards, docs, tables, and news feeds. Never trap elements at `opacity: 0` if JS or scroll triggers fail.

## 4. Art-Directed Imagery & Visual Assets

**Give each visual a job:** identify an item, show how it works, establish scale, explain a relationship or show the result. Do not fill a dense workspace with unrelated photography. If a visual carries evidence (a product finish, venue access, a real customer), use approved material for that claim. A generated likeness is not evidence.

1. Inventory supplied assets first: what they show, permission, dimensions, focal point and what must never be cut. Keep consistent lighting, perspective and treatment across a series; preserve genuine differences between items. Use approved files through the project's existing asset pipeline. Don't guess or hotlink URLs.
2. Compose the visual and the type together. **Example:** for a ceramics exhibition, preserve the lip and maker's mark. A wide photograph with the vessel on the right leaves room for title, date and reservation on the left. In portrait, place the title on a solid ground above the whole vessel, with the date and action together. In the catalog, keep full silhouettes and label any macro views as details. If no photograph is approved, use a typographic poster and the actual program, not stand-in merchandise.
3. When illustration is appropriate, use original diagrams, an illustrative stage or authorized image tools. Define subject, framing, material, light, negative space, crop variants and exclusions. Keep essential text in the UI. Do not send private assets to outside services or incur unapproved costs.
4. Use intrinsic dimensions or `aspect-ratio` to reserve space. Use `contain` when the outline matters, `cover` with a deliberate focal position for safe crops, and `<picture>` for genuinely different compositions. Serve appropriate sizes. Give informative images a contextual alternative and purely decorative ones `alt=""`. Check missing, slow and loaded states. Test contrast over the brightest and darkest relevant areas at each crop; move text off the image if necessary.

## 5. Responsive adaptation: find the first failure

Change the **container**, not just the device preset. Slowly narrow it with representative long content. Note the first broken relationship: the point where two prices stop aligning, a caption collides with an image or the selected item falls outside the pane. Introduce a layout change there. Check immediately above and below that width, also with keyboard, zoom and the alternate language.

**Example: catalog and item detail.** If usable panes require 18rem and 26rem with a 2rem gap, start testing around 46rem of available content width, excluding outer padding. In a narrower host show one pane at a time. Preserve the selected item, query, filters, scroll position and focus on return. At medium widths reconsider what stays visible rather than shrinking both panes. At wide widths bound line length and give extra space to the subject, not to button padding.

Avoid unintended page overflow; never hide it with global clipping. Localize necessary two-dimensional scrolling to an accessible region with intact headings. Recompose stages around the payoff at compact size. Test at the actual host width (a 390px viewport with 16px gutters leaves 358px). See [adaptive delivery](adaptive-delivery.md) for target size, input and platform checks.
