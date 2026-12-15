// Offline comparison of the screenshots named by two UIFusion audits.
import { closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path'
import { isDeepStrictEqual, parseArgs } from 'node:util'
import { comparePixels, decodePng } from './compare-core.mjs'

const usage = `Usage: node skills/uifusion/scripts/compare.mjs <before-dir> <after-dir> --out <new-directory> [options]
  --gate             Exit 1 if any image exceeds the threshold (otherwise changes exit 0)
  --threshold <0..1> Maximum changed fraction per image (default 0)
  --tolerance <0..255> Ignore absolute RGBA channel deltas up to this integer (default 0)
  --help             Show this help
Reads local audit-report.json manifests and PNGs only; no browser or network.
Writes comparison-report.json and magenta-on-gray diffs outside both inputs.
Invalid arguments or incomplete comparisons exit 2 even without --gate.`

function options(args) {
  const { positionals, values, tokens } = parseArgs({ args, allowPositionals: true, tokens: true, options: {
    out: { type: 'string' }, gate: { type: 'boolean' }, threshold: { type: 'string' }, tolerance: { type: 'string' },
  } })
  const flags = tokens.filter(t => t.kind === 'option').map(t => t.name)
  if (new Set(flags).size !== flags.length) throw new Error('Specify each option only once')
  if (positionals.length !== 2 || !values.out) throw new Error('Provide before and after directories and a fresh --out')
  const { threshold = '0', tolerance = '0', gate = false } = values
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(threshold) || Number(threshold) > 1) {
    throw new Error('Expected --threshold ratio 0..1')
  }
  if (!/^\d+$/.test(tolerance) || Number(tolerance) > 255) throw new Error('Expected --tolerance integer 0..255')
  const [before, after, out] = [...positionals, values.out].map(localDirectory)
  if ([before, after].some(dir => inside(dir, out) || inside(out, dir))) {
    throw new Error('--out must be separate from both inputs')
  }
  return { before, after, out, threshold: Number(threshold), tolerance: Number(tolerance), gate }
}

function inside(parent, child) {
  const path = relative(parent, child)
  return !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep)
}

const device = /^(?:aux|con|prn|nul|com\d|lpt\d) *(?:\.|$)/i
function localDirectory(value) {
  const tail = process.platform === 'win32' ? value.replace(/^[a-z]:(?=[\\/])/i, '') : value
  if (!value.trim() || /[\x00-\x1f:]/.test(tail) || /^[\\/]{2}/.test(tail)) {
    throw new Error('Use local directory paths, not URLs, device or network paths')
  }
  // Check existing components before creating anything, including output parents.
  const path = resolve(value)
  let dir = parse(path).root
  if (/^[\\/]{2}/.test(dir)) throw new Error('Network paths are not supported')
  for (const part of path.slice(dir.length).split(sep).filter(Boolean)) {
    if (process.platform === 'win32' && (device.test(part) || /[. ]$/.test(part))) throw new Error('Unsafe Windows directory name')
    dir = join(dir, part)
    const stat = lstatSync(dir, { throwIfNoEntry: false })
    if (stat?.isSymbolicLink()) throw new Error(`Use real directories, not symlinks: ${dir}`)
    if (stat) dir = realpathSync.native(dir)
  }
  return dir
}

function readLocal(dir, name, maxMiB) {
  const path = join(dir, name)
  const stat = lstatSync(path, { bigint: true })
  if (!stat.isFile()) throw new Error('expected a regular file, not a symlink or directory')
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
  try {
    const actual = fstatSync(fd, { bigint: true })
    if (stat.dev !== actual.dev || stat.ino !== actual.ino || !actual.isFile()) throw new Error('file changed while opening')
    if (!actual.size || actual.size > maxMiB * 1024 * 1024) throw new Error(`empty or larger than ${maxMiB} MiB`)
    return readFileSync(fd)
  } finally {
    closeSync(fd)
  }
}

const record = v => v && typeof v === 'object' && !Array.isArray(v)
function manifest(dir) {
  const bytes = readLocal(dir, 'audit-report.json', 16)
  let doc
  try {
    doc = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  } catch {
    throw new Error('invalid UTF-8 JSON; regenerate the report with audit.mjs')
  }
  const count = record(doc?.artifacts) ? Object.keys(doc.artifacts).length : 0
  if (!count) throw new Error('expected a non-empty artifacts object')
  if (count > 1024) throw new Error('more than 1024 artifacts; split the audit into smaller runs')
  return doc
}

// Check capture configuration, not findings, observed layout or mutated text.
// Ignore server origins (e.g. two local ports); never open a report URL.
function route(url) {
  if (url === undefined) return undefined
  if (typeof url !== 'string') throw new Error('invalid route metadata')
  const { protocol, username, password, pathname, search, hash } = new URL(url)
  if (!['file:', 'http:', 'https:'].includes(protocol) || username || password) throw new Error('invalid audit route')
  return pathname + search + hash
}

function viewport(metrics, label) {
  if (metrics === undefined) return undefined // older reports may lack mobileMetrics
  const size = metrics?.viewport
  if (![size?.width, size?.height].every(n => Number.isInteger(n) && n > 0)) {
    throw new Error(`missing or invalid ${label}.viewport; check for an incomplete capture`)
  }
  return { width: size.width, height: size.height }
}

function captureSettings(doc) {
  const { mode, dark, policy, stress, metrics, mobileMetrics, scenarios = [], findings = [] } = doc
  if ((mode !== undefined && !['workspace', 'stage', 'hero'].includes(mode)) ||
      (dark !== undefined && typeof dark !== 'boolean') ||
      (policy !== undefined && !['product', 'house'].includes(policy))) throw new Error('invalid mode, dark or policy')
  if (stress !== undefined && (!record(stress) || typeof stress.enabled !== 'boolean')) throw new Error('invalid stress settings')
  // Key-set equality alone can't detect the same missing captures on both sides.
  const stressKeys = ['desktopStress', 'mobileStress']
  if (stress?.enabled) {
    const missing = stressKeys.filter(key => !Object.hasOwn(doc.artifacts, key))
    if (missing.length) throw new Error(`stress enabled but missing ${missing.join(', ')}; rerun the full stress audit`)
  } else if (stressKeys.some(key => Object.hasOwn(doc.artifacts, key))) {
    throw new Error('stress captures require enabled stress settings; check the manifest and recapture')
  }
  const profiles = stress?.enabled ? stress.profiles : []
  if (!Array.isArray(profiles) || (stress?.enabled && !profiles.length) || profiles.some(p => typeof p !== 'string' || !p.trim())) {
    throw new Error('invalid stress profiles')
  }
  if (!Array.isArray(findings) || !Array.isArray(scenarios)) throw new Error('invalid findings or scenarios')
  const failure = findings.find(f => ['audit-incomplete', 'scenario-incomplete'].includes(f?.rule))
  if (failure || (doc.status !== undefined && !['passed', 'passed-with-warnings', 'failed'].includes(doc.status))) {
    throw new Error(`${failure?.rule ?? 'invalid or incomplete audit status'}; inspect the audit and recapture`)
  }
  const settings = { mode, dark, policy, route: route(doc.url), 'stress.enabled': stress?.enabled,
    'stress.profiles': profiles, 'metrics.viewport': viewport(metrics, 'metrics'),
    'mobileMetrics.viewport': viewport(mobileMetrics, 'mobileMetrics') }
  for (const item of scenarios) {
    if (!record(item) || typeof item.id !== 'string' || !/^[a-z][a-z0-9-]{0,47}$/.test(item.id)) throw new Error('invalid scenario id')
    const key = `scenario-${item.id}`
    if (Object.hasOwn(settings, key)) throw new Error(`duplicate ${key}`)
    if (item.completed !== true || !Object.hasOwn(doc.artifacts, key) || item.artifact !== doc.artifacts[key]) {
      throw new Error(`${key}: incomplete or inconsistent capture; check the scenario and recapture`)
    }
    // entry.metrics also contains observed fonts, scroll heights, counts, etc.
    // Those may be precisely what changed; compare only the capture inputs.
    const { mode, width, height, scheme, touch, locale, forcedColors, textSpacing, reduced, steps } = item
    settings[key] = { route: route(item.url), mode, width, height, scheme, touch, locale, forcedColors, textSpacing, reduced, steps }
  }
  for (const key of Object.keys(doc.artifacts)) {
    if (key.startsWith('scenario-') && !Object.hasOwn(settings, key)) {
      throw new Error(`${JSON.stringify(key.slice(0, 256))}: no matching scenario entry; rerun with the reviewed plan`)
    }
  }
  return settings
}

function image(dir, name, side) {
  if (typeof name !== 'string' || name.length > 255 || !/^[a-z0-9_-][a-z0-9 _.-]*\.png$/i.test(name) || device.test(name)) {
    throw new Error(`${side}: expected a local PNG basename, not a path or URL`)
  }
  try {
    return decodePng(readLocal(dir, name, 64))
  } catch (error) {
    throw new Error(`${side} ${name}: ${error.message}`)
  }
}

function write(dir, name, data) {
  writeFileSync(join(dir, name), data, { flag: 'wx', mode: 0o600 })
}

function compare({ before, after, out, threshold, tolerance, gate }) {
  mkdirSync(dirname(out), { recursive: true, mode: 0o700 })
  mkdirSync(out, { mode: 0o700 }) // Never reuse an old report or follow an output link.
  const comparisons = [], errors = [], auditStatus = {}
  const inputs = {}, settings = {}
  for (const [side, dir] of Object.entries({ before, after })) {
    try {
      const doc = manifest(dir)
      inputs[side] = new Map(Object.entries(doc.artifacts))
      auditStatus[side] = doc.status ?? null
      settings[side] = captureSettings(doc)
      if (doc.status === 'failed') console.warn(`${side} audit failed; pixel comparison does not clear those failures`)
    } catch (error) {
      errors.push(`${side} audit-report.json: ${error.message}`)
    }
  }
  if (settings.before && settings.after) {
    for (const field of Object.keys({ ...settings.before, ...settings.after })) {
      if (!isDeepStrictEqual(settings.before[field], settings.after[field])) {
        errors.push(`Capture setting mismatch: ${field}; rerun both audits with the same setup`)
      }
    }
  }
  if (inputs.before && inputs.after) {
    const keys = new Set([...inputs.before.keys(), ...inputs.after.keys()])
    for (const [index, key] of [...keys].sort().entries()) {
      try {
        if (!key.trim() || key.length > 256 || /[\x00-\x1f\x7f-\x9f]/.test(key)) throw new Error('invalid artifact key')
        if (!inputs.before.has(key) || !inputs.after.has(key)) {
          throw new Error(`missing from ${inputs.before.has(key) ? 'after' : 'before'} manifest; check capture coverage`)
        }
        const left = inputs.before.get(key), right = inputs.after.get(key)
        const { png, ...stats } = comparePixels(image(before, left, 'before'), image(after, right, 'after'), tolerance)
        const diff = `diff-${index + 1}-${key.slice(0, 64).replace(/[^a-z0-9_-]/gi, '_')}.png`
        write(out, diff, png)
        const changed = stats.ratio > threshold
        comparisons.push({ key, before: left, after: right, ...stats, changed, diff })
        console.log(`${JSON.stringify(key)}: ${stats.changedPixels}/${stats.totalPixels} pixels (${(100 * stats.ratio).toFixed(4)}%)${changed ? ' changed' : ''} -> ${diff}`)
      } catch (error) {
        errors.push(`${JSON.stringify(key.slice(0, 256))}: ${error.message}`)
      }
    }
  }
  if (!comparisons.length) errors.push('No comparable PNG pairs; check both manifests and recapture')
  const status = errors.length ? 'inconclusive' : comparisons.some(c => c.changed) ? 'changed' : 'passed'
  const report = { status, gate, threshold, tolerance, auditStatus, comparisons, errors }
  write(out, 'comparison-report.json', JSON.stringify(report, null, 2) + '\n')
  for (const error of errors) console.error(`compare: ${error}`)
  console.log(`Pixel comparison ${status}: ${join(out, 'comparison-report.json')}`)
  return status === 'inconclusive' ? 2 : gate && status === 'changed' ? 1 : 0
}

const args = process.argv.slice(2)
if (args.length === 1 && ['--help', '-h'].includes(args[0])) {
  console.log(usage)
} else {
  try {
    process.exitCode = compare(options(args))
  } catch (error) {
    console.error(`compare: ${error.message}\n${usage}`)
    process.exitCode = 2
  }
}
