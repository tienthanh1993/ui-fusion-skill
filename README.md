# UIFusion

UIFusion is an agent skill for designing, building and reviewing interfaces. Tell your coding agent what someone needs to do, such as rescheduling an appointment without losing the original booking. UIFusion guides the agent through the layout, interactions and recovery when something goes wrong.

Use the design guidance on its own, or run the optional web checks to get screenshots and reports. A separate React kit lets you build animated product demos.

[Install](#quick-start) · [Example prompts](#usage-examples) · [Related apps](#consistency-across-apps) · [UI motion](#ui-motion) · [For agents](#for-agents) · [Web checks](#web-checks) · [Try a demo](#try-a-demo) · [Tiếng Việt](#dùng-nhanh)

<a name="quick-start--installing-the-skill"></a>

## Quick start

Run this in the project where you want to use UIFusion:

```sh
npx skills add tienthanh1993/ui-fusion-skill --skill uifusion
```

For a user-wide installation instead, add `-g` to that command. Start a new agent session in your project and try:

> Use uifusion to review the mobile booking screen. Keep our copy and brand colors. Check what happens if someone else takes the selected slot, then try picking another time. Give me steps to reproduce each issue. Don't edit files yet.

To verify the install, ask the agent which `SKILL.md` it read and what version it found. For this release, the project copy should be `.agents/skills/uifusion/SKILL.md` with `version: "1.3.0"`.

### Install or update from local files

Use this route for a local ZIP or changes you haven't pushed to GitHub.

1. Open your checkout or extract the ZIP into an empty folder. Back up any existing installation and customizations outside the skill directory.
2. Copy the entire [`skills/uifusion/`](skills/uifusion/) folder into the target project's `.agents/skills/` directory. For a user-wide copy, use `~/.agents/skills/` instead. Keep the bundled licenses and the root [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md) with the copy.
3. Check that `SKILL.md` sits directly inside `uifusion/`, alongside `references/`, `scripts/` and `kit/`. Restart the agent session. A manual copy won't sync when you edit the checkout.

## Usage examples

Name the screen, the action and what must stay the same. You don't need to know the mode names.

**Build a page**

> Use uifusion to build a launch page for our deployment tool. Show one failed release and its fix before the pricing section. Reuse our type and colors. Make the install command easy to copy on a phone.

**Fix a live app**

> Use uifusion to fix the orders table at 320px. Keep the order ID and refund action reachable with long customer names. Preserve sorting and keyboard focus. Show me the same order before and after the fix.

**Explore layouts without writing code**

> Use uifusion to sketch two ways to reschedule an appointment with the same content. Compare how easily someone can see the old and new times on a narrow screen. Recommend one and explain the tradeoff.

## Consistency across apps

UIFusion checks how a screen fits into the rest of the product before adding UI. Give the agent the related routes or apps it can inspect, the roles involved and one example record.

> Use uifusion to review booking B42 in the patient app and scheduler console. Follow a reschedule request from submission to approval and back. Flag duplicate actions, conflicting times and panels that don't belong to the current role. Keep the original time visible until approval. Report anything you couldn't check.

Two buttons called **Change time** and **Reschedule** that open the same editor side by side compete for attention. Showing both the old and proposed times at confirmation helps prevent mistakes. The [design review](skills/uifusion/references/design-decisions.md#consistency-across-screens-and-apps) distinguishes those cases and checks that related apps use familiar terms, controls and feedback without giving every role the same screen.

For web tests, [scenario checks](skills/uifusion/references/scenario-audits.md#check-a-shared-contract) can require one visible action, exclude a known panel or compare a status across routes. For apps on separate origins, run each audit against the same expected test data. The browser checks only what you specify; the agent still reviews whether each element belongs.

## UI motion

Ask for motion explicitly. UIFusion doesn't add animation by default.

### Live controls

> Use uifusion to animate the filter drawer. Keep the selected filters when the drawer closes. Let Escape close it and return focus to the trigger. Test reopening it mid-transition and with reduced motion enabled.

For presses, tabs and drawers, the [motion guide](skills/uifusion/references/motion-and-stage.md) suggests 140 to 240 ms, with 180 ms as a starting point. Animate specific properties such as `transform` and `opacity`. With `prefers-reduced-motion: reduce`, show the final state immediately. Test the actual controls with the keyboard and pointer.

### Animated product demos

> Use uifusion to make a React walkthrough of a failed deployment. Move the cursor to the failed step, apply a fix and hold the successful result. Show that result as a still frame for reduced motion. Check the wide and compact versions.

The [React kit](skills/uifusion/kit/index.ts) includes `Stage`, a scripted cursor and [motion components](skills/uifusion/kit/motion/) such as `Collapse`, `Roll` and `Count`. Its simulated controls are for illustrations. Keep real controls outside `.ss-stage`.

To embed a demo, copy `kit/` with its licenses into a project using `react`, `react-dom` and `lucide-react`. Import `kit/uifusion-bridge.css` after the kit and wrap `<Stage>` in `<div className="uf-bridge">` to inherit the host's `--uf-*` tokens. See [Kestrel's script, compact layout and reduced-motion poster](live-tests/01-kinetic-saas/src/KestrelStage.tsx).

## For agents

Read [SKILL.md](skills/uifusion/SKILL.md) in the active installation first. Its paths are relative to the skill directory. Load only the references that apply to the task.

1. Identify the user's task, what success looks like and what must stay unchanged. For an audit or spec, report findings or designs without editing the app. For a repair, reproduce the problem first.
2. Trace the [shared task](#consistency-across-apps) across related views. Reuse the existing action and source of truth. Choose a mode per screen. On a launch page with an embedded demo, audit the page as `hero` and check the demo separately.
3. Follow project conventions and ask before adding packages. Test the main action, a failure and recovery at the affected size and a neighboring size. Use platform and device tools for native apps.
4. Report what changed, which routes and states you exercised, viewport sizes, results and evidence paths. Say what you couldn't verify. A screenshot alone can't establish that a control works.

| Screen | Audit mode | Start here |
| --- | --- | --- |
| A. Launch page, campaign or editorial storefront | `--mode hero` (default) | [Opening and layout](skills/uifusion/references/opening-and-layout.md) |
| B. Working app, dashboard, checkout or docs | `--mode workspace` | [Task layouts](skills/uifusion/references/surface-recipes.md), [forms](skills/uifusion/references/forms-modals-controls.md), [keyboard and feedback](skills/uifusion/references/interaction-data-feedback.md) |
| C. Standalone product illustration or walkthrough | `--mode stage` | [Framing](skills/uifusion/references/framing-and-bento.md), [motion](skills/uifusion/references/motion-and-stage.md) |

For open briefs, [compare two layouts](skills/uifusion/references/design-decisions.md) with the same content. For a targeted fix, preserve the surrounding design. Check [platform constraints](skills/uifusion/references/adaptive-delivery.md) and [long or translated text](skills/uifusion/references/content-resilience.md) where relevant.

## Web checks

Run these commands from the **target project**. They use the project-local installation. For a user-wide install, substitute the actual skill path. In a repository clone, use `skills/uifusion/` instead of `.agents/skills/uifusion/`.

| Task | Requirements |
| --- | --- |
| Read the skill or plan a design | An agent that can read `SKILL.md` |
| Scan source or compare saved audits | Node.js 20.19+ |
| Audit a running web app or capture demo frames | Node.js 20.19+, `playwright-core` and Chrome, Edge or Chromium. Set `CHROME_PATH` for a custom executable. |

The browser scripts look for `playwright-core` beside the skill, then in the trusted working project. If it's missing, install it in the project with `npm install -D playwright-core` after getting approval. Only the demo kit requires React.

### Audit a running app

Start your local app with disposable test data. Replace `./src` and the URL below with your source directory and running route. Review scenario files first: steps can submit forms. Keep private data out of screenshots and reports.

```sh
node .agents/skills/uifusion/scripts/source-lint.mjs ./src --gate
node .agents/skills/uifusion/scripts/audit.mjs http://127.0.0.1:5173/ --mode workspace --policy product --matrix --out shots/before --gate
```

The source scan reports likely issues by file and line. The browser audit saves `shots/before/audit-report.json` and PNGs. Inspect the desktop and mobile views, keyboard focus, reduced-motion capture and text stress cases. Automated checks alone can't establish WCAG conformance.

- `--policy product` treats selected style preferences as advice while keeping contrast, layout and keyboard checks. The default `--policy house` enforces UIFusion's own style rules.
- `--matrix` adds 320px reflow, tablet, text spacing and forced colors. Use `--dark` for a separate dark-mode run.
- `--scenarios plan.json` adds routes, actions and assertions. See the [plan format](skills/uifusion/references/scenario-audits.md) and [Meridian example](live-tests/02-live-workspace/scenarios.json).
- `--no-stress` skips active text substitutions for a quick check. See [all checks and stress profiles](skills/uifusion/references/verify-and-review.md).

### Compare before and after

After the fix, restore the same route, data, fonts, browser and capture settings. Use a new output directory for the comparison, separate from both audit directories.

```sh
node .agents/skills/uifusion/scripts/audit.mjs http://127.0.0.1:5173/ --mode workspace --policy product --matrix --out shots/after --gate
node .agents/skills/uifusion/scripts/compare.mjs shots/before shots/after --out shots/diff --gate
```

Open `shots/diff/comparison-report.json` and inspect the highlighted PNGs. A pixel change can be the intended fix. Review both audit reports and repeat the task. `--tolerance` ignores per-channel differences up to an integer from 0 to 255. `--threshold` sets the allowed fraction of changed pixels per image from 0 to 1. Both default to 0.

### Check an animated stage

Use `film.mjs` only on pages containing `.ss-stage`. Run one capture at a time. Adjust the duration to cover the whole loop, then inspect the contact sheets and JSON reports.

```sh
node .agents/skills/uifusion/scripts/film.mjs http://127.0.0.1:5173/ --every 800 --count 14 --out shots/wide.png --report shots/wide.json --gate
node .agents/skills/uifusion/scripts/film.mjs http://127.0.0.1:5173/ --width 390 --every 1000 --count 10 --out shots/mobile.png --report shots/mobile.json --gate
node .agents/skills/uifusion/scripts/film.mjs http://127.0.0.1:5173/ --states --states-for 10000 --out shots/states.png --report shots/states.json --gate
```

### Read the exit code

| With `--gate` | Next step |
| --- | --- |
| `0` | The requested checks passed. Review warnings and screenshots. |
| `1` | Inspect the failing checks or, for `compare`, images over the threshold. |
| `2` | Check setup, inputs or incomplete evidence. Don't report a pass. |

For source lint and audit, `--gate --strict` also fails on warnings. Without `--gate`, `compare` can report `changed` and exit `0`. If a film misses samples, follow the [timing diagnostics](skills/uifusion/references/motion-and-stage.md). `--timing-probe` measures timing only and always exits `2`.

## Try a demo

These commands run from a **UIFusion repository clone**, not a project that only installed the skill. With Node.js 20.19+ and a browser installed, run this in Bash or Git Bash:

```sh
git clone https://github.com/tienthanh1993/ui-fusion-skill.git
cd ui-fusion-skill
npm ci
export UIFUSION_REPORT_DIR=.audit-tmp/readme-demo
node live-tests/run-one.mjs live-tests/02-live-workspace meridian --mode workspace --dark --scenarios
```

The runner starts [Meridian](live-tests/02-live-workspace/), checks two scenarios, then stops the server. In `.audit-tmp/readme-demo/meridian/`, open `audit-report.json` for the results and `scenario-invalid-release.png` to see the validation error on mobile. The second scenario checks that Escape closes the dialog and returns focus to the trigger. Both check for one visible release button and the same active navigation label across mobile and desktop.

Other examples: [Kestrel, a launch page with an animated walkthrough](live-tests/01-kinetic-saas/) and [Fjordline, an editorial storefront](live-tests/03-chromatic-editorial/).

### Test and package the skill

From the clone, `npm run test:skill` runs `test:adaptive`, `test:motion` and `test:calibration` in sequence. `npm run test:compare` runs just the offline PNG comparisons. `npm run test:live` and `npm run test:interactions` exercise the example apps separately. Testing the tools doesn't verify your own app's motion.

With Python 3.8+, run the [packager](tools/pack-skill.py) from the repository root. Move an existing ZIP aside before rebuilding, or run only the second command to verify it.

```sh
python tools/pack-skill.py
python tools/pack-skill.py --check
```

The first command creates `dist/uifusion-1.3.0.zip` and prints its SHA-256. The second compares it byte for byte with a fresh build. Packaging doesn't run tests. The ZIP includes the portable skill and license notices, without dependencies, a browser or test suites.

## Dùng nhanh

Chạy lệnh ở phần [cài đặt](#quick-start) trong thư mục dự án rồi mở phiên agent mới. Nếu máy có nhiều bản UIFusion, hãy hỏi agent đang đọc tệp `SKILL.md` nào. Bản trong dự án nằm ở `.agents/skills/uifusion/SKILL.md`.

> Dùng UIFusion rà soát màn hình đặt lịch trên điện thoại. Giữ màu thương hiệu và nội dung hiện có. Thử chọn giờ, xử lý trường hợp khung giờ vừa hết chỗ rồi chọn giờ khác. Ghi rõ cách tái hiện từng lỗi, chưa sửa mã.

Nếu muốn thêm chuyển động, hãy nói rõ thao tác nào cần phản hồi. Ví dụ: “Cho bảng bộ lọc trượt vào khi mở. Nếu người dùng bật chế độ giảm chuyển động, hiện ngay bảng bộ lọc.” Xem [cách so ảnh trước và sau khi sửa](#compare-before-and-after) hoặc [chạy thử với Meridian](#try-a-demo).

## LedgerPulse screenshot comparison

The [LedgerPulse benchmark](benchmarks/REPORT.md) compares five builds from [one brief](benchmarks/PROMPT.md). It covers UIFusion v1.0 and v1.1, **not v1.3**. The runtime checks used UIFusion's own tools, and one reviewer scored the screenshots. For a new comparison, use the [design lab](docs/design-lab.md) to record task failures and recovery.

<details>
<summary>Compare desktop and mobile screenshots from all five builds</summary>

Select a preview to open the original PNG, or [browse modal and stress captures](benchmarks/screenshots/).

| Build | Desktop opening · 1440 × 900 | Mobile opening · 390 × 844 |
| :-- | :--: | :--: |
| [Anthropic `frontend-design`](benchmarks/01-anthropic-frontend-design/) | [<img src="benchmarks/screenshots/01-anthropic-desktop-opening.png" width="480" alt="Anthropic desktop: a large serif settlement total on a navy panel">](benchmarks/screenshots/01-anthropic-desktop-opening.png) | [<img src="benchmarks/screenshots/01-anthropic-mobile-opening.png" width="139" alt="Anthropic mobile: the navigation and corridor alert above the navy settlement panel">](benchmarks/screenshots/01-anthropic-mobile-opening.png) |
| [`ui-ux-pro-max`](benchmarks/02-ui-ux-pro-max/) | [<img src="benchmarks/screenshots/02-ui-ux-pro-max-desktop-opening.png" width="480" alt="ui-ux-pro-max desktop: green-accented metric cards and a dual-series chart on a dark background">](benchmarks/screenshots/02-ui-ux-pro-max-desktop-opening.png) | [<img src="benchmarks/screenshots/02-ui-ux-pro-max-mobile-opening.png" width="139" alt="ui-ux-pro-max mobile: one featured metric card fits in the opening viewport">](benchmarks/screenshots/02-ui-ux-pro-max-mobile-opening.png) |
| [Vercel `web-design-guidelines`](benchmarks/03-vercel-web-design-guidelines/) | [<img src="benchmarks/screenshots/03-vercel-desktop-opening.png" width="480" alt="Vercel desktop: a corridor alert and a row of metric cards above the settlement chart">](benchmarks/screenshots/03-vercel-desktop-opening.png) | [<img src="benchmarks/screenshots/03-vercel-mobile-opening.png" width="139" alt="Vercel mobile: the console heading, production ledger label and corridor delay notice">](benchmarks/screenshots/03-vercel-mobile-opening.png) |
| [UIFusion v1.0.0](benchmarks/04-uifusion/) | [<img src="benchmarks/screenshots/04-uifusion-desktop-opening.png" width="480" alt="UIFusion v1.0 desktop: settlement metrics above a bar chart with a labeled target">](benchmarks/screenshots/04-uifusion-desktop-opening.png) | [<img src="benchmarks/screenshots/04-uifusion-mobile-opening.png" width="139" alt="UIFusion v1.0 mobile: a two-row header with the environment selector condensed to a dropdown">](benchmarks/screenshots/04-uifusion-mobile-opening.png) |
| [UIFusion v1.1.0](benchmarks/05-uifusion-v1.1/) | [<img src="benchmarks/screenshots/05-uifusion-v1.1-desktop-opening.png" width="480" alt="UIFusion v1.1 desktop: a settlement volume chart beside a four-corridor clearing panel">](benchmarks/screenshots/05-uifusion-v1.1-desktop-opening.png) | [<img src="benchmarks/screenshots/05-uifusion-v1.1-mobile-opening.png" width="139" alt="UIFusion v1.1 mobile: four metrics with the exact $48,214 clearing amount below the abbreviated value">](benchmarks/screenshots/05-uifusion-v1.1-mobile-opening.png) |

</details>

## Credits and licenses

UIFusion draws on Google Gemini's [gemini-frontend-design](https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md) (Apache-2.0) and Benji Taylor's [stageshow](https://github.com/benjitaylor/skills/tree/main/stageshow) ([MIT](skills/uifusion/STAGESHOW_LICENSE.txt)). See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md) for terms and attribution. Third-party marks have their own [sources and licenses](skills/uifusion/kit/brands/SOURCES.md).
