# Keyboard Interaction, Data Tables, Pagination, Formatting & Notifications

Production web applications, dashboards, and interactive sites succeed on predictable keyboard behavior, structured tabular data, resilient pagination, consistent international formatting, and timely accessible feedback.

> **Mode Scope:** Mandatory for **Mode B (Workspaces / Dashboards / Apps)** and for **Mode A** pages that include interactive controls, data tables, paginated lists, dynamic metrics/dates, or user notifications. **Exempt inside `.ss-stage` (Mode C)** faux product illustrations so miniature mockups preserve Stageshow restraint.

---

## 1. Keyboard Activation & Visible Focus

### Native Semantics & Key Mapping (WAI-ARIA)
Prefer native interactive HTML elements (`<button>`, `<a href>`, `<input>`, `<select>`, `<textarea>`) over ARIA-emulated `<div>`/`<span>` widgets. Never apply one blanket `Enter`/`Space` handler to every control — follow exact WAI-ARIA activation semantics:

| Control Type | Required Keyboard Behavior | Common Defect to Avoid |
|---|---|---|
| **Buttons (`<button>`, `role="button"`)** | Activates on **both `Enter` and `Space`** (call `e.preventDefault()` on `Space` for custom controls so the viewport does not scroll). | Clickable `<div>` with `onClick` only and `tabIndex` omitted (`clickable-not-keyboard-accessible`). |
| **Links (`<a href>`)** | Activates on **`Enter` only** (`Space` preserves native page scrolling). | Attaching a `Space` click handler to `<a>` or omitting `href`. |
| **Checkboxes, Radios & Switches** | Toggles on **`Space`** (`role="radiogroup"` navigates options via `Arrow` keys). | Forcing `Enter` to toggle checkboxes inside a form. |
| **Interactive Table Rows / Selectable List Items** | Place a native `<button type="button">` or `<a href>` inside the **primary identifier cell** as the keyboard and screen-reader entry point (never add `tabIndex={0}` or `aria-selected` directly on a plain `<table>` `<tr>` outside `role="grid"` — enforced by `table-row-focusable-no-grid` and `clickable-row-no-button`). If adding pointer convenience `onClick` on `<tr>`, ignore active text selections (`window.getSelection()?.toString()`) and clicks originating inside nested interactive controls. | Mouse-only `onClick` on `<tr>`, or focusable `<tr tabIndex={0}>` without `role="grid"`. |
| **Composite Widgets (Tabs, Menus, Grids)** | Use roving `tabindex` (`0` on active item, `-1` on siblings) + `Arrow` keys + `Home`/`End`; `Escape` dismisses open menus/popovers/dialogs and restores focus to the trigger. | Leaving 40 individual tab/menu items in the primary `Tab` stop order. |

### Unmistakable Focus Visibility (WCAG 2.2)
- **Never suppress focus outlines without an equivalent visible replacement.** Removing `outline: none` / `outline: 0` with no high-contrast `box-shadow`, border, or ring fails `focus-indicator-missing`.
- **Use `:focus-visible`** for buttons, links, tabs, interactive rows, and controls (keep `:focus` visible on text inputs/selects) so keyboard users always see a crisp indicator without leaving rings on mouse clicks:
  ```css
  :focus-visible {
    outline: 2px solid var(--uf-focus-ring, var(--uf-accent));
    outline-offset: 2px;
  }

  /* Prevent fixed/sticky headers from obscuring focused targets */
  [id], a, button, input, select, textarea, [tabindex='0'] {
    scroll-margin-top: calc(var(--uf-header-height, 64px) + 16px);
  }
  ```
- **Contrast & clipping safety:** Focus rings must achieve **`>= 3.0:1` non-text contrast** against adjacent surface colors on both Light and Dark themes (`focus-indicator-low-contrast`). Verify `outline-offset` is not clipped off by an ancestor `overflow: hidden` container (use inset `box-shadow` or inner padding when inside clipped strips/tables).

---

## 2. Data Tables & Sorting / Filtering

### Semantic Markup & Readability
- **Always use native `<table>` semantics** for tabular data: `<thead>`, `<tbody>`, `<th scope="col">` for column headers, `<th scope="row">` for row identifier headers, and an accessible table name (`<caption>` or `aria-labelledby`/`aria-label`). Never fake tabular datasets with nested `<div>` grids unless building a virtualized ARIA `role="grid"` with full `role="row"` / `role="columnheader"` / `role="gridcell"` semantics.
- **Scannable structure:**
  - Left-align text/identifiers; right-align numeric, currency, duration, and percentage columns with `font-variant-numeric: tabular-nums`.
  - Use comfortable row padding (`8px–12px` dense, `12px–16px` standard) and crisp `1px` row dividers.
  - Wrap wide tables in a keyboard-scrollable container (`<div role="region" aria-labelledby="..." tabIndex={0}>` with `overflow-x: auto; max-inline-size: 100%`) or provide a clean `@container` mobile reflow.

### Sorting, Filtering & Deterministic Default Sort
- **Threshold for rich table controls:** Compact static summaries (`<= 10` rows) may remain plain semantic tables. Multi-record operational tables (`> 10–15` rows or dynamically growing datasets) should support **sorting**, **filtering/search**, and **pagination**.
- **Deterministic visible default sort:** Always define a default sort column (e.g., updated date, created date, or name) with a stable secondary tie-breaker (e.g., `id`) so record ordering never drifts across pages.
- **Accessible sort headers:** Put an interactive `<button type="button">` **inside** each sortable `<th scope="col">` (never bind `onClick` directly to `<th>` without a focusable control), reflect live state with `aria-sort="ascending" | "descending" | "none"` on the `<th>`, and display an unmistakable directional indicator on the active column:
  ```html
  <th scope="col" aria-sort="descending">
    <button type="button" class="sort-btn">
      <span>Deployed</span>
      <svg aria-hidden="true">...</svg>
    </button>
  </th>
  ```
- **Distinct empty & loading states:** Separate **truly empty data** (zero records exist -> clear onboarding/create action) from **zero filter matches** (filters/search hide all rows -> clear message + one-click `"Clear filters"` button). Keep loading skeletons height-matched to table rows to prevent layout jump.
- **Keyboard navigation by table archetype:**
  - **Standard browse/action table:** Natural `Tab` movement through sortable header buttons, **native `<button>`/`<a href>` triggers inside the primary cell** (never focusable `<tr tabIndex={0}>` on a plain `<table>`), row checkboxes, and action buttons. Keep `<thead>` sticky on tall scrolling tables when context helps, and consider showing per-status counts on status filter pills for rapid triage. Do **not** hijack Arrow keys on standard read tables.
  - **Interactive data grid / spreadsheet:** Apply `role="grid"` with roving `tabindex`, `ArrowUp/Down/Left/Right`, `Home`/`End`, and `Enter`/`Escape` for cell edit mode.

---

## 3. Pagination & State Continuity

### Choose the Right Pagination Model
- **Offset / Numbered Pagination** (admin tables, search results, catalogs where total count is known):
  - **Mandatory deterministic default sort** (with stable tie-breaker) so items never duplicate or disappear between pages.
  - **Range context summary:** Always show live range context (e.g., `"Showing 1–20 of 150 results"`, updating accurately when filtered and showing `"Showing 0 results"` on empty matches).
  - **Complete keyboard-accessible controls inside `<nav aria-label="Pagination">`:**
    - Previous & Next `<button>`/`<a>` controls (`disabled` on first/last page).
    - Clickable page numbers with **`aria-current="page"`** on the active page. Truncate long ranges with non-interactive ellipsis (`…`) — never render dozens of overflowing page buttons; collapse to compact `"Page 2 / 8"` + Prev/Next on `390px` mobile.
    - Page-size selector (`<label>` + `<select>`, e.g., `10 / 25 / 50` per page).
- **Cursor / Load More / Virtualized Streams** (infinite feeds, live telemetry logs, multi-million-row tables where exact totals are expensive or unstable):
  - Display `"Showing N items"` + `"Load more"` button (or Previous/Next cursor buttons) and clear end-of-list indicator instead of fabricating total page numbers.

### Smooth Transitions, Reset Discipline & URL Sync
- **No full-page reloads on page switches:** Update list state seamlessly without flickering away filters or toolbars; preserve previous rows (dimmed slightly) or render a height-matched skeleton during async fetches.
- **URL query synchronization:** Reflect active `page`, `pageSize`, `sort`, and filter criteria in URL search parameters (`?page=2&pageSize=10&sort=deployed:desc`) using `history.replaceState` / router query state so browser Back/Forward, page reloads, and shared links preserve the exact view.
- **Safe page resets & focus continuity:** Automatically reset to **page 1** whenever filter, search, sort, or `pageSize` changes (and clamp to the last valid page if deletions shorten the list). Announce page transitions politely (`aria-live="polite"` visually-hidden status) and never let keyboard focus vanish to `<body>` when a clicked page button unmounts.

---

## 4. International Data Formatting (`Intl`-First)

Never hardcode locale-specific separators, currency symbols, or date orders (`MM/DD/YYYY` vs `DD/MM/YYYY`) by hand. Derive the default locale from **`navigator.languages?.[0] || navigator.language || fallback`** (or the user's explicit workspace preference) and format every number, currency, percentage, and timestamp via standard ECMAScript `Intl` APIs so conventions never clash within the same product (`hardcoded-intl-locale`). Wrap brand names, batch/order IDs, and technical codes in **`translate="no"`** so browser auto-translation never corrupts them (`missing-translate-no`).

| Data Type | Required Pattern (`Intl` API) | Invariants & Guardrails |
|---|---|---|
| **Numbers & Decimals** | `new Intl.NumberFormat(locale, { maximumFractionDigits })` | Always include locale thousand separators; round consistently to the precision the decision needs; apply `font-variant-numeric: tabular-nums` and right-align in tables. |
| **Currency** | `new Intl.NumberFormat(locale, { style: 'currency', currency })` | Follow active locale symbol placement and decimal rules. Never mix two thousand/decimal conventions on the same screen. |
| **Negative Values** | Locale minus sign (`−` / `-`) via `Intl.NumberFormat` (or `currencySign: 'accounting'` `(500)` strictly in accounting ledgers) | Pick **one** negative notation per screen — never mix `-$500` and `(500)` side by side. Never indicate negativity by red color alone without an explicit sign. |
| **Percentages** | `new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 })` | Always display the `%` unit cleanly with `white-space: nowrap` so number and `%` never split across lines. |
| **Dates & Times** | `new Intl.DateTimeFormat(locale, { dateStyle, timeStyle })` | Respect the active locale's date order and clock convention. Surface explicit timezone (`UTC`, `CET`, etc.) whenever cross-region data is compared. |
| **Relative Time** | `new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })` wrapped in `<time dateTime={isoString} title={fullFormattedDate}>` | Always attach machine-readable ISO-8601 `dateTime` and an accessible exact timestamp so users can inspect precise time on hover, focus, or tap. |
| **Compact Large Numbers (`K`, `M`, `B`)** | `new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })` | Use compact notation **only** for overview KPIs, charts, or high-level counters — **never** abbreviate exact financial totals, invoices, prices, tax, or ledger balances. Always expose the exact full value in a **touch- and keyboard-accessible way** (inline secondary caption such as `"Exact $48,214"` or a focusable/tappable disclosure button/popover plus `title`/`aria-label` — never hide primary KPI precision behind hover-only dotted underlines). |
| **Missing / Null Data Cells** | Explicit consistent placeholder (`—` inside `<td>` or `<dd>`, with `aria-label="Not available"` or `"No data"`) | Distinguish null/missing data from numeric `0`. Standalone `—` inside `<td>`/`<dd>` is exempted from prose `copy-em-dash` checks. |

---

## 5. Alerts, Banners & Notifications

### Choose the Right Feedback Surface (4-Tier Taxonomy)
Never dump every system message into floating corner toasts. Match interruption weight to severity and context:

1. **Inline Field Message:** Validation errors and hints directly beneath the affected input, linked via `aria-describedby` + `aria-invalid="true"`.
2. **Inline Banner / Callout:** Persistent page- or section-level warnings, degraded service notices, or policy alerts rendered inline within the layout flow so users can read and act without obstruction.
3. **Toast / Snackbar:** Transient confirmation or status updates triggered by a direct user action (`"Canary release queued"`, `"Link copied"`).
4. **Modal `<dialog>`:** Reserved strictly for blocking confirmations of destructive/irreversible actions or critical session-halting errors.

### Accessibility, Visual Classification & Timing Rules
- **Mandatory ARIA Live Regions:**
  - **Errors & urgent warnings:** `role="alert"` (implicit `aria-live="assertive"`).
  - **Success & informational status:** `role="status"` (implicit `aria-live="polite"`).
  - Mount the live region container **before** injecting message text so screen readers reliably announce updates.
- **Color + Icon + Clear Label (WCAG 1.4.1):** Never distinguish `success`, `warning`, `error`, and `info` by color alone. Pair semantic tokens with a matching icon from the project's single icon pack and explicit message copy. Ensure foreground text over tinted alert backgrounds meets **`>= 4.5:1` WCAG AA contrast** in both Light and Dark modes.
- **Dismissible by Keyboard & Pointer:** Provide an explicit `<button type="button">` close control with an accessible name (`aria-label="Dismiss notification"` — never an unlabeled `×` or bare SVG icon, checked by `alert-dismiss-unlabeled`).
- **Mutation & destructive recovery (`mutation-without-recovery`):** Never make state-mutating or destructive actions (`Delete`, `Archive`, `Rollback`, `Retry`, `Schedule`) silently irreversible. Pair immediate low-risk mutations with a toast containing an actionable **`Undo`** button (keeping the toast alive without premature auto-dismiss while Undo is active), and gate high-risk destructive actions behind an explicit confirmation `<dialog>` (`role="alertdialog"`).
- **Auto-Dismiss Guardrails (WCAG 2.2.1):**
  - **Never auto-dismiss errors** (`error` / critical `warning`) or any notification containing an interactive action (`Undo`, `Retry`, `Inspect`). They stay visible until resolved or explicitly dismissed.
  - Non-critical `success` and `info` toasts may auto-dismiss after `4s–6s`, **provided the timer pauses on pointer hover and keyboard focus** (`onMouseEnter`/`onFocus` pause, `onMouseLeave`/`onBlur` resume).
- **Anti-Obstruction & Stacking:** Cap visible floating toasts to **at most 3** stacked cleanly (deduplicating rapid identical messages), animate entrance/exit using UIFusion Tier 1 motion (`140ms–240ms`, ease-out, `transform`/`opacity` only, instant under `prefers-reduced-motion: reduce`), and position them so they never cover primary CTAs, nav bars, or mobile bottom controls on `390px` viewports.

