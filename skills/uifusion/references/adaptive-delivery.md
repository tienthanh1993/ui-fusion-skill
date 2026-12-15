# Adaptive delivery: change the layout, keep the task

Pick the constraints the target actually supports. Test them **independently** first so a regression can be attributed, then combine likely extremes (e.g. a wide currency, RTL and a narrow pane). An emulated viewport is evidence about that browser, not a physical device.

## Platform and input contract

| Surface | Adapt | Verify with |
|---|---|---|
| Web / PWA | Size from available container, not a device name. Reflow at content breakpoints. Keep DOM and keyboard order consistent. Let wrapping increase height. Use a local scroll region only where two dimensions matter, e.g. a data grid. | Project build and interaction tests, browser keyboard and pointer, narrow and intermediate widths, magnification, real devices for touch, browser chrome and virtual keyboard. |
| Native iOS / iPadOS | Use the host navigation and semantic type styles. Respect Dynamic Type, safe areas, sheets, split view and familiar back gestures. Provide descriptive accessibility labels and values. Prefer generous hit areas, typically 44pt. | Xcode / project tools, simulator and device; VoiceOver, larger accessibility sizes, Reduce Motion, landscape and split view. |
| Native Android | Use available window space, scalable text and insets. Preserve selection across list-detail changes, multi-window and configuration changes. Prefer 48dp touch areas. Support system Back, not only a top-left button. | Platform build and UI tests, emulator/device, TalkBack, font/display scaling, IME, gesture navigation and rotation. |
| Flutter / React Native | Reuse host theme, semantics and route state. Adapt layouts at constraints. Respect platform text scaling and accessibility settings. Avoid conditional forks of business logic. | Widget/component tests plus native integration runs on each supported OS. Do not use Chromium to validate a native semantics tree. |
| Desktop / tablet / foldable | Separate resizable primary and supporting panes; collapse into navigation when the actual content no longer fits. Persist selection, scroll and edits. Provide shortcuts, visible focus, alternatives to hover and drag. | Resize while editing, move between pointer and keyboard, use system zoom, check window minimum and Back from detail. |
| Constrained embed, email, print | Design to the host container. Email: critical text and useful links survive blocked images and no JS. Print: remove interactive chrome, repeat headings, avoid cutting rows. | Host integration, actual email clients, print preview/PDF. A web audit alone cannot cover client-specific rendering. |

Keep existing framework conventions: e.g. server-render the initial public content where the app does so; isolate client interactions. In a component library, test in a tight card, a dialog and a wide page, not just a story at full viewport. Native sizes above are platform design targets, not CSS pixels or WCAG thresholds.

## Responsive and inclusive checks

- **Reflow:** start at 320 CSS px for vertically scrolling web layouts and test the breakpoints where actions wrap. For horizontally scrolling content investigate the 256 CSS px height condition. WCAG 1.4.10 has exceptions for content needing two dimensions for use or meaning. A 320px screenshot alone isn't a 400% zoom test. Check real browser zoom and text resizing to 200% separately. Preserve zoom; do not crop a long label to silence an audit.
- **Spacing:** at user overrides of line height 1.5, paragraph spacing 2× font size, letter spacing .12em and word spacing .16em, no meaningful text or controls may be lost. Respect script-specific applicability. `--matrix` approximates this in one state; check composed components, rich text and shadow roots separately.
- **Keyboard and pointer:** Tab and Shift+Tab through menus, errors, drawers and restored focus. Ensure sticky footers, consent banners and headers don't hide it. Aim for full visibility. Prefer larger targets than the web minimum; WCAG 2.5.8 includes spacing, equivalent, inline, UA control and essential exceptions. Provide a single-pointer alternative to dragging where required. Check hover/focus popovers with Escape and touch.
- **Contrast and motion:** verify required boundaries and selected states on both schemes. In forced colors use semantic structure, borders, system colors and `currentColor` instead of relying on box shadows or background fills. Media, gradients, alpha stacks, animations and canvas need actual frame inspection. Reduced motion should skip travel without hiding results.

## Languages, text and amounts

- Resolve locale from the product/account first, then supported device preferences, then a declared fallback. Share locale, timezone and initial timestamps across SSR and hydration. Use locale formatters for dates, currency, lists, plural messages and units. Currency comes from records, not language. Test zero, negative, unknown, unusually large and fractional values. Do not abbreviate exact transactions.
- Set the document `lang` and base `dir` for the actual translation. Use logical CSS (`padding-inline`, `inset-inline-end`, `text-align: start`), `dir="auto"` for mixed user input and `<bdi>` for unknown inline strings. Mirror directional navigation, not logos, numbers or every chart. Browser locale alone does not translate or set `dir`.
- Test `Nguyễn Thị Thuỷ`, `Đã xác nhận`, `Überweisungsbestätigung`, `請求書の明細`, `الفاتورة INV-42` and long unbroken IDs in the real font stack. Check diacritics and joining, bidirectional punctuation and glyph fallback. Allow labels and errors to grow. Avoid forced Latin tracking, uppercase and split graphemes. Prefer complete localized sentences over concatenating fragments.

## Delivery budget

Record route, device/network, cache state and measurement method. Compare against the product budget, not another app. Reserve media dimensions and stable skeletons. Prioritize the actual LCP candidate, defer nonessential scripts, fonts and below-fold media, and stop offscreen work. Split large tasks instead of hiding delays with animation. Compare a representative interaction trace and loaded resources before/after.

Use field data when available. Good Core Web Vitals targets are p75 LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1, segmented by mobile/desktop. A local navigation, screenshot, Lighthouse result or one click is not field p75. Report missing data. For native apps use platform frame, startup, memory and energy tools instead.
