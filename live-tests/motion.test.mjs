import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { execFile, spawnSync } from 'node:child_process'
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { crc32, deflateSync, inflateSync } from 'node:zlib'
// PNG fixtures below are images only, never motion coverage.
import { join, resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { cadence, coverage, instrumentationSource, reportResult, rehearsalGate } from '../skills/uifusion/scripts/verification.mjs'
import { motionDiagnostics, probeInterval, recordTiming } from '../skills/uifusion/scripts/motion-diagnostics.mjs'
import { watchMotion } from '../skills/uifusion/scripts/motion-watch.mjs'

// Unit inputs exercise the math, never substitute for actual Chrome evidence.
const trace = times => times.map(t => ({ t, end: 100 + t, raf: 99 + t, items: [[1, 'box']] }))

test('gaps remain wall-time failures at slow speed; no items means no motion evidence', () => {
  const frames = trace([0, 16, 32, 48, 1008, 1024, 1040])
  const sample = coverage(frames, { slow: 4, requestedMs: 1040 })
  assert.equal(sample.status, 'inconclusive')
  assert.equal(sample.durationMs, 260)
  assert.equal(sample.skippedGaps, 1)
  assert.equal(sample.maxGapMs, 960)
  assert.equal(sample.medianMs, 16)
  assert.equal(cadence(trace([0, 10, 20, 36])).status, 'complete') // 1.6× exactly
  assert.equal(cadence(trace([0, 10, 20, 37])).status, 'inconclusive')
  for (const times of [[0, 16, 32], [0, 45, 90, 135], [0, 1, 1, 2], [1, 2, NaN, 5]]) {
    assert.equal(coverage(trace(times)).status, 'inconclusive')
  }
  const callbacks = [0, 16, 32, 48, 64].map(t => ({ t }))
  assert.equal(cadence(callbacks).status, 'complete')
  assert.equal(coverage(callbacks).status, 'inconclusive')
  assert.equal(cadence(callbacks, { requestedMs: 500, slow: 4 }).status, 'inconclusive')
})

test('one gap can overlap two phases; startup does not cover a missing tail', () => {
  const frames = trace([0, 16, 32, 48, 848, 864, 880, 896])
  const options = { start: 130, stop: 1000, slow: 2, phases: [
    { phase: 'geometry', start: 140, stop: 170, label: 'open' },
    { phase: 'screenshot', start: 170, stop: 910, label: 'open' },
  ] }
  const info = motionDiagnostics({ frames }, options)
  assert.equal(info.native.maxGapMs, 800)
  assert.equal(info.windowMs, 870)
  assert.equal(info.sceneMs, 435)
  assert.equal(info.callbacks, 6)
  assert.equal(info.gaps.length, 1)
  assert.deepEqual(info.gaps[0].phases, ['geometry', 'screenshot'])
  assert.deepEqual(info.gaps[0].shots, ['open'])
  assert.equal(info.totals.screenshot.overlaps, 1)
  assert.equal(info.totals.geometry.elapsedMs, 30)
  const startup = trace(Array.from({ length: 61 }, (_, i) => i * 16))
  const lateStop = motionDiagnostics({ frames: startup }, { start: 900, stop: 1500, slow: 1 })
  assert.equal(lateStop.tailMs, 440)
  assert.match(lateStop.reasons.join(' '), /boundary/)
})

test('native scheduling and post-read gaps cannot cancel each other out', () => {
  const frames = trace([0, 16, 32, 48, 64, 80])
  frames[0].raf -= 32
  const timing = motionDiagnostics({ frames }, { start: 100, stop: 184, slow: 1 })
  assert.equal(coverage(frames).status, 'complete')
  assert.equal(timing.native.status, 'inconclusive')
  assert.equal(timing.gaps[0].rafMs, 48)
  assert.equal(timing.gaps[0].sampleMs, 16)
  const broken = reportResult({ stages: [{ coverage: timing.native, findings: ['framing: bad'] }], strict: true })
  assert.equal(rehearsalGate(broken, 1).exitCode, 2)
})

test('full rehearsal gate requires each stage to have geometry inside its own post-wait window', () => {
  const times = [0, 16, 32, 48, 64, 80, 96, 112, 128, 144]
  const frames = trace(times)
  const options = { requestedMs: 128, slow: 2, window: { start: 180, stop: 232 } }
  for (const f of frames) if (f.end >= options.window.start) f.items = []
  const gate = (...samples) => rehearsalGate(reportResult({ stages: samples.map(coverage => ({ coverage })) }), 0)
  const empty = coverage(frames, options)
  assert.equal(empty.frames, times.length)
  assert.equal(empty.skippedGaps, 0)
  assert.equal(empty.geometryFramesInWindow, 0)
  assert.match(empty.reasons.join(' '), /visible geometry.*capture window/)
  assert.equal(gate(empty).exitCode, 2)
  assert.doesNotMatch(gate(empty).message, /rehearsal passed/)
  frames[6].items = [[1, 'box']]
  const visible = coverage(frames, options)
  assert.equal(visible.geometryFramesInWindow, 1)
  assert.equal(gate(visible).exitCode, 0)
  assert.equal(gate(visible, empty).exitCode, 2)
  // Regressions in startup cadence remain failures even after a good hold.
  frames[0].t -= 800
  assert.equal(gate(coverage(frames, options)).exitCode, 2)
})

test('probe requests the same nominal scene spans as the Kestrel captures', () => {
  assert.equal(probeInterval({ count: 14, every: 800, slow: 1 }), 10400)
  assert.equal(probeInterval({ count: 10, every: 1000, slow: 2 }), 18000)
  assert.equal(probeInterval({ states: true, statesFor: 10000, count: 1, slow: 1 }), 10000)
  for (const count of [1, NaN, 1e20]) assert.throws(() => probeInterval({ count, every: 500, slow: 1 }))
})

test('injected probe locks actual DOM identity, does not walk descendants and rejects substituted clocks', () => {
  const root = () => ({ matches: () => true, getBoundingClientRect: () => ({ width: 100, height: 100 }),
    setAttribute() {}, getAttribute: () => 'same label', isConnected: true, dataset: { mark: 'check' } })
  for (const change of ['replace', 'clock']) {
    let stage = root()
    const queue = []
    const target = { requestAnimationFrame: fn => queue.push(fn), performance: { now: () => 123 },
      document: { querySelectorAll: () => [stage] }, getComputedStyle: () => ({}) }
    target.window = target
    runInNewContext(instrumentationSource(recordTiming, '#demo'), target)
    queue.shift()(1) // discovery
    const state = target.__ssVerification
    state.locked = ['stage-1']
    assert.equal(state.stages['stage-1'].frames.length, 0)
    for (const fn of queue.splice(0)) fn(2)
    const frame = state.stages['stage-1'].frames[0]
    assert.equal(frame.raf, 2)
    assert.equal(frame.mark, 'check')
    assert.equal('items' in frame, false)
    if (change === 'replace') stage = root()
    else target.requestAnimationFrame = () => { throw new Error('must not use virtual callbacks') }
    for (const fn of queue.splice(0)) fn(3)
    assert.equal(state.stopped, true)
    assert.match(state.errors.join(' '), change === 'replace' ? /replaced/ : /clock/)
  }
})

test('motion observer reads one animation list and descendant snapshot per tick, never reuses them across ticks', () => {
  let lists = 0, trees = 0
  const queue = []
  const root = { isConnected: true, offsetWidth: 100, getBoundingClientRect: () => ({ width: 100 }),
    querySelector: () => null, querySelectorAll: selector => { if (selector === '*') trees++; return [] } }
  const state = { stages: { demo: {} }, errors: [] }
  const target = { requestAnimationFrame: fn => queue.push(fn), performance: { now: () => 500 },
    document: { getAnimations: () => { lists++; return [] } }, __ssStageKey: () => 'demo',
    __ssVisibleStages: () => [root], __ssVerification: state }
  target.window = target
  runInNewContext(`(${watchMotion.toString()})()`, target)
  for (let i = 0; i < 4; i++) for (const fn of queue.splice(0)) fn(i)
  assert.deepEqual(state.errors, [])
  assert.equal(trees, 3)
  assert.equal(lists, 3)
  assert.ok(state.stages.demo.motion)
})

const film = resolve('skills/uifusion/scripts/film.mjs')
const cli = (args, cwd = process.cwd()) => new Promise((done, reject) => {
  execFile(process.execPath, [film, ...args], { cwd, timeout: 65000 }, (error, stdout, stderr) => {
    if (error && !Number.isInteger(error.code)) return reject(error)
    done({ status: error?.code ?? 0, log: stdout + stderr })
  })
})

test('CLI explains diagnostics and rejects incompatible probe options before opening a browser', async () => {
  assert.match((await cli(['--help'])).log, /--timing-probe/)
  for (const args of [['--still'], ['--hover'], ['--zoom', '1,2,3,4'], ['--out', 'ignored.png'], ['--count', '1']]) {
    const result = await cli(['--timing-probe', 'about:blank', ...args])
    assert.equal(result.status, 2, result.log)
    assert.match(result.log, /--timing-probe/)
  }
})

test('film refuses conflicting capture modes and colliding evidence paths before launch', async t => {
  const dir = mkdtempSync(resolve('live-tests', 'motion-args-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const image = join(dir, 'existing.png')
  writeFileSync(image, 'previous image')
  for (const flags of [['--states', '--still'], ['--states', '--hover'], ['--hover', '--still']]) {
    const { status, log } = await cli(['about:blank', '--gate', ...flags], dir)
    assert.equal(status, 2, log)
    assert.match(log, /separate capture modes/)
    assert.doesNotMatch(log, /rehearsal passed/)
  }
  for (const flags of [['--report', 'shots/film.png'], ['--report', 'same.png', '--out', 'tmp/../same.png'],
    ['--out', image, '--report', './existing.png']]) {
    const { status, log } = await cli(['about:blank', '--gate', ...flags], dir)
    assert.equal(status, 2, log)
    assert.match(log, /--out and --report must be distinct/)
    assert.doesNotMatch(log, /rehearsal passed/)
  }
  assert.deepEqual(readdirSync(dir), ['existing.png'])
  assert.equal(readFileSync(image, 'utf8'), 'previous image')
})

// Real browser checks never assume a specific refresh rate or a quiet host.
async function take(t, args, extra = '') {
  const path = mkdtempSync(resolve('live-tests', 'motion-run-'))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  let loads = 0
  const server = createServer((req, res) => {
    if (req.url !== '/') { res.writeHead(req.url === '/broken' ? 500 : 204).end(); return }
    loads++
    res.writeHead(200, { 'Content-Type': 'text/html' })
    // The hidden sibling exercises --select followed by --at.
    res.end(`<!doctype html><style>.ss-stage { width:160px; height:96px; background:white }</style>
      <div id="demo"><div class="ss-stage" hidden></div>
      <div id="chosen" class="ss-stage" data-layout="compact" data-mark="ready"><span>OK</span></div></div>
      <div class="ss-stage"><span>Other</span></div>${extra}`)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const result = await cli([`http://127.0.0.1:${server.address().port}/`, '--gate', '--strict', '--report', 'take.json', ...args], path)
  assert.equal(loads, 1, result.log)
  assert.doesNotMatch(result.log, /rehearsal passed/)
  assert.equal(result.status, 2, result.log)
  const files = readdirSync(path)
  assert.ok(files.includes('take.json'), result.log)
  const report = JSON.parse(readFileSync(join(path, 'take.json'), 'utf8'))
  assert.equal(report.exitCode, result.status)
  assert.equal(report.status, 'inconclusive')
  return { files, report, log: result.log }
}

test('probe receives real callbacks from the one visible selected root, without a contact sheet', async t => {
  const { report, files, log } = await take(t, ['--timing-probe', '--select', '#demo', '--width', '390', '--slow', '2',
    '--at', 'ready', '--delay', '10', '--states', '--states-for', '200', '--reduced', '--dark'])
  assert.deepEqual(files, ['take.json'])
  assert.equal(report.mode, 'timing-probe')
  assert.equal(report.settings.identities[0].id, 'chosen')
  assert.equal(report.settings.probeMs, 400)
  assert.equal(report.settings.viewport.width, 390)
  assert.equal(report.settings.dark && report.settings.reduced, true)
  assert.equal(report.stages.length, 1)
  const stage = report.stages[0]
  assert.equal(stage.coverage.status, 'inconclusive')
  assert.equal(stage.timing.maxReadMs, null)
  assert.equal(stage.timing.watcherMaxMs, null)
  assert.ok(stage.timing.callbacks > 0, log)
  assert.equal(stage.timing.marks[0].mark, 'ready')
  assert.ok(report.phases.some(p => p.phase === 'probe'))
  assert.match(log, /native rAF/)
})

test('an ambiguous probe cannot use the first stage by accident', async t => {
  const { report } = await take(t, ['--timing-probe', '--count', '2'])
  assert.match(report.errors.join(' '), /one visible stage/)
})

test('full film retains phase evidence and server errors, with no replay or promotion by a gate', async t => {
  const { report, files, log } = await take(t, ['--select', '#demo', '--count', '2', '--every', '200', '--out', 'film.png'],
    `<script>fetch('/broken')</script>`)
  // A failed subresource must not be lost or cause another navigation.
  assert.equal(report.mode, 'motion')
  assert.match(report.errors.join(' '), /500/)
  assert.ok(files.includes('film.png'), log)
  const { timing, coverage: sample } = report.stages[0]
  assert.ok(sample.framingSamples > 0, log)
  assert.equal(timing.totals.screenshot.count, 2)
  assert.equal(timing.totals.geometry.count, 2)
  assert.ok(timing.native.frames > 0)
  assert.match(log, /screenshot.*gap overlaps/)
})

// Stage stills are separate evidence. Exercise the public PNG comparison
// contract as a consumer: two documented stage states, never generated rAFs.
const comparator = resolve('skills/uifusion/scripts/compare.mjs')
const signature = Buffer.from('89504e470d0a1a0a', 'hex')
const uint = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b }
function chunk(kind, data = Buffer.alloc(0)) {
  const content = Buffer.concat([Buffer.from(kind), data])
  return Buffer.concat([uint(data.length), content, uint(crc32(content))])
}
function header(width, rgb = false) {
  return chunk('IHDR', Buffer.concat([uint(width), uint(4 / width), Buffer.from([8, rgb ? 2 : 6, 0, 0, 0])]))
}
function stagePng(pixels, width = 2, rgb = false) {
  const rows = []
  for (let i = 0; i < 4; i += width) {
    rows.push(0, ...pixels.slice(i, i + width).flatMap(p => p.slice(0, rgb ? 3 : 4)))
  }
  return Buffer.concat([signature, header(width, rgb), chunk('IDAT', deflateSync(Buffer.from(rows))), chunk('IEND')])
}
const black = [0, 0, 0, 255]
const rest = Array(4).fill(black)
const moved = [[0, 0, 4, 255], black, [0, 0, 0, 250], [255, 255, 0, 255]]
const manifest = (dir, artifacts, extra = {}) => writeFileSync(join(dir, 'audit-report.json'), JSON.stringify({
  mode: 'stage', dark: false, status: 'passed', findings: [], artifacts, ...extra,
}))
const readBaseline = dir => readdirSync(dir).sort().map(name => {
  const path = join(dir, name)
  return [name, lstatSync(path).isSymbolicLink() ? readlinkSync(path) : readFileSync(path)]
})
// Never follow links when checking the stage evidence for mutations.

function stagePair(t) {
  const root = mkdtempSync(resolve('live-tests', 'motion-png-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const before = join(root, 'before'), after = join(root, 'after')
  for (const dir of [before, after]) mkdirSync(dir)
  manifest(before, { opening: 'wide.png' })
  manifest(after, { opening: 'take.png' })
  writeFileSync(join(before, 'wide.png'), stagePng(rest))
  writeFileSync(join(after, 'take.png'), stagePng(moved))
  let runs = 0
  function invoke(exit, out, ...args) {
    const originals = [before, after].map(readBaseline)
    const result = spawnSync(process.execPath, [comparator, before, after, '--out', out, ...args], {
      cwd: root, encoding: 'utf8', timeout: 15000,
    })
    assert.ifError(result.error)
    assert.equal(result.status, exit, result.stdout + result.stderr)
    assert.deepEqual([before, after].map(readBaseline), originals, 'do not change stage evidence')
  }
  function check(exit, status, ...args) {
    const out = join(root, `diff ${++runs}`)
    invoke(exit, out, ...args)
    const report = JSON.parse(readFileSync(join(out, 'comparison-report.json'), 'utf8'))
    assert.equal(report.status, status)
    if (exit === 2) assert.ok(report.errors.length)
    else assert.deepEqual(report.errors, [])
    return { ...report, out }
  }
  return { root, before, after, check, invoke }
}

function checkStagePixels({ comparisons, out }, mask, changed, key = 'opening') {
  const rows = comparisons.filter(row => row.key === key)
  assert.equal(rows.length, 1)
  const row = rows[0], n = mask.split('X').length - 1
  assert.deepEqual([row.changedPixels, row.totalPixels, row.ratio, row.changed], [n, 4, n / 4, changed])
  assert.match(row.diff, /^[^/\\:]+\.png$/i)
  // Independently decode the emitted 2×2 RGBA overlay (filter None).
  const bytes = readFileSync(join(out, row.diff))
  assert.deepEqual(bytes.subarray(0, 33), Buffer.concat([signature, header(2)]))
  assert.deepEqual(bytes.subarray(-12), chunk('IEND'))
  const data = []
  for (let i = 33; i < bytes.length - 12;) {
    const size = bytes.readUInt32BE(i)
    const kind = bytes.toString('ascii', i + 4, i + 8)
    const body = bytes.subarray(i + 8, i + 8 + size)
    assert.deepEqual(bytes.subarray(i, i + 12 + size), chunk(kind, body))
    if (kind === 'IDAT') data.push(body)
    i += size + 12
  }
  const decoded = inflateSync(Buffer.concat(data))
  assert.deepEqual([decoded.length, decoded[0], decoded[9]], [18, 0, 0])
  const actual = [1, 5, 10, 14].map(i => {
    const [r, g, b, a] = decoded.subarray(i, i + 4)
    assert.equal(a, 255)
    if (r === g && g === b) return '.'
    assert.deepEqual([r, g, b], [255, 0, 255])
    return 'X'
  }).join('')
  assert.equal(actual, mask)
}

test('stage PNG comparison: identical stage pixels at different paths', t => {
  const { before, after, check } = stagePair(t)
  manifest(before, { opening: 'wide.png', compact: 'compact.png' })
  manifest(after, { compact: 'take.png', opening: 'rest.png' })
  // The same compact pixels as moved, but with Sub and Up filters.
  const filtered = Buffer.from([1, 0, 0, 4, 255, 0, 0, 252, 0, 2, 0, 0, 252, 251, 255, 255, 0, 0])
  writeFileSync(join(before, 'compact.png'), Buffer.concat([
    signature, header(2), chunk('IDAT', deflateSync(filtered)), chunk('IEND'),
  ]))
  writeFileSync(join(after, 'rest.png'), stagePng(rest, 2, true))
  writeFileSync(join(after, 'wide.png'), 'unlisted decoy')
  const report = check(0, 'passed', '--gate')
  assert.equal(report.comparisons.length, 2)
  assert.equal(new Set(report.comparisons.map(row => row.diff)).size, 2)
  checkStagePixels(report, '....', false)
  checkStagePixels(report, '....', false, 'compact')
})

test('stage PNG comparison: movement, tolerance and diff evidence', t => {
  const { check } = stagePair(t)
  checkStagePixels(check(0, 'changed'), 'X.XX', true)
  for (const [threshold, tolerance, mask, changed] of [
    ['0', '5', '...X', true], ['0.4999', '4', '..XX', true], ['0.5', '4', '..XX', false],
    ['1', '0', 'X.XX', false], ['0', '255', '....', false],
  ]) {
    const report = check(changed ? 1 : 0, changed ? 'changed' : 'passed', '--gate', '--threshold', threshold, '--tolerance', tolerance)
    checkStagePixels(report, mask, changed)
  }
})

test('stage PNG comparison: incomplete evidence precedes changed', t => {
  const { before, after, check } = stagePair(t)
  manifest(before, { opening: 'wide.png', compact: 'compact.png' })
  writeFileSync(join(before, 'compact.png'), stagePng(rest))
  manifest(after, { opening: 'take.png', compact: 'compact.png' })
  for (const file of [null, stagePng(rest).subarray(0, 43), stagePng(rest, 4)]) {
    if (file) writeFileSync(join(after, 'compact.png'), file)
    const report = check(2, 'inconclusive', '--gate')
    assert.match(report.errors.join(' '), /compact/i)
    assert.equal(report.comparisons.length, 1)
    checkStagePixels(report, 'X.XX', true)
  }
  manifest(after, { opening: 'take.png' })
  check(2, 'inconclusive')
  manifest(before, { opening: 'wide.png' }, { dark: true })
  check(2, 'inconclusive')
  rmSync(join(after, 'audit-report.json'))
  const missing = check(2, 'inconclusive')
  assert.match(missing.errors.join(' '), /after audit-report\.json/)
  assert.deepEqual(missing.comparisons, [])
  writeFileSync(join(after, 'audit-report.json'), '{')
  check(2, 'inconclusive')
  // Neither capture may supply an empty manifest.
  for (const dir of [before, after]) manifest(dir, {})
  check(2, 'inconclusive')

  // Both sides have identical, decodable pixels. Matching omissions are
  // still incomplete; only the complete control should clear the gate.
  const artifacts = { opening: 'rest.png', desktopStress: 'wide-stress.png', mobileStress: 'compact-stress.png', 'scenario-checkout': 'checkout.png' }
  const stress = { enabled: true, profiles: ['long-copy'] }
  const scenarios = [{ id: 'checkout', completed: true, artifact: 'checkout.png' }]
  for (const dir of [before, after]) {
    for (const name of Object.values(artifacts)) writeFileSync(join(dir, name), stagePng(rest))
    manifest(dir, artifacts, { stress, scenarios })
  }
  const valid = check(0, 'passed', '--gate')
  assert.equal(valid.comparisons.length, 4)
  for (const key of Object.keys(artifacts)) checkStagePixels(valid, '....', false, key)
  for (const omitted of [['desktopStress'], ['mobileStress'], ['desktopStress', 'mobileStress']]) {
    const incomplete = { ...artifacts }
    for (const key of omitted) delete incomplete[key]
    for (const dir of [before, after]) manifest(dir, incomplete, { stress, scenarios })
    const message = check(2, 'inconclusive').errors.join(' ')
    assert.match(message, /stress/i)
    for (const key of omitted) assert.ok(message.includes(key), message)
  }
  for (const dir of [before, after]) manifest(dir, artifacts, { stress })
  assert.match(check(2, 'inconclusive').errors.join(' '), /scenario-checkout/)
  for (const dir of [before, after]) manifest(dir, artifacts, { scenarios })
  assert.match(check(2, 'inconclusive').errors.join(' '), /stress/i)
  // Checking both directions prevents a matched but incomplete manifest pair.
})

test('stage PNG comparison: rejected paths cannot replace a stage', t => {
  const { before, after, root, invoke, check } = stagePair(t)
  const outside = join(root, 'outside.png')
  writeFileSync(outside, stagePng(rest))
  const names = ['../outside.png', '..\\outside.png', outside, pathToFileURL(outside).href]
  try {
    symlinkSync(outside, join(after, 'linked.png'), 'file')
    names.push('linked.png')
  } catch (error) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) throw error
    t.diagnostic(`File symlink case not exercised: ${error.code}`)
  }
  for (const name of names) {
    manifest(after, { opening: name })
    assert.deepEqual(check(2, 'inconclusive').comparisons, [])
  }
  assert.deepEqual(readFileSync(outside), stagePng(rest))
  manifest(after, { opening: 'take.png' })
  const prior = join(root, 'prior')
  mkdirSync(prior)
  writeFileSync(join(prior, 'comparison-report.json'), 'previous report')
  const saved = readBaseline(prior)
  for (const out of [before, after, prior, join(before, 'diff')]) invoke(2, out)
  assert.deepEqual(readBaseline(prior), saved)
  // Reject invalid settings without changing either original capture.
  for (const [i, args] of [['--threshold', '1.1'], ['--tolerance', '-1'], ['--tolerance', '1.5'], ['--unknown']].entries()) {
    invoke(2, join(root, `bad-${i}`), ...args)
  }
})

// End of stage evidence tests.
