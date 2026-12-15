// Master live-test suite runner:
// 0. Gate calibration against deliberate AI-slop fixture
// 1. Mode A + C: Kestrel (SaaS hero + live Stageshow product stage + Bento grid)
// 2. Mode B: Meridian (Immediate-entry dark workspace operations console)
// 3. Mode A: Fjordline (Full-bleed chromatic editorial storefront + custom imagery + configurator)
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

const runs = [
  {
    name: '00-calibration-slop',
    cmd: [resolve('live-tests/run-calibration.mjs')],
  },
  {
    name: '01-kinetic-saas',
    cmd: [resolve('live-tests/run-one.mjs'), 'live-tests/01-kinetic-saas', '01-kinetic-saas', '--mode', 'hero', '--film'],
  },
  {
    name: '02-live-workspace',
    cmd: [resolve('live-tests/run-one.mjs'), 'live-tests/02-live-workspace', '02-live-workspace', '--mode', 'workspace', '--dark', '--scenarios'],
  },
  {
    name: '03-chromatic-editorial',
    cmd: [resolve('live-tests/run-one.mjs'), 'live-tests/03-chromatic-editorial', '03-chromatic-editorial', '--mode', 'hero'],
  },
]

let allPassed = true
for (const run of runs) {
  console.log(`\n============================================================`)
  console.log(`RUNNING: ${run.name}`)
  console.log(`============================================================`)
  const res = spawnSync(process.execPath, run.cmd, { stdio: 'inherit' })
  if (res.status !== 0) {
    console.error(`FAILED: ${run.name} (exit ${res.status})`)
    allPassed = false
  }
}

console.log(`\n============================================================`)
if (!allPassed) {
  console.error('UIFUSION LIVE TEST SUITE FAILED')
  process.exit(1)
}
console.log('UIFUSION LIVE TEST SUITE: ALL 4 SUITES PASSED!')
