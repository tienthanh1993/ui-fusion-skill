// Extra snapshots are opt-in. No page-supplied code, selectors or filenames are
// read from the site. Only run a reviewed plan against a disposable test app.
import { readFileSync } from 'node:fs'

const object = value => value && typeof value === 'object' && !Array.isArray(value)
const string = value => typeof value === 'string' && value.trim().length > 0
const dimensions = value => Number.isInteger(value) && value >= 1 && value <= 8192
const actions = ['click', 'fill', 'press', 'visible', 'hidden', 'focused', 'contains']
const fields = ['id', 'path', 'mode', 'width', 'height', 'touch', 'locale', 'scheme', 'reduced', 'ready', 'steps']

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
  for (const [i, entry] of plan.entries()) {
    const at = `scenario ${i + 1}`
    if (!object(entry) || !string(entry.id) || !/^[a-z][a-z0-9-]{0,47}$/.test(entry.id) || result.some(s => s.id === entry.id)) {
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
    result.push(spec)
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
