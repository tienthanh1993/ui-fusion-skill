// Unified UIFusion Playwright Audit & Capture CLI
// Captures desktop opening, scrolled sections, mobile (390x844), reduced motion,
// and active long/oversized content stress renders (desktop-stress & mobile-stress),
// runs fused Gemini Frontend Design + Stageshow layout + keyboard focus + data UX + content resilience checks.
//
// Usage:
//   node skills/uifusion/scripts/audit.mjs <url> [options]
//     --out <dir>            Output directory for screenshots + audit-report.json (default: shots/audit)
//     --mode <mode>          hero (default) | workspace | stage
//     --width <px>           Desktop viewport width (default: 1440)
//     --height <px>          Desktop viewport height (default: 900)
//     --mobile <px>          Mobile viewport width (default: 390, height 844)
//     --dark                 Emulate prefers-color-scheme: dark
//     --no-stress            Skip active long/oversized content stress-test (enabled by default for hero/workspace)
//     --stress-profile <csv> Comma-separated profiles: unbroken,long-copy,numbers,vi-i18n (default: all four)
//     --gate                 Exit 1 if any FAIL finding occurs (prints `audit passed` on 0)
//     --strict               Treat WARN findings as gate failures too
//     --wait <ms>            Extra settle wait after load/fonts (default: 650)
//     --help                 Show usage

import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve, join, basename } from 'node:path'
import { launch } from './browser.mjs'
import { runPageAudit } from './audit-core.mjs'
import { auditLayout } from './layout-core.mjs'
import { injectStressContent, runResilienceAudit } from './stress-core.mjs'

const args = process.argv.slice(2)
if (!args.length || args.includes('--help') || args.includes('-h')) {
  console.log(
    `Usage: node audit.mjs <url> [--out shots/audit] [--mode hero|workspace|stage] [--width 1440] [--height 900] [--mobile 390] [--dark] [--no-stress] [--stress-profile unbroken,long-copy,numbers,vi-i18n] [--gate] [--strict] [--wait 650]`
  )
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
const runStress = !has('--no-stress') && mode !== 'stage'
const stressProfiles = flag('--stress-profile', 'unbroken,long-copy,numbers,vi-i18n')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
const gate = has('--gate')
const strict = has('--strict')
const settleMs = Number(flag('--wait', '650'))

mkdirSync(outDir, { recursive: true })

const browser = await launch()
const allFindings = []
const runtimeErrors = []
const artifacts = {}
let desktopMetrics = null
const stressSummary = {
  enabled: runStress,
  profiles: stressProfiles,
  desktopMutations: [],
  mobileMutations: [],
}

async function openContext({ width, height, reducedMotion = false }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    colorScheme: dark ? 'dark' : 'light',
    reducedMotion: reducedMotion ? 'reduce' : 'no-preference',
  })
  const page = await context.newPage()
  let sawFavicon404 = false
  let sawOtherHttp404 = false
  const pending404Console = []
  page.on('response', (res) => {
    if (res.status() >= 400) {
      if (/favicon\.ico/i.test(res.url())) {
        sawFavicon404 = true
      } else {
        if (res.status() === 404) sawOtherHttp404 = true
        runtimeErrors.push({ type: 'http-error', status: res.status(), url: res.url() })
      }
    }
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text()
      if (/Failed to load resource:.*404/i.test(txt)) {
        pending404Console.push(txt)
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
  if (pending404Console.length && sawOtherHttp404) {
    for (const txt of pending404Console) {
      if (!/favicon\.ico/i.test(txt)) runtimeErrors.push({ type: 'console.error', message: txt })
    }
  }
  return { context, page }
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
    allFindings.push(...res.findings)

    const deskResil = await page.evaluate(runResilienceAudit, { phase: 'desktop', checkDocOverflow: false })
    allFindings.push(...deskResil.findings)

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
            if (!allFindings.some((e) => e.rule === f.rule && e.element === f.element)) {
              allFindings.push(f)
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
      for (const f of endAudit.findings) {
        if (!allFindings.some((e) => e.rule === f.rule && e.element === f.element)) {
          allFindings.push(f)
        }
      }
    }
    await context.close()
  }

  // 3. Mobile (390x844) capture + overflow, legibility & passive resilience audit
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

    const mobResil = await page.evaluate(runResilienceAudit, { phase: 'mobile', checkDocOverflow: false })
    allFindings.push(...mobResil.findings)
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

  // 5. Active Long/Oversized Content Stress-Test (Desktop 1440 + Mobile 390)
  if (runStress) {
    for (const [label, w, h, shotName, keyName] of [
      ['stress-desktop', desktopW, desktopH, 'desktop-stress.png', 'desktopStress'],
      ['stress-mobile', mobileW, mobileH, 'mobile-stress.png', 'mobileStress'],
    ]) {
      const { context, page } = await openContext({ width: w, height: h })
      const injected = await page.evaluate(injectStressContent, { profiles: stressProfiles })
      if (label === 'stress-desktop') stressSummary.desktopMutations = injected.mutations
      else stressSummary.mobileMutations = injected.mutations
      await page.waitForTimeout(250)

      const stressPath = join(outDir, shotName)
      await page.screenshot({ path: stressPath, fullPage: true })
      artifacts[keyName] = stressPath

      const stressRes = await page.evaluate(runResilienceAudit, { phase: label, checkDocOverflow: true })
      allFindings.push(...stressRes.findings)

      const stressLayout = await page.evaluate(
        ({ fnStr }) => {
          const fn = new Function(`return (${fnStr})`)()
          return fn(document.body)
        },
        { fnStr: auditLayout.toString() }
      )
      for (const lf of stressLayout.findings) {
        allFindings.push({
          severity: 'fail',
          rule: `layout:${lf.rule}`,
          phase: label,
          element: lf.element,
          message: lf.message,
          evidence: lf.evidence,
        })
      }
      await context.close()
    }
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
  stress: stressSummary,
  artifacts: Object.fromEntries(Object.entries(artifacts).map(([k, v]) => [k, basename(v)])),
  findings: allFindings,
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

if (gate) {
  if (gateFailed) {
    console.log(`\naudit failed (${fails.length} fail, ${warns.length} warn)`)
    process.exit(1)
  } else {
    console.log(`\naudit passed (${warns.length} warn)`)
  }
}
