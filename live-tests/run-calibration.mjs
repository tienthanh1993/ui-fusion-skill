// Unified calibration suite proving audit.mjs --gate and source-lint.mjs --gate deterministically catch:
//   Suite A: 17/17 AI-slop design/copy/typography/contrast faults (slop.html)
//   Suite B: 9/9 long/oversized content & layout-break faults (overflow-break.html)
//   Suite C: 21/21 keyboard focus, table/row, head, pagination, Intl formatting & alert faults (interaction-data-break.html)
//   Suite D: 13/13 buttons/icons, forms, dialogs, nested cards & dropdown faults (controls-forms-modals-break.html)
//   Suite E: 16/16 static source-level engineering hygiene faults (source-hygiene-break/)
import http from 'node:http'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawn } from 'node:child_process'

async function runFixture(htmlPath, outName, extraArgs, expectedRules) {
  const html = readFileSync(resolve(htmlPath), 'utf8')
  const server = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(html)
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const { port } = server.address()
  const url = `http://127.0.0.1:${port}/`
  const outDir = resolve(process.env.UIFUSION_REPORT_DIR || 'live-tests/reports', outName)

  const res = await new Promise((resolveDone) => {
    const child = spawn(
      process.execPath,
      [resolve('skills/uifusion/scripts/audit.mjs'), url, '--out', outDir, '--gate', ...extraArgs],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    )
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => (stdout += d))
    child.stderr.on('data', (d) => (stderr += d))
    child.on('close', (status) => resolveDone({ status, stdout, stderr }))
  })
  server.close()

  console.log(`\n=== Calibration [${outName}] ===`)
  console.log(res.stdout)
  if (res.stderr) console.error(res.stderr)

  const report = JSON.parse(readFileSync(resolve(outDir, 'audit-report.json'), 'utf8'))
  const rulesFound = new Set(report.findings.map((f) => f.rule))
  const missing = expectedRules.filter((r) => !rulesFound.has(r))
  console.log(`Calibration rules hit [${outName}]: ${expectedRules.length - missing.length}/${expectedRules.length}`)
  if (missing.length) {
    console.error(`MISSING EXPECTED RULES [${outName}]:`, missing.join(', '))
    process.exit(1)
  }
  if (res.status !== 1) {
    console.error(`Expected gate exit code 1 for ${outName}, got ${res.status}`)
    process.exit(1)
  }
}

await runFixture('live-tests/calibration/slop.html', 'calibration-slop', ['--no-stress'], [
  'horizontal-overflow',
  'unseparated-sticky-nav',
  'font-budget',
  'body-size-discipline',
  'tiny-atf-text',
  'tracked-caps-label',
  'pre-heading-eyebrow',
  'decorative-badge',
  'decorative-numbering',
  'fake-telemetry',
  'nested-card-cage',
  'copy-em-dash',
  'headline-italic-split',
  'hero-copy-bloat',
  'hero-kpi-strip',
  'wcag-contrast',
  'transition-all',
])

await runFixture('live-tests/calibration/overflow-break.html', 'calibration-overflow', [], [
  'viewport-edge-bleed',
  'container-overflow',
  'silent-text-clip',
  'critical-text-truncated',
  'text-overlap',
  'sibling-crushed',
  'diacritic-clip',
  'missing-min-width-zero',
  'ellipsis-no-disclosure',
])

await runFixture('live-tests/calibration/interaction-data-break.html', 'calibration-interaction-data', ['--mode', 'workspace', '--no-stress'], [
  'focus-indicator-missing',
  'focus-indicator-low-contrast',
  'clickable-not-keyboard-accessible',
  'table-missing-th',
  'table-th-missing-scope',
  'table-sort-not-interactive',
  'table-missing-default-sort',
  'table-row-focusable-no-grid',
  'table-numeric-not-tabular',
  'pagination-missing-landmark',
  'pagination-missing-current',
  'pagination-non-keyboard-control',
  'pagination-missing-context',
  'pagination-missing-default-sort',
  'compact-number-no-disclosure',
  'relative-time-no-datetime',
  'alert-missing-live-role',
  'alert-dismiss-unlabeled',
  'alert-color-only',
  'zoom-disabled',
  'missing-theme-color',
])

await runFixture('live-tests/calibration/controls-forms-modals-break.html', 'calibration-controls-forms-modals', ['--mode', 'workspace', '--no-stress'], [
  'icon-button-unlabeled',
  'form-input-unlabeled',
  'form-label-orphan',
  'dialog-missing-accessible-name',
  'dialog-missing-close',
  'dialog-close-unlabeled',
  'nested-interactive',
  'dropdown-trigger-missing-aria',
  'heading-level-skip',
  'form-invalid-no-describedby',
  'form-placeholder-only',
  'fieldset-missing-legend',
  'small-touch-target',
])

async function runSourceLintFixture(dirPath, outName, expectedRules) {
  const outPath = resolve(process.env.UIFUSION_REPORT_DIR || 'live-tests/reports', outName, 'source-lint-report.json')
  const res = await new Promise((resolveDone) => {
    const child = spawn(
      process.execPath,
      [resolve('skills/uifusion/scripts/source-lint.mjs'), resolve(dirPath), '--gate', '--strict', '--out', outPath],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    )
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => (stdout += d))
    child.stderr.on('data', (d) => (stderr += d))
    child.on('close', (status) => resolveDone({ status, stdout, stderr }))
  })

  console.log(`\n=== Calibration [${outName}] ===`)
  console.log(res.stdout)
  if (res.stderr) console.error(res.stderr)

  const report = JSON.parse(readFileSync(outPath, 'utf8'))
  const rulesFound = new Set(report.findings.map((f) => f.rule))
  const missing = expectedRules.filter((r) => !rulesFound.has(r))
  console.log(`Calibration rules hit [${outName}]: ${expectedRules.length - missing.length}/${expectedRules.length}`)
  if (missing.length) {
    console.error(`MISSING EXPECTED RULES [${outName}]:`, missing.join(', '))
    process.exit(1)
  }
  if (res.status !== 1) {
    console.error(`Expected gate exit code 1 for ${outName}, got ${res.status}`)
    process.exit(1)
  }
  return report
}

const sourceFixture = 'live-tests/calibration/source-hygiene-break'
const sourceReport = await runSourceLintFixture(sourceFixture, 'calibration-source-hygiene', [
  'zoom-disabled',
  'missing-theme-color',
  'paste-blocked',
  'clickable-row-no-button',
  'clickable-div-no-control',
  'missing-touch-action',
  'missing-tap-highlight',
  'missing-safe-area-inset',
  'missing-viewport-fit-cover',
  'missing-overscroll-contain',
  'missing-translate-no',
  'hardcoded-intl-locale',
  'missing-beforeunload-guard',
  'missing-spellcheck-false',
  'mutation-without-recovery',
  'ascii-ellipsis-in-ui',
])

// The focused-row failure alone must not satisfy the guarded row regression.
const rowFixtureFile = 'src/App.tsx'
const rowLines = readFileSync(resolve(sourceFixture, rowFixtureFile), 'utf8').split(/\r?\n/)
const guardedRowLine = rowLines.findIndex(line => line.includes('<tr data-test="guarded-row"')) + 1
const childOnlyLine = rowLines.findIndex(line => line.includes('<tr data-example="onClick"')) + 1
const rowFailures = sourceReport.findings.filter(f => f.file === rowFixtureFile && f.severity === 'fail' && f.rule === 'clickable-row-no-button')
if (!guardedRowLine || !childOnlyLine || !rowFailures.some(f => f.line === guardedRowLine) || rowFailures.some(f => f.line === childOnlyLine)) {
  console.error('Expected the guarded row with a child control to fail and the child-only row to pass')
  process.exit(1)
}
console.log('Source row regression: guarded row rejected; child-only row accepted')

console.log('\nCALIBRATION PASSED: 17/17 AI-slop + 9/9 overflow/stress + 21/21 data-UX + 13/13 controls/forms/modals + 16/16 source-hygiene faults (76/76)!')
