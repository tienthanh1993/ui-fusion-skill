# Buttons, Forms, Modals, Interactive Cards & Select Menus

Interactive controls are where users actually complete work. Every button, form field, dialog, clickable card, and selection menu must combine visual clarity, full state coverage, resilient sizing, and rock-solid native HTML / WAI-ARIA accessibility.

> **Mode Scope:** Mandatory for **Mode B (Workspaces / Dashboards / Apps)** and **Mode A** pages containing forms, modals, interactive cards, or dropdown/select controls. **Exempt inside `.ss-stage` (Mode C)** faux product illustrations so miniature mockups preserve Stageshow restraint.

---

## 1. Buttons & Action Hierarchy

### Action-Specific Labels & 4-Tier Visual Hierarchy
- **Name the exact action:** Write concrete verb+noun labels (`"Save changes"`, `"Deploy canary"`, `"Rollback release"`, `"Cancel"`) rather than ambiguous `"OK"`, `"Yes"`, `"Submit"`, or `"Click here"`.
- **Clear visual hierarchy (consistent height, radius, and padding across the app):**
  1. **Primary:** One unmistakable focal action per section or dialog (`--uf-accent` fill with `>= 4.5:1` text contrast).
  2. **Secondary:** Quiet surface fill + `1px` border (`--uf-line-strong`) for supporting actions (`"Cancel"`, `"Export CSV"`).
  3. **Ghost / Tertiary:** Borderless text/icon action for low-emphasis toolbars.
  4. **Destructive:** Semantic error tone (`--uf-status-error`) reserved for irreversible actions (`"Delete workspace"`, `"Rollback release"`) — never styled in the primary brand accent.

### Complete 6-State Coverage & Touch Targets
Every real button must define clear, consistent visual and behavioral states:
1. **Default:** Crisp rest state with consistent height and horizontal padding (`>= 12px–16px`).
2. **Hover:** Immediate tonal shift (`140ms–200ms`, explicit properties only — never `transition: all`).
3. **Focus-visible:** High-contrast outline/ring (`>= 3.0:1`, `outline-offset: 2px`) on keyboard navigation.
4. **Active:** Subtle tactile press (`transform: translateY(1px)` or deeper fill).
5. **Disabled:** Clearly inactive (`opacity: 0.45`, `cursor: not-allowed`, hover suppressed). When users need to understand *why* an action is blocked, prefer `aria-disabled="true"` with a keyboard-focusable explanation instead of silently unfocusable `disabled`.
6. **Loading / Busy:** Set `aria-busy="true"`, disable repeat submits to prevent double-mutations, and keep button width stable (mutate icon/label in place without shoving sibling controls).

- **Mobile & Pointer Target Size (WCAG 2.2 SC 2.5.8):** Prefer at least **`24×24 CSS px`**. `small-touch-target` prompts review of spacing, inline, equivalent, UA-control and essential exceptions; aim for **`>= 40–44px`** comfortable touch targets on mobile with `>= 8px` spacing between adjacent targets. Set `touch-action: manipulation` and an intentional `-webkit-tap-highlight-color` on buttons and links so mobile taps respond immediately without raw highlight flashes.
- **Native `<button type="button|submit">`:** Always specify explicit `type` (preventing accidental form submission), supporting both `Enter` and `Space` natively.

---

## 2. Forms & Validation

### Labels, Deterministic Order & Grouping
- **Every field has a visible, programmatically associated label:** Bind `<label htmlFor="field-id">` directly to `<input id="field-id">`, `<select>`, or `<textarea>` (or wrap the control inside `<label>`), placed immediately above or beside the field (`form-input-unlabeled`, `form-label-orphan`).
- **Never use `placeholder` as a label replacement (`form-placeholder-only`):** Placeholders disappear the moment a user types, wrecking memory and validation review. Reserve placeholder-only chrome strictly for compact search bars that carry an explicit `aria-label` and visible search affordance.
- **Deterministic field order:** Render form fields in one fixed, predictable logical order on every run — never derive field ordering from unstable map/object iteration or shuffled keys so `Tab` and `Shift+Tab` always follow visual reading flow cleanly.
- **Semantic grouping, autofill & technical inputs:** Group related inputs (radio sets, checkbox lists, shipping/billing blocks) inside `<fieldset>` with a descriptive `<legend>` (`fieldset-missing-legend`). Mark required vs. optional fields consistently (`required` / `aria-required="true"`), declare exact `type` (`email`, `tel`, `url`, `number`, `search`), `name`, `inputMode`, and `autoComplete` tokens (`autoComplete="off"` on non-auth inputs to prevent spurious password manager prompts), and add **`spellCheck={false}`** on codes, batch IDs, references, emails, URLs, and search inputs (`missing-spellcheck-false`). **Never block paste** (`onPaste` + `preventDefault` is a hard `paste-blocked` failure).
- **Field ergonomics & compact modal pairing:** Display currency/unit prefixes visually (`$` / locale symbol) inside amount input wrappers rather than leaving bare numeric boxes; keep placeholder styling unmistakably muted relative to entered text (using typographic ellipsis `…` where open-ended, never ASCII `...`) so placeholders never masquerade as pre-filled values; and pair short related fields (e.g., Corridor + Amount) in compact 2-column rows on desktop so modal forms remain scannable without excessive vertical scrolling.

### Validation Timing ("Reward Early, Punish Late") & Error Guidance
- **Do not punish mid-keystroke:** Validate a field on **`blur`** (once the user finishes typing) and validate all fields on **`submit`**. Once a field has an error, clear or update it **immediately on `change`/`input`** the instant it becomes valid.
- **Actionable error messages linked via ARIA:** State *what* failed and *how to fix it* (`"Enter a commit SHA with at least 7 hexadecimal characters (e.g. 8f3c91a)"`, never `"Invalid input"`). Always set **`aria-invalid="true"`** on the failing control and connect the inline error element via **`aria-describedby="<error-id>"`** (`form-invalid-no-describedby`). On failed submit, move keyboard focus to the first invalid field (or top error summary) so keyboard users never hunt for what broke.
- **Form actions & multi-step progress:** Make the primary submit button unmistakable at the natural reading end of the form. For multi-step forms, render a numbered progress stepper (`<ol>` with `aria-current="step"` on the active step), allow moving backward without losing entered values, and preserve input state across steps.

---

For multiple errors, focus a summary with links to each invalid field. Match each message to the inline explanation, retain valid inputs and clear resolved errors. For sign-in support password managers, paste and an accessible alternative where a cognitive test would otherwise be required.

## 3. Modals & Dialogs

### Restraint & Native `<dialog>` First
- **Use modals sparingly:** Reserve modal dialogs for blocking destructive confirmations, focused short forms, or critical details that truly require suspending the background context. Never stack a modal on top of another modal.
- **Prefer native HTML `<dialog>` + `.showModal()`:** Native modal dialogs provide browser-enforced **focus trapping**, **`Escape` dismissal**, dimmed **`::backdrop`**, top-layer stacking without `z-index` wars, and **automatic focus restoration** to the triggering button when closed:
  ```css
  dialog.modal:modal {
    overscroll-behavior: contain;
  }
  dialog.modal::backdrop {
    background: rgba(4, 7, 6, 0.65);
    overscroll-behavior: contain;
  }
  ```
- **Custom dialog fallback (only when `<dialog>` cannot be used):** Must apply `role="dialog"` (or `role="alertdialog"` for urgent/destructive confirmations), `aria-modal="true"`, `inert` on background siblings, a verified `Tab`/`Shift+Tab` focus trap, `Escape` handler, and explicit focus restoration on close.

### Accessible Naming, Safe Focus & Exit Discipline
- **Mandatory accessible name & close control:** Every open `<dialog>` or `[role="dialog"]` MUST carry `aria-labelledby` (pointing to its visible `<h2>`) or `aria-label` (`dialog-missing-accessible-name`), AND provide a clear keyboard-focusable exit control (`"Close"` / `"Cancel"` button or icon button with `aria-label="Close dialog"` — checked by `dialog-missing-close` and `dialog-close-unlabeled`).
- **Safe initial focus:** Move focus into the dialog on open (first safe input, dialog header `tabIndex={-1}`, or safe `"Cancel"` button). **Never auto-focus a destructive `"Delete"` or `"Rollback"` button** so an accidental `Enter` press cannot destroy data.
- **Dirty-form navigation & backdrop guards:** Prefer recoverable drafts when appropriate. Use a `beforeunload` guard only while unsaved edits could be lost, remove it on save, and handle in-app navigation explicitly. Do not rely on this event alone on mobile (`missing-beforeunload-guard` is a review prompt). Clicking `::backdrop` may dismiss read-only/informational drawers and clean modals, but should not silently discard unsaved user input without confirmation. Apply `overscroll-behavior: contain` and `env(safe-area-inset-*)` padding on modal/drawer scroll containers so background scroll never chains and mobile edges never clip footer actions.

---

## 4. Interactive Cards

- **Independent, restrained containment:** Use cards only for discrete comparable entities (catalog items, workspace summaries, Bento tiles). Keep card anatomy tight (media if earned, title, concise summary, optional action), maintain consistent grid tracks and padding across sibling cards, never collapse whole marketing pages into generic 3-column icon-card walls, and never nest bordered cards inside bordered cards (`nested-card-cage`).
- **Whole-card clickability without A11y traps (CSS Stretched Link):**
  - **Never** wrap an entire card's image, heading, paragraph, metadata, and buttons inside one giant `<a href="...">` — that dumps the entire card body into one unreadable screen-reader link name and creates invalid HTML if secondary controls sit inside (`nested-interactive`).
  - Instead, anchor the real `<a href="...">` cleanly on the **card title**, stretch its hit area across the `position: relative` card via `::after`, lift secondary controls above it with `z-index: 1`, and highlight the entire card on hover and `:focus-within`:
  ```css
  .card {
    position: relative;
    transition: border-color 160ms cubic-bezier(0.22, 1, 0.36, 1),
      background-color 160ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .card__title a::after {
    content: '';
    position: absolute;
    inset: 0;
  }
  .card__secondary-action {
    position: relative;
    z-index: 1;
  }
  .card:has(.card__title a:focus-visible) {
    outline: 2px solid var(--uf-focus-ring, var(--uf-accent));
    outline-offset: 2px;
  }
  ```
- **Interactive card states:** Every clickable or selectable card must show a clear hover response and keyboard focus indicator, and avoid nesting `<button>` inside `<a>` or `<a>` inside `<button>` (`nested-interactive`).

---

## 5. Dropdowns, Select Menus & Comboboxes

Never lump every popup menu into one generic "dropdown" div. Pick the exact semantic pattern for the job:

| Pattern | When to Use | Required Markup & Keyboard Behavior |
|---|---|---|
| **Native `<select>`** | Single-value form choices (`<= 15` options), filters, rows-per-page, environments | Native `<label for>` + `<select>` + `<optgroup label="...">` for grouped options. Free native mobile pickers, `Arrow` navigation, typeahead, and visible selected value. |
| **Searchable Combobox** | Long lists (`> 12–15` options), multi-select, rich option previews, or async search | Trigger/input with `role="combobox"`, **`aria-expanded`**, `aria-controls`, `aria-autocomplete="list"`, `aria-activedescendant` + popup `role="listbox"` / `role="option"` with `aria-selected="true"` + visible checkmark on current selection + empty-match message (`"No matching options"`). Supports `ArrowDown`/`ArrowUp`, `Home`/`End`, `Enter` to select, `Esc` to close and restore focus. |
| **Action Menu** | Command lists (`Edit`, `Duplicate`, `Archive`, `Delete`) — **not** form value selection | `<button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId}>` + `role="menu"` / `role="menuitem"`. Supports `ArrowDown`/`ArrowUp`, `Home`/`End`, `Enter`/`Space` to run command, `Esc` to close and return focus to trigger. |

### Native selects in light and dark themes

The browser can paint the open menu on a separate surface. Light text inherited from a dark toolbar can disappear against a white picker. Set the scheme on the actual theme container, then pair **both** text and opaque background on the field, options and group labels. Keep the native arrow, focus indicator and selection highlight.

```css
:root { color-scheme: light dark; }
[data-theme="light"] { color-scheme: light; }
[data-theme="dark"] { color-scheme: dark; }

select, select optgroup, select option {
  color: FieldText;
  background-color: Field;
}

select:disabled, select :disabled, select optgroup:disabled option {
  color: GrayText;
}
```

Adapt the selectors to the app's existing theme switch. A fixed-theme app declares only its own scheme. `FieldText` and `Field` follow the active scheme. If the project uses semantic tokens, replace them together with a tested pair such as `var(--uf-ink)` and `var(--uf-surface)` in both themes. Don't rely on a transparent menu background, a text-only override or `prefers-color-scheme` alone when the app has its own toggle. Let forced colors override author colors.

Switch themes while a value is selected and reopen the menu. Check the current value, arrow, group labels, disabled and highlighted choices, focus and keyboard selection. Try an app theme opposite to the OS. A platform picker can ignore option CSS; verify the open picker on target devices. Use native selection semantics, not custom ARIA on native options.

### Dropdown Guardrails
- **Always show the active selection clearly:** For custom listboxes, show the current label/count on the closed trigger and mark the selected option with a checkmark, tonal highlight and `aria-selected="true"`.
- **No clipped popups:** Never trap dropdown popups inside an ancestor with `overflow: hidden` — render popups on the top layer (Popover API / portal) and flip upward/leftward when approaching viewport edges.
- **Active trigger ARIA (`dropdown-trigger-missing-aria`):** Every custom `[role="combobox"]` or `[aria-haspopup="listbox"|"menu"]` trigger MUST maintain accurate `aria-expanded="true|false"` and visible active styling while open.
