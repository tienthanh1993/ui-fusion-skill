import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { execFile } from 'node:child_process'
import { readFileSync, writeFileSync, rmSync, mkdtempSync, existsSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { launch } from '../skills/uifusion/scripts/browser.mjs'
import { runPageAudit } from '../skills/uifusion/scripts/audit-core.mjs'
import { parseAuditArgs, applyPolicy } from '../skills/uifusion/scripts/audit-options.mjs'
import { snapshots } from '../skills/uifusion/scripts/scenarios.mjs'
import { reportResult, rehearsalGate } from '../skills/uifusion/scripts/verification.mjs'
import { lintProject } from '../skills/uifusion/scripts/source-lint.mjs'

const scratch = t => {
  const dir = mkdtempSync(join(tmpdir(), 'uf test '))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
const cli = (name, args) => new Promise(done => {
  execFile(process.execPath, [resolve(`skills/uifusion/scripts/${name}.mjs`), ...args], { timeout: 90000 },
    (error, stdout, stderr) => done({ status: error ? error.code : 0, log: stdout + stderr }))
})
const url = 'http://127.0.0.1:5173/'

test('portable references resolve, main instructions stay compact and package versions match', () => {
  const root = 'skills/uifusion'
  const skill = readFileSync(join(root, 'SKILL.md'), 'utf8')
  const version = JSON.parse(readFileSync('package.json')).version
  assert.ok(skill.includes(`version: "${version}"`))
  assert.ok(skill.split(/\s+/).length < 2000)
  for (const [, path] of skill.matchAll(/\]\(([^)#]+)(?:#[^)]+)?\)/g)) assert.ok(existsSync(join(root, path)), path)
  for (const name of readdirSync(join(root, 'references'))) {
    if (name.endsWith('.md')) assert.ok(skill.includes(`references/${name}`), name)
  }
})

test('policy separates preferences without waiving accessibility, layout or new rules', () => {
  const original = ['copy-em-dash', 'body-size-discipline', 'wcag-contrast', 'layout:control-block-fit', 'future'].map(rule => ({ rule, severity: 'fail' }))
  const product = applyPolicy(original, 'product')
  assert.deepEqual(product.map(f => f.severity), ['advice', 'advice', 'fail', 'fail', 'fail'])
  assert.equal(product[0].houseSeverity, 'fail')
  assert.deepEqual(applyPolicy(original, 'house').map(f => f.severity), Array(5).fill('fail'))
  assert.equal(parseAuditArgs([url]).policy, 'house')
})

test('invalid flags and invalid plans stop before launch', async t => {
  for (const args of [['--widht', '7'], ['--width', '0'], ['--mode', 'mobile'], ['--stress-profile', 'long'], ['--policy', 'none'], ['--out']]) {
    assert.throws(() => parseAuditArgs([url, ...args]))
  }
  const path = join(scratch(t), 'plan.json')
  for (const entry of [{ id: '../x' }, { id: 'a', path: '//example.com/' }, { id: 'a', steps: [{ action: 'execute' }] },
    { id: 'a', width: '390' }, { id: 'a', steps: [{ action: 'press', selector: 'button' }] }, { id: 'a', typo: 1 }, { id: 'reflow' }]) {
    writeFileSync(path, JSON.stringify([entry]))
    assert.throws(() => snapshots(parseAuditArgs([url, '--matrix', '--scenarios', path])))
  }
  writeFileSync(path, '[{"id":"test"},{"id":"test"}]')
  assert.equal((await cli('audit', [url, '--scenarios', path])).status, 2)
})

test('incomplete film or strict errors cannot print a passing rehearsal', () => {
  const complete = { coverage: { status: 'complete' }, findings: ['inspect'] }
  const missed = reportResult({ stages: [{ coverage: { status: 'inconclusive' } }] })
  const strict = reportResult({ stages: [complete], strict: true })
  const ok = reportResult({ stages: [complete] })
  for (const [report, issues, code] of [[missed, 0, 2], [missed, 1, 2], [strict, 0, 1], [ok, 2, 1], [ok, 0, 0]]) {
    const gate = rehearsalGate(report, issues)
    assert.equal(gate.exitCode, code)
    assert.equal(gate.message.includes('rehearsal passed'), code === 0)
  }
})

test('source lint: empty is not a pass and component templates are included', async t => {
  const dir = scratch(t)
  assert.equal((await cli('source-lint', [dir, '--gate'])).status, 2)
  for (const [ext, attr] of [['astro', 'onclick="open()"'], ['svelte', 'on:click={open}'], ['vue', '@click.stop="open"']]) {
    writeFileSync(join(dir, `table.${ext}`), `<tr ${attr}><td>Row</td></tr>\n<tr><td><button ${attr}>Row</button></td></tr>`)
  }
  const report = lintProject(dir)
  assert.equal(report.fileCount, 3)
  assert.deepEqual(report.fails.map(f => f.line), [1, 1, 1])
})

test('scenario checks must be well formed and shared groups must span distinct views', t => {
  const file = join(scratch(t), 'contract.json')
  const opts = parseAuditArgs([url, '--scenarios', file])
  const shared = { selector: '.state', sameText: 'booking-status' }
  for (const checks of [null, [], {}, [null], [shared], [shared, shared],
    [{ selector: '', visibleCount: 0 }], [{ selector: 'button', visibleCount: '1' }],
    [{ selector: 'button', visibleCount: -1 }], [{ selector: 'button', visibleCount: 1.5 }],
    [{ selector: 'button', visibleCount: 1, text: 'Save' }], [{ selector: 'button', typo: 1 }],
    [{ selector: 'main', text: ' ' }], [{ selector: 'main', sameText: 'bad key' }]]) {
    writeFileSync(file, JSON.stringify([{ id: 'list', checks }]))
    assert.throws(() => snapshots(opts), /check|sameText|visibleCount/)
  }
  writeFileSync(file, JSON.stringify([{ id: 'list', checks: [shared] }, { id: 'detail', checks: [shared] }]))
  assert.equal(snapshots(opts).length, 2)
})

// No remote assets or app server required. Good and broken routes share the same
// base document so that additional states must be exercised to see the failures.
const fixture = `<!doctype html><html lang="vi"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#ffffff"><title>Danh sách</title>
  <style>
    body { background: white; color: #171717; margin: 16px; font: 16px/1.5 system-ui }
    button, input { font: inherit; padding: 6px; color: black; background: white }
    .mobile { display:none }
    #bottom { position:relative; margin-top:1100px; background:#111; height:70px }
    #bottom span { color:white; background:#ffffff20; position:absolute; top:4px; left:8px }
    @media(max-width:430px){.mobile { display:block; color:oklch(90% 0.01 90) }}
    @media(max-width:330px){#break { width:420px; height:24px; background: red }}
  </style></head><body>
  <main><h1>Đơn hàng</h1><p>Hôm nay — thứ Ba</p><button id="show">Mở</button>
  <div id="bottom"><span>19 ms</span></div></main>
  <dialog aria-label="Tìm"><label for="q">Từ khóa</label><input id="q"><p id="answer"></p>
    <button id="close">Đóng</button></dialog>
  <script>
    const dialog = document.querySelector('dialog')
    document.querySelector('#show').onclick = () => dialog.showModal()
    document.querySelector('#q').oninput = event => document.querySelector('#answer').textContent = event.target.value
    if (location.pathname === '/broken') {
      document.documentElement.removeAttribute('lang')
      document.title = ''
      document.querySelector('main').insertAdjacentHTML('beforeend',
        '<div id="break">Wide element</div><p class="mobile">Chỉ hiện trên điện thoại</p><input class="mobile">' +
        '<img width="12" height="12" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==">' +
        '<button aria-hidden="true">Ẩn</button><button tabindex="2" aria-describedby="unknown">Mục</button>')
      dialog.removeAttribute('aria-label')
    }
    if (location.pathname.startsWith('/booking-')) {
      const broken = location.pathname === '/booking-broken'
      const status = broken ? 'Private alternative' : 'Approved'
      document.querySelector('main').insertAdjacentHTML('beforeend',
        '<section aria-label="B42"><p id="state">  Booking   ' + status + '</p>' +
        '<button class="change">Edit</button><button class="change" hidden>Edit</button>' +
        (broken ? '<button class="change">Change time</button><p class="promo">Unrelated offer</p><p id="empty" style="min-height:1em"></p>' : '') +
        '</section>')
    }
    if (location.pathname === '/rtl') {
      document.documentElement.dir = 'rtl'
      document.documentElement.lang = 'ar'
      document.querySelector('h1').textContent = navigator.language + ' مرحبا'
    }
  </script></body></html>`

async function run(t, route, plan, flags = []) {
  const dir = scratch(t)
  const server = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end(fixture)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const planPath = join(dir, 'states.json')
  writeFileSync(planPath, JSON.stringify(plan))
  const result = await cli('audit', ['--out', dir, `http://127.0.0.1:${server.address().port}/${route}`,
    '--mode', 'workspace', '--policy', 'product', '--wait', '0', '--ready', 'main', '--scenarios', planPath,
    '--no-stress', '--gate', ...flags])
  const json = join(dir, 'audit-report.json')
  assert.ok(existsSync(json), result.log)
  const report = JSON.parse(readFileSync(json, 'utf8'))
  for (const file of Object.values(report.artifacts)) assert.ok(existsSync(join(dir, file)), file)
  return { ...result, report }
}

const open = { action: 'click', selector: '#show' }
const view = { action: 'visible', selector: 'dialog' }
test('clean multilingual app: matrix + input + focus + dismissal + RTL locale under strict product policy', async t => {
  const { status, log, report } = await run(t, '', [
    { id: 'query', touch: true, width: 390, height: 844, locale: 'vi-VN', steps: [open, view,
      { action: 'fill', selector: '#q', value: 'Tiếng Việt' }, { action: 'contains', selector: '#answer', value: 'Tiếng Việt' },
      { action: 'focused', selector: '#q' }] },
    { id: 'dismiss', reduced: true, steps: [open, view, { action: 'press', selector: '#q', value: 'Escape' },
      { action: 'hidden', selector: 'dialog' }, { action: 'focused', selector: '#show' }] },
    { id: 'rtl', path: '/rtl', locale: 'ar-EG', steps: [{ action: 'contains', selector: 'h1', value: 'ar-EG مرحبا' }] },
  ], ['--matrix', '--strict'])
  assert.equal(status, 0, log)
  assert.equal(report.status, 'passed')
  assert.ok(report.findings.some(f => f.rule === 'copy-em-dash' && f.severity === 'advice'))
  assert.equal(report.scenarios.length, 7)
  assert.ok(report.scenarios.every(s => s.completed && s.metrics.checkedContrastNodes > 0))
  assert.equal(report.scenarios[0].metrics.viewport.width, 320)
  assert.ok(report.scenarios.find(s => s.id === 'forced')?.forcedColors)
})

test('mobile-only, reflow, semantics and post-click faults fail; a bad step cannot pass or skip later scenarios', async t => {
  const { status, report, log } = await run(t, 'broken', [
    { id: 'narrow', width: 320 },
    { id: 'wrong', steps: [open, view, { action: 'focused', selector: '#close' }] },
    { id: 'open', steps: [open, view] },
  ])
  assert.equal(status, 1, log)
  const hit = (rule, phase) => report.findings.some(f => f.rule === rule && f.phase === phase)
  for (const rule of ['document-language', 'document-title', 'hidden-tab-stop', 'positive-tabindex', 'aria-reference', 'image-alt']) {
    assert.ok(hit(rule, 'desktop'), `${rule}: ${log}`)
  }
  for (const rule of ['wcag-contrast', 'form-input-unlabeled']) {
    assert.ok(hit(rule, 'mobile') && !hit(rule, 'desktop'), log)
  }
  assert.ok(!hit('horizontal-overflow', 'mobile') && hit('horizontal-overflow', 'narrow'), log)
  assert.ok(hit('scenario-incomplete', 'wrong') && hit('dialog-missing-accessible-name', 'open'), log)
  assert.deepEqual(report.scenarios.map(s => s.completed), [true, false, true])
})

const bookingChecks = [
  { selector: '.change', visibleCount: 1 },
  { selector: '.promo', visibleCount: 0 },
  { selector: '#state', sameText: 'b42-state' },
]

test('related screens agree on rendered text and ignore hidden duplicate controls', async t => {
  const { status, log, report } = await run(t, '', [
    { id: 'list', path: '/booking-list', checks: [...bookingChecks, { selector: '#state', text: 'Booking Approved' }] },
    { id: 'detail', path: '/booking-detail', width: 390, checks: bookingChecks },
  ])
  assert.equal(status, 0, log)
  assert.deepEqual(report.scenarios.map(s => s.checks), [4, 3])
})

test('related screens flag repeated actions, stray panels and stale text without exposing values', async t => {
  const { status, log, report } = await run(t, '', [
    { id: 'list', path: '/booking-list', checks: bookingChecks },
    { id: 'wrong', path: '/booking-broken', checks: [...bookingChecks,
      { selector: '#state', text: 'Private expected' }, { selector: '.missing', text: 'Missing' },
      { selector: '.change', text: 'Edit' }, { selector: '#empty', text: 'Empty' }] },
    { id: 'detail', path: '/booking-detail', checks: bookingChecks },
  ])
  assert.equal(status, 1, log)
  assert.ok(report.scenarios.every(s => s.completed))
  const issues = report.findings.filter(f => f.rule.startsWith('ui-'))
  assert.ok(issues.every(f => f.phase === 'wrong' && f.severity === 'fail'))
  assert.equal(issues.filter(f => f.rule === 'ui-visible-count').length, 4, log)
  assert.equal(issues.filter(f => f.rule === 'ui-text-mismatch').length, 3, log)
  assert.match(log, /b42-state differs from scenario list/)
  assert.doesNotMatch(log + JSON.stringify(issues), /Private alternative|Private expected/)
})

test('native select contrast covers the closed value and popup CSS across theme switches', async t => {
  const browser = await launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ colorScheme: 'light' })
  await page.setContent(`<!doctype html><style>
    :root { color-scheme: light dark; color: CanvasText; background: Canvas }
    #value { color: inherit; background: white }
    #menu option, #group optgroup { color: white; background: Field }
    .bad { color: white; background: white }
  </style>
  <select id="value" aria-label="Region"><option>East</option></select>
  <select id="menu" aria-label="Service"><option>Proxy</option></select>
  <select id="group" aria-label="Team"><optgroup label="Ops"><option>Blue</option></optgroup></select>
  <select id="native" aria-label="Mode"><option>Auto</option><option class="bad" disabled>Off</option>
    <option class="bad" hidden>Hidden</option><optgroup disabled label="Locked"><option class="bad">Also off</option></optgroup>
  </select>
  <select class="bad" aria-label="Hidden" hidden><option>Hidden</option></select>
  <select class="bad" aria-label="Locked" disabled><option>Locked</option></select>`)
  const failures = async phase => {
    const { findings } = await page.evaluate(runPageAudit, { mode: 'workspace', phase })
    return findings.filter(f => f.rule === 'wcag-contrast' || f.rule === 'select-option-contrast')
      .map(f => [f.rule, f.element])
  }
  assert.deepEqual(await failures('desktop'), [
    ['select-option-contrast', 'select#menu option'], ['select-option-contrast', 'select#group optgroup'],
  ])
  await page.emulateMedia({ colorScheme: 'dark' })
  assert.deepEqual(await failures('mobile'), [['wcag-contrast', 'select#value']])
})

test('workspace selects keep opaque, readable menu colors and native selection in either system scheme', async t => {
  const browser = await launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  const css = readFileSync('live-tests/02-live-workspace/src/styles.css', 'utf8')
  await page.setContent(`<!doctype html><style>${css}</style>` +
    ['mr-env-select', 'mr-pagesize-select', 'mr-input'].map(cls => `
      <select class="${cls}" aria-label="${cls}"><optgroup label="Region">
        <option>East</option><option>West</option>
      </optgroup></select>`).join(''))
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme })
    const { findings } = await page.evaluate(runPageAudit, { mode: 'workspace' })
    assert.deepEqual(findings.filter(f => f.rule.includes('contrast')), [])
    assert.ok(await page.locator('select, option, optgroup').evaluateAll(nodes => nodes.every(node => {
      const css = getComputedStyle(node)
      return css.colorScheme === 'dark' && css.backgroundColor.startsWith('rgb(') && css.color !== css.backgroundColor
    })))
  }
  const select = page.locator('.mr-env-select')
  await select.press('w')
  assert.equal(await select.inputValue(), 'West')
})

test('documented select colors follow the app override, system theme and forced colors', async t => {
  const guide = readFileSync('skills/uifusion/references/forms-modals-controls.md', 'utf8')
  const css = guide.split('### Native selects in light and dark themes')[1].split('```css')[1].split('```')[0]
  const browser = await launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await page.setContent(`<!doctype html><style>${css}</style>
    <select aria-label="Region"><optgroup label="Regions">
      <option>East</option><option selected>West</option>
    </optgroup></select>`)
  for (const colorScheme of ['light', 'dark']) {
    for (const theme of ['auto', 'light', 'dark', 'forced']) {
      await page.emulateMedia({ colorScheme, forcedColors: theme === 'forced' ? 'active' : 'none' })
      await page.evaluate(value => { document.documentElement.dataset.theme = value }, theme)
      const { findings, metrics } = await page.evaluate(runPageAudit, { mode: 'workspace' })
      assert.deepEqual(findings.filter(f => f.rule.includes('contrast')), [])
      assert.equal(metrics.checkedContrastNodes, 4)
      const active = theme === 'light' || theme === 'dark' ? theme : colorScheme
      const darkField = await page.locator('select').evaluate(el => {
        const style = getComputedStyle(el)
        return parseInt(style.backgroundColor.match(/\d+/)[0]) < parseInt(style.color.match(/\d+/)[0])
      })
      assert.equal(darkField, active === 'dark', `${colorScheme} OS, ${theme} theme`)
      assert.equal(await page.locator('select').inputValue(), 'West')
    }
  }
})
