// Neutral, transparent empirical benchmark evaluator for all 4 LedgerPulse builds:
//   01-anthropic-frontend-design
//   02-ui-ux-pro-max
//   03-vercel-web-design-guidelines
//   04-uifusion
//
// Measures strictly separated tiers so UIFusion's stylistic opinions never penalize other skills:
//   Tier 1: Universal Industry Standards (runtime, WCAG AA contrast, live Tab focus, semantic HTML/ARIA,
//           mobile 390px overflow & touch targets, reduced motion, 4-profile content stress resilience,
//           open-modal form & dialog accessibility, functional Playwright flows, bundle size & LOC)
//   Tier 2: UIFusion-Specific Stylistic Invariants (reported separately, never mixed into universal scores)

import { createServer } from 'vite'
import { spawn } from 'node:child_process'
import { gzipSync } from 'node:zlib'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { launch } from '../skills/uifusion/scripts/browser.mjs'
import { runPageAudit } from '../skills/uifusion/scripts/audit-core.mjs'

const BENCHMARKS = [
  { id: '01-anthropic-frontend-design', label: 'Anthropic frontend-design' },
  { id: '02-ui-ux-pro-max', label: 'NextLevelBuilder ui-ux-pro-max' },
  { id: '03-vercel-web-design-guidelines', label: 'Vercel web-design-guidelines' },
  { id: '04-uifusion', label: 'UIFusion v1.0.0' },
  { id: '05-uifusion-v1.1', label: 'UIFusion v1.1.0' },
]

const onlyIdx = process.argv.indexOf('--only')
const onlyId = onlyIdx >= 0 ? process.argv[onlyIdx + 1] : null
const SELECTED = onlyId ? BENCHMARKS.filter((b) => b.id === onlyId) : BENCHMARKS
if (onlyId && SELECTED.length === 0) {
  console.error(`Unknown --only target: ${onlyId}`)
  process.exit(2)
}

// UIFusion opinionated stylistic rules — reported strictly in Tier 2, NOT Tier 1 Universal Standards
const UIFUSION_STYLISTIC_RULES = new Set([
  'font-budget',
  'gratuitous-mono',
  'body-size-discipline',
  'tiny-atf-text',
  'tracked-caps-label',
  'nav-wrap',
  'weak-brand-mark',
  'unseparated-sticky-nav',
  'hero-top-gap',
  'hero-copy-bloat',
  'split-hero-cliche',
  'hero-kpi-strip',
  'pre-heading-eyebrow',
  'decorative-badge',
  'decorative-numbering',
  'fake-telemetry',
  'button-wall',
  'nested-card-cage',
  'copy-em-dash',
  'headline-italic-split',
  'copy-ai-cliche',
  'transition-all',
  'stage-heading-leak',
])

const isStylisticRule = (rule) => UIFUSION_STYLISTIC_RULES.has(rule) || rule.startsWith('layout:')

function runCmd(cmd, args, cwd = process.cwd(), envOverride = null) {
  const useShell = process.platform === 'win32' && cmd === 'npx'
  const env = envOverride ? { ...process.env, ...envOverride } : process.env
  return new Promise((done) => {
    const child = spawn(cmd, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], shell: useShell })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => (stdout += d))
    child.stderr.on('data', (d) => (stderr += d))
    child.on('close', (code) => done({ code, stdout, stderr }))
  })
}

function countSourceMetrics(dir) {
  let files = 0
  let lines = 0
  const walk = (d) => {
    for (const entry of readdirSync(d)) {
      if (['dist', 'node_modules', '.audit-tmp'].includes(entry)) continue
      const full = join(d, entry)
      const st = statSync(full)
      if (st.isDirectory()) walk(full)
      else if (/\.(tsx?|css|html)$/i.test(entry) && entry !== 'vite.config.ts') {
        files++
        lines += readFileSync(full, 'utf8').split(/\r?\n/).length
      }
    }
  }
  walk(dir)
  return { files, lines }
}

function measureBundle(distDir) {
  const assetsDir = join(distDir, 'assets')
  let jsRaw = 0
  let jsGzip = 0
  let cssRaw = 0
  let cssGzip = 0
  if (existsSync(assetsDir)) {
    for (const f of readdirSync(assetsDir)) {
      const buf = readFileSync(join(assetsDir, f))
      const gz = gzipSync(buf).length
      if (f.endsWith('.js')) {
        jsRaw += buf.length
        jsGzip += gz
      } else if (f.endsWith('.css')) {
        cssRaw += buf.length
        cssGzip += gz
      }
    }
  }
  return {
    jsRawKb: Math.round((jsRaw / 1024) * 10) / 10,
    jsGzipKb: Math.round((jsGzip / 1024) * 10) / 10,
    cssRawKb: Math.round((cssRaw / 1024) * 10) / 10,
    cssGzipKb: Math.round((cssGzip / 1024) * 10) / 10,
    totalGzipKb: Math.round(((jsGzip + cssGzip) / 1024) * 10) / 10,
  }
}

async function runFunctionalAndModalChecks(browser, url, outDir, isDark) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: isDark ? 'dark' : 'light',
  })
  const page = await context.newPage()
  const checks = {}
  const modalAuditFindings = []

  const tryCheck = async (name, fn) => {
    try {
      const detail = await fn()
      checks[name] = { pass: true, detail }
    } catch (err) {
      checks[name] = { pass: false, detail: err.message }
    }
  }

  await page.goto(url, { waitUntil: 'load', timeout: 30000 })
  await page.evaluate(() => document.fonts?.ready)
  await page.waitForTimeout(450)

  // 1. Active degraded corridor alert visible and dismissible
  await tryCheck('alertBannerVisible', async () => {
    const bodyText = await page.locator('body').innerText()
    if (!/US\s*(?:->|→)\s*JP/i.test(bodyText)) throw new Error('US -> JP alert notice not found')
    return 'US -> JP alert visible'
  })

  // 2. Time window selector (7d / 30d / 90d)
  await tryCheck('chartTimeWindows', async () => {
    const b7 = page.locator('button, [role="tab"], [role="radio"], label').filter({ hasText: /^\s*7\s*d/i }).first()
    const b30 = page.locator('button, [role="tab"], [role="radio"], label').filter({ hasText: /^\s*30\s*d/i }).first()
    const b90 = page.locator('button, [role="tab"], [role="radio"], label').filter({ hasText: /^\s*90\s*d/i }).first()
    if (await b7.count()) await b7.click({ timeout: 3000 })
    await b30.click({ timeout: 3000 })
    await b90.click({ timeout: 3000 })
    return 'switched 7d, 30d & 90d'
  })

  // 3. Initial table rows + search filtering
  await tryCheck('tableSearchFilter', async () => {
    const initialRows = await page.locator('tbody tr').count()
    if (initialRows < 1) throw new Error('No <tbody> rows found')
    const search = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="filter" i], input[aria-label*="search" i], input[aria-label*="filter" i]').first()
    await search.fill('zzz-no-match-999')
    await page.waitForTimeout(150)
    const afterEmpty = await page.locator('tbody tr').count()
    await search.fill('')
    await page.waitForTimeout(150)
    if (afterEmpty >= initialRows && initialRows > 1) throw new Error(`Search did not filter rows (${initialRows} -> ${afterEmpty})`)
    return `filtered ${initialRows} -> ${afterEmpty} rows`
  })

  // 4. Status filtering
  await tryCheck('statusFilter', async () => {
    const btn = page.locator('button, [role="tab"], [role="radio"], label').filter({ hasText: /^\s*Failed/i }).first()
    if (await btn.count()) {
      await btn.click({ timeout: 3000 })
      await page.waitForTimeout(150)
      const count = await page.locator('tbody tr').count()
      const allBtn = page.locator('button, [role="tab"], [role="radio"], label').filter({ hasText: /^\s*All/i }).first()
      if (await allBtn.count()) await allBtn.click({ timeout: 3000 })
      if (count < 1 || count > 10) throw new Error(`Unexpected Failed row count: ${count}`)
      return `Failed filter returned ${count} row(s)`
    }
    const sel = page.locator('select').filter({ hasText: /Failed/i }).first()
    if (await sel.count()) {
      const optVal = await sel.locator('option').filter({ hasText: /Failed/i }).first().getAttribute('value')
      await sel.selectOption(optVal || 'Failed')
      await page.waitForTimeout(150)
      const count = await page.locator('tbody tr').count()
      await sel.selectOption({ index: 0 })
      return `Failed select filter returned ${count} row(s)`
    }
    throw new Error('No Failed status filter control found')
  })

  // 5. Column sorting
  await tryCheck('columnSort', async () => {
    const firstBefore = (await page.locator('tbody tr').first().innerText()).trim()
    let sortTarget = page.locator('thead th button').filter({ hasText: /Amount|Merchant|Batch/i }).first()
    if (!(await sortTarget.count())) {
      sortTarget = page.locator('thead th[aria-sort], thead th').filter({ hasText: /Amount|Merchant|Batch/i }).first()
    }
    await sortTarget.click({ timeout: 3000 })
    await page.waitForTimeout(150)
    const firstAfter1 = (await page.locator('tbody tr').first().innerText()).trim()
    await sortTarget.click({ timeout: 3000 })
    await page.waitForTimeout(150)
    const firstAfter2 = (await page.locator('tbody tr').first().innerText()).trim()
    if (firstBefore === firstAfter1 && firstAfter1 === firstAfter2) {
      throw new Error('Clicking column header twice did not change row ordering')
    }
    return 'toggled sort order cleanly'
  })

  // 6. Pagination
  await tryCheck('paginationNext', async () => {
    const firstPageRow = (await page.locator('tbody tr').first().innerText()).trim()
    const nextBtn = page.getByRole('button', { name: /^Next$/i }).or(page.getByRole('button', { name: /^2$/ })).first()
    await nextBtn.click({ timeout: 3000 })
    await page.waitForTimeout(150)
    const secondPageRow = (await page.locator('tbody tr').first().innerText()).trim()
    if (firstPageRow === secondPageRow) throw new Error('Pagination did not advance to next page rows')
    const prevBtn = page.getByRole('button', { name: /^Prev/i }).or(page.getByRole('button', { name: /^1$/ })).first()
    if (await prevBtn.count()) await prevBtn.click({ timeout: 3000 })
    return 'advanced and returned across pages'
  })

  // 7. Row click opens batch detail inspection
  await tryCheck('rowDetailInspect', async () => {
    await page.locator('tbody tr').first().click({ timeout: 3000 })
    await page.waitForTimeout(250)
    const openDlg = page.locator('dialog[open], [role="dialog"], aside, [class*="drawer" i], [class*="detail" i]').first()
    const visible = await openDlg.isVisible().catch(() => false)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    // Close via button if Escape didn't close a custom drawer
    const stillOpen = await page.locator('dialog[open], [role="dialog"]').first().isVisible().catch(() => false)
    if (stillOpen) {
      const closeBtn = page.locator('dialog[open] button, [role="dialog"] button').filter({ hasText: /Close|Cancel|×|✕/i }).first()
      if (await closeBtn.count()) await closeBtn.click().catch(() => {})
    }
    if (!visible) throw new Error('Row click did not open visible detail dialog/drawer')
    return 'row click opened inspection view'
  })

  // 8. "New payout" modal form open + LIVE open-modal a11y audit + validation + submit + Esc focus restore
  await tryCheck('modalOpenAndAudit', async () => {
    const trigger = page.getByRole('button', { name: /New payout/i }).first()
    await trigger.click({ timeout: 3000 })
    await page.waitForTimeout(300)
    let modal = page.locator('dialog[open]:visible, [role="dialog"]:visible').filter({ has: page.locator('form') }).last()
    if (!(await modal.count())) {
      modal = page.locator('dialog[open]:visible, [role="dialog"]:visible').last()
    }
    if (!(await modal.isVisible())) throw new Error('New payout modal did not open')

    await page.screenshot({ path: join(outDir, 'modal-open.png') })

    // Run audit-core while modal is OPEN, scoping strictly to elements inside the open modal
    const liveModalFindings = await page.evaluate(
      ({ fnStr }) => {
        const fn = new Function(`return (${fnStr})`)()
        const res = fn({ mode: 'workspace', phase: 'desktop' })
        const dlgs = [...document.querySelectorAll('dialog[open], [role="dialog"]')].filter((d) => {
          const r = d.getBoundingClientRect()
          return r.width > 10 && r.height > 10 && getComputedStyle(d).visibility !== 'hidden'
        })
        const dlg = dlgs[dlgs.length - 1]
        const modalRules = new Set([
          'form-input-unlabeled',
          'form-label-orphan',
          'form-placeholder-only',
          'form-invalid-no-describedby',
          'fieldset-missing-legend',
          'dialog-missing-accessible-name',
          'dialog-missing-close',
          'dialog-close-unlabeled',
          'icon-button-unlabeled',
          'nested-interactive',
          'dropdown-trigger-missing-aria',
        ])
        if (!dlg) return []
        const inModalEls = new Set([dlg, ...dlg.querySelectorAll('*')])
        const labelOf = (el) => {
          const tag = el.tagName.toLowerCase()
          const id = el.id ? `#${el.id}` : ''
          const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : ''
          return `${tag}${id}${cls}`
        }
        const modalLabels = new Set([...inModalEls].map(labelOf))
        return res.findings.filter((f) => modalRules.has(f.rule) && modalLabels.has(f.element))
      },
      { fnStr: runPageAudit.toString() }
    )
    for (const f of liveModalFindings) {
      modalAuditFindings.push({ ...f, phase: 'modal-open' })
    }

    const optgroupCount = await modal.locator('optgroup').count()
    const isNativeDialog = await page.locator('dialog[open]').count()

    // Test invalid amount validation (find amount field via accessible label first, then fallback attributes)
    let amtInput = modal.getByLabel(/amount/i).first()
    if (!(await amtInput.count())) {
      amtInput = modal.locator('input[type="number"], input[id*="amount" i], input[name*="amount" i], input[inputmode="decimal"], input[type="text"]').first()
    }
    await amtInput.fill('-50', { timeout: 4000 })
    let submitBtn = modal.locator('button[type="submit"]').first()
    if (!(await submitBtn.count())) {
      submitBtn = modal.getByRole('button', { name: /^(Schedule|Submit|Create|Confirm|Queue|Send)/i }).first()
    }
    await submitBtn.click({ timeout: 3000 })
    await page.waitForTimeout(150)

    const stillOpenOnInvalid = await modal.isVisible()
    const hasAriaInvalid = (await modal.locator('[aria-invalid="true"]').count()) > 0

    // Re-check form-invalid-no-describedby after validation triggered
    const afterInvalidRes = await page.evaluate(runPageAudit, { mode: 'workspace', phase: 'desktop' })
    for (const f of afterInvalidRes.findings) {
      if (f.rule === 'form-invalid-no-describedby') {
        modalAuditFindings.push({ ...f, phase: 'modal-validation' })
      }
    }

    // Now test valid submit
    await amtInput.fill('4500', { timeout: 4000 })
    await submitBtn.click({ timeout: 3000 })
    await page.waitForTimeout(250)
    const closedAfterValid = !(await modal.isVisible().catch(() => false))

    // Test Escape + focus restoration
    await trigger.click({ timeout: 3000 })
    await page.waitForTimeout(200)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    const closedViaEsc = !(await modal.isVisible().catch(() => false))
    const focusRestored = await page.evaluate(() => /new payout/i.test(document.activeElement?.textContent || ''))

    if (!stillOpenOnInvalid) throw new Error('Modal submitted invalid negative amount')
    if (!closedAfterValid) throw new Error('Modal did not close after valid amount submission')
    if (!closedViaEsc) throw new Error('Escape key did not close modal')

    return {
      nativeDialog: isNativeDialog > 0,
      optgroupCount,
      ariaInvalidOnError: hasAriaInvalid,
      closedViaEsc,
      focusRestoredOnEsc: focusRestored,
    }
  })

  await context.close()
  return { checks, modalAuditFindings }
}

const resultsDir = resolve('benchmarks/results')
mkdirSync(resultsDir, { recursive: true })

const browser = await launch()
const summary = []

try {
  for (const bm of SELECTED) {
    console.log(`\n============================================================`)
    console.log(`EVALUATING: ${bm.id} (${bm.label})`)
    console.log(`============================================================`)
    const appDir = resolve('benchmarks', bm.id)
    const outDir = join(resultsDir, bm.id)
    mkdirSync(outDir, { recursive: true })

    // 1. Source metrics & clean Vite production bundle measurement
    const srcMetrics = countSourceMetrics(appDir)
    const distPath = join(appDir, 'dist')
    if (existsSync(distPath)) rmSync(distPath, { recursive: true, force: true })
    const buildRes = await runCmd('npx', ['vite', 'build', '--config', join(appDir, 'vite.config.ts')], process.cwd(), { NODE_ENV: 'production' })
    const buildOk = buildRes.code === 0
    const bundle = buildOk ? measureBundle(distPath) : null

    // Detect authored dark scheme from index.html or styles.css
    const htmlStr = readFileSync(join(appDir, 'index.html'), 'utf8')
    const cssPath = join(appDir, 'src', 'styles.css')
    const cssStr = existsSync(cssPath) ? readFileSync(cssPath, 'utf8') : ''
    const isDark =
      /<meta\b[^>]*name=["']color-scheme["'][^>]*content=["']\s*dark\s*["']/i.test(htmlStr) ||
      /(?:^|[{;\s])color-scheme\s*:\s*dark\s*[;}]/i.test(cssStr)

    // 2. Serve via Vite and run unified Chromium audit + stress-test
    const server = await createServer({
      configFile: join(appDir, 'vite.config.ts'),
      server: { host: '127.0.0.1', port: 0 },
      logLevel: 'error',
    })
    await server.listen()
    const { port } = server.httpServer.address()
    const url = `http://127.0.0.1:${port}/`

    let auditReport = null
    let functional = null
    try {
      const auditArgs = [resolve('skills/uifusion/scripts/audit.mjs'), url, '--out', outDir, '--mode', 'workspace']
      if (isDark) auditArgs.push('--dark')
      const aRes = await runCmd(process.execPath, auditArgs)
      console.log(aRes.stdout)
      if (aRes.stderr) console.error(aRes.stderr)
      auditReport = JSON.parse(readFileSync(join(outDir, 'audit-report.json'), 'utf8'))

      functional = await runFunctionalAndModalChecks(browser, url, outDir, isDark)
    } finally {
      await server.close()
    }

    // Merge open-modal findings cleanly (deduplicated)
    const combinedFindings = [...(auditReport?.findings || [])]
    for (const mf of functional?.modalAuditFindings || []) {
      if (!combinedFindings.some((e) => e.rule === mf.rule && e.element === mf.element && e.phase === mf.phase)) {
        combinedFindings.push(mf)
      }
    }

    const universalFails = combinedFindings.filter((f) => f.severity === 'fail' && !isStylisticRule(f.rule))
    const universalWarns = combinedFindings.filter((f) => f.severity === 'warn' && !isStylisticRule(f.rule))
    const stylisticFails = combinedFindings.filter((f) => f.severity === 'fail' && isStylisticRule(f.rule))
    const stylisticWarns = combinedFindings.filter((f) => f.severity === 'warn' && isStylisticRule(f.rule))

    const funcEntries = Object.entries(functional?.checks || {})
    const funcPassed = funcEntries.filter(([, v]) => v.pass).length

    const row = {
      id: bm.id,
      label: bm.label,
      isDark,
      buildOk,
      srcMetrics,
      bundle,
      universal: {
        failCount: universalFails.length,
        warnCount: universalWarns.length,
        failRules: [...new Set(universalFails.map((f) => f.rule))],
        warnRules: [...new Set(universalWarns.map((f) => f.rule))],
        fails: universalFails,
        warns: universalWarns,
      },
      uifusionStylistic: {
        failCount: stylisticFails.length,
        warnCount: stylisticWarns.length,
        failRules: [...new Set(stylisticFails.map((f) => f.rule))],
        warnRules: [...new Set(stylisticWarns.map((f) => f.rule))],
      },
      functional: {
        passed: funcPassed,
        total: funcEntries.length,
        checks: functional?.checks || {},
      },
    }
    summary.push(row)
    writeFileSync(join(outDir, 'evaluation.json'), JSON.stringify(row, null, 2))

    console.log(`SUMMARY [${bm.id}]:`)
    console.log(`  Build: ${buildOk ? `OK (${bundle.totalGzipKb} KB gzip, ${srcMetrics.lines} LOC)` : 'FAILED'}`)
    console.log(`  Tier 1 Universal Industry Standards: ${universalFails.length} FAIL (${row.universal.failRules.join(', ') || 'none'}), ${universalWarns.length} WARN (${row.universal.warnRules.join(', ') || 'none'})`)
    console.log(`  Tier 2 UIFusion Stylistic Invariants: ${stylisticFails.length} FAIL (${row.uifusionStylistic.failRules.join(', ') || 'none'}), ${stylisticWarns.length} WARN`)
    console.log(`  Functional Journeys: ${funcPassed}/${funcEntries.length}`)
  }
} finally {
  await browser.close()
}

if (onlyId) {
  const existingPath = join(resultsDir, 'summary.json')
  const existing = existsSync(existingPath) ? JSON.parse(readFileSync(existingPath, 'utf8')) : []
  const merged = [...existing.filter((r) => r.id !== onlyId), ...summary]
  writeFileSync(existingPath, JSON.stringify(merged, null, 2))
  console.log(`\nUPDATED ${onlyId} IN -> ${existingPath}`)
} else {
  writeFileSync(join(resultsDir, 'summary.json'), JSON.stringify(summary, null, 2))
  console.log(`\nALL ${SELECTED.length} BENCHMARKS EVALUATED -> ${join(resultsDir, 'summary.json')}`)
}
