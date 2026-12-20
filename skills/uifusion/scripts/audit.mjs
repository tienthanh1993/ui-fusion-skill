// UIFusion browser audit. Run --help for options.
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join, basename } from 'node:path'
import { launch } from './browser.mjs'
import { runPageAudit } from './audit-core.mjs'
import { auditLayout } from './layout-core.mjs'
import { injectStressContent, runResilienceAudit } from './stress-core.mjs'

import { usage, parseAuditArgs, applyPolicy } from './audit-options.mjs'
import { snapshots, prepareSnapshot, checkSnapshot } from './scenarios.mjs'

const args = process.argv.slice(2)
if (!args.length || args.includes('--help') || args.includes('-h')) {
  console.log(usage)
  process.exit(!args.length ? 2 : 0)
}
let options, extraSnapshots
try {
  options = parseAuditArgs(args)
  extraSnapshots = snapshots(options)
  mkdirSync(resolve(options.out), { recursive: true })
} catch (error) {
  console.error(`audit: ${error.message}
${usage}`)
  process.exit(2)
}
const { url, mode, policy, desktopW, desktopH, mobileW, mobileH, dark, runStress, stressProfiles, gate, strict, settleMs } = options
const outDir = resolve(options.out)
const browser = await launch()
const collected = []
const scenarios = []
const sharedText = new Map()
let mobileMetrics = null
let setupError
const runtimeErrors = []
const artifacts = {}
let desktopMetrics = null
const stressSummary = {
  enabled: runStress,
  profiles: stressProfiles,
  desktopMutations: [],
  mobileMutations: [],
}

async function openContext({ width, height, reduced = false, touch = false,
  scheme = dark ? 'dark' : 'light', locale, forcedColors = false, id, url: route = url, ready = options.ready }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    colorScheme: scheme,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    forcedColors: forcedColors ? 'active' : 'none',
    hasTouch: touch,
    locale,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(7000)
  const runtime = error => runtimeErrors.push({ ...error, phase: id || 'runtime' })
  let sawOtherHttp404 = false
  const pending404Console = []
  page.on('response', (res) => {
    if (res.status() >= 400 && !/favicon\.ico/i.test(res.url())) {
      if (res.status() === 404) sawOtherHttp404 = true
      runtime({ type: 'http-error', status: res.status(), url: res.url() })
    }
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text()
      if (/Failed to load resource:.*404/i.test(txt)) {
        pending404Console.push(txt)
        return
      }
      if (!/favicon\.ico/i.test(txt)) runtime({ type: 'console.error', message: txt })
    }
  })
  page.on('pageerror', (err) => {
    runtime({ type: 'pageerror', message: err.message })
  })
  try {
    await page.goto(route, { waitUntil: 'load', timeout: 30000 })
    if (ready) await page.locator(ready).waitFor({ state: 'visible' })
    await Promise.race([
      page.waitForLoadState('networkidle').catch(() => {}),
      page.waitForTimeout(2500),
    ])
    await page.evaluate(() => document.fonts?.ready)
    await page.waitForTimeout(settleMs)
    if (pending404Console.length && sawOtherHttp404) {
      for (const txt of pending404Console) {
        if (!/favicon\.ico/i.test(txt)) runtime({ type: 'console.error', message: txt })
      }
    }
    return { context, page }
  } catch (error) {
    await context.close()
    throw error
  }
}

async function checkLayout(page, phase) {
  const body = await page.locator('body').evaluate(auditLayout)
  for (const { rule, element, message, evidence } of body.findings) {
    collected.push({ severity: 'fail', rule: `layout:${rule}`, phase, element, message, evidence })
  }
}

async function captureScenario(spec) {
  const { id, width, height, mode, url, scheme } = spec
  const entry = { id, url, mode, width, height, scheme, touch: !!spec.touch, locale: spec.locale,
    forcedColors: !!spec.forcedColors, textSpacing: !!spec.textSpacing, reduced: !!spec.reduced, steps: spec.steps?.length || 0 }
  scenarios.push(entry)
  let context, page
  try {
    ;({ context, page } = await openContext(spec))
    await prepareSnapshot(page, spec)
    const capture = join(outDir, `scenario-${id}.png`)
    await page.screenshot({ path: capture })
    artifacts[`scenario-${id}`] = capture
    entry.artifact = basename(capture)
    const phase = spec.touch || width < 768 ? 'mobile' : 'desktop'
    const res = await page.evaluate(runPageAudit, { mode, phase })
    entry.metrics = res.metrics
    const passive = await page.evaluate(runResilienceAudit, { phase, checkDocOverflow: false })
    const findings = [...res.findings, ...passive.findings]
    if (spec.reduced) findings.push(...(await page.evaluate(runPageAudit, { mode, phase: 'reduced' })).findings)
    collected.push(...findings.map(f => ({ ...f, phase: id })))
    await checkLayout(page, id)
    if (spec.checks) {
      collected.push(...await checkSnapshot(page, spec, sharedText))
      entry.checks = spec.checks.length
    }
    entry.completed = true
  } catch (error) {
    entry.completed = false
    collected.push({ severity: 'fail', rule: 'scenario-incomplete', phase: id, element: 'page', message: error.message.split('\n')[0] })
    if (!entry.artifact && page && !page.isClosed()) {
      const path = join(outDir, `scenario-${id}-failure.png`)
      try {
        await page.screenshot({ path, timeout: 2000 })
        entry.artifact = basename(path)
        artifacts[`scenario-${id}`] = path
      } catch { /* preserve the original failure */ }
    }
  } finally {
    await context?.close()
  }
}

try {
  // 1. Desktop opening + full DOM audit + passive content resilience + Stageshow box-fit audit
  {
    const { context, page } = await openContext({ width: desktopW, height: desktopH })
    const openingPath = join(outDir, 'desktop-opening.png')
    await page.screenshot({ path: openingPath })
    artifacts.desktopOpening = openingPath

    const res = await page.evaluate(runPageAudit, { mode, phase: 'desktop' })
    desktopMetrics = res.metrics
    collected.push(...res.findings)

    const deskResil = await page.evaluate(runResilienceAudit, { phase: 'desktop', checkDocOverflow: false })
    collected.push(...deskResil.findings)

    // 1b. Live Keyboard Tab Focus Visibility & Contrast Audit (WCAG 2.2)
    if (mode !== 'stage') {
      await page.evaluate(() => {
        const list = []
        const sel = 'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'
        for (const el of document.querySelectorAll(sel)) {
          if (el.closest('.ss-stage')) continue
          const cs = getComputedStyle(el)
          const pcs = el.parentElement ? getComputedStyle(el.parentElement) : null
          const svgShapes = el instanceof SVGElement ? [...el.querySelectorAll('rect, path, circle, polygon, line')] : []
          const svgChildStroke = svgShapes
            .map((sh) => {
              const scs = getComputedStyle(sh)
              return `${scs.stroke}|${scs.strokeWidth}|${scs.fill}`
            })
            .join(';')
          list.push({
            el,
            outline: `${cs.outlineStyle}|${cs.outlineWidth}|${cs.outlineColor}`,
            boxShadow: cs.boxShadow,
            borderColor: `${cs.borderTopColor}|${cs.borderRightColor}|${cs.borderBottomColor}|${cs.borderLeftColor}`,
            backgroundColor: cs.backgroundColor,
            textDecorationLine: cs.textDecorationLine,
            parentBoxShadow: pcs ? pcs.boxShadow : 'none',
            parentOutline: pcs ? `${pcs.outlineStyle}|${pcs.outlineWidth}|${pcs.outlineColor}` : 'none',
            parentBorderColor: pcs ? `${pcs.borderTopColor}|${pcs.borderRightColor}|${pcs.borderBottomColor}|${pcs.borderLeftColor}` : '',
            svgChildStroke,
          })
        }
        window.__ufFocusBaseline = list
        window.__ufFocusVisited = []
        if (document.activeElement && document.activeElement !== document.body) {
          document.activeElement.blur?.()
        }
        window.scrollTo({ top: 0, behavior: 'instant' })
      })

      const maxTabStops = 32
      let bodyHits = 0
      for (let i = 0; i < maxTabStops; i++) {
        await page.keyboard.press('Tab')
        const step = await page.evaluate((isDark) => {
          const el = document.activeElement
          if (!el || el === document.body || el === document.documentElement) {
            return { done: false, body: true }
          }
          const visited = window.__ufFocusVisited || []
          if (visited.includes(el)) return { done: true }
          visited.push(el)
          window.__ufFocusVisited = visited

          if (el.closest('.ss-stage')) return { done: false, skip: true }
          const r = el.getBoundingClientRect()
          if (r.width < 2 || r.height < 2) return { done: false, skip: true }

          const cs = getComputedStyle(el)
          if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) return { done: false, skip: true }

          const parseRgba = (str) => {
            if (!str || str === 'transparent') return [0, 0, 0, 0]
            const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?\s*\)/)
            if (!m) return null
            return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] === undefined ? 1 : Number(m[4])]
          }
          const composite = (fg, bg) => {
            const a = fg[3]
            return [
              fg[0] * a + bg[0] * (1 - a),
              fg[1] * a + bg[1] * (1 - a),
              fg[2] * a + bg[2] * (1 - a),
              1,
            ]
          }
          const lum = ([rr, gg, bb]) => {
            const f = (c) => {
              const s = c / 255
              return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
            }
            return 0.2126 * f(rr) + 0.7152 * f(gg) + 0.0722 * f(bb)
          }
          const contrastRatio = (c1, c2) => {
            const l1 = lum(c1)
            const l2 = lum(c2)
            return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
          }
          const effectiveBg = (startEl) => {
            const layers = []
            for (let cur = startEl; cur && cur.nodeType === 1; cur = cur.parentElement) {
              const bg = parseRgba(getComputedStyle(cur).backgroundColor)
              if (bg && bg[3] > 0) {
                layers.push(bg)
                if (bg[3] >= 0.99) break
              }
            }
            let base = isDark ? [11, 13, 18, 1] : [255, 255, 255, 1]
            for (let j = layers.length - 1; j >= 0; j--) base = composite(layers[j], base)
            return base
          }
          const labelOf = (node) => {
            const tag = node.tagName.toLowerCase()
            const id = node.id ? `#${node.id}` : ''
            const cls =
              typeof node.className === 'string' && node.className.trim()
                ? '.' + node.className.trim().split(/\s+/).slice(0, 2).join('.')
                : ''
            return `${tag}${id}${cls}`
          }

          const baseline = (window.__ufFocusBaseline || []).find((b) => b.el === el)
          const outlineWidth = parseFloat(cs.outlineWidth) || 0
          const outlineOffset = parseFloat(cs.outlineOffset) || 0
          const outlineColor = parseRgba(cs.outlineColor)
          const hasAutoOutline = cs.outlineStyle === 'auto' && outlineWidth >= 1
          const hasCustomOutline =
            cs.outlineStyle !== 'none' &&
            cs.outlineStyle !== 'auto' &&
            outlineWidth >= 1 &&
            Boolean(outlineColor && outlineColor[3] > 0.1)

          const shadowChanged = baseline ? cs.boxShadow !== baseline.boxShadow && cs.boxShadow !== 'none' : cs.boxShadow !== 'none'
          const borderNow = `${cs.borderTopColor}|${cs.borderRightColor}|${cs.borderBottomColor}|${cs.borderLeftColor}`
          const borderChanged = baseline ? borderNow !== baseline.borderColor : false
          const bgChanged = baseline ? cs.backgroundColor !== baseline.backgroundColor : false
          const underlineChanged = baseline
            ? cs.textDecorationLine !== baseline.textDecorationLine && cs.textDecorationLine.includes('underline')
            : false
          const pcs = el.parentElement ? getComputedStyle(el.parentElement) : null
          const parentBorderNow = pcs ? `${pcs.borderTopColor}|${pcs.borderRightColor}|${pcs.borderBottomColor}|${pcs.borderLeftColor}` : ''
          const parentOutlineNow = pcs ? `${pcs.outlineStyle}|${pcs.outlineWidth}|${pcs.outlineColor}` : 'none'
          const parentFocusWithin = Boolean(
            baseline &&
              pcs &&
              ((pcs.boxShadow !== baseline.parentBoxShadow && pcs.boxShadow !== 'none') ||
                (parentOutlineNow !== baseline.parentOutline && pcs.outlineStyle !== 'none') ||
                parentBorderNow !== baseline.parentBorderColor)
          )
          const svgShapes = el instanceof SVGElement ? [...el.querySelectorAll('rect, path, circle, polygon, line')] : []
          const svgNowParts = svgShapes.map((sh) => {
            const scs = getComputedStyle(sh)
            return { stroke: scs.stroke, strokeWidth: parseFloat(scs.strokeWidth) || 0, fill: scs.fill, key: `${scs.stroke}|${scs.strokeWidth}|${scs.fill}` }
          })
          const svgChildStrokeNow = svgNowParts.map((p) => p.key).join(';')
          const svgBaseParts = (baseline?.svgChildStroke || '').split(';')
          const svgChildFocusChanged = Boolean(
            baseline &&
              svgNowParts.length > 0 &&
              svgChildStrokeNow !== baseline.svgChildStroke &&
              svgNowParts.some((p, idx) => {
                const prev = svgBaseParts[idx] || ''
                if (p.key === prev) return false
                return (p.stroke && p.stroke !== 'none' && p.strokeWidth >= 1) || p.fill !== prev.split('|')[2]
              })
          )

          const txt = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.tagName)
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 42)
          const elLabel = labelOf(el)
          const findings = []

          if (
            !hasAutoOutline &&
            !hasCustomOutline &&
            !shadowChanged &&
            !borderChanged &&
            !bgChanged &&
            !underlineChanged &&
            !parentFocusWithin &&
            !svgChildFocusChanged
          ) {
            findings.push({
              severity: 'fail',
              rule: 'focus-indicator-missing',
              phase: 'desktop',
              element: elLabel,
              message: `keyboard-focused control "${txt}" has no visible focus indicator (outline: ${cs.outlineStyle} ${cs.outlineWidth}); preserve :focus-visible outline or ring`,
            })
          } else if (hasCustomOutline && outlineColor) {
            const adjBg = effectiveBg(outlineOffset < 0 ? el : el.parentElement || el)
            const fg = outlineColor[3] < 0.99 ? composite(outlineColor, adjBg) : outlineColor
            const ratio = contrastRatio(fg, adjBg)
            if (ratio < 3.0) {
              findings.push({
                severity: 'fail',
                rule: 'focus-indicator-low-contrast',
                phase: 'desktop',
                element: elLabel,
                message: `focus ring on "${txt}" has contrast ${ratio.toFixed(2)}:1 (minimum 3.0:1 required against adjacent background)`,
                evidence: {
                  outlineColor: cs.outlineColor,
                  contrast: Number(ratio.toFixed(2)),
                },
              })
            }
          } else if (!hasAutoOutline && shadowChanged) {
            const m = cs.boxShadow.match(/rgba?\([^)]+\)/)
            const ringColor = m ? parseRgba(m[0]) : null
            if (ringColor && ringColor[3] > 0.1) {
              const isInset = /\binset\b/i.test(cs.boxShadow)
              const adjBg = effectiveBg(isInset ? el : el.parentElement || el)
              const fg = ringColor[3] < 0.99 ? composite(ringColor, adjBg) : ringColor
              const ratio = contrastRatio(fg, adjBg)
              if (ratio < 3.0 && !borderChanged && !bgChanged) {
                findings.push({
                  severity: 'fail',
                  rule: 'focus-indicator-low-contrast',
                  phase: 'desktop',
                  element: elLabel,
                  message: `focus shadow ring on "${txt}" has contrast ${ratio.toFixed(2)}:1 (minimum 3.0:1 required against adjacent background)`,
                  evidence: {
                    outlineColor: m[0],
                    contrast: Number(ratio.toFixed(2)),
                  },
                })
              }
            }
          }

          // Warn if a fixed/sticky header obscures the keyboard-focused target (skip intentional skip-to-content links)
          const isSkipLink = el.matches('a.skip-link, a[class*="skip" i]') || /^skip to/i.test(txt)
          const header = document.querySelector('header')
          if (!isSkipLink && header && !header.contains(el)) {
            const hcs = getComputedStyle(header)
            if (hcs.position === 'fixed' || hcs.position === 'sticky') {
              const hr = header.getBoundingClientRect()
              if (hr.height > 12 && hr.top <= 4 && r.top >= -2 && r.top < hr.bottom - 2 && r.bottom > hr.top) {
                findings.push({
                  severity: 'warn',
                  rule: 'focus-obscured-by-sticky',
                  phase: 'desktop',
                  element: elLabel,
                  message: `keyboard-focused control "${txt}" is partially covered by fixed/sticky <header>; add scroll-margin-top`,
                })
              }
            }
          }

          return { done: false, findings }
        }, dark)

        if (step.done) break
        if (step.body) {
          bodyHits++
          if (bodyHits >= 2) break
        }
        if (step.findings?.length) {
          for (const f of step.findings) {
            if (!collected.some((e) => e.rule === f.rule && e.element === f.element)) {
              collected.push(f)
            }
          }
        }
      }

      await page.evaluate(() => {
        delete window.__ufFocusBaseline
        delete window.__ufFocusVisited
        document.activeElement?.blur?.()
        window.scrollTo({ top: 0, behavior: 'instant' })
      })
    }

    await checkLayout(page, 'desktop')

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
      collected.push(...midAudit.findings)

      const endY = Math.max(0, scrollInfo.scrollHeight - scrollInfo.innerHeight)
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), endY)
      await page.waitForTimeout(450)
      const footerPath = join(outDir, 'desktop-footer.png')
      await page.screenshot({ path: footerPath })
      artifacts.desktopFooter = footerPath

      const endAudit = await page.evaluate(runPageAudit, { mode, phase: 'scrolled' })
      for (const f of endAudit.findings) {
        if (!collected.some((e) => e.rule === f.rule && e.element === f.element)) {
          collected.push(f)
        }
      }
    }
    await context.close()
  }

  // 3. Mobile (390x844) capture + overflow, legibility & passive resilience audit
  {
    const { context, page } = await openContext({ width: mobileW, height: mobileH, touch: true })
    const mobOpenPath = join(outDir, 'mobile-opening.png')
    await page.screenshot({ path: mobOpenPath })
    artifacts.mobileOpening = mobOpenPath

    const mobFullPath = join(outDir, 'mobile-full.png')
    await page.screenshot({ path: mobFullPath, fullPage: true })
    artifacts.mobileFull = mobFullPath

    const mobRes = await page.evaluate(runPageAudit, { mode, phase: 'mobile' })
    mobileMetrics = mobRes.metrics
    collected.push(...mobRes.findings)

    const mobResil = await page.evaluate(runResilienceAudit, { phase: 'mobile', checkDocOverflow: false })
    collected.push(...mobResil.findings)
    await context.close()
  }

  // 4. Reduced Motion capture + visibility audit
  {
    const { context, page } = await openContext({ width: desktopW, height: desktopH, reduced: true })
    const redPath = join(outDir, 'reduced-motion.png')
    await page.screenshot({ path: redPath })
    artifacts.reducedMotion = redPath

    const redRes = await page.evaluate(runPageAudit, { mode, phase: 'reduced' })
    collected.push(...redRes.findings)
    await context.close()
  }

  // 5. Active Long/Oversized Content Stress-Test (Desktop 1440 + Mobile 390)
  if (runStress) {
    for (const [label, w, h, shotName, keyName] of [
      ['stress-desktop', desktopW, desktopH, 'desktop-stress.png', 'desktopStress'],
      ['stress-mobile', mobileW, mobileH, 'mobile-stress.png', 'mobileStress'],
    ]) {
      const { context, page } = await openContext({ width: w, height: h, touch: label === 'stress-mobile' })
      const injected = await page.evaluate(injectStressContent, { profiles: stressProfiles })
      if (label === 'stress-desktop') stressSummary.desktopMutations = injected.mutations
      else stressSummary.mobileMutations = injected.mutations
      await page.waitForTimeout(250)

      const stressPath = join(outDir, shotName)
      await page.screenshot({ path: stressPath, fullPage: true })
      artifacts[keyName] = stressPath

      const stressRes = await page.evaluate(runResilienceAudit, { phase: label, checkDocOverflow: true })
      collected.push(...stressRes.findings)

      await checkLayout(page, label)
      await context.close()
    }
  }
  for (const spec of extraSnapshots) await captureScenario(spec)
} catch (error) {
  setupError = error.message.split('\n')[0]
  collected.push({ severity: 'fail', rule: 'audit-incomplete', phase: 'setup', element: 'page', message: setupError })
} finally {
  await browser.close()
}

for (const err of runtimeErrors) {
  collected.unshift({
    severity: 'fail',
    rule: 'runtime-error',
    phase: err.phase,
    element: err.url || 'window',
    message: `${err.type}: ${err.message || err.status}`,
  })
}

const findings = applyPolicy(collected, policy)
const advice = findings.filter(f => f.severity === 'advice')
const fails = findings.filter((f) => f.severity === 'fail')
const warns = findings.filter((f) => f.severity === 'warn')
const gateFailed = fails.length > 0 || (strict && warns.length > 0)

const report = {
  url,
  mode,
  dark,
  policy,
  scenarios,
  mobileMetrics,
  status: gateFailed ? 'failed' : warns.length ? 'passed-with-warnings' : 'passed',
  counts: { fail: fails.length, warn: warns.length, advice: advice.length },
  metrics: desktopMetrics,
  stress: stressSummary,
  artifacts: Object.fromEntries(Object.entries(artifacts).map(([k, v]) => [k, basename(v)])),
  findings,
}

const reportPath = join(outDir, 'audit-report.json')
writeFileSync(reportPath, JSON.stringify(report, null, 2))

console.log(`UIFusion Audit [${mode}${dark ? ', dark' : ''}${runStress ? ', stress' : ''}] -> ${url}`)
console.log(`Fonts (${desktopMetrics?.fontFamilies?.length || 0}): ${(desktopMetrics?.fontFamilies || []).join(', ') || 'none'}`)
console.log(`Body sizes (${desktopMetrics?.bodyFontSizes?.length || 0}): ${(desktopMetrics?.bodyFontSizes || []).map((s) => `${s.px}px`).join(', ') || 'none'}`)
console.log(`Embedded .ss-stage count: ${desktopMetrics?.stageCount || 0}`)
if (runStress) {
  console.log(
    `Stress profiles: ${stressProfiles.join(', ')} (${stressSummary.desktopMutations.length} desktop / ${stressSummary.mobileMutations.length} mobile slots mutated)`
  )
}
for (const item of scenarios) console.log(`Scenario ${item.id}: ${item.completed ? 'sampled' : 'INCOMPLETE'} (${item.width}×${item.height})`)
if (advice.length) console.log(`Style advice (${advice.length}, not gated): ${[...new Set(advice.map(f => f.rule))].join(', ')}`)
console.log(`Report: ${reportPath}`)
console.log(`Shots:  ${Object.values(artifacts).map((p) => basename(p)).join(', ')}`)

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

if (setupError) process.exit(2)
if (gate) {
  if (gateFailed) {
    console.log(`\naudit failed (${fails.length} fail, ${warns.length} warn)`)
    process.exit(1)
  } else {
    console.log(`\naudit passed (${warns.length} warn)`)
  }
}
