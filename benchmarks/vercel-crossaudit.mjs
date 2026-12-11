// Deterministic source-level cross-audit of all 4 LedgerPulse builds against the
// upstream Vercel Labs Web Interface Guidelines (vercel-labs/web-interface-guidelines @ 434b7f9, command.md).
//
// Only rules that can be verified mechanically from source are included. Subjective rules
// (copy tone, Title Case, animation interruptibility) are intentionally excluded.
// Output: benchmarks/results/vercel-crossaudit.json + a Markdown matrix on stdout.

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const BUILDS = [
  '01-anthropic-frontend-design',
  '02-ui-ux-pro-max',
  '03-vercel-web-design-guidelines',
  '04-uifusion',
  '05-uifusion-v1.1',
]

function collect(dir) {
  const files = []
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      if (['node_modules', 'dist', '.audit-tmp'].includes(e)) continue
      const full = join(d, e)
      if (statSync(full).isDirectory()) walk(full)
      else if (/\.(tsx?|css|html)$/.test(e) && e !== 'vite.config.ts') files.push(full)
    }
  }
  walk(dir)
  return files
}

// Find occurrences with file:line evidence
function find(files, re, filter = () => true) {
  const hits = []
  for (const f of files) {
    if (!filter(f)) continue
    const txt = readFileSync(f, 'utf8')
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')
    let m
    while ((m = g.exec(txt))) {
      const line = txt.slice(0, m.index).split('\n').length
      hits.push(`${relative(resolve('benchmarks'), f).replace(/\\/g, '/')}:${line}`)
      if (hits.length > 40) return hits
    }
  }
  return hits
}

const isCss = (f) => f.endsWith('.css')
const isHtml = (f) => f.endsWith('.html')
const isTsx = (f) => /\.tsx?$/.test(f)

// kind: 'require' => Pass when present; 'forbid' => Fail when present
const CHECKS = [
  { id: 'theme-color', section: 'Dark mode & theming', rule: '<meta name="theme-color"> matches page background', kind: 'require', re: /name=["']theme-color["']/, filter: isHtml },
  { id: 'color-scheme', section: 'Dark mode & theming', rule: 'color-scheme declared on root', kind: 'require', re: /color-scheme/, filter: (f) => isCss(f) || isHtml(f) },
  { id: 'skip-link', section: 'Accessibility', rule: 'Skip link for main content', kind: 'require', re: /[Ss]kip to (main )?content|className=["'][^"']*skip/, filter: isTsx },
  { id: 'scroll-margin-top', section: 'Accessibility', rule: 'scroll-margin-top on heading anchors', kind: 'require', re: /scroll-margin-top/, filter: isCss },
  { id: 'reduced-motion', section: 'Animation', rule: 'Honor prefers-reduced-motion', kind: 'require', re: /prefers-reduced-motion/, filter: isCss },
  { id: 'transition-all', section: 'Animation', rule: 'Never transition: all', kind: 'forbid', re: /transition:\s*all\b/, filter: isCss },
  { id: 'tabular-nums', section: 'Typography', rule: 'tabular-nums for number columns', kind: 'require', re: /tabular-nums/, filter: isCss },
  { id: 'text-wrap', section: 'Typography', rule: 'text-wrap: balance / pretty on headings', kind: 'require', re: /text-wrap:\s*(balance|pretty)/, filter: isCss },
  { id: 'ellipsis-ascii', section: 'Typography', rule: '"…" not "..." in UI copy', kind: 'forbid', re: /["'>][^"'<>{}\n]*[A-Za-z]\.\.\.["'<]/, filter: isTsx },
  { id: 'min-w-0', section: 'Content handling', rule: 'Flex children get min-width: 0', kind: 'require', re: /min-width:\s*0\b/, filter: isCss },
  { id: 'url-state', section: 'Navigation & state', rule: 'URL reflects filters / pagination (query params)', kind: 'require', re: /URLSearchParams|history\.(replaceState|pushState)/, filter: isTsx },
  { id: 'clickable-row', section: 'Accessibility', rule: 'No click handlers on <tr>/<div> (use <button>/<a>)', kind: 'forbid', re: /<(tr|div)\b[^>]*?\bonClick=/, filter: isTsx },
  { id: 'beforeunload', section: 'Forms', rule: 'Warn before navigation with unsaved changes', kind: 'require', re: /beforeunload/, filter: isTsx },
  { id: 'spellcheck', section: 'Forms', rule: 'spellCheck={false} on codes / references', kind: 'require', re: /spellCheck=\{false\}/, filter: isTsx },
  { id: 'autocomplete', section: 'Forms', rule: 'Inputs declare autocomplete', kind: 'require', re: /autoComplete=/, filter: isTsx },
  { id: 'input-name', section: 'Forms', rule: 'Inputs have meaningful name', kind: 'require', re: /<(input|select|textarea)\b[^>]*?\bname=/, filter: isTsx },
  { id: 'touch-action', section: 'Touch & interaction', rule: 'touch-action: manipulation', kind: 'require', re: /touch-action:\s*manipulation/, filter: isCss },
  { id: 'tap-highlight', section: 'Touch & interaction', rule: '-webkit-tap-highlight-color set intentionally', kind: 'require', re: /-webkit-tap-highlight-color/, filter: isCss },
  { id: 'overscroll', section: 'Touch & interaction', rule: 'overscroll-behavior: contain in modals/drawers', kind: 'require', re: /overscroll-behavior:\s*contain/, filter: isCss },
  { id: 'safe-area', section: 'Layout', rule: 'env(safe-area-inset-*) for notches', kind: 'require', re: /safe-area-inset/, filter: isCss },
  { id: 'translate-no', section: 'Locale & i18n', rule: 'translate="no" on brand / IDs / codes', kind: 'require', re: /translate=["']no["']/, filter: (f) => isTsx(f) || isHtml(f) },
  { id: 'navigator-languages', section: 'Locale & i18n', rule: 'Detect locale via navigator.languages', kind: 'require', re: /navigator\.languages?/, filter: isTsx },
  { id: 'intl', section: 'Locale & i18n', rule: 'Intl.NumberFormat / DateTimeFormat (no hardcoded formats)', kind: 'require', re: /Intl\.(NumberFormat|DateTimeFormat)/, filter: isTsx },
  { id: 'aria-live', section: 'Accessibility', rule: 'Async updates use aria-live', kind: 'require', re: /aria-live=|role=["'](status|alert)["']/, filter: isTsx },
  { id: 'undo', section: 'Navigation & state', rule: 'Undo window instead of immediate mutation', kind: 'require', re: /\bUndo\b/, filter: isTsx },
  { id: 'zoom-disabled', section: 'Anti-patterns', rule: 'Never disable zoom (user-scalable=no / maximum-scale=1)', kind: 'forbid', re: /user-scalable=no|maximum-scale=1/, filter: isHtml },
  { id: 'paste-block', section: 'Anti-patterns', rule: 'Never block paste', kind: 'forbid', re: /onPaste=/, filter: isTsx },
]

const results = {}
for (const b of BUILDS) {
  const files = collect(resolve('benchmarks', b))
  results[b] = {}
  for (const c of CHECKS) {
    const hits = find(files, c.re, c.filter)
    const pass = c.kind === 'require' ? hits.length > 0 : hits.length === 0
    results[b][c.id] = { pass, hits: hits.length, evidence: hits.slice(0, 4) }
  }
}

const out = { source: 'vercel-labs/web-interface-guidelines@434b7f9 command.md', checks: CHECKS.map(({ id, section, rule, kind }) => ({ id, section, rule, kind })), results }
writeFileSync(resolve('benchmarks/results/vercel-crossaudit.json'), JSON.stringify(out, null, 2))

const short = {
  '01-anthropic-frontend-design': 'Anthropic',
  '02-ui-ux-pro-max': 'ui-ux-pro-max',
  '03-vercel-web-design-guidelines': 'Vercel',
  '04-uifusion': 'UIFusion v1.0',
  '05-uifusion-v1.1': 'UIFusion v1.1',
}
console.log(`| Vercel rule (${CHECKS.length} mechanical checks) | ${BUILDS.map((b) => short[b]).join(' | ')} |`)
console.log(`| :-- | ${BUILDS.map(() => ':-:').join(' | ')} |`)
for (const c of CHECKS) {
  console.log(`| ${c.rule.replace(/\|/g, '\\|')} | ${BUILDS.map((b) => (results[b][c.id].pass ? 'Pass' : '**Fail**')).join(' | ')} |`)
}
console.log(`| **Total passed** | ${BUILDS.map((b) => `**${Object.values(results[b]).filter((r) => r.pass).length}/${CHECKS.length}**`).join(' | ')} |`)
console.log('\nFailure evidence (forbid rules) / missing (require rules):')
for (const b of BUILDS) {
  const fails = CHECKS.filter((c) => !results[b][c.id].pass)
  console.log(`\n${b}: ${fails.length} failed`)
  for (const c of fails) console.log(`  - ${c.id}${c.kind === 'forbid' ? ' @ ' + results[b][c.id].evidence.join(', ') : ' (not found in source)'}`)
}
