# Scenario audits: prove the important states

Use for a real web route with `scripts/audit.mjs`. Use your app's own tests for network fixtures, authentication, data integrity and persistence. **Only run reviewed plans on isolated test apps with disposable synthetic data.** An action can submit a form. A new browser context clears local storage between scenarios, not server effects. The origin check on route paths is not a sandbox. Don't use production payments, credentials, customer records or untrusted plans. Reports, screenshots and console output may contain URLs and visible data. Store artifacts locally, review before sharing and keep secrets out of plans.

## Choose coverage

```sh
# Paths from the UIFusion repo root. Use your installed script path elsewhere.
node skills/uifusion/scripts/audit.mjs http://127.0.0.1:5173/ --mode workspace --policy product --ready main --matrix --scenarios states.json --out shots/checkout --gate
```

- **Base:** 1440×900 opening, up to 32 desktop Tab steps, scroll samples on long pages, 390×844 touch-enabled layout and full-height image, desktop reduced-motion visibility sample, passive resilience, then active substitutions on both widths (except standalone `stage`). `--ready` waits for a unique visible selector before sampling each route. Use a stable ready state, not a spinner. `--wait` is extra settle time, not a readiness assertion.
- **`--policy house`** (default) preserves opinionated style gates. **`--policy product`** keeps a closed list of style findings as `advice`, retaining `houseSeverity`. These include the type budget and desktop size preference, copy and decoration, nav wrapping/brand hierarchy and hero composition. They merit review but don't fail even in strict mode. Functional findings, contrast, overflow, mobile legibility, keyboard, animation, layout and stage checks are not waived. Select policy *before* reviewing results. The policy only applies to `audit.mjs`.
- **`--matrix`** adds four independent opening snapshots: `reflow` 320×800, `tablet` 768×1024, `spacing` mobile width with text spacing overrides, `forced` desktop with `forced-colors: active`. Check the captures, not just the counts. These are not a Cartesian product with custom scenarios, dark/light, routes or stress profiles. Add explicit combinations where useful.
- **`--scenarios`** adds one snapshot per plan entry, each with a new context. After steps, the visible state gets shared DOM, contrast, overflow, resilience and layout checks; a reduced scenario also gets the reduced-motion check. `width < 768` or `touch: true` selects mobile checks. These extra snapshots do **not** repeat the initial Tab sweep, scrolled captures or destructive text substitution. Use specific assertions for focus and transitions. To audit intermediate states, supply separate scenarios with their own setup.

## A reviewed JSON plan

Replace the routes and selectors with real, unique targets. No embedded JavaScript. Keep a stable ID for each state so reviewers can compare frames.

```json
[
  {
    "id": "empty-filter", "path": "/orders", "locale": "vi-VN", "ready": "#orders",
    "width": 360, "height": 800, "touch": true,
    "steps": [
      { "action": "fill", "selector": "#query", "value": "INV-NO-MATCH" },
      { "action": "press", "selector": "#query", "value": "Enter" },
      { "action": "contains", "selector": "#result-summary", "value": "Không tìm thấy" },
      { "action": "visible", "selector": "#clear-filter" }
    ]
  },
  {
    "id": "dismiss", "path": "/orders", "scheme": "dark", "reduced": true,
    "steps": [
      { "action": "click", "selector": "#filters" },
      { "action": "visible", "selector": "dialog[open]" },
      { "action": "press", "selector": "#filter-name", "value": "Escape" },
      { "action": "hidden", "selector": "dialog" },
      { "action": "focused", "selector": "#filters" }
    ]
  }
]
```

- Top level: non-empty array. Only `id` is required (unique lowercase slug beginning with a letter, ≤48 characters; reserve matrix names when enabled). `path` resolves relative to the supplied URL, same HTTP(S) origin only. Omit `steps` for a direct route. Optional `mode`, `scheme`, `width`, `height`, `ready` inherit the desktop invocation. `locale` is a browser locale such as `ar-EG`, not a translation or direction switch. `touch` and `reduced` default to false. Viewports and touch are Chromium emulation, not actual user agents, device keyboards or native layouts.
- Each step has `action` and a Playwright `selector`. `fill`, `press` and `contains` require a string `value`. `click`, `visible`, `hidden` and `focused` take none. Use a preceding `visible` check before `hidden` so a selector typo cannot prove dismissal. `focused` verifies the actual focus at that step, not a focus change initiated by the test. Wait for a visible completion cue first for asynchronous operations. `contains` checks a case-insensitive substring of rendered text. Use exact assertions in the app's own tests where it matters.

## Interpret and act

Inspect **this run's** `audit-report.json`, not stale images. `metrics` and `mobileMetrics` show measured sizes and contrast samples; `manualContrastNodes` counts text skipped e.g. over media. `stress` lists the actual substitutions: zero matching slots means that profile was not exercised. In `scenarios`, `completed` means the planned sample ran, *not* that it was clean. Match `findings[].phase` to the scenario ID. Inspect `scenario-<id>.png` or best-effort `-failure.png`. A broken step is `scenario-incomplete`, never a pass; subsequent independent scenarios still run.

Use `--gate` for CI: 1 for failed checks (also warnings with `--strict`), 2 for invalid inputs, startup or failed base capture. Without `--gate` findings are reported without failing the command. Treat any nonzero exit, missing report or missing expected evidence as unverified. Use a fresh output directory per run. Review manual findings, shadow DOM, frames, graphics, translations, keyboard paths, performance and device-specific behavior separately. This is a targeted regression tool, not a conformance scanner.
