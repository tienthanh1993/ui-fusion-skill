#!/usr/bin/env node
// Static source-level engineering & UI hygiene linter for UIFusion.
// Runs in milliseconds with zero browser dependencies, emitting terse file:line diagnostics
// for source-level invariants that live DOM audits cannot observe (beforeunload guards,
// spellCheck={false}, navigator.languages Intl locale, touch-action, safe-area insets,
// translate="no", theme-color, Undo/confirmation recovery, clickable non-button rows, etc.).
//
// Usage:
//   node skills/uifusion/scripts/source-lint.mjs <project-dir> [--gate] [--strict] [--out report.json]

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const IGNORED_DIRS = new Set(['node_modules', 'dist', 'build', '.next', '.vite', '.git', '.audit-tmp', 'coverage', 'reports', 'screenshots'])

const sourceFile = name => /\.(html|css|scss|tsx|jsx|ts|js|vue|svelte|astro)$/i.test(name)

function collectFiles(dir) {
  const out = []
  const st = statSync(dir)
  if (st.isFile()) return sourceFile(dir) ? [dir] : []
  const walk = (d) => {
    for (const fst of readdirSync(d, { withFileTypes: true })) {
      const entry = fst.name
      if (fst.isSymbolicLink() || IGNORED_DIRS.has(entry)) continue
      const full = join(d, entry)
      if (fst.isDirectory()) walk(full)
      else if (fst.isFile() && sourceFile(entry) && !/^(vite|vitest|postcss|tailwind|eslint)\.config\./i.test(entry)) {
        out.push(full)
      }
    }
  }
  walk(dir)
  return out
}

function lineOfIndex(text, index) {
  return text.slice(0, index).split(/\r?\n/).length
}

// Read explicit row attributes without treating `>` in an arrow function or quoted
// value as the end of the tag. Spread props and indirect handlers need live review.
function rowAttributeNames(source, start, isHtml) {
  const names = new Set()
  const token = /\s+|\/\*[\s\S]*?\*\/|\/\/[^\r\n]*|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|`(?:\\[\s\S]|[^`\\])*`|[@\w:-]+|[^]/gy
  const htmlToken = /\s+|"[^"]*"|'[^']*'|[@\w:-]+|[^]/gy
  const scanner = isHtml ? htmlToken : token
  scanner.lastIndex = start
  let depth = 0
  let awaitingValue = false
  let match
  while ((match = scanner.exec(source))) {
    const [part] = match
    if (/^\s|^\/[*\/]/.test(part)) continue
    if (!isHtml) {
      if (part === '{') {
        if (depth === 0) awaitingValue = false
        depth++
        continue
      }
      if (depth > 0) {
        if (part === '}') depth--
        continue
      }
    }
    if (part === '>') break
    if (awaitingValue) {
      if (isHtml && !/^["']/.test(part)) {
        while (/[^\s>]/.test(source[scanner.lastIndex] ?? '')) scanner.lastIndex++
      }
      awaitingValue = false
    } else if (part === '=') {
      awaitingValue = true
    } else if (/^[@\w:-]+$/.test(part)) {
      names.add(part.toLowerCase())
    }
  }
  return names
}

export function lintProject(dir) {
  const files = collectFiles(dir).map((path) => ({
    path,
    rel: relative(dir, path).replace(/\\/g, '/') || path.replace(/\\/g, '/'),
    content: readFileSync(path, 'utf8'),
    isHtml: /\.html$/i.test(path),
    isCss: /\.(css|scss|vue|svelte|astro)$/i.test(path),
    isCode: /\.(tsx|jsx|ts|js|vue|svelte|astro)$/i.test(path),
    isMarkup: /\.(tsx|jsx|html|vue|svelte|astro)$/i.test(path),
  }))

  const htmlFiles = files.filter((f) => f.isHtml)
  const cssFiles = files.filter((f) => f.isCss)
  const codeFiles = files.filter((f) => f.isCode)
  const markupFiles = files.filter((f) => f.isMarkup)

  const allCss = cssFiles.map((f) => f.content).join('\n') + '\n' + htmlFiles.map((f) => f.content).join('\n')
  const allCode = codeFiles.map((f) => f.content).join('\n')
  const allMarkup = markupFiles.map((f) => f.content).join('\n')

  const findings = []
  const seenKeys = new Set()
  const add = (severity, rule, file, line, message) => {
    const key = `${rule}|${file}|${line}`
    if (seenKeys.has(key)) return
    seenKeys.add(key)
    findings.push({ severity, rule, file, line, message })
  }

  // 1. HTML head hygiene: zoom-disabled (FAIL) & missing-theme-color (WARN)
  for (const hf of htmlFiles) {
    const vpMatch = hf.content.match(/<meta\b[^>]*name=["']viewport["'][^>]*>/i)
    if (vpMatch) {
      if (/user-scalable\s*=\s*(?:no|0)\b|maximum-scale\s*=\s*1(?:\.0+)?(?=\s|[,;'"\x3e]|$)/i.test(vpMatch[0])) {
        add('fail', 'zoom-disabled', hf.rel, lineOfIndex(hf.content, vpMatch.index), 'viewport meta disables pinch zoom (remove user-scalable=no and maximum-scale=1)')
      }
    }
    if (/<head\b/i.test(hf.content) && !/<meta\b[^>]*name=["']theme-color["'][^>]*>/i.test(hf.content)) {
      const headIdx = hf.content.search(/<head\b/i)
      add('warn', 'missing-theme-color', hf.rel, lineOfIndex(hf.content, headIdx), 'document <head> lacks <meta name="theme-color" content="..."> matching page background')
    }
  }

  // 2. Never block paste (FAIL)
  for (const cf of codeFiles) {
    const re = /onPaste\s*=\s*\{[^}]*preventDefault\s*\(/g
    let m
    while ((m = re.exec(cf.content))) {
      add('fail', 'paste-blocked', cf.rel, lineOfIndex(cf.content, m.index), 'onPaste calls preventDefault(); never block users from pasting into form fields')
    }
  }

  // 3. Clickable <tr> / non-grid focusable <tr> anti-pattern (FAIL)
  for (const mf of markupFiles) {
    // 3a. <tr tabIndex={0} ...> or <tr tabindex="0" ...> outside role="grid" / role="treegrid"
    const hasGridRole = /role\s*=\s*["'](grid|treegrid)["']/i.test(mf.content)
    if (!hasGridRole) {
      const trFocusRe = /<tr\b[^>]*\b(?:tabIndex\s*=\s*\{?\s*0\s*\}?|tabindex\s*=\s*["']0["'])[^>]*>/gi
      let m
      while ((m = trFocusRe.exec(mf.content))) {
        add(
          'fail',
          'clickable-row-no-button',
          mf.rel,
          lineOfIndex(mf.content, m.index),
          'focusable <tr tabIndex={0}> outside role="grid"; place a native <button> or <a href> inside the primary cell instead'
        )
      }
    }

    // 3b. The native control owns the action, even if the row also contains one.
    const trOpenRe = /<tr(?=[\s/>])/gi
    let m
    while ((m = trOpenRe.exec(mf.content))) {
      const names = rowAttributeNames(mf.content, trOpenRe.lastIndex, mf.isHtml)
      if (['onclick', 'onclickcapture', '@click', 'v-on:click', 'on:click'].some(attr => names.has(attr))) {
        add(
          'fail',
          'clickable-row-no-button',
          mf.rel,
          lineOfIndex(mf.content, m.index),
          'move the click handler off <tr> and onto a native <button> or <a href> inside the primary cell; the row itself must not handle clicks'
        )
      }
    }

    // 3c. Bare <div onClick> or <span onClick> acting as a button (ignore modal/drawer backdrop click-to-close or stopPropagation)
    const divClickRe = /<(div|span)\b([^>]*\bonClick\s*=\s*\{([^}]*)\}[^>]*)>/g
    while ((m = divClickRe.exec(mf.content))) {
      const attrs = m[2]
      const handler = m[3]
      const isBackdropOrGuard =
        /(?:backdrop|overlay|scrim|modal|drawer|dialog|sheet)/i.test(attrs) ||
        /stopPropagation\s*\(/.test(handler) ||
        /target\s*===\s*(?:e\.)?currentTarget/.test(handler)
      const hasSemanticRole = /\brole\s*=\s*["'](?:button|link|tab|option|menuitem|switch|checkbox|radio|dialog|alertdialog|presentation|none)["']/.test(attrs)
      if (!isBackdropOrGuard && !hasSemanticRole) {
        add(
          'fail',
          'clickable-div-no-control',
          mf.rel,
          lineOfIndex(mf.content, m.index),
          `<${m[1]} onClick> used for interaction without native <button>/<a href> (or explicit ARIA role + keyboard support)`
        )
      }
    }
  }

  // 4. Touch responsiveness: touch-action: manipulation & -webkit-tap-highlight-color (WARN)
  const hasInteractiveUi = /<(button|a|input|select)\b/i.test(allMarkup)
  const primaryCss = cssFiles[0]?.rel || htmlFiles[0]?.rel || 'styles.css'
  if (hasInteractiveUi && cssFiles.length > 0) {
    if (!/touch-action\s*:\s*manipulation\b/i.test(allCss)) {
      add('warn', 'missing-touch-action', primaryCss, 1, 'add touch-action: manipulation on interactive controls to eliminate mobile double-tap zoom delay')
    }
    if (!/-webkit-tap-highlight-color\s*:/i.test(allCss)) {
      add('warn', 'missing-tap-highlight', primaryCss, 1, 'set -webkit-tap-highlight-color intentionally so mobile taps do not flash raw system highlight boxes')
    }
  }

  // 5. Safe-area insets on fixed/sticky chrome & overlays (WARN)
  const hasFixedOrSticky = /position\s*:\s*(fixed|sticky)\b/i.test(allCss)
  if (hasFixedOrSticky && cssFiles.length > 0) {
    if (!/env\s*\(\s*safe-area-inset-/i.test(allCss)) {
      add('warn', 'missing-safe-area-inset', primaryCss, 1, 'fixed/sticky chrome or full-bleed layout lacks env(safe-area-inset-*) padding for notched/mobile devices')
    }
    for (const hf of htmlFiles) {
      const vpMatch = hf.content.match(/<meta\b[^>]*name=["']viewport["'][^>]*>/i)
      if (vpMatch && !/viewport-fit\s*=\s*cover/i.test(vpMatch[0])) {
        add('warn', 'missing-viewport-fit-cover', hf.rel, lineOfIndex(hf.content, vpMatch.index), 'add viewport-fit=cover to viewport meta so env(safe-area-inset-*) takes effect on notched screens')
      }
    }
  }

  // 6. Overscroll containment on dialogs / drawers / modals (WARN)
  const hasModalOrDrawer = /<dialog\b|role\s*=\s*["'](dialog|alertdialog)["']|className\s*=\s*["'][^"']*(modal|drawer)/i.test(allMarkup)
  if (hasModalOrDrawer && cssFiles.length > 0 && !/overscroll-behavior(?:-[xy])?\s*:\s*contain\b/i.test(allCss)) {
    add('warn', 'missing-overscroll-contain', primaryCss, 1, 'modal/drawer surface lacks overscroll-behavior: contain to stop scroll chaining into the background page')
  }

  // 7. Brand & technical code translation guard: translate="no" (WARN)
  const hasBrandOrCodes = /className\s*=\s*["'][^"']*(?:brand|logo|wordmark|batch-id|code|corridor|sku|ref)/i.test(allMarkup) || /<code\b/i.test(allMarkup)
  if (hasBrandOrCodes && !/\btranslate\s*=\s*["']no["']/i.test(allMarkup)) {
    const firstMarkup = markupFiles[0]?.rel || 'src/App.tsx'
    add('warn', 'missing-translate-no', firstMarkup, 1, 'wrap brand wordmarks, batch/order IDs, and technical codes with translate="no" so auto-translate does not garble them')
  }

  // 8. Browser locale detection for Intl formatters (WARN)
  const usesIntl = /Intl\.(NumberFormat|DateTimeFormat|RelativeTimeFormat)\s*\(/.test(allCode)
  const readsNavigatorLang = /navigator\.languages?/.test(allCode)
  if (usesIntl && !readsNavigatorLang) {
    for (const cf of codeFiles) {
      const hardcodedLocale = cf.content.match(/(?:const\s+\w*LOCALE\w*\s*=\s*['"][a-z]{2}(?:-[A-Z]{2})?['"]|Intl\.(?:NumberFormat|DateTimeFormat|RelativeTimeFormat)\s*\(\s*['"][a-z]{2}(?:-[A-Z]{2})?['"])/)
      if (hardcodedLocale) {
        add(
          'warn',
          'hardcoded-intl-locale',
          cf.rel,
          lineOfIndex(cf.content, hardcodedLocale.index),
          'Intl formatter hardcodes a fixed locale without detecting navigator.languages (derive default locale from navigator.languages?.[0] || navigator.language || fallback)'
        )
        break
      }
    }
  }

  // 9. Unsaved form changes beforeunload guard (WARN)
  const hasStatefulForm = /<form\b[^>]*onSubmit/i.test(allMarkup) && /<(input|textarea)\b/i.test(allMarkup)
  if (hasStatefulForm && !/\bbeforeunload\b/.test(allCode)) {
    const formFile = markupFiles.find((f) => /<form\b[^>]*onSubmit/i.test(f.content))
    const idx = formFile ? formFile.content.search(/<form\b[^>]*onSubmit/i) : 0
    add(
      'warn',
      'missing-beforeunload-guard',
      formFile?.rel || 'src/App.tsx',
      formFile ? lineOfIndex(formFile.content, idx) : 1,
      'verify dirty-state protection or draft recovery; attach beforeunload only while unsaved changes are at stake'
    )
  }

  // 10. spellCheck={false} on code/ID/reference/email/search text inputs (WARN)
  const techInputRe = /<(input|textarea)\b([^>]*)>/gi
  let spellcheckWarns = 0
  for (const mf of markupFiles) {
    let m
    while ((m = techInputRe.exec(mf.content))) {
      const attrs = m[2]
      if (/type\s*=\s*["'](?:checkbox|radio|hidden|range|color|date|time|file|submit|button)["']/i.test(attrs)) continue
      const isTechField = /(?:id|name|placeholder)\s*=\s*["'][^"']*(?:ref|code|sha|token|key|batch|invoice|iban|sku|email|url|slug|id\b)/i.test(attrs)
      const hasSpellCheckFalse = /spellCheck\s*=\s*\{\s*false\s*\}|spellcheck\s*=\s*["']false["']/i.test(attrs)
      if (isTechField && !hasSpellCheckFalse) {
        spellcheckWarns++
        if (spellcheckWarns <= 4) {
          add('warn', 'missing-spellcheck-false', mf.rel, lineOfIndex(mf.content, m.index), 'code/ID/reference/email field lacks spellCheck={false} to avoid distracting red squiggles')
        }
      }
    }
  }

  // 11. Destructive or mutating action recovery (Undo window or confirmation dialog) (WARN)
  const mutRe = /\b(?:handleDelete|handleRemove|handleRollback|handleRetry|handleArchive|handleSchedule|handleCreate|handleDeploy|onSubmit)\b/
  const hasMutationHandler = mutRe.test(allCode)
  const hasStateList = /useState\s*</.test(allCode) && /<table\b|<form\b/i.test(allMarkup)
  if (hasMutationHandler && hasStateList) {
    const hasUndoOrConfirm =
      /\bUndo\b|onUndo|handleUndo|role\s*=\s*["']alertdialog["']|confirm(?:Delete|Rollback|Action|Dialog)/i.test(allCode)
    if (!hasUndoOrConfirm) {
      const mutFile = codeFiles.find((f) => mutRe.test(f.content))
      const idx = mutFile ? mutFile.content.search(mutRe) : 0
      add(
        'warn',
        'mutation-without-recovery',
        mutFile?.rel || 'src/App.tsx',
        mutFile ? lineOfIndex(mutFile.content, idx) : 1,
        'mutating/destructive state action has no Undo toast window or explicit confirmation dialog'
      )
    }
  }

  // 12. Typographic ellipsis "…" instead of ASCII "..." in UI copy/placeholders (WARN)
  let ellipsisWarns = 0
  for (const mf of markupFiles) {
    const ellRe = /(?:placeholder\s*=\s*["'][^"']*\.{3}["']|>[ \t]*[A-Za-z][^<>{}\n]*\.{3}[ \t]*<)/g
    let m
    while ((m = ellRe.exec(mf.content))) {
      ellipsisWarns++
      if (ellipsisWarns <= 4) {
        add('warn', 'ascii-ellipsis-in-ui', mf.rel, lineOfIndex(mf.content, m.index), 'use typographic ellipsis "…" instead of three ASCII dots "..." in UI copy and placeholders')
      }
    }
  }

  const fails = findings.filter((f) => f.severity === 'fail')
  const warns = findings.filter((f) => f.severity === 'warn')
  return { rootDir: resolve(dir), fileCount: files.length, fails, warns, findings }
}

const isCli = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isCli) {
  const usage = 'Usage: node source-lint.mjs <project-dir> [--gate] [--strict] [--out report.json]'
  let args
  try {
    args = parseArgs({ allowPositionals: true, options: {
      gate: { type: 'boolean' }, strict: { type: 'boolean' }, out: { type: 'string' }, help: { type: 'boolean', short: 'h' },
    } })
  } catch (error) {
    console.error(error.message)
    process.exit(2)
  }
  const { gate, strict, out: outPath, help } = args.values
  if (help || args.positionals.length !== 1 || !args.positionals[0].trim()) {
    console.log(usage)
    process.exit(help ? 0 : 2)
  }
  const rootDir = resolve(args.positionals[0])
  if (!existsSync(rootDir)) {
    console.error(`source-lint: path does not exist: ${rootDir}`)
    process.exit(2)
  }
  const report = lintProject(rootDir)
  if (!report.fileCount) {
    console.error(`source-lint: no supported web source files in ${rootDir}`)
    process.exit(2)
  }
  if (outPath) {
    const absOut = resolve(outPath)
    mkdirSync(dirname(absOut), { recursive: true })
    writeFileSync(absOut, JSON.stringify(report, null, 2))
  }

  console.log(`UIFusion Source Lint -> ${rootDir} (${report.fileCount} files)`)
  if (report.fails.length) {
    console.log(`\nFAIL (${report.fails.length}):`)
    for (const f of report.fails) console.log(`  ${f.file}:${f.line} [${f.rule}] ${f.message}`)
  }
  if (report.warns.length) {
    console.log(`\nWARN (${report.warns.length}):`)
    for (const f of report.warns) console.log(`  ${f.file}:${f.line} [${f.rule}] ${f.message}`)
  }
  if (!report.fails.length && !report.warns.length) {
    console.log('\nsource-lint passed (0 fail, 0 warn)')
  } else {
    console.log(`\nsource-lint summary: ${report.fails.length} fail, ${report.warns.length} warn`)
  }

  const failed = report.fails.length > 0 || (strict && report.warns.length > 0)
  if (gate && failed) process.exit(1)
}
