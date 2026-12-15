# UIFusion 1.2: research and evaluation notes

Review date: 2026-12-15. The goal is to improve how the skill chooses a design and demonstrates that it works, not to multiply an aesthetic score. The [LedgerPulse experiment](../benchmarks/REPORT.md) remains evidence about one dashboard, earlier builds and a shared evaluation engine. It cannot rank this release or predict performance on another product. No new blind preference or conversion study is claimed.

## Observed limitations → changes

| Observation in 1.1 | Decision in 1.2 | Evidence / limitation |
|---|---|---|
| The main instructions repeat detailed component rules, assign storefronts to a hero and demand browser checks for every request. | Separate scope, opening format, input/platform and evidence. Route by the user's task per screen; read additional material on demand. | `wc -w` in this checkout: 2,462 → 1,415 in `SKILL.md`. This is a proxy for reading burden, not a token or performance benchmark. |
| The [benchmark harness](../benchmarks/evaluate.mjs) already distinguishes stylistic checks, but normal audits fail house typography and punctuation. | Keep `house` as default. `product` reports a reviewed subset as advice, preserving rule IDs and original severity. Functional checks still gate. | Test both policies with the same findings. Comparison labels from earlier benchmark runs are not re-scored. |
| The mobile branch returned before contrast and form checks. The only generic target was the initial URL. | Share DOM checks, add matrix snapshots, readiness, explicit actions and assertions. Include a real Meridian validation and Escape example. | Positive multilingual and broken local fixtures test the CLI, gate, captures, scenario coverage and detection of a mobile-only fault. Not a native or screen-reader test. |
| A transparent absolute label below the viewport could sample the wrong background at the viewport edge. A valid loaded image with no alternative could pass. | Only hit-test on-screen overlays, otherwise walk ancestor colors. Report manual contrast coverage; check for missing image alternatives. | Offscreen label over a dark container in the clean fixture; image in the broken fixture. Actual text alternatives, transparency, art and media still need review. |
| A sparse animation recording printed `rehearsal passed` while returning 2; the live runner accepted that combination. | Incomplete captures are inconclusive, never successful. Match terminal, JSON and exit code; CI requires zero. | Regression exercises complete, incomplete, strict and blocking outcomes. Slower machines can still miss frames; collect a new take, don't lower thresholds. |
| A global copy did not resolve the project's Playwright. Static lint could green-light a directory with no recognized files. | Resolve from the installed script or trusted working project. Recognize component templates, reject zero-file runs, skip nested symlinks. | Synthetic Vue/Svelte/Astro row handlers test lexical coverage, not a framework compiler. |

## External sources and how they constrain the design

- [Agent Skills specification](https://agentskills.io/specification): compact entry file, relative links, detailed references loaded on demand. Only `skills/uifusion/` is needed for an installed copy.
- [WCAG 2.2, W3C editor's text](https://w3c.github.io/wcag/guidelines/22/) ([published Recommendation](https://www.w3.org/TR/WCAG22/)): 1.4.10 reflow, 1.4.12 text spacing, 2.4.11 focus not obscured, 2.5.8 target size with exceptions, 3.3.8 accessible authentication. Matrix tests approximate selected conditions; font budgets, palette preferences and design targets are not WCAG criteria.
- [WAI-ARIA APG dialog pattern source](https://github.com/w3c/aria-practices/blob/main/content/patterns/dialog-modal/dialog-modal-pattern.html): move focus inside, choose initial focus by content/consequence, restore it logically on close. [GOV.UK error summary](https://design-system.service.gov.uk/components/error-summary/): link summary entries to fields, synchronize messages and focus the summary for multi-field errors.
- [MDN: dir](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/dir): direction is not inferred from locale. Use translated content and set the document direction when testing RTL. [Android adaptive list-detail layout](https://developer.android.com/develop/ui/compose/layouts/adaptive/list-detail): adapt the pane arrangement to available space, retain selection when returning to a compact window.
- [Playwright emulation](https://playwright.dev/docs/emulation): viewport, touch, scheme and locale are separate test inputs. [Core Web Vitals](https://web.dev/articles/vitals): distinguish field p75 from a lab observation. The tool does not measure real-user performance.

## Repeatable design evaluation, independent of the gate

Run `npm run test:adaptive` for local fixtures, `npm run test:calibration` for the original 76 expected rule hits and `npm run test:interactions` for the reference apps. To test **design quality**, use the following held-out tasks, not just these code checks:

1. Compare the same model and starter with the earlier and current skill, isolated context, same copy, assets, time and allowed tools. Record failures, build time and checks attempted. Repeat each task and randomize labels. Do not send the reviewer this document or the builder's rationale.
2. Compare a public-service form in Vietnamese (invalid date, recover, submit once), an Arabic order finder (mixed SKU, filter, back), an editorial portfolio with prescribed type (preserve copy and crop), a mobile booking app (rotate, recover draft) and a dashboard inside a narrow split pane (select, edit, return). Include an audit-only request: no file changes allowed.
3. Ask reviewers to identify the primary task, complete it, recover from one error and compare the two designs at actual size. Log completion, lost state, inaccessible actions, observed visual defects, preference and uncertainty separately. Use native devices for native tasks. Publish ties and regressions. A rule-hit count cannot stand in for a reviewer or end-user result.

## Local verification snapshot

On Windows with Node 24.19 and Chromium 158, `test:adaptive` passed 7/7 tests, the original calibration detected 76/76 expected rule IDs, `tsc --noEmit` passed and `test:interactions` exercised all three example apps. The final per-page audits for Kestrel, Meridian and Fjordline reported zero failures and zero warnings. The Meridian retest includes invalid form focus at 390px and Escape restoration at 1440px; a radio label needed a shrink/wrap fix in that state. A temporary standalone skill copy also launched Chromium from project dependencies.

**Full `test:live` was not green.** Kestrel's wide, compact and state recordings reported sampling gaps (largest about 957, 825 and 964 ms respectively). All three film gates returned 2, as intended for incomplete evidence. Motion quality remains unverified. Page checks and interaction tests do not replace this review. No native build, device study or independent preference comparison was conducted.
