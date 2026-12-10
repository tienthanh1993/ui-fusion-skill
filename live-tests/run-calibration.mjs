// Serves live-tests/calibration/slop.html locally and asserts audit.mjs --gate
// catches every deliberate AI-slop anti-pattern and exits non-zero.
import http from 'node:http'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawn } from 'node:child_process'

const html = readFileSync(resolve('live-tests/calibration/slop.html'), 'utf8')
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(html)
})

await new Promise((r) => server.listen(0, '127.0.0.1', r))
const { port } = server.address()
const url = `http://127.0.0.1:${port}/`

const outDir = resolve('live-tests/reports/calibration-slop')
const res = await new Promise((resolveDone) => {
  const child = spawn(
    process.execPath,
    [resolve('skills/uifusion/scripts/audit.mjs'), url, '--out', outDir, '--gate'],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  )
  let stdout = ''
  let stderr = ''
  child.stdout.on('data', (d) => (stdout += d))
  child.stderr.on('data', (d) => (stderr += d))
  child.on('close', (status) => resolveDone({ status, stdout, stderr }))
})

server.close()
console.log(res.stdout)
if (res.stderr) console.error(res.stderr)

const report = JSON.parse(readFileSync(resolve(outDir, 'audit-report.json'), 'utf8'))
const rulesFound = new Set(report.findings.map((f) => f.rule))
const expected = [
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
]

const missing = expected.filter((r) => !rulesFound.has(r))
console.log(`Calibration rules hit: ${expected.length - missing.length}/${expected.length}`)
if (missing.length) {
  console.error('MISSING EXPECTED RULES:', missing.join(', '))
  process.exit(1)
}
if (res.status !== 1) {
  console.error(`Expected gate exit code 1, got ${res.status}`)
  process.exit(1)
}
console.log('CALIBRATION PASSED: audit.mjs deterministically caught all 17 AI-slop faults!')
