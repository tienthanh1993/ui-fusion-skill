// Unified UIFusion Playwright Audit & Capture CLI
// Captures desktop opening, scrolled sections, mobile (390x844), and reduced motion,
// runs fused Gemini Frontend Design + Stageshow layout checks, and gates delivery.
//
// Usage:
//   node skills/uifusion/scripts/audit.mjs <url> [options]
//     --out <dir>       Output directory for screenshots + audit-report.json (default: shots/audit)
//     --mode <mode>     hero (default) | workspace | stage
//     --width <px>      Desktop viewport width (default: 1440)
//     --height <px>     Desktop viewport height (default: 900)
//     --mobile <px>     Mobile viewport width (default: 390, height: 844)
//     --dark            Emulate prefers-color-scheme: dark
//     --gate            Exit 1 if any FAIL finding occurs (prints `audit passed` on 0)
//     --strict          Treat WARN findings as gate failures too
//     --wait <ms>       Extra settle wait after load/fonts (default: 650)
//     --help            Show usage

import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join, basename } from 'node:path'
import { launch } from './browser.mjs'
import { runPageAudit } from './audit-core.mjs'
import { auditLayout } from './layout-core.mjs'

const args = process.argv.slice(2)
if (!args.length || args.includes('--help') || args.includes('-h')) {
  console.log(`Usage: node audit.mjs <url> [--out shots/audit] [--mode hero|workspace|stage] [--width 1440] [--height 900] [--mobile 390] [--dark] [--gate] [--strict] [--wait 650]`)
  process.exit(0)
}

const url = args.find((a) => !a.startsWith('-'))
const flag = (name, fallback) => {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('-') ? args[i + 1] : fallback
}
const has = (name) => args.includes(name)

const outDir = resolve(flag('--out', 'shots/audit'))
const mode = flag('--mode', 'hero')
const desktopW = Number(flag('--width', '1440'))
const desktopH = Number(flag('--height', '900'))
const mobileW = Number(flag('--mobile', '390'))
const mobileH = 844
const dark = has('--dark')
const gate = has('--gate')
const strict = has('--strict')
const settleMs = Number(flag('--wait', '650'))

mkdirSync(outDir, { recursive: true })

const browser = await launch()
const allFindings = []
const runtimeErrors = []
const artifacts = {}
let desktopMetrics = null

async function openContext({ width, height, reducedMotion = false }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    colorScheme: dark ? 'dark' : 'light',
    reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
  })
  const page = await context.newPage()
  let sawFavicon404 = false
  page.on('response', (res) => {
    if (res.status() >= 400) {
      if (/favicon\.ico/i.test(res.url())) {
        sawFavicon404 = true
      } else {
        runtimeErrors.push({ type: 'http-error', status: res.status(), url: res.url() })
      }
    }
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text()
      if (sawFavicon404 && /Failed to load resource:.*404/i.test(txt)) {
        sawFavicon404 = false
        return
      }
      if (!/favicon\.ico/i.test(txt)) runtimeErrors.push({ type: 'console.error', message: txt })
    }
  })
  page.on('pageerror', (err) => {
    runtimeErrors.push({ type: 'pageerror', message: err.message })
  })
  await page.goto(url, { waitUntil: 'load', timeout: 30000 })
  await Promise.race([
    page.waitForLoadState('networkidle').catch(() => {}),
    page.waitForTimeout(2500),
  ])
  await page.evaluate(() => document.fonts?.ready)
  await page.waitForTimeout(settleMs)
  return { context, page }
}

try {
  // 1. Desktop opening + full DOM audit + Stageshow box-fit layout audit
  {
    const { context, page } = await openContext({ width: desktopW, height: desktopH })
    const openingPath = join(outDir, 'desktop-opening.png')
    await page.screenshot({ path: openingPath })
    artifacts.desktopOpening = openingPath

    const res = await page.evaluate(runPageAudit, { mode, phase: 'desktop' })
    desktopMetrics = res.metrics
    allFindings.push(...res.findings)

    const layoutRes = await page.evaluate(
      ({ fnStr }) => {
        const fn = new Function(`return (${fnStr})`)()
        return fn(document.body)
      },
      { fnStr: auditLayout.toString() }
    )
    for (const lf of layoutRes.findings) {
      allFindings.push({
        severity: 'fail',
        rule: `layout:${lf.rule}`,
        phase: 'desktop',
        element: lf.element,
        message: lf.message,
        evidence: lf.evidence,
      })
    }

    // 2. Desktop scrolled captures (mid & footer) + scrolled sticky nav & reveal audit
    const scrollInfo = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
    }))
    if (scrollInfo.scrollHeight > scrollInfo.innerHeight + 120) {
      const midY = Math.round((scrollInfo.scrollHeight - scrollInfo.innerHeight) * 0.48)
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), midY)
      await page.waitForTimeout(450)
      const midPath = join(outDir, 'desktop-mid.png')
      await page.screenshot({ path: midPath })
      artifacts.desktopMid = midPath

      const midAudit = await page.evaluate(runPageAudit, { mode, phase: 'scrolled' })
      allFindings.push(...midAudit.findings)

      const endY = Math.max(0, scrollInfo.scrollHeight - scrollInfo.innerHeight)
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), endY)
      await page.waitForTimeout(450)
      const footerPath = join(outDir, 'desktop-footer.png')
      await page.screenshot({ path: footerPath })
      artifacts.desktopFooter = footerPath

      const endAudit = await page.evaluate(runPageAudit, { mode, phase: 'scrolled' })
      // Avoid duplicate sticky-nav finding
      for (const f of endAudit.findings) {
        if (!allFindings.some((e) => e.rule === f.rule && e.element === f.element)) {
          allFindings.push(f)
        }
      }
    }
    await context.close()
  }

  // 3. Mobile (390x844) capture + overflow & legibility audit
  {
    const { context, page } = await openContext({ width: mobileW, height: mobileH })
    const mobOpenPath = join(outDir, 'mobile-opening.png')
    await page.screenshot({ path: mobOpenPath })
    artifacts.mobileOpening = mobOpenPath

    const mobFullPath = join(outDir, 'mobile-full.png')
    await page.screenshot({ path: mobFullPath, fullPage: true })
    artifacts.mobileFull = mobFullPath

    const mobRes = await page.evaluate(runPageAudit, { mode, phase: 'mobile' })
    allFindings.push(...mobRes.findings)
    await context.close()
  }

  // 4. Reduced Motion capture + visibility audit
  {
    const { context, page } = await openContext({ width: desktopW, height: desktopH, reducedMotion: true })
    const redPath = join(outDir, 'reduced-motion.png')
    await page.screenshot({ path: redPath })
    artifacts.reducedMotion = redPath

    const redRes = await page.evaluate(runPageAudit, { mode, phase: 'reduced' })
    allFindings.push(...redRes.findings)
    await context.close()
  }
} finally {
  await browser.close()
}

for (const err of runtimeErrors) {
  allFindings.unshift({
    severity: 'fail',
    rule: 'runtime-error',
    phase: 'runtime',
    element: err.url || 'window',
    message: `${err.type}: ${err.message || err.status}`,
  })
}

const fails = allFindings.filter((f) => f.severity === 'fail')
const warns = allFindings.filter((f) => f.severity === 'warn')
const gateFailed = fails.length > 0 || (strict && warns.length > 0)

const report = {
  url,
  mode,
  dark,
  status: gateFailed ? 'failed' : warns.length ? 'passed-with-warnings' : 'passed',
  counts: { fail: fails.length, warn: warns.length },
  metrics: desktopMetrics,
  artifacts: Object.fromEntries(Object.entries(artifacts).map(([k, v]) => [k, basename(v)])),
  findings: allFindings,
}

const reportPath = join(outDir, 'audit-report.json')
writeFileSync(reportPath, JSON.stringify(report, null, 2))

console.log(`UIFusion Audit [${mode}${dark ? ', dark' : ''}] -> ${url}`)
console.log(`Fonts (${desktopMetrics?.fontFamilies?.length || 0}): ${(desktopMetrics?.fontFamilies || []).join(', ') || 'none'}`)
console.log(`Body sizes (${desktopMetrics?.bodyFontSizes?.length || 0}): ${(desktopMetrics?.bodyFontSizes || []).map((s) => `${s.px}px`).join(', ') || 'none'}`)
console.log(`Embedded .ss-stage count: ${desktopMetrics?.stageCount || 0}`)
console.log(`Report: ${reportPath}`)
console.log(`Shots:  ${Object.values(artifacts).map((p) => p.split(/[\\/]/).pop()).join(', ')}`)

if (fails.length) {
  console.log(`\nFAIL (${fails.length}):`)
  for (const f of fails) console.log(`  [${f.phase}] ${f.rule} (${f.element}): ${f.message}`)
}
if (warns.length) {
  console.log(`\nWARN (${warns.length}):`)
  for (const w of warns) console.log(`  [${w.phase}] ${w.rule} (${w.element}): ${w.message}`)
}

if (desktopMetrics?.stageCount > 0) {
  console.log(`\nNote: ${desktopMetrics.stageCount} .ss-stage element(s) detected. Also run scripts/film.mjs --gate on wide, 390, and --states.`)
}

if (gate) {
  if (gateFailed) {
    console.log(`\naudit failed (${fails.length} fail, ${warns.length} warn)`)
    process.exit(1)
  } else {
    console.log(`\naudit passed (${warns.length} warn)`)
  }
}
