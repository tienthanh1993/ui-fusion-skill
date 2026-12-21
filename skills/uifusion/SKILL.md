---
name: uifusion
description: >-
  Design, build, redesign, audit or fix user interfaces. Use for websites, mobile
  and desktop apps, landing pages, stores, forms, dashboards, docs, design systems,
  cross-app consistency, duplicate or unrelated UI, responsive layouts, accessibility,
  localization, reference matching, product mockups, bento grids and animated
  cursor demos. Includes art direction, task flows, a React illustration kit,
  optional Chromium checks for web UIs and
  screenshot regression review. Also use for thiết kế giao diện, cải thiện UI/UX,
  làm đẹp giao diện, bám sát ảnh mẫu, kiểm tra responsive, sửa tràn chữ or rà soát
  khả năng tiếp cận.
license: Apache-2.0 AND MIT
metadata:
  version: "1.3.0"
  fusion-of: "google-gemini/gemini-frontend-design + benjitaylor/stageshow"
---

# UIFusion

Start with what someone needs to **recognize, decide or do**. Design the first useful screen and prove the outcome. A beautiful screenshot of a checkout that loses the address is a failed checkout.

## 1. Set the scope before picking a style

Inspect the brief, existing routes, design tokens, components, screenshots, content, supported devices/locales and project instructions. Respect supplied copy, brand, accessibility needs, stack and boundaries. Prefer existing primitives over a second design system. Don't convert stacks or add motion, dependencies or a landing page by default.

Write a working sentence, not a questionnaire: **[person] in [context] needs to [task]; success looks like [observable result]; preserve [constraints].** Ask only if a missing fact materially changes scope, consent, safety or an irreversible choice. Otherwise state the smallest reversible assumption and proceed. Match the user's language; preserve the product's locale.

| Request | Deliver | Do not |
|---|---|---|
| Critique / audit only | Rank findings by impact. For each: surface, state, reproduction, consequence, smallest fix and retest. Separate observed from inferred. | Edit files without permission or infer working interactions from pixels. |
| One defect / polish | Reproduce at the failing size and state. Fix the root constraint. Retest that state and an unaffected neighbor. | Redesign unrelated surfaces or make users pay for a full launch review. |
| Design / prompt / spec only | Give a content hierarchy, annotated layouts at two sizes, states, tokens, exact copy and acceptance checks. | Claim a live build or run empty gates. |
| Build / redesign | Implement a working path first. Extend to secondary routes and recovery. Compare against the brief and original. | Substitute a faux product, unrequested metrics, sample reviews or dead controls for functionality. |
| Component / design system | Map roles, variants, states, composition, keyboard API, theming, migration and representative consumers. | Solve each screen with incompatible one-offs. |

**Decide how much may change.** For a fix, keep the surrounding design. For a reference match, measure the supplied frame before inferring responsive behavior. For a redesign, capture the current task **before editing**. Note one intended improvement and one thing that must not regress. On an open brief, sketch two different ways to organize the same content; choose the one that makes the hardest decision clearer at the tightest size. Build one unless variants were requested. Do not delay the work for a style survey.

### Check the rest of the product first

Before adding a screen, action or panel, find its job in the current flow and check the nearest related views. Reuse the existing destination, component and terms for the same job. Merge competing actions with the same target and outcome. Leave out content that serves no task, orientation, safety or recovery need. Preserve required content and useful repetition such as an order total at confirmation. Respect the change budget above.

When work spans screens or companion apps, [trace the shared task](references/design-decisions.md#consistency-across-screens-and-apps) before choosing a layout. Identify who owns each change, which record and state must agree, and how users return. Carry through status meanings, navigation, visual tokens and motion conventions. Respect role, permission and platform differences. Don't impose a common template on unrelated products.

## 2. Choose per surface, not per project

Read only the matching row(s). **A/B/C are opening formats**, not industries. A store can use A for a campaign, B for search and checkout, C for an illustrative demo. Use `audit.mjs --mode hero`, `--mode workspace` or `--mode stage` respectively; for a mixed page choose the host format and rehearse embedded stages separately.

| Surface | Open with | Read when needed |
|---|---|---|
| **A · Hero-led** launch, event, campaign, portfolio | One clear promise, distinctive proof, one next action. Compose image and type together. Sustain the idea below the fold. | [Opening & layout](references/opening-and-layout.md), [art direction & type](references/aesthetic-and-type.md) |
| **B · Live** app, store, editorial, docs, search, transaction | The work, product, story, or first decision itself. Use a meaningful default, clear location and a way back. No compulsory hero. | [Surface recipes](references/surface-recipes.md) for specific tasks; [forms & dialogs](references/forms-modals-controls.md) or [tables, keyboard & feedback](references/interaction-data-feedback.md) for the controls used |
| **C · Illustration** mock UI, bento, walkthrough | The payoff, at readable scale even on a 358px stage. Crop filler, not the action. Choreograph cause → response → hold; design a reduced-motion poster. | [Framing & bento](references/framing-and-bento.md), [motion & stage](references/motion-and-stage.md) |
| “Make it better”, redesign, open visual brief, reference match or brand system | Diagnose the first weak decision. Compare structures if free to explore; otherwise match geometry before effects. | [Design decisions & critique](references/design-decisions.md), [tokens & optics](references/craft-and-tokens.md) |
| Responsive, native mobile, tablet, desktop, multilingual, performance-sensitive | Identify the limiting input, content length, window, device, budget and test environment. | [Adaptive delivery](references/adaptive-delivery.md); [content resilience](references/content-resilience.md) for CSS, clipping and stress |

**Choose the standard deliberately.** Use `audit.mjs --policy product` for existing brands, editorial work, reference matches or a user-directed style. This demotes selected style findings to advice. Use `--policy house` (CLI default) for the original UIFusion look. Style budgets, bans and examples in the references are house preferences, not universal accessibility requirements. Never sacrifice task completion, truthful copy, accessibility or readability to pass a taste check.

## 3. Build the smallest complete path

1. **Make a recognizable composition.** Place the decisive object, supporting proof and next action with real words before decorating. Choose one detail grounded in the subject and repeat its logic: a timetable's time column becomes the anchor for delay notices, for example. Name what gets quieter or disappears. Set type roles, spacing, semantic color, image crop and motion purpose. If switching the logo and nouns would fit any product, revisit the structure before changing colors.
2. **Use real constraints.** Start with the longest supported title and a real unit, price, name or timestamp. Reserve media geometry and choose a crop per size. Let flex/grid text shrink and wrap; keep actions reachable. No blanket overflow masking, unreadably scaled desktop UI or made-up brand assets. Use one token source, not a palette per component.
3. **Connect cause to consequence.** For each important control specify input → visible change → persisted scope → recovery. Build relevant loading, empty, no-match, pending, success, invalid, permission-denied, offline and retry states. Keep user work on failure. Distinguish operational UI from intentionally simulated data. Test at least one mistake and recovery as well as the happy path.
4. **Make access part of the design.** Use native controls, meaningful names, visible labels, logical heading and focus order, keyboard equivalents and visible unobscured focus. Connect errors to fields, state to assistive tech and color to text/shape. Allow paste, autofill and zoom. For web aim at WCAG 2.2 AA: normal text 4.5:1, large text 3:1, required UI boundaries 3:1. Check pointer targets, reflow, text enlargement, reduced motion and actual assistive tech where available. For [native selects](references/forms-modals-controls.md#native-selects-in-light-and-dark-themes), match `color-scheme` to the active theme. Pair text with an opaque background on the field, options and groups. Check the closed value and open menu in both themes, including app overrides. Test platform equivalents for native UI.
5. **Keep illustration separate.** The optional [React kit](kit/index.ts) uses React, React DOM and lucide-react. Copy `kit/` with licenses for stages only. Import `kit/uifusion-bridge.css` after the kit and wrap `<Stage>` in `<div className="uf-bridge">` to map host `--uf-*` tokens. Faux controls are not a functional component library. Supply equivalent meaning outside the stage; keep real controls accessible and outside `.ss-stage`. Never use stage mode to bypass app checks.

## 4. Prove the result at the right depth

- **Web implementation:** run project checks and exercise the affected route in a real browser. Retest the failure and one adjacent size/state. For a release, audit the full flow including secondary routes, important themes and a failure path. Use reviewed fixtures and isolated test accounts; no production writes or private data in captures. Commands use Node 20.19+ and paths relative to the **skill**. From a trusted app, prefix `scripts/` with the skill location and keep outputs in the project. Browser tools need Chrome/Edge (`CHROME_PATH` for a custom binary) and `playwright-core` in the skill or current project. Ask before installing packages.

```sh
node scripts/source-lint.mjs "<app-source-dir>" --gate
# Example: live product. Add --matrix and/or --scenarios <reviewed-plan.json> as needed.
node scripts/audit.mjs "<url>" --mode workspace --policy product --out shots/task --gate
# Optional: repeat the same audit after edits into shots/after, then compare to the original:
node scripts/compare.mjs shots/task shots/after --out shots/diff --gate
# Only for .ss-stage scenes, including embedded ones:
node scripts/film.mjs "<url>" --out shots/wide.png --gate
node scripts/film.mjs "<url>" --out shots/compact.png --width 390 --gate
node scripts/film.mjs "<url>" --out shots/states.png --states --gate
```

- **Select checks:** [Scenario plans & coverage](references/scenario-audits.md) for routes, assertions, 320px, tablet, text spacing and forced colors. [Verification & review](references/verify-and-review.md) for rule meanings, pixel comparisons, sticky tables and launch review. Static lint is heuristic. Inspect actual checked files, mutated slots and sampled states.
- **Check evidence:** use fresh output paths. Compare matching audit folders with stable fonts, data, time and settings. `compare.mjs` needs no browser. With `--gate`, exit 1 means pixels changed beyond budget, not necessarily a regression. Inspect `comparison-report.json`, the diffs and both originals. Compare or film exit 2 is not a pass. For sampling gaps see [motion diagnostics](references/motion-and-stage.md). `film.mjs --timing-probe` checks one stage separately, captures no images and intentionally exits 2; never substitute it for a complete rehearsal.
- **Native / non-DOM:** use platform build, accessibility tree, emulator/device and interaction tools instead. A web preview cannot certify a native app. **Specs / static screenshots:** review only what is present. If a server, browser, device, image reader or independent reviewer is unavailable, state what remains unverified and give the exact next check. Do not invent passes.
- **Check handoffs:** follow the same test record through the affected views and back. Verify that success, failure and retry leave the expected state in each, without a second submission or competing controls. Report mismatches by route and role, intentional differences and any untested app. For a single fix, check only the affected neighbors. Where a web expectation is explicit, use [scenario checks](references/scenario-audits.md#check-a-shared-contract) for counts and shared text.
- **Close the loop:** inspect rendered frames at actual size, including compact and recovery states. Can someone identify the task, result and next action? What gets lost with longer text? Fix the highest-impact issue, rerun the affected checks, compare before/after. For launches seek an independent first impression with the brief and sanitized frames. Report changes, tested route/state/size and evidence, failures or gaps. A green gate does not establish usability, beauty, WCAG conformance or field performance.
