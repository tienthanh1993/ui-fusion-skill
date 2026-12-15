import { parseArgs } from 'node:util'

export const usage = `Usage: node audit.mjs <url> [options]
  --mode hero|workspace|stage          opening format (default: hero)
  --policy house|product               house gates style; product reports style as advice
  --out shots/audit                    directory for PNGs and audit-report.json
  --width 1440 --height 900 --mobile 390
  --dark --wait 650 --ready <selector> wait for visible app content before sampling
  --no-stress                          skip text substitution (automatic in stage mode)
  --stress-profile unbroken,long-copy,numbers,vi-i18n
  --matrix                             reflow, tablet, text spacing, forced colors
  --scenarios <file.json>              additional routes and states (trusted test data only)
  --gate [--strict]                    exit 1 on failures [and warnings]; 2 on setup errors`

const profiles = ['unbroken', 'long-copy', 'numbers', 'vi-i18n']
const flags = ['gate', 'strict', 'dark', 'no-stress', 'matrix']
const params = ['mode', 'out', 'policy', 'width', 'height', 'mobile', 'wait', 'stress-profile', 'ready', 'scenarios']

export function parseAuditArgs(args) {
  const { positionals, values } = parseArgs({ args, allowPositionals: true, options: {
    ...Object.fromEntries(flags.map(key => [key, { type: 'boolean' }])),
    ...Object.fromEntries(params.map(key => [key, { type: 'string' }])),
  } })
  if (positionals.length !== 1) throw new Error('Provide exactly one URL')
  const url = new URL(positionals[0])
  if (!['http:', 'https:', 'file:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Use an HTTP(S) or file URL without credentials')
  }
  for (const key of params) {
    if (values[key] !== undefined && !values[key].trim()) throw new Error(`Empty --${key}`)
  }
  const mode = values.mode ?? 'hero'
  const policy = values.policy ?? 'house'
  if (!['hero', 'workspace', 'stage'].includes(mode)) throw new Error(`Unknown mode: ${mode}`)
  if (!['house', 'product'].includes(policy)) throw new Error(`Unknown policy: ${policy}`)
  const stressProfiles = values['stress-profile']?.split(',').map(s => s.trim()) ?? profiles
  for (const profile of stressProfiles) {
    if (!profiles.includes(profile)) throw new Error(`Unknown stress profile: ${profile}`)
  }
  const number = (key, fallback, min = 1, max = 8192) => {
    const v = Number(values[key] ?? fallback)
    if (!Number.isInteger(v) || v < min || v > max) throw new Error(`Invalid --${key} (expected ${min}..${max})`)
    return v
  }
  return {
    url: positionals[0], mode, policy, stressProfiles,
    out: values.out ?? 'shots/audit', desktopW: number('width', 1440), desktopH: number('height', 900),
    mobileW: number('mobile', 390), mobileH: 844, settleMs: number('wait', 650, 0, 60000),
    gate: !!values.gate, strict: !!values.strict, dark: !!values.dark, ready: values.ready,
    runStress: !values['no-stress'] && mode !== 'stage', matrix: !!values.matrix, scenarios: values.scenarios,
  }
}

// Deliberately closed list. New rules (including layout, contrast, names, runtime
// and focus failures) keep their severity unless explicitly reviewed as style.
const styleRules = new Set([
  'font-budget', 'gratuitous-mono', 'body-size-discipline', 'tiny-atf-text', 'tracked-caps-label',
  'nav-wrap', 'weak-brand-mark', 'hero-top-gap', 'hero-copy-bloat', 'split-hero-cliche',
  'hero-kpi-strip', 'pre-heading-eyebrow', 'decorative-badge', 'decorative-numbering',
  'fake-telemetry', 'button-wall', 'nested-card-cage', 'copy-em-dash', 'headline-italic-split',
  'copy-ai-cliche',
])

export function applyPolicy(findings, policy) {
  if (policy !== 'product') return findings
  return findings.map(f => styleRules.has(f.rule) ? { ...f, houseSeverity: f.severity, severity: 'advice' } : f)
}
