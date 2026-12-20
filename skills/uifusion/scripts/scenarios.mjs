// Extra snapshots are opt-in. No page-supplied code, selectors or filenames are
// read from the site. Only run a reviewed plan against a disposable test app.
import { readFileSync } from 'node:fs'

const object = value => value && typeof value === 'object' && !Array.isArray(value)
const string = value => typeof value === 'string' && value.trim().length > 0
const dimensions = value => Number.isInteger(value) && value >= 1 && value <= 8192
const actions = ['click', 'fill', 'press', 'visible', 'hidden', 'focused', 'contains']
const fields = ['id', 'path', 'mode', 'width', 'height', 'touch', 'locale', 'scheme', 'reduced', 'ready', 'steps', 'checks']

const slug = value => string(value) && /^[a-z][a-z0-9-]{0,47}$/.test(value)
const normalize = text => text.trim().replace(/\s+/gu, ' ')

function validateChecks(spec, groups, at) {
  if (!Array.isArray(spec.checks) || !spec.checks.length) throw new Error(`${at}: expected non-empty checks`)
  for (const [index, check] of spec.checks.entries()) {
    const label = `${at} check ${index + 1}`
    if (!object(check) || !string(check.selector) || Object.keys(check).length !== 2) {
      throw new Error(`${label}: expected selector and one of visibleCount, text or sameText`)
    }
    if ('visibleCount' in check && Number.isSafeInteger(check.visibleCount) && check.visibleCount >= 0) continue
    if ('text' in check && string(check.text)) continue
    if (!slug(check.sameText)) throw new Error(`${label}: invalid visibleCount, text or sameText`)
    const ids = groups.get(check.sameText) ?? new Set()
    if (ids.has(spec.id)) throw new Error(`${label}: use a sameText group once per scenario`)
    ids.add(spec.id)
    groups.set(check.sameText, ids)
  }
}

function validateStep(step, at) {
  if (!object(step) || !actions.includes(step.action) || !string(step.selector)) {
    throw new Error(`${at}: expected action (${actions.join(', ')}) and selector`)
  }
  const needsValue = ['fill', 'press', 'contains'].includes(step.action)
  if (Object.keys(step).some(k => !['action', 'selector', 'value'].includes(k)) ||
      (needsValue ? (step.action === 'fill' ? typeof step.value !== 'string' : !string(step.value)) : 'value' in step)) {
    throw new Error(`${at}: ${step.action} requires selector${needsValue ? ' and string value' : ' only'}`)
  }
}

export function snapshots(options) {
  const { url, mode, desktopW, desktopH, mobileW, mobileH, dark, ready } = options
  const base = { url, mode, width: desktopW, height: desktopH, scheme: dark ? 'dark' : 'light', ready }
  const result = []
  if (options.matrix) {
    result.push(
      { ...base, id: 'reflow', width: 320, height: 800, touch: true },
      { ...base, id: 'tablet', width: 768, height: 1024, touch: true },
      { ...base, id: 'spacing', width: mobileW, height: mobileH, touch: true, textSpacing: true },
      { ...base, id: 'forced', forcedColors: true },
    )
  }
  if (!options.scenarios) return result
  const target = new URL(url)
  if (target.protocol === 'file:') throw new Error('--scenarios needs an HTTP(S) test server')
  const plan = JSON.parse(readFileSync(options.scenarios, 'utf8').replace(/^\uFEFF/, ''))
  if (!Array.isArray(plan) || !plan.length) throw new Error('Expected a non-empty JSON array of scenarios')
  const groups = new Map()
  for (const [i, entry] of plan.entries()) {
    const at = `scenario ${i + 1}`
    if (!object(entry) || !slug(entry.id) || result.some(s => s.id === entry.id)) {
      throw new Error(`${at}: use a unique lowercase slug id (1–48 characters)`)
    }
    for (const key of Object.keys(entry)) {
      if (!fields.includes(key)) throw new Error(`${at}: unknown field ${key}`)
    }
    const spec = { ...base, ...entry }
    if (!dimensions(spec.width) || !dimensions(spec.height)) throw new Error(`${at}: invalid width/height`)
    if (!['hero', 'workspace', 'stage'].includes(spec.mode) || !['light', 'dark'].includes(spec.scheme)) {
      throw new Error(`${at}: invalid mode/scheme`)
    }
    for (const key of ['touch', 'reduced']) {
      if (key in entry && typeof spec[key] !== 'boolean') throw new Error(`${at}: ${key} must be boolean`)
    }
    for (const key of ['path', 'locale', 'ready']) {
      if (key in entry && !string(spec[key])) throw new Error(`${at}: invalid ${key}`)
    }
    if (spec.locale) spec.locale = new Intl.Locale(spec.locale).toString()
    if (spec.path) {
      const dest = new URL(spec.path, target)
      if (dest.origin !== target.origin || dest.username || dest.password) throw new Error(`${at}: expected a same-origin path`)
      spec.url = dest.href
    }
    if ('steps' in spec && !Array.isArray(spec.steps)) throw new Error(`${at}: steps must be an array`)
    spec.steps?.forEach((step, index) => validateStep(step, `${at} step ${index + 1}`))
    if ('checks' in spec) validateChecks(spec, groups, at)
    result.push(spec)
  }
  for (const [key, ids] of groups) {
    if (ids.size < 2) throw new Error(`sameText ${key}: include at least two distinct scenarios`)
  }
  return result
}

export async function prepareSnapshot(page, spec) {
  if (spec.textSpacing) {
    await page.addStyleTag({ content: `
      body, body * { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }
      p { margin-block-end: 2em !important }
    ` })
    const applied = await page.evaluate(() => {
      const s = getComputedStyle(document.body)
      const px = parseFloat(s.fontSize)
      return !px || (parseFloat(s.lineHeight) >= px * 1.5 - .01 && parseFloat(s.letterSpacing) >= px * .12 - .01 && parseFloat(s.wordSpacing) >= px * .16 - .01)
    })
    if (!applied) throw new Error('Text spacing overrides not applied; check CSP and the cascade')
  }
  if (spec.steps) {
    const requireOrigin = () => {
      if (new URL(page.url()).origin !== new URL(spec.url).origin) throw new Error('Scenario left the test origin')
    }
    requireOrigin()
    for (const [index, { action, selector, value }] of spec.steps.entries()) {
      const target = page.locator(selector)
      try {
        switch (action) {
          case 'visible': case 'hidden': await target.waitFor({ state: action }); break
          case 'click': await target.click(); break
          case 'press': await target.press(value); break
          case 'fill': await target.fill(value); break
          case 'contains':
            await target.filter({ hasText: value }).waitFor({ state: 'visible' })
            if (!(await target.innerText()).toLowerCase().includes(value.toLowerCase())) throw new Error('Text not visible')
            break
          case 'focused':
            await target.waitFor({ state: 'visible' })
            if (!await target.evaluate(el => el.matches(':focus'))) throw new Error('Expected focus on target')
            break
        }
        requireOrigin()
      } catch (error) {
        // Do not echo the scenario input value (or Playwright's action log).
        throw new Error(`Step ${index + 1} (${action} ${selector}) failed: ${error.name}`)
      }
    }
  }
  await page.evaluate(async () => {
    await document.fonts?.ready
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
}

// Check the settled view, never replaying actions. Compare only explicitly named
// facts in this audit. Keep their rendered and expected text out of diagnostics.
export async function checkSnapshot(page, spec, shared) {
  const findings = []
  for (const [index, check] of spec.checks.entries()) {
    const element = `check ${index + 1}`
    const fail = (rule, message) => findings.push({ severity: 'fail', rule, phase: spec.id, element, message })
    let sample
    try {
      if (new URL(page.url()).origin !== new URL(spec.url).origin) throw new Error('Origin changed')
      const visible = page.locator(check.selector).and(page.locator(':visible'))
      sample = await visible.evaluateAll((nodes, readText) => ({
        count: nodes.length,
        text: readText && nodes.length === 1 ? nodes[0].innerText : undefined,
      }), check.visibleCount === undefined)
    } catch {
      throw new Error(`Unable to sample ${element}; check the selector and test origin`)
    }
    const expected = check.visibleCount ?? 1
    if (sample.count !== expected) {
      fail('ui-visible-count', `Expected ${expected} visible matches, found ${sample.count}`)
      continue
    }
    if (check.visibleCount !== undefined) continue
    if (!string(sample.text)) {
      fail('ui-text-mismatch', 'Expected non-empty rendered text')
      continue
    }
    const actual = normalize(sample.text)
    if (check.text !== undefined) {
      if (actual !== normalize(check.text)) fail('ui-text-mismatch', 'Rendered text differs from the expected text')
      continue
    }
    const reference = shared.get(check.sameText)
    if (!reference) shared.set(check.sameText, { id: spec.id, text: actual })
    else if (actual !== reference.text) {
      fail('ui-text-mismatch', `Group ${check.sameText} differs from scenario ${reference.id}`)
    }
  }
  return findings
}
