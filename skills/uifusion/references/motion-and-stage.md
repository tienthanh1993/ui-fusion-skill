# Two-Tier Motion Physics, Choreography & React Stage Kit

Every movement has a visible cause, respects human reading speed, preserves spatial continuity, and degrades cleanly under `prefers-reduced-motion: reduce`.

## 1. Two-Tier Motion System

Choose duration and curve by **job** — one identical easing everywhere flattens hierarchy.

| Tier / Job | Duration | Curve | Rules |
|---|---|---|---|
| **Tier 1: Interactive UI Feedback** (hover, press, tabs, toggles, popovers, drawers, sort, reveals) | `140ms–240ms` (`180ms` default) | `cubic-bezier(0.22, 1, 0.36, 1)` (smooth ease-out) | Respond immediately on input. Animate explicit compositor properties (`transform`, `opacity`, `clip-path`). **Never** `ease-in`, **never** `transition: all`, **never** idle bobbing loops. |
| **Tier 2A: Storytelling Travel** (cursor paths, flying chips, handoffs, card expansions) | `480ms–900ms` | `cubic-bezier(0.45, 0, 0.1, 1)` (`EASE.house`) | Clear departure, legible mid-travel, soft landing without bounce. |
| **Tier 2B: Arrivals from Nowhere** (panels, satellites, modal/top-layer entrances) | `320ms–800ms` | `cubic-bezier(0.25, 0.8, 0.25, 1)` (`EASE.settle`) | Decelerate smoothly over the final third; arrive full of content, never as an empty box. |
| **Tier 2C: Native Phone Motion** (iOS cards, sheets, swipes) | `380ms–500ms` | `cubic-bezier(0.3, 0.75, 0.1, 1)` | Touch indicator (`cursor={{ style: 'touch' }}`), never a macOS arrow on a phone. |

### Modern Web Platform Motion Patterns (Baseline + Graceful Fallback)
- **Top-layer dialogs & popovers:** Animate native `<dialog>` and `[popover]` transitions using `transition-behavior: allow-discrete` + `@starting-style` (keeping `@starting-style` top-level/unscoped), animating `opacity` and `transform` explicitly while toggling `overlay` and `display` discretely.
- **Scroll-driven moments:** Use CSS `animation-timeline: view()` only for genuine storytelling reveals on marketing pages, guarded with `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)` so unsupported browsers and reduced-motion users always see full `opacity: 1` content at rest. Keep utility apps, consoles, tables, and docs strictly native-scroll.
- **Reduced motion contract (`@media (prefers-reduced-motion: reduce)`):** Never leave elements hidden at `opacity: 0` or mid-transition. Collapse entrance animations to immediate final states; on `<Stage>`, always configure `poster` to the settled payoff frame that explains the whole story on its own (never mid-roll, mid-fade, or mid-change). Hide auto-running `"Pause demo"` buttons under `prefers-reduced-motion: reduce` (or swap them to explicit manual Step/Replay triggers) so controls never contradict static playback.
- **Hold a crisp opening beat (`>= 1000ms`):** In scripted hero stages, hold frame 0 cleanly for at least 1s before starting the first cursor/popover move so initial page loads never present a half-faded overlay. On `compact` (`358px`) mobile stages, prefer inline expanding `<Collapse>` drawers over floating popovers that could collide with neighboring rows.

## 2. Causal Micro-Interaction Laws (Applies to Real Apps & Stages)

1. **Nothing pops.** Everything entering has an entrance and remains mounted until its exit finishes. Keep `{ open, position }` state separate so overlays close in place instead of snapping to `(0, 0)`.
2. **Neighbors make room continuously.** Inserting or removing a row, chip, or status icon animates the containing track (`Collapse` / CSS grid-row transition / measured width) so surrounding rows glide smoothly rather than teleporting in one frame.
3. **Change only what changed.** When a button transitions from `Deploy` -> `Deploying` -> `Deployed`, keep the **same button mounted**, crossfade/roll only the changing label (`Roll` or `Button`), and ease its width so sibling controls travel with it. Never swap in a second DOM button.
4. **Numbers roll cleanly (`Count` / tabular-nums).** Roll changed digits last-digit-first while unchanged digits stay rock-still; reserve a stable tabular slot (`font-variant-numeric: tabular-nums`) so neighboring text never jitters horizontally.
5. **Retarget from current geometry.** When a user clicks a different tab, segment, or filter mid-transition, retarget smoothly from its live position (`Follow` / CSS transition) — never reset keys to restart from the beginning.
6. **Status words roll, never overlap-smudge.** Changing status text (`Queued` -> `Running` -> `Passed`) rolls vertically inside a locally masked slot (`Roll`) instead of crossfading two overlapping spans on top of each other.
7. **Press feedback precedes state change.** Show a crisp tactile press response before mutating downstream state (`after a.click()` completes in scripted demos).
8. **Transform-preserving identity.** Rotating a `+` stroke 45° into `×` keeps visual identity intact; swapping unrelated icons breaks continuity.
9. **Start spinners turning before they appear** and keep rotating through fade-out so they never freeze mid-exit.
10. **Soft local masks, never hard clipping edges.** When rolling text or scrolling lists cross a boundary, apply a short local edge mask (`--ss-fade: 32px`), clearing top/bottom masks cleanly at scroll bounds.

## 3. Scripted Stage Choreography & Loop Rules

When building an animated product demo with `Stage` (`kit/`):
- **Story shapes:** Pick one clear arc: (a) *how it feels to use* (cursor performs one satisfying action), (b) *a flow* (continuous state morph to payoff), or (c) *what the system does* (cause -> connector/flight -> consequence, often cursorless).
- **Duration & pacing:** `10–16s` total loop, `3–5` clear beats + payoff held for `~2s` (never static `> 3s`). Stagger related group arrivals `40–80ms` apart in reading order (`a.stagger`). Overlap dependent updates slightly so cause leads effect.
- **Open on a finished, still-worthy screen.** First real content is present on frame 0 (never an empty shell waiting for text to arrive).
- **Cursor discipline:**
  - Every move has a purpose; aim off the text (`{ at: 'btn', x: 0.82, y: 0.62 }`) so the pointer never covers the words it clicks (`covers`).
  - Let elements drive cursor kind via `data-cursor` (`pointer`, `ibeam`, `hand`, `open`, `crosshair`, `resize-ew`, etc.).
  - Never walk a fake focus halo around as a cursor stand-in in a cursorless demo.
  - Text selections drive character count live from `a.caret(name, at)` inside `a.drag`'s `onMove` so highlight never drifts from the I-beam (`selection drift`).
- **Loop reset integrity:**
  - Never rewind data backward in view without a visible cause (Undo keycap, Clear click, Reset action, reverse stagger exit around an anchor, or `a.snap()` while hidden).
  - Never play navigation transitions in reverse (apps don't shrink back into notifications).
  - Within `~1s` of the exit finishing, the next action starts (no dead air at the seam).

## 4. Bundled React Stage Kit Map (`kit/`)

Import everything from `kit/index.ts` (each component loads its own `@layer stageshow` CSS; add `kit/uifusion-bridge.css` to inherit host `:root` tokens):

```tsx
import {
  Stage, Window, Phone, LockScreen, Notification,
  Collapse, Roll, Count, Swap, Fly, Follow, Popover, States, Stream, Connector, Scroll, Camera, Expand,
  Row, Card, Button, Field, Segmented, Tabs, Toggle, Badge, Chip, Avatar, Facepile,
  Check, Icon, Spinner, Toast, Tooltip, Meter, Menu, Divider, Kbd, Code, Chart, BrandMark, Bar, Text,
  type Act,
} from './kit'
import './kit/uifusion-bridge.css'
```

### Key Stage Patterns
- **`<Stage width={880} height={440} compact={{ below: 560, width: 358, height: 320 }} initial={...} poster={...} script={...} data-uf-bridge>`**
  - Children receive `(state, rect, layout) => JSX` (`layout` is `'wide' | 'compact'`).
  - Mark interactive targets with `data-target="name"` and `data-cursor="pointer"`. Never hardcode pixel coordinates — measure via `a.rect('name')` or `rect('name')`.
  - Call `a.mark('beat-name')` at each beat. `film.mjs --states` polls the first visible selection; `--at beat-name` waits for the mark before the delay. A short-lived mark can be missed, and the PNG is not an atomic snapshot of the mark.
  - Set `poster` to the settled payoff state object so reduced-motion users and static screenshots see the complete story.
- **Hand-offs (`Fly` + `Collapse`):** Open target room first (`Collapse`), measure destination element directly (not its padded wrapper), hide source when `go: true`, swap to real element on land in one `a.set()`, then `a.snap({ go: false })` unseen.
- **Changing drafts (`Draft`):** Keep `full={FINAL_TEXT}` so the typing area reserves finished height from keystroke 1 and eases smoothly into the posted comment without shifting lines below.
- **Timing:** Use `clock.now()` inside scripts. A stepped clock is useful for exporting frames, not for verifying live motion. Film needs native `requestAnimationFrame` and `performance.now`.

## 5. When the film misses frames

Capture **one take at a time**, on a quiet machine with a stable, reviewed local fixture. Loading or hovering may run application code. Film no longer retries loads or replays actions after errors. Check for side effects before running another command. Save each report under a fresh name, outside the watched app directory.

From the repository root, with the Kestrel fixture served locally (substitute your actual port):

```sh
url=http://127.0.0.1:5173/
film=skills/uifusion/scripts/film.mjs
stage='.ks-stage .ss-stage'
node "$film" "$url" --select "$stage" --every 800 --count 14 --out shots/wide.png --report shots/wide.json --gate
node "$film" "$url" --select "$stage" --width 390 --every 1000 --count 10 --out shots/compact.png --report shots/compact.json --gate
node "$film" "$url" --select "$stage" --states --states-for 10000 --out shots/states.png --report shots/states.json --gate
```

Use only one of `--states`, `--still` and `--hover` per invocation. `--out` (default `shots/film.png`) and `--report` must point to distinct, non-linked files. Conflicting modes and colliding outputs are rejected before launch.

A **gap means incomplete evidence (exit 2)**, not necessarily a product defect. Inspect `errors`, `stages[].coverage.reasons` and `stages[].timing`:

- `timing.recording` gives the post-wait interval for the stage. Full motion takes require `coverage.geometryFramesInWindow` above zero: a populated setup before `--at`/`--delay`, a different stage's hover, or callbacks without visible items cannot satisfy this check.

- `native` uses actual rAF timestamps. Normal film also checks the original post-geometry timestamps. Both include startup after discovery. Gaps over 1.6× the median, a median over 40 ms, invalid timestamps, too few frames or missing coverage cannot be cleared by `--slow`. Gaps are wall milliseconds; `coverage.durationMs` is scene time. `windowMs` includes mark waits and delays but not setup or sheet composition; `callbacks` counts deliveries in that window. Check the unobserved start/end (`headMs`, `tailMs`).
- `phases` in the report lists browser-clock intervals relative to capture start. `timing.gaps`, `totals` and the console show overlaps with setup, waiting, per-shot geometry and PNG capture (including browser round trips). One gap can overlap multiple operations; **overlap is not proof of cause**. `other` means no tracked overlap. `maxReadMs` and `watcherMaxMs` are peak observer costs. Final sheet rendering happens after sampling stops.

For an independent timing check, run only the affected variant again with `--timing-probe` **instead of** `--out ...`, writing a different JSON file. Example:

```sh
node "$film" "$url" --select "$stage" --timing-probe --every 800 --count 14 --report shots/wide-probe.json
# Compact: replace --every 800 --count 14 with --width 390 --every 1000 --count 10
# States: replace it with --states --states-for 10000. Use distinct --report names.
```

This is a new load, not a replay merged into the film. Select **one** visible stage. Keep the same fixture, browser, viewport, theme, reduced-motion setting, `--at`, `--delay`, `--pad` and `--slow`. Compare `settings.identities`, layout, selector and observed `timing.marks` (for Kestrel, look for `select`, `apply-fix`, `reset`). Stage keys are local to each run; matching `stage-1` does not establish the same scene. A replacement or changed selection during a take invalidates it.

The probe observes a positive nominal span of `(count - 1) × every` scene ms, or `--states-for` with `--states`, multiplied by `--slow` after the mark and delay. The actual film may run longer. The probe still checks stage visibility and reads marks, but skips descendant geometry, motion heuristics, per-shot checks, state screenshots and PNGs. No `--still`, `--hover`, `--hover-for`, `--leave-for`, `--zoom`, `--scale`, `--cols` or `--out`. It measures callback delivery, **not** compositor presentation, correct playback or visual smoothness. A static poster can have regular callbacks.

`mode: timing-probe` always returns **inconclusive, exit 2**, even with `--gate` or complete `timing.delivery`. If only the film stalls, investigate capture and observer cost. If both stall, profile the scene, other page work and machine load. Preserve both reports; rerun the original full gate with new filenames after addressing contention. Require exit 0 and `rehearsal passed` for each full take, then inspect the images and watch the motion. Report any unresolved gaps rather than replacing a take with probe evidence.
