# Framing, Product Shots & Bento Grid Architecture

How a product interface sits in its space decides whether it reads as a crafted editorial product shot or a pasted screenshot in a box. Plan framing and bento composition **before** writing component code.

## 1. The Five Product-Shot Failure Modes

- **Too much:** Real dense text and numbers in every row — reads generated instead of designed.
- **Wireframe:** Two gray blobs and a button — stripped of what makes the product recognizable.
- **Boxed:** An entire window shrunk into a card with even margins on all four sides — a pasted screenshot, not a product shot.
- **Flat:** Every object the same weight inside identical bordered boxes — the eye has nowhere to land.
- **Bland:** Default gray chrome ignoring the product's actual visual energy, tokens, and character.

**The fix:** A full, recognizable screen inheriting the product's look, real words strictly on what the story is about, quiet `Bar` placeholder lines for supporting filler, deliberate crop/bleed placing the focal action dead-on, and room to breathe. Simplify the words, never the context.

## 2. Core Framing Rules

1. **One hero object, at most one or two satellites** (a receipt, phone, or detail card carrying the payoff).
2. **Crop 10%–40% of the hero off stage.** The window or phone fills at least two-thirds of stage width and bleeds past at least one edge (`overflow: hidden` on `.ss-stage`). Avoid floating a whole window with even air on all four sides unless explicitly requested (`unframed`).
3. **Crop only filler.** Every real word, label, button, chip, cursor target, and payoff stays completely whole. A list, log, or terminal may run a filler line off a bled bottom edge. Never slice a button, chip, or shadow at the stage edge.
4. **One consistent gutter.** Measured in the final visible crop after any outer wrapper. Every non-bled edge shares that exact gutter; crossing an edge by a tiny sliver (`< 24px`) or stopping a few pixels short is a defect.
5. **Windows keep real device proportions.** Whole windows stay `>= 1.25:1` wide; bled windows remain at least square. Fix fit by layout or crop, never by squashing.
6. **Satellites straddle the hero's edge about half outside** over chrome, sidebar, or quiet margin (never over focal figures or settings), using `--ss-shadow-satellite` for crisp separation. Two satellites must be **two different kinds** (e.g., detail card + compact system notification), never twin equal-width cards stacked on one edge.
7. **Anchored UI stays in frame.** Any popover, menu, tooltip, or toast opened by the story stays at least one full gutter inside every stage edge on every frame.
8. **The page is the ground.** On a crisp white or dark page, do not drop an unnecessary tinted plate behind a hero window unless the design calls for a framed stage well.
9. **No dead corners.** Never leave an empty corner void or blank bottom band inside a pane; fill panes to their crop boundary rather than stretching row gaps (`loose list`).
10. **Fade crops dissolve at the foot only.** Use a CSS mask (`.ss-fade-b`) over the bottom third covering only filler — never a color overlay, never fade sides, never fade focal words.
11. **`compact` is a second composition, never a squeeze.** Every wide stage (`>= 560px`) that can render in a phone column ships a `compact={{ below: 560, width: 358, height: 320 }}` redesign: crop closer, stack or drop secondary satellites, and keep action + payoff at full readable 1:1 size (`>= 10px` rendered).

## 3. Seventeen Proven Framing Layouts

| Layout | Composition | Best for |
|---|---|---|
| **Pinned, bottom bleed** | Inset 8%–12% top/left/right; 15%–35% past bottom; optional side satellite | Feature cards, bento UI tiles |
| **Corner bleed** | Inset ~10% top & left; 15%–35% past right & bottom; satellite straddling left/bottom | Heroes beside copy, asymmetric splits |
| **Wide hero** | `900–1100px` window at 1:1, inset top, bled off bottom (and optionally sides), realistic fidelity | Centered homepage heroes over stage |
| **Stage with gutters** | Inset 8%–20% left/right on a bold colored stage ground, bled off bottom | Brand / glass / colorful moments |
| **Satellite focus** | Hard-cropped context window; large satellite (30%–40% width) straddling edge carrying story | One focused moment: receipt, diff, share |
| **Device pair** | Desktop inset top-left (~75%–80% wide, off bottom); Phone straddling right (~1/3 outside, `>= 220px` wide) | Cross-device workflows |
| **Row of windows** | 3–4 sessions at equal height; center in focus by depth, outer windows bled off sides | Multi-agent / multi-tab workflows |
| **Many of one** | Repetition grid bleeding off every edge; 1 tile elevated by depth with real words | Templates, deploys, previews |
| **Fade crop** | Window inset top/sides fading cleanly at its foot via `.ss-fade-b` over filler | When a hard bottom edge cuts awkwardly |
| **Close-up** | Window scaled `1.3x–1.6x`, chrome intact, subject row whole across | Highlighting a single high-craft control |
| **Panel over product** | Product inset top-left; settings panel straddling right margin + 1px leader line | Live theme/setting & effect pairs |
| **Overlapping windows** | Window inset top; chromeless front card aligned to window's sidebar rule | Buyer card over merchant dashboard |
| **Stacked cards** | Two equal-width components 12px apart, lower bleeding off bottom | Setting card driving live usage card |
| **Opposite corners** | Copy anchored bottom-left; product hung from top-right corner | Compact bento tiles with copy |
| **Tilted stack** | Three same-size cards (`-6°`, `4°`, `-2°`), straightest on top with words | Receipts, tickets, paper stacks |
| **Corner chip** | Window inset top-left; one compact live chip centered on corner over chrome | Single live metric / presence state |
| **Monochrome row** | Three equal-height windows grayscale, faded at foot | Integrations / customer surfaces |

### Phone Framing Rules
- Satellite phones are at least `40%` of visible window width (`>= 220px`) — let them bleed off the bottom rather than shrinking them.
- Notifications stay at true iOS width (`screen - 18pt` each side) and are never sliced by a crop.
- A phone cropped at the top loses its status bar and nav bar together (crop falls inside body content, never between Dynamic Island and nav).
- In a narrow `~400px` host, crop the phone pinned one gutter from one edge and bled off the other at 1:1 screen scale.

## 4. Bento Grid Grammar

A bento grid is **one unified composition**, not five miniature screenshots pasted side by side.

1. **Not every tile is UI.** Only **1/3 to 1/2** of tiles show product UI. The rest carry big-type stats, sharp statements, tactile objects, abstract diagrams, collections of marks, or photography.
2. **One clear hero tile.** Make one tile physically dominant (`2×1` or `2×2`) carrying the richest product view. Supporting tiles vary in proportion and weight.
3. **A UI tile shows one component, not a whole app.** Zoom into the single control, row, or workflow panel the tile explains. Window chrome (traffic lights) appears **at most once** in the entire grid (on the hero tile).
4. **Checkerboard contrast.** Alternate tile kinds and visual densities across rows and columns: dense UI next to a calm oversized stat, dark/accent punctuation next to quiet light ground, never two window crops touching.
5. **Big type is a valid tile.** One real display figure (`48px–72px`, `white-space: nowrap` so number and unit NEVER wrap onto two lines), short lead, one-line label. Never invent `"10x"` filler; never pin a stat to the floor with a void above it.
6. **Copy stays short and outside the stage.** 1–4 word bold lead + at most one plain continuation sentence (`17px–22px` page type, never miniature 12px stage text). Align left-led illustrations to the copy gutter.
7. **Say each thing once across the entire set.** Zero repeated strings, avatars, names, or signals across tiles.
8. **One frame language, purposeful ground rhythm.** Share outer corner radius, gap, and padding across tiles (or use a gapless `1px` ruled grid for technical pages). Give one tile visual lead; vary ground value/color intentionally without repeating identical gradients everywhere.
9. **One Stage per UI tile at 1:1.** Never wrap an entire bento grid inside one scaling `<Stage>` (which shrinks every tile's typography!). Each UI tile gets its own native-width `<Stage>` matching its slot, with outer tile owning the bleed (`overflow: hidden`) so an inner stage never creates a `nested-composition-crop`.
10. **Give motion one place to lead.** Either subtle scroll-in / hover micro-reactions on individual tiles (staggered `80–120ms`), or a single hero tile cursor story while neighbors hold calm. Competing loops destroy focus.

### Bento Tile Matrix (Plan Before Coding)

| Tile Kind | Holds | Example |
|---|---|---|
| **Hero UI** | The single full-chrome window or phone screen, cropped per rules | Shared inbox or trace timeline |
| **One component** | Single control, stepper, command row, or picker at `1x–1.4x` | Assignee popover, fee switcher |
| **Stat** | One real display metric + unit (`nowrap`) + brief label | `99.98%` uptime, `14 ms` p95 |
| **Statement** | Crisp typographic claim + at most one clean colored glyph | Direct security or local-first claim |
| **Object** | Tactile hardware, payment card, keycap cluster, or chip | Sculpted physical key, card |
| **Diagram** | Clean geometric schematic: nodes, latency bars, sync graph | Multi-region edge topology |
| **Collection** | Real `BrandMark` logos or file tiles bleeding cleanly off one edge | Native tool integrations |
| **Photo / Art** | Art-directed local photograph or crisp vector graphic (never fake CSS scenery) | Hardware studio macro |
