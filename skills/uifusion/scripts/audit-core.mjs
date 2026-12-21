// Runs inside headless Chromium via page.evaluate().
// Deterministic rule engine fusing Gemini Frontend Design invariants with
// Stageshow optical craft, box-fit, and stage isolation checks.

export function runPageAudit(options = {}) {
  const mode = options.mode || 'hero' // 'hero' | 'workspace' | 'stage'
  const phase = options.phase || 'desktop' // 'desktop' | 'scrolled' | 'mobile' | 'reduced'
  const mobile = phase === 'mobile'
  const findings = []
  const metrics = {
    mode,
    phase,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    fontFamilies: [],
    bodyFontSizes: [],
    stageCount: document.querySelectorAll('.ss-stage').length,
    checkedTextNodes: 0,
    checkedContrastNodes: 0,
    manualContrastNodes: 0,
  }

  const add = (severity, rule, element, message, evidence = {}) => {
    findings.push({ severity, rule, phase, element, message, evidence })
  }

  const px = (v) => parseFloat(v) || 0
  const round = (v) => Math.round(v * 100) / 100
  const labelOf = (el) => {
    if (!el || !el.tagName) return 'document'
    const tag = el.tagName.toLowerCase()
    const id = el.id ? `#${el.id}` : ''
    const cls =
      typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.')
        : ''
    return `${tag}${id}${cls}`
  }

  const inStage = (el) => Boolean(el && el.closest && el.closest('.ss-stage'))
  const isVisuallyHidden = (el) => {
    if (!el || el.nodeType !== 1) return true
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return true
    for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
      const cs = getComputedStyle(a)
      if (cs.display === 'none' || cs.visibility === 'hidden') return true
      if (parseFloat(cs.opacity) < 0.05) return true
      if (cs.clip === 'rect(0px, 0px, 0px, 0px)' || cs.clipPath === 'inset(50%)') return true
    }
    return false
  }

  // Computed colors may be oklch(), display-p3, lab(), etc. Convert through
  // the browser's sRGB canvas instead of silently treating them as transparent.
  const colors = new Map()
  let canvas
  const parseColor = (str) => {
    if (!str || str === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }
    let m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i)
    if (m) {
      let a = 1
      if (m[4] !== undefined) a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])
      return { r: parseFloat(m[1]), g: parseFloat(m[2]), b: parseFloat(m[3]), a }
    }
    m = str.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\)/i)
    if (m) {
      let a = 1
      if (m[4] !== undefined) a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])
      return { r: parseFloat(m[1]) * 255, g: parseFloat(m[2]) * 255, b: parseFloat(m[3]) * 255, a }
    }
    if (!CSS.supports('color', str)) return null
    if (!colors.has(str)) {
      if (!canvas) {
        const pixel = document.createElement('canvas')
        pixel.width = pixel.height = 1
        canvas = pixel.getContext('2d', { willReadFrequently: true })
      }
      canvas.clearRect(0, 0, 1, 1)
      canvas.fillStyle = str
      canvas.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data
      colors.set(str, { r, g, b, a: a / 255 })
    }
    return colors.get(str)
  }

  const composite = (fg, bg) => {
    const a = fg.a + bg.a * (1 - fg.a)
    if (a <= 0) return { r: 255, g: 255, b: 255, a: 1 }
    return {
      r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
      g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
      b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
      a,
    }
  }

  const luminance = ({ r, g, b }) => {
    const lin = [r, g, b].map((c) => {
      const s = c / 255
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
  }

  const contrastRatio = (c1, c2) => {
    const l1 = luminance(c1)
    const l2 = luminance(c2)
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
  }

  const effectiveBg = (el) => {
    const layers = []
    // Hit-test transparent positioned overlays only where they are painted.
    // Clamping an offscreen bar to the viewport edge samples unrelated content.
    const seen = new Set()
    for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
      seen.add(a)
      const cs = getComputedStyle(a)
      if (cs.backgroundImage !== 'none') return { overMedia: true, color: null }
      const c = parseColor(cs.backgroundColor)
      if (c?.a > 0) {
        layers.push(c)
        if (c.a >= 0.99) break
      }
      if (cs.position !== 'fixed' && cs.position !== 'absolute') continue
      const r = el.getBoundingClientRect()
      const x = r.left + r.width / 2
      const y = r.top + r.height / 2
      if (x < 0 || x >= innerWidth || y < 0 || y >= innerHeight) continue
      const stack = document.elementsFromPoint(x, y)
      const index = stack.indexOf(el)
      if (index < 0) continue
      for (const under of stack.slice(index + 1)) {
        if (seen.has(under) || el.contains(under)) continue
        const style = getComputedStyle(under)
        if (under.matches('img, video, canvas, picture') || style.backgroundImage !== 'none') {
          return { overMedia: true, color: null }
        }
        const u = parseColor(style.backgroundColor)
        if (u?.a > 0) {
          layers.push(u)
          if (u.a >= 0.99) break
        }
      }
      break
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 }
    for (let i = layers.length - 1; i >= 0; i--) {
      bg = composite(layers[i], bg)
    }
    return { overMedia: false, color: bg }
  }

  const hasDirectText = (el) => {
    for (const node of el.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && node.textContent.trim().length > 0) return true
    }
    return false
  }

  const isCodeElement = (el) => Boolean(el.closest('code, pre, kbd, samp, [data-code], .ss-term'))
  const isMonoFont = (family) => /(mono|consolas|courier|menlo|fira code|jetbrains|sfmono|source code)/i.test(family)

  const validationMessages = new Set()
  // 1. Horizontal overflow (desktop & mobile)
  if (phase === 'desktop' || phase === 'mobile') {
    const overflow = document.documentElement.scrollWidth - window.innerWidth
    if (overflow > 1) {
      add('fail', 'horizontal-overflow', 'html', `page overflows viewport horizontally by ${round(overflow)}px at ${window.innerWidth}px`, {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      })
    }
  }

  // 2. Scrolled phase checks (sticky header separation & stuck opacity:0 reveals)
  if (phase === 'scrolled') {
    const header = document.querySelector('header')
    if (header && !isVisuallyHidden(header)) {
      const cs = getComputedStyle(header)
      if (cs.position === 'fixed' || cs.position === 'sticky') {
        const bg = parseColor(cs.backgroundColor)
        const hasBg = bg && bg.a >= 0.65
        const hasBlur = cs.backdropFilter && cs.backdropFilter !== 'none'
        const hasBorder = px(cs.borderBottomWidth) >= 1 && (parseColor(cs.borderBottomColor)?.a || 0) > 0.04
        const hasShadow = cs.boxShadow && cs.boxShadow !== 'none'
        if (!hasBg && !hasBlur && !hasBorder && !hasShadow) {
          add('fail', 'unseparated-sticky-nav', labelOf(header), 'fixed/sticky header has no surface background, blur, or hairline border when scrolled', {
            position: cs.position,
            backgroundColor: cs.backgroundColor,
          })
        }
      }
    }
    // Check elements in the current scrolled viewport that remain stuck at opacity 0
    for (const el of document.querySelectorAll('main section, main h1, main h2, main h3, main p, footer')) {
      if (inStage(el)) continue
      const r = el.getBoundingClientRect()
      if (r.height < 8 || r.width < 8) continue
      if (r.top >= 40 && r.bottom <= window.innerHeight - 40) {
        const cs = getComputedStyle(el)
        if (cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) < 0.15) {
          add('fail', 'invisible-reveal', labelOf(el), 'in-view content remains invisible (opacity < 0.15) after scroll', {
            opacity: cs.opacity,
          })
        }
      }
    }
    return { findings, metrics }
  }

  // 3. Reduced motion phase checks
  if (phase === 'reduced') {
    for (const el of document.querySelectorAll('main h1, main h2, main section, header')) {
      if (inStage(el)) continue
      const r = el.getBoundingClientRect()
      if (r.width < 8 || r.height < 8) continue
      if (r.top < window.innerHeight && r.bottom > 0) {
        const cs = getComputedStyle(el)
        if (cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) < 0.85) {
          add('fail', 'reduced-motion-hidden', labelOf(el), 'above-the-fold element stays dimmed/hidden under prefers-reduced-motion: reduce', {
            opacity: cs.opacity,
          })
        }
      }
    }
    return { findings, metrics }
  }

  const all = [...document.querySelectorAll('body *')]

  // 4. Mobile phase checks (legibility floor, overflow already checked)
  if (mobile) {
    let tinyMobileCount = 0
    for (const el of all) {
      if (!hasDirectText(el) || isVisuallyHidden(el)) continue
      const cs = getComputedStyle(el)
      const r = el.getBoundingClientRect()
      // Account for CSS transform scale (e.g. scaled Stage on narrow phone)
      let scale = 1
      for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
        const t = getComputedStyle(a).transform
        if (t && t !== 'none') {
          const m = t.match(/matrix\(([^)]+)\)/)
          if (m) {
            const parts = m[1].split(',').map(Number)
            scale *= Math.hypot(parts[0], parts[1])
          }
        }
      }
      const renderedSize = px(cs.fontSize) * scale
      if (renderedSize < 9.7 && r.width > 0 && el.textContent.trim().length > 1) {
        tinyMobileCount++
        if (tinyMobileCount <= 5) {
          add('fail', 'tiny-mobile-text', labelOf(el), `renders at ${round(renderedSize)}px on ${window.innerWidth}px mobile (minimum 10px)`, {
            fontSize: cs.fontSize,
            effectiveScale: round(scale),
            text: el.textContent.trim().slice(0, 40),
          })
        }
      }
    }

    // Mobile touch target floor (WCAG 2.2 SC 2.5.8 minimum 24x24px on standalone interactive controls)
    if (mode !== 'stage') {
      let smallTouchCount = 0
      for (const el of document.querySelectorAll('button, a[href], [role="button"], input[type="checkbox"], input[type="radio"]')) {
        if (inStage(el) || isVisuallyHidden(el) || el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') continue
        // Exempt inline prose links inside paragraphs/lists/cells
        if (el.matches('a[href]') && el.closest('p, li, td, dd') && getComputedStyle(el).display === 'inline') continue
        // Exempt checkboxes/radios wrapped in a larger accessible <label> hit area
        if (el.matches('input[type="checkbox"], input[type="radio"]')) {
          const wrapLabel = el.closest('label')
          if (wrapLabel) {
            const lr = wrapLabel.getBoundingClientRect()
            if (lr.width >= 23.5 && lr.height >= 23.5) continue
          }
        }
        const r = el.getBoundingClientRect()
        if (r.width < 23.5 || r.height < 23.5) {
          smallTouchCount++
          if (smallTouchCount <= 5) {
            add('warn', 'small-touch-target', labelOf(el), `mobile interactive control renders at ${round(r.width)}x${round(r.height)}px (check 24x24 CSS px or WCAG 2.5.8 exceptions such as spacing; aim for >= 40px)`, {
              width: round(r.width),
              height: round(r.height),
            })
          }
        }
      }
    }
  }

  // Shared opening checks: mobile-only navigation, dialogs and fields must be
  // inspected in the layout where they actually exist, not just on desktop.
  if (mode !== 'stage') {
    if (!document.documentElement.lang.trim()) add('fail', 'document-language', 'html', 'set lang to the page language')
    if (!document.title.trim()) add('fail', 'document-title', 'head', 'provide a meaningful document title')
    const ids = new Map()
    for (const el of document.querySelectorAll('[id]')) ids.set(el.id, (ids.get(el.id) || 0) + 1)
    for (const el of all) {
      if (inStage(el) || isVisuallyHidden(el)) continue
      if (el.tabIndex > 0) add('warn', 'positive-tabindex', labelOf(el), 'keep keyboard order in the DOM rather than using positive tabindex')
      if (el.tabIndex >= 0 && el.closest('[aria-hidden="true"]') && !el.closest('[inert]') && !el.matches(':disabled')) {
        add('fail', 'hidden-tab-stop', labelOf(el), 'sequentially focusable element is hidden from assistive technology; remove aria-hidden or make inactive content inert')
      }
      for (const attr of ['aria-labelledby', 'aria-describedby', 'aria-errormessage']) {
        if (!el.hasAttribute(attr) || (attr === 'aria-errormessage' && el.getAttribute('aria-invalid') !== 'true')) continue
        for (const id of el.getAttribute(attr).trim().split(/\s+/)) {
          if (id && attr !== 'aria-labelledby' && el.getAttribute('aria-invalid') === 'true') validationMessages.add(id)
          if (!id || ids.get(id) !== 1) {
            add('warn', 'aria-reference', labelOf(el), `${attr} must reference an unambiguous ID; "${id}" resolves to ${ids.get(id) || 0} elements`)
          }
        }
      }
    }
  }

  // 5. Broken or stretched images
  for (const img of document.querySelectorAll('img')) {
    if (isVisuallyHidden(img)) continue
    if (mode !== 'stage' && !inStage(img) && !img.hasAttribute('alt') &&
        !img.closest('[aria-hidden="true"]') && !img.matches('[role="presentation"], [role="none"]') &&
        !img.getAttribute('aria-label')?.trim() && !img.getAttribute('aria-labelledby')?.trim()) {
      add('fail', 'image-alt', labelOf(img), 'describe the image purpose with alt; use alt="" only for decorative images')
    }
    if (!img.complete && img.loading === 'lazy' && img.getBoundingClientRect().top >= innerHeight) continue
    if (!img.complete || img.naturalWidth === 0) {
      add('fail', 'broken-image', labelOf(img), `image failed to load (${img.getAttribute('src') || 'no src'})`)
    } else {
      const r = img.getBoundingClientRect()
      const cs = getComputedStyle(img)
      if (r.width > 32 && r.height > 32 && !['cover', 'contain', 'scale-down'].includes(cs.objectFit)) {
        const natRatio = img.naturalWidth / img.naturalHeight
        const renRatio = r.width / r.height
        const distortion = Math.abs(natRatio - renRatio) / Math.max(natRatio, renRatio)
        if (distortion > 0.22) {
          add('fail', 'broken-image', labelOf(img), `image aspect ratio distorted by ${Math.round(distortion * 100)}% without object-fit: cover/contain`, {
            natural: `${img.naturalWidth}x${img.naturalHeight}`,
            rendered: `${round(r.width)}x${round(r.height)}`,
          })
        }
      }
    }
  }

  // 6. Stage outline isolation: no h1-h6 inside .ss-stage
  for (const h of document.querySelectorAll('.ss-stage h1, .ss-stage h2, .ss-stage h3, .ss-stage h4, .ss-stage h5, .ss-stage h6')) {
    add('fail', 'stage-heading-leak', labelOf(h), `heading <${h.tagName.toLowerCase()}> inside .ss-stage pollutes host page outline; use <div>`)
  }

  // 7. Identify opening hero container & navbar brand for exemptions
  const h1 = [...document.querySelectorAll('h1')].find((el) => !inStage(el) && !isVisuallyHidden(el))
  const heroSection = mode === 'hero' && h1 ? h1.closest('section, [data-hero], header + div') || h1.parentElement : null
  const headerEl = document.querySelector('header')
  const brandEl =
    headerEl &&
    (headerEl.querySelector('[data-brand], .brand, .wordmark, .logo') ||
      headerEl.querySelector('a, span, div'))

  // 8. Desktop navigation checks
  if (!mobile && headerEl && !isVisuallyHidden(headerEl)) {
    const navLinks = [...headerEl.querySelectorAll('nav a, nav button')].filter((el) => !isVisuallyHidden(el))
    if (navLinks.length >= 2) {
      const tops = navLinks.map((a) => a.getBoundingClientRect().top)
      if (Math.max(...tops) - Math.min(...tops) > 18) {
        add('fail', 'nav-wrap', labelOf(headerEl), 'desktop navigation links wrap across multiple rows', {
          rowSpreadPx: round(Math.max(...tops) - Math.min(...tops)),
        })
      }
      for (const link of navLinks) {
        const cs = getComputedStyle(link)
        const lh = px(cs.lineHeight) || px(cs.fontSize) * 1.3
        const r = link.getBoundingClientRect()
        const innerH = r.height - px(cs.paddingTop) - px(cs.paddingBottom) - px(cs.borderTopWidth) - px(cs.borderBottomWidth)
        if (innerH > lh * 1.75) {
          add('fail', 'nav-wrap', labelOf(link), `nav link "${link.textContent.trim()}" wraps onto multiple lines`)
        }
      }
      if (brandEl && !navLinks.includes(brandEl)) {
        const bcs = getComputedStyle(brandEl)
        const lcs = getComputedStyle(navLinks[0])
        const bSize = px(bcs.fontSize)
        const lSize = px(lcs.fontSize)
        const bWeight = parseInt(bcs.fontWeight, 10) || 400
        const lWeight = parseInt(lcs.fontWeight, 10) || 400
        if (bSize < lSize + 1.5 && bWeight < lWeight + 100 && !brandEl.querySelector('svg')) {
          add('warn', 'weak-brand-mark', labelOf(brandEl), `brand wordmark (${bSize}px / ${bWeight}) lacks stronger visual presence than nav links (${lSize}px / ${lWeight})`)
        }
      }
    }
  }

  // 9. Opening Hero checks (Mode A)
  if (!mobile && mode === 'hero' && h1 && heroSection) {
    const hr = heroSection.getBoundingClientRect()
    const bodyBg = getComputedStyle(document.body).backgroundColor
    const heroBg = getComputedStyle(heroSection).backgroundColor
    const heroBgImg = getComputedStyle(heroSection).backgroundImage
    if ((heroBg !== bodyBg || heroBgImg !== 'none') && hr.top > 8) {
      add('warn', 'hero-top-gap', labelOf(heroSection), `hero surface starts at y=${round(hr.top)}px instead of bleeding to y=0 behind a borderless header`)
    }

    // Supporting copy word count (paragraphs directly inside hero header/copy block, outside .ss-stage)
    const heroParas = [...heroSection.querySelectorAll('p')].filter(
      (p) => !inStage(p) && !isVisuallyHidden(p) && !p.closest('[data-stage-card], .bento, .feature-card')
    )
    const copyWords = heroParas
      .filter((p) => p.getBoundingClientRect().top < window.innerHeight * 0.85)
      .map((p) => p.textContent.trim().split(/\s+/).filter(Boolean).length)
      .reduce((a, b) => a + b, 0)
    if (copyWords > 32) {
      add('fail', 'hero-copy-bloat', labelOf(heroSection), `hero supporting copy has ${copyWords} words (keep <= 25 words so display scale leads)`, { copyWords })
    } else if (copyWords > 25) {
      add('warn', 'hero-copy-bloat', labelOf(heroSection), `hero supporting copy has ${copyWords} words (target <= 25 words)`, { copyWords })
    }

    // Detect 3-4 column KPI/spec strip bolted to hero bottom
    for (const strip of heroSection.querySelectorAll('div, ul, dl')) {
      if (inStage(strip) || isVisuallyHidden(strip)) continue
      const sr = strip.getBoundingClientRect()
      if (sr.top < h1.getBoundingClientRect().bottom || sr.height > 180 || sr.width < window.innerWidth * 0.45) continue
      const kids = [...strip.children].filter((c) => !isVisuallyHidden(c))
      if (kids.length >= 3 && kids.length <= 4) {
        const sameRow = Math.max(...kids.map((k) => k.getBoundingClientRect().top)) - Math.min(...kids.map((k) => k.getBoundingClientRect().top)) < 24
        const looksLikeMetrics = kids.filter((k) => /\d+[%+kKmMxsS]?/.test(k.textContent) && k.textContent.trim().length <= 48).length >= 3
        if (sameRow && looksLikeMetrics) {
          add('fail', 'hero-kpi-strip', labelOf(strip), `found ${kids.length}-column KPI/spec strip bolted inside hero; remove bottom hero stat bars`)
          break
        }
      }
    }

    // Detect cliché 50/50 split hero (left trapped H1 + long text/2 buttons/stat strip beside right media)
    const h1r = h1.getBoundingClientRect()
    if (h1r.width <= window.innerWidth * 0.5 && h1r.left < window.innerWidth * 0.16 && h1r.right < window.innerWidth * 0.56) {
      const heroBtns = [...heroSection.querySelectorAll('button, a')].filter(
        (b) => !inStage(b) && !isVisuallyHidden(b) && b.getBoundingClientRect().right < window.innerWidth * 0.56
      )
      const rightPeer = [...heroSection.children].some((c) => {
        if (c.contains(h1) || isVisuallyHidden(c)) return false
        const cr = c.getBoundingClientRect()
        return cr.left >= window.innerWidth * 0.45 && cr.width >= window.innerWidth * 0.3 && cr.height >= 220
      })
      if (rightPeer && (copyWords > 24 || heroBtns.length >= 2)) {
        add('warn', 'split-hero-cliche', labelOf(heroSection), 'cliché 50/50 left-column H1 split hero detected; let headline command full width, center, or depth')
      }
    }
  }

  // 10. Walk all visible page elements for typography, contrast, anti-clutter, motion
  const fontFamilies = new Set()
  const bodySizeBuckets = new Map() // rounded px -> sample selector
  let contrastFailures = 0
  let tinyAtfFailures = 0
  let transitionAllFailures = 0
  let emDashFailures = 0
  let badgeFailures = 0
  let capsFailures = 0

  const checkContrast = (cs, bg, element, subject, rule = 'wcag-contrast') => {
    const fg = parseColor(cs.color)
    if (!fg || !bg) {
      metrics.manualContrastNodes++
      return
    }
    const ratio = contrastRatio(fg.a < 0.99 ? composite(fg, bg) : fg, bg)
    const size = px(cs.fontSize)
    const large = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700)
    const threshold = large ? 3 : 4.5
    metrics.checkedContrastNodes++
    if (ratio >= threshold || ++contrastFailures > 6) return
    add('fail', rule, element, `contrast ratio ${round(ratio)}:1 fails WCAG AA (${threshold}:1 required) on ${subject}`, {
      ratio: round(ratio),
      required: threshold,
      color: cs.color,
      bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
    })
  }

  // The closed value is painted by the select, not a direct text node. Its
  // popup rows have no layout boxes while closed and may be painted by the OS.
  const checkSelect = (select, cs) => {
    if (select.closest(':disabled, [aria-disabled="true"]')) return
    const name = labelOf(select)
    if (select.selectedOptions[0]?.label.trim()) {
      checkContrast(cs, effectiveBg(select).color, name, 'selected value')
    }
    for (const row of select.querySelectorAll('option, optgroup')) {
      if (row.closest('[hidden], :disabled') || !row.label.trim()) continue
      const style = getComputedStyle(row)
      if (style.display === 'none' || style.visibility !== 'visible') continue
      const bg = parseColor(style.backgroundColor)
      // Transparent native menus do not necessarily sit on the field's background.
      if (bg?.a !== 1 || style.backgroundImage !== 'none') {
        metrics.manualContrastNodes++
        continue
      }
      checkContrast(style, bg, `${name} ${labelOf(row)}`, 'native menu CSS', 'select-option-contrast')
    }
  }

  const heroBottomY = heroSection ? heroSection.getBoundingClientRect().bottom : 0

  for (const el of all) {
    if (inStage(el) || isVisuallyHidden(el)) continue
    const cs = getComputedStyle(el)
    const r = el.getBoundingClientRect()

    // transition: all check
    const tProps = cs.transitionProperty.split(',').map((s) => s.trim())
    const tDurs = cs.transitionDuration.split(',').map((s) => parseFloat(s) || 0)
    if (tProps.some((p, i) => p === 'all' && (tDurs[i] ?? tDurs[0] ?? 0) > 0)) {
      transitionAllFailures++
      if (transitionAllFailures <= 5) {
        add('fail', 'transition-all', labelOf(el), 'uses transition: all; transition explicit properties (transform, opacity, color, border-color)')
      }
    }

    // Headline italic split check (<br><em> inside h1/h2)
    if (el.matches('h1, h2') && el.querySelector('br') && el.querySelector('em, i')) {
      add('fail', 'headline-italic-split', labelOf(el), `headline uses <br><em> italic split ("${el.textContent.trim().slice(0, 50)}")`)
    }

    // Pre-heading eyebrow check
    if (el.matches('h1, h2')) {
      let prev = el.previousElementSibling
      while (prev && isVisuallyHidden(prev)) prev = prev.previousElementSibling
      if (prev && prev.matches('p, span, div') && !prev.querySelector('h1, h2, h3, img, nav, button, input')) {
        const txt = prev.textContent.trim()
        const pcs = getComputedStyle(prev)
        if (txt.length > 0 && txt.length <= 65 && px(pcs.fontSize) < px(cs.fontSize) * 0.72) {
          add('fail', 'pre-heading-eyebrow', labelOf(prev), `pre-heading eyebrow/kicker "${txt}" sits above <${el.tagName.toLowerCase()}>; start section directly with the heading`)
        }
      }
    }

    // Decorative numbering prefix check
    if (el.matches('h2, h3') && !el.closest('ol, [data-ordered-steps]')) {
      const txt = el.textContent.trim()
      if (/^(?:0[1-9]|\[\s*0?\d\s*\/\s*0?\d\s*\]|[IVX]{1,4}\.)\s+/.test(txt)) {
        add('fail', 'decorative-numbering', labelOf(el), `heading "${txt.slice(0, 48)}" uses decorative numeric/Roman prefix`)
      }
    }

    // Decorative non-interactive badge/chip check
    if (
      el.matches('span, div, p') &&
      !el.closest('button, a, label, table, [role="status"], [role="alert"], [data-semantic-status], [role="tablist"], [role="radiogroup"], input, select') &&
      el.children.length <= 2
    ) {
      const txt = el.textContent.trim()
      if (txt.length > 0 && txt.length <= 32 && r.height >= 16 && r.height <= 34 && r.width <= 220) {
        const bg = parseColor(cs.backgroundColor)
        const parentBg = el.parentElement ? parseColor(getComputedStyle(el.parentElement).backgroundColor) : null
        const hasDistinctBg = bg && bg.a > 0.04 && (!parentBg || bg.r !== parentBg.r || bg.g !== parentBg.g || bg.b !== parentBg.b || bg.a !== parentBg.a)
        const hasBorder = px(cs.borderTopWidth) >= 1 && (parseColor(cs.borderTopColor)?.a || 0) > 0.08
        const padX = px(cs.paddingLeft) + px(cs.paddingRight)
        const radius = px(cs.borderTopLeftRadius)
        if ((hasDistinctBg || hasBorder) && padX >= 10 && radius >= 4 && ['inline', 'inline-block', 'inline-flex', 'flex'].includes(cs.display)) {
          // Ensure it's not a full-width bar or keycap
          if (r.width < (el.parentElement?.getBoundingClientRect().width || 999) * 0.85 && !el.matches('kbd')) {
            badgeFailures++
            if (badgeFailures <= 5) {
              add('fail', 'decorative-badge', labelOf(el), `non-interactive decorative badge/chip "${txt}" detected; use plain typography or reserve pills for interactive controls / semantic table status`)
            }
          }
        }
      }
    }

    // Nested card-in-card cage check
    if (
      el.matches('article, div, section, li') &&
      !el.matches('table, thead, tbody, tr, td, th, button, input, select, dialog') &&
      r.width >= 160 &&
      r.height >= 80 &&
      r.width < window.innerWidth * 0.92
    ) {
      const hasCardBorder =
        px(cs.borderTopWidth) >= 1 &&
        px(cs.borderRightWidth) >= 1 &&
        px(cs.borderBottomWidth) >= 1 &&
        px(cs.borderLeftWidth) >= 1 &&
        (parseColor(cs.borderTopColor)?.a || 0) > 0.06
      const hasCardPad = px(cs.paddingTop) >= 12 && px(cs.paddingLeft) >= 12
      if (hasCardBorder && hasCardPad) {
        let ancestor = el.parentElement
        while (ancestor && ancestor !== document.body && !ancestor.matches('main, section')) {
          const acs = getComputedStyle(ancestor)
          const ar = ancestor.getBoundingClientRect()
          const aHasBorder =
            px(acs.borderTopWidth) >= 1 &&
            px(acs.borderRightWidth) >= 1 &&
            px(acs.borderBottomWidth) >= 1 &&
            px(acs.borderLeftWidth) >= 1 &&
            (parseColor(acs.borderTopColor)?.a || 0) > 0.06
          const aHasPad = px(acs.paddingTop) >= 12 && px(acs.paddingLeft) >= 12
          if (aHasBorder && aHasPad && ar.width < window.innerWidth * 0.92 && !ancestor.matches('dialog')) {
            add('fail', 'nested-card-cage', labelOf(el), `bordered card is nested inside bordered card ${labelOf(ancestor)}; group with spacing, 1px dividers, or surface tint`)
            break
          }
          ancestor = ancestor.parentElement
        }
      }
    }

    // Unit-wrapped stat check
    if (el.matches('[data-stat], [data-display-stat]')) {
      const rects = []
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      for (let t; (t = walker.nextNode()); ) {
        if (!t.textContent.trim()) continue
        const range = document.createRange()
        range.selectNodeContents(t)
        for (const cr of range.getClientRects()) {
          if (cr.width > 1 && cr.height > 1) rects.push(cr)
        }
      }
      if (rects.length >= 2) {
        const tops = rects.map((cr) => cr.top)
        if (Math.max(...tops) - Math.min(...tops) > px(cs.fontSize) * 0.55) {
          add('fail', 'unit-wrapped', labelOf(el), `display stat "${el.textContent.trim()}" wraps onto multiple lines; add white-space: nowrap`)
        }
      }
    }

    if (el.tagName === 'SELECT' && !el.multiple && el.size <= 1) {
      checkSelect(el, cs)
      continue
    }
    if (!hasDirectText(el)) continue
    const text = el.textContent.trim()
    if (!text) continue
    metrics.checkedTextNodes++

    const fontSize = px(cs.fontSize)
    const primaryFamily = cs.fontFamily.split(',')[0].replace(/['"]/g, '').trim().toLowerCase()

    // Font family budget & gratuitous mono
    if (!isCodeElement(el)) {
      if (primaryFamily) fontFamilies.add(primaryFamily)
      if (mode !== 'workspace' && isMonoFont(primaryFamily)) {
        add('warn', 'gratuitous-mono', labelOf(el), `monospace font "${primaryFamily}" used outside code/terminal ("${text.slice(0, 32)}"); use tabular-nums on body sans`)
      }
    }

    // Tracked-out ALL CAPS micro-labels
    const ls = cs.letterSpacing === 'normal' ? 0 : px(cs.letterSpacing)
    if (!isCodeElement(el) && cs.textTransform === 'uppercase' && fontSize <= 13.5 && ls >= fontSize * 0.075 && text.length <= 45) {
      capsFailures++
      if (capsFailures <= 5) {
        add('fail', 'tracked-caps-label', labelOf(el), `tracked ALL CAPS micro-label "${text}" (${round(fontSize)}px, letter-spacing ${round(ls)}px); use sentence case`)
      }
    }

    // Fake telemetry ("LIVE" / "SCROLL")
    if (!el.closest('table, code, pre') && /^(?:live|scroll|scroll down|scroll to explore)$/i.test(text)) {
      add('fail', 'fake-telemetry', labelOf(el), `synthetic "${text}" cue/telemetry detected; omit decorative LIVE/SCROLL indicators`)
    }

    // Above-the-fold text floor (< 13px on desktop)
    if (!mobile && mode !== 'stage' && r.top < window.innerHeight && r.bottom > 0 && fontSize < 12.8 && !el.closest('svg')) {
      tinyAtfFailures++
      if (tinyAtfFailures <= 5) {
        add('fail', 'tiny-atf-text', labelOf(el), `above-the-fold text "${text.slice(0, 36)}" is ${round(fontSize)}px (must be >= 13px)`)
      }
    }

    // Below-the-fold body size discipline (exempt hero H1, navbar brand, display stat tiles, code, footer tiny legal if omitted)
    const isExemptSize =
      el.matches('h1') ||
      (brandEl && (el === brandEl || brandEl.contains(el))) ||
      Boolean(el.closest('[data-stat], [data-display-stat], [data-brand], code, pre, svg')) ||
      (mode === 'hero' && heroSection && heroSection.contains(el) && el.matches('h1, h1 *'))
    const isBelowHero = mode !== 'hero' || r.top >= heroBottomY - 4 || !heroSection?.contains(el)
    if (!isExemptSize && isBelowHero && !el.closest('header') && mode !== 'stage') {
      const bucket = Math.round(fontSize)
      if (!bodySizeBuckets.has(bucket)) {
        bodySizeBuckets.set(bucket, { px: round(fontSize), sample: `${labelOf(el)} ("${text.slice(0, 26)}")` })
      }
    }

    // Em-dash / spaced en-dash scan in direct text nodes (exempt standalone null cells inside <td>/<dd>)
    if (!isCodeElement(el) && !el.closest('[data-user-verbatim]')) {
      const dataCell = el.closest('td, dd')
      const isNullCell = Boolean(dataCell && /^[\u2014\u2013]$/.test(dataCell.textContent.trim()))
      for (const node of el.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
          const val = node.textContent
          if (!isNullCell && /\u2014|\s\u2013\s/.test(val)) {
            emDashFailures++
            if (emDashFailures <= 5) {
              add('fail', 'copy-em-dash', labelOf(el), `generated copy contains em-dash or spaced en-dash: "${val.trim().slice(0, 60)}"`)
            }
          }
          const cliché = val.match(/\b(seamless|seamlessly|elevate your|reimagined|unlock the power|supercharge your|next-generation|effortlessly)\b/i)
          if (cliché) {
            add('warn', 'copy-ai-cliche', labelOf(el), `AI cliché phrase "${cliché[0]}" found in "${val.trim().slice(0, 60)}"`)
          }
        }
      }
    }

    if (!el.closest(':disabled, [aria-disabled="true"]')) {
      checkContrast(cs, effectiveBg(el).color, labelOf(el), `"${text.slice(0, 32)}"`)
    }
  }

  // Evaluate Font Family Budget
  metrics.fontFamilies = [...fontFamilies]
  if (mode !== 'stage' && fontFamilies.size > 2) {
    add('fail', 'font-budget', 'body', `uses ${fontFamilies.size} font families (${[...fontFamilies].join(', ')}); maximum is 2`)
  }

  // Evaluate 3-size body discipline (4 allowed in workspace mode)
  const maxBodySizes = mode === 'workspace' ? 4 : 3
  metrics.bodyFontSizes = [...bodySizeBuckets.values()].sort((a, b) => b.px - a.px)
  if (mode !== 'stage' && bodySizeBuckets.size > maxBodySizes) {
    add('fail', 'body-size-discipline', 'body', `found ${bodySizeBuckets.size} distinct body font sizes (${metrics.bodyFontSizes.map((s) => `${s.px}px`).join(', ')}); maximum is ${maxBodySizes} for mode="${mode}"`, {
      sizes: metrics.bodyFontSizes,
    })
  }

  // Button wall check inside marketing sections
  if (!mobile && mode === 'hero') {
    for (const sec of document.querySelectorAll('main section')) {
      if (inStage(sec) || isVisuallyHidden(sec)) continue
      const actionGroups = new Map()
      for (const cta of sec.querySelectorAll('button, a')) {
        if (inStage(cta) || isVisuallyHidden(cta) || cta.closest('[role="tablist"], [role="radiogroup"], nav, table')) continue
        const cs = getComputedStyle(cta)
        const hasBox = (parseColor(cs.backgroundColor)?.a || 0) > 0.1 || px(cs.borderTopWidth) >= 1
        if (!hasBox) continue
        const p = cta.parentElement
        if (!actionGroups.has(p)) actionGroups.set(p, [])
        actionGroups.get(p).push(cta)
      }
      for (const [parent, ctas] of actionGroups.entries()) {
        if (ctas.length >= 2 && !parent.matches('[role="tablist"], [role="radiogroup"], .segmented')) {
          add('warn', 'button-wall', labelOf(parent), `${ctas.length} bordered/filled CTA buttons grouped together; prefer 1 primary CTA or use segmented/radio controls for choices`)
        }
      }
    }
  }

  // 11. Keyboard Accessibility, Data Tables, Pagination, Formatting & Notifications (outside .ss-stage)
  if (mode !== 'stage') {
    const isNativeFocusable = (el) =>
      el.matches('a[href], button, input, select, textarea, summary, area[href]')
    const isDisabledEl = (el) =>
      el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true'

    // 11a. Non-native interactive roles must be keyboard-reachable (respecting roving tabindex composites)
    let nonKeyboardFails = 0
    const rovingCompositeSel = '[role="tablist"], [role="radiogroup"], [role="menu"], [role="menubar"], [role="listbox"], [role="grid"], [role="tree"]'
    const interactiveRoleSel = '[role="button"], [role="link"], [role="tab"], [role="checkbox"], [role="switch"], [role="option"], [role="menuitem"], [role="radio"]'
    for (const el of document.querySelectorAll(`${interactiveRoleSel}, [onclick]`)) {
      if (inStage(el) || isVisuallyHidden(el) || isNativeFocusable(el) || isDisabledEl(el)) continue
      // Skip clickable table rows or containers that already contain a native focusable control unless they explicitly declare an ARIA widget role
      if (!el.matches(interactiveRoleSel) && el.querySelector('a[href], button, input, select, textarea, [tabindex="0"]')) continue
      if (el.tabIndex < 0) {
        const compositeParent = el.closest(rovingCompositeSel)
        if (compositeParent) {
          const hasActiveTabStop = [...compositeParent.querySelectorAll(interactiveRoleSel)].some(
            (sib) => !isVisuallyHidden(sib) && !isDisabledEl(sib) && (isNativeFocusable(sib) || sib.tabIndex >= 0)
          )
          if (hasActiveTabStop) continue
        }
        nonKeyboardFails++
        if (nonKeyboardFails <= 5) {
          add(
            'fail',
            'clickable-not-keyboard-accessible',
            labelOf(el),
            `interactive ${el.getAttribute('role') ? `role="${el.getAttribute('role')}"` : '[onclick]'} element is unreachable by keyboard (tabIndex=${el.tabIndex}); use a native <button>/<a href> or tabindex="0" with Enter/Space handling`
          )
        }
      }
    }

    // 11b. Data tables: semantic <th>, scope="col", interactive sort buttons, default sort, scroll wrapper, tabular-nums
    const visibleTables = [...document.querySelectorAll('table')].filter((t) => {
      if (inStage(t) || isVisuallyHidden(t)) return false
      const role = t.getAttribute('role')
      return role !== 'presentation' && role !== 'none'
    })
    for (const table of visibleTables) {
      const rows = [...table.querySelectorAll('tr')].filter((tr) => !isVisuallyHidden(tr))
      if (rows.length < 2) continue

      const allTh = [...table.querySelectorAll('th')]
      if (allTh.length === 0) {
        add('fail', 'table-missing-th', labelOf(table), `data table with ${rows.length} rows has no <th> column headers; use <thead> and <th scope="col">`)
      } else {
        const headThs = [...table.querySelectorAll('thead th')]
        let scopeMissing = 0
        for (const th of headThs) {
          if (isVisuallyHidden(th)) continue
          if (!th.getAttribute('scope')) {
            scopeMissing++
            if (scopeMissing <= 3) {
              add('fail', 'table-th-missing-scope', labelOf(th), `column header <th> "${th.textContent.trim().slice(0, 32)}" lacks scope="col"`)
            }
          }
        }
        const sortThs = [...table.querySelectorAll('th[aria-sort]')]
        for (const th of sortThs) {
          if (isVisuallyHidden(th)) continue
          const hasInteractiveSortTrigger = Boolean(
            th.querySelector('button, a[href], select, [role="button"][tabindex="0"]')
          )
          if (!hasInteractiveSortTrigger) {
            add('fail', 'table-sort-not-interactive', labelOf(th), `sortable <th aria-sort="${th.getAttribute('aria-sort')}"> "${th.textContent.trim().slice(0, 32)}" must contain a keyboard-focusable <button>`)
          }
        }
        const bodyRows = [...table.querySelectorAll('tbody tr')].filter((tr) => !isVisuallyHidden(tr))
        const containerSec = table.closest('section, main') || table.parentElement
        const hasPaginationNearby = Boolean(
          containerSec?.querySelector('nav[aria-label*="pag" i], [role="navigation"][aria-label*="pag" i], [data-pagination], .pagination')
        )
        const hasActiveDefaultSort = sortThs.some((th) => {
          const v = th.getAttribute('aria-sort')
          return v === 'ascending' || v === 'descending'
        })
        if (!hasActiveDefaultSort && (sortThs.length > 0 || hasPaginationNearby || (mode === 'workspace' && bodyRows.length >= 6))) {
          add('warn', 'table-missing-default-sort', labelOf(table), 'operational/sortable table does not expose an active default sort column via aria-sort="ascending|descending"')
        }
      }

      // Check focusable <tr> or aria-selected on plain <table> outside role="grid"/"treegrid"
      const tableRole = (table.getAttribute('role') || '').toLowerCase()
      if (tableRole !== 'grid' && tableRole !== 'treegrid') {
        let focusableTrCount = 0
        for (const tr of table.querySelectorAll('tbody tr')) {
          if (isVisuallyHidden(tr)) continue
          if (tr.getAttribute('tabindex') === '0' || tr.hasAttribute('aria-selected')) {
            focusableTrCount++
            if (focusableTrCount <= 3) {
              add(
                'fail',
                'table-row-focusable-no-grid',
                labelOf(tr),
                'plain <table> row uses tabindex="0" or aria-selected without role="grid"; place a native <button> or <a href> inside the primary cell instead'
              )
            }
          }
        }
      }

      // Check scroll wrapper when table overflows parent horizontally
      const parentW = table.parentElement?.clientWidth || window.innerWidth
      if (table.scrollWidth > parentW + 2) {
        let hasScrollRegion = false
        for (let a = table.parentElement; a && a !== document.body; a = a.parentElement) {
          const acs = getComputedStyle(a)
          if (['auto', 'scroll'].includes(acs.overflowX) && (a.getAttribute('role') === 'region' || a.tabIndex >= 0)) {
            hasScrollRegion = true
            break
          }
        }
        if (!hasScrollRegion) {
          add('warn', 'table-missing-scroll-wrapper', labelOf(table), `wide table (${table.scrollWidth}px) overflows container (${parentW}px) without an overflow-x: auto wrapper with role="region" and tabindex="0"`)
        }
      }

      // Check tabular-nums on numeric tbody <td> cells (also inspect text-bearing child spans or monospace fonts)
      let nonTabularCount = 0
      const numericCellRe = /^[+\-\u2212($\u20ac\u00a3\u00a5\u20ab]?\d[\d.,\s]*(?:%|ms|s|k|m|b|req\/s|kb|mb|gb)?\)?$/i
      const hasTabularDigits = (node) => {
        const ncs = getComputedStyle(node)
        if ((ncs.fontVariantNumeric || '').includes('tabular-nums')) return true
        if (/(?:mono|fira\s*code|jetbrains|consolas|menlo|source\s*code|ibm\s*plex\s*mono|courier)/i.test(ncs.fontFamily || '')) return true
        return false
      }
      for (const td of table.querySelectorAll('tbody td')) {
        if (isVisuallyHidden(td) || td.querySelector('code, pre, button, a')) continue
        const txt = td.textContent.trim()
        if (!txt || !numericCellRe.test(txt)) continue
        const isTabular =
          hasTabularDigits(td) ||
          [...td.querySelectorAll('span, strong, b, data, time, div')].some((ch) => ch.textContent.trim() && hasTabularDigits(ch))
        if (!isTabular) {
          nonTabularCount++
          if (nonTabularCount <= 3) {
            add('warn', 'table-numeric-not-tabular', labelOf(td), `numeric table cell "${txt}" lacks font-variant-numeric: tabular-nums`)
          }
        }
      }
    }

    // 11c. Pagination: landmark <nav>, aria-current="page", keyboard controls, context summary, default sort
    const pagCandidates = [
      ...document.querySelectorAll('nav[aria-label*="pag" i], [role="navigation"][aria-label*="pag" i], [data-pagination], .pagination, [class*="pagination" i]'),
    ].filter((el) => !inStage(el) && !isVisuallyHidden(el))
    const pagRoots = pagCandidates.filter((el) => !pagCandidates.some((other) => other !== el && other.contains(el)))

    for (const pag of pagRoots) {
      const hasLandmark =
        (pag.matches('nav, [role="navigation"]') && Boolean(pag.getAttribute('aria-label') || pag.getAttribute('aria-labelledby'))) ||
        Boolean(pag.querySelector('nav[aria-label], nav[aria-labelledby], [role="navigation"][aria-label], [role="navigation"][aria-labelledby]')) ||
        Boolean(pag.closest('nav[aria-label], nav[aria-labelledby], [role="navigation"][aria-label], [role="navigation"][aria-labelledby]'))
      if (!hasLandmark) {
        add('fail', 'pagination-missing-landmark', labelOf(pag), 'pagination container must use <nav aria-label="..."> (or role="navigation" with an accessible label)')
      }

      const controlCandidates = [...pag.querySelectorAll('button, a, [data-page], [role="button"], .page-item, .page-btn, span, div, li')].filter(
        (el) => !isVisuallyHidden(el)
      )
      const numberedControls = []
      let nonKbPagControls = 0
      const pageControlTextRe = /^(?:\d+|prev|previous|next|first|last|trước|sau)$/i

      for (const item of controlCandidates) {
        // Only inspect leaf-like items so outer containers or inner spans inside <button>/<a> don't get flagged
        if (item.querySelector('button, a[href], select, input, [data-page]')) continue
        if (!item.matches('button, a[href]') && item.closest('button, a[href]')) continue
        const txt = item.textContent.trim()
        if (!txt || /^(\u2026|\.\.\.)$/.test(txt)) continue
        const isExplicitPageItem = item.matches('button, a, [data-page], [role="button"], .page-item, .page-btn')
        if (!isExplicitPageItem && !pageControlTextRe.test(txt)) continue
        if (/^\d+$/.test(txt)) numberedControls.push(item)

        const isNativeOrFocusable = isNativeFocusable(item) || item.tabIndex >= 0
        if (!isNativeOrFocusable && !isDisabledEl(item)) {
          nonKbPagControls++
          if (nonKbPagControls <= 3) {
            add('fail', 'pagination-non-keyboard-control', labelOf(item), `pagination control "${txt}" is not keyboard-focusable; render as <button> or <a href>`)
          }
        }
      }

      if (numberedControls.length >= 2) {
        const hasCurrent = Boolean(pag.querySelector('[aria-current="page"]'))
        if (!hasCurrent) {
          add('fail', 'pagination-missing-current', labelOf(pag), 'numbered pagination has no active page marked with aria-current="page"')
        }
      }

      // Context summary ("Showing 1–20 of 150", "1-20 of 150", "Page 1 of 4")
      let pagBar = pag
      for (let depth = 0; depth < 2 && pagBar.parentElement; depth++) {
        const next = pagBar.parentElement
        if (next.matches('main, section, body, html')) break
        pagBar = next
      }
      const pagWrapperText = (pagBar.innerText || pagBar.textContent || '').replace(/\s+/g, ' ').trim()
      const hasContext =
        /\d+\s*[\u2013\u2014-]\s*\d+\s*(?:of|\/|trên)\s*\d+/i.test(pagWrapperText) ||
        /\bshowing\s+\d+/i.test(pagWrapperText) ||
        /\bpage\s+\d+\s*(?:of|\/)\s*\d+/i.test(pagWrapperText) ||
        /\bhiển thị\s+\d+/i.test(pagWrapperText)
      if (numberedControls.length >= 2 && !hasContext) {
        add('warn', 'pagination-missing-context', labelOf(pag), 'offset/numbered pagination lacks range context text (e.g., "Showing 1–20 of 150 results")')
      }

      const listScope = pag.closest('section, main') || document.body
      const hasSortCriterion = Boolean(
        listScope.querySelector('th[aria-sort="ascending"], th[aria-sort="descending"], select[aria-label*="sort" i], button[aria-label*="sort" i], [data-sort-active]')
      )
      if (!hasSortCriterion) {
        add('warn', 'pagination-missing-default-sort', labelOf(pag), 'paginated list/table does not expose a deterministic default sort indicator (aria-sort or active sort control)')
      }
    }

    // 11d. International Data Formatting & Disclosure (compact K/M/B numbers & relative time)
    let compactWarnCount = 0
    let relTimeWarnCount = 0
    const compactNumRe = /(?:[$\u20ac\u00a3\u00a5\u20ab]\s*\d+(?:[.,]\d+)?[kKmMbB]\b|\b\d+(?:[.,]\d+)?[KMB]\b|\b\d+(?:[.,]\d+)?k\+?(?=\s|$|\/)|\b\d+[.,]\d+m(?=\s|$|\/))/
    const relTimeRe = /\b(?:\d+\s*(?:s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days|w|wk|wks|week|weeks|mo|month|months|y|yr|yrs|year|years)\s+ago|just now|\d+\s*(?:giây|phút|giờ|ngày|tuần|tháng|năm)\s+trước)\b/i

    for (const el of all) {
      if (inStage(el) || isVisuallyHidden(el) || !hasDirectText(el) || isCodeElement(el) || el.closest('svg')) continue
      // Inspect only this element's own direct text nodes so parent wrappers (e.g. <p>Updated <time>...</time></p>)
      // are not falsely warned for text already handled by a semantic child element.
      let ownText = ''
      for (const n of el.childNodes) {
        if (n.nodeType === Node.TEXT_NODE) ownText += n.textContent
      }
      const txt = ownText.replace(/\s+/g, ' ').trim()
      if (!txt || txt.length > 80) continue

      if (compactNumRe.test(txt)) {
        const disclosureEl = el.closest('[title], [aria-label], [aria-describedby], [data-full-value]') || el
        const title = disclosureEl.getAttribute('title') || ''
        const ariaLabel = disclosureEl.getAttribute('aria-label') || ''
        const fullVal = disclosureEl.getAttribute('data-full-value') || ''
        const describedBy = disclosureEl.getAttribute('aria-describedby') || ''
        const hasExpandedDigits = /\d{1,3}(?:[.,\s]\d{3})+|\d{4,}/.test(`${title} ${ariaLabel} ${fullVal}`)
        const hasTooltipTarget = Boolean(describedBy && document.getElementById(describedBy))
        if (!hasExpandedDigits && !hasTooltipTarget) {
          compactWarnCount++
          if (compactWarnCount <= 5) {
            add('warn', 'compact-number-no-disclosure', labelOf(el), `compact number "${txt}" lacks full-value disclosure via title, expanded aria-label, or accessible tooltip`)
          }
        }
      }

      if (relTimeRe.test(txt) && !el.closest('time[datetime]')) {
        relTimeWarnCount++
        if (relTimeWarnCount <= 5) {
          add('warn', 'relative-time-no-datetime', labelOf(el), `relative timestamp "${txt}" is not wrapped in <time datetime="ISO-8601"> with exact date disclosure`)
        }
      }
    }

    // 11e. Alerts & Notifications: live region roles, accessible dismiss button, icon/text classification
    const alertSel = '[role="alert"], [role="status"], [aria-live="assertive"], [aria-live="polite"], [data-alert], [data-toast], [data-notification], .alert, .toast, .snackbar, .banner-notice'
    const alertCandidates = [...document.querySelectorAll(alertSel)].filter((el) => {
      if (inStage(el) || isVisuallyHidden(el)) return false
      if (el.closest('table, [data-semantic-status]')) return false
      const r = el.getBoundingClientRect()
      if (r.height < 24 || r.height > 260 || r.width < 80) return false
      return el.textContent.trim().length >= 4
    })
    const alertRoots = alertCandidates.filter((el) => !alertCandidates.some((other) => other !== el && other.contains(el)))
    const semanticTextRe = /\b(error|failed|failure|warning|warn|caution|degraded|critical|success|succeeded|saved|queued|updated|info|notice|note|rolled back|alert|lỗi|cảnh báo|thành công|thông tin)\b/i

    for (const box of alertRoots) {
      const hasLiveRole =
        box.matches('[role="alert"], [role="status"], [aria-live="assertive"], [aria-live="polite"]') ||
        Boolean(box.closest('[role="alert"], [role="status"], [aria-live="assertive"], [aria-live="polite"]')) ||
        Boolean(box.querySelector('[role="alert"], [role="status"], [aria-live="assertive"], [aria-live="polite"]'))
      if (!hasLiveRole) {
        add('fail', 'alert-missing-live-role', labelOf(box), `visible alert/notification "${box.textContent.trim().slice(0, 42)}" lacks role="alert", role="status", or aria-live`)
      }

      // Check dismiss/close buttons inside alert/toast
      for (const btn of box.querySelectorAll('button')) {
        if (isVisuallyHidden(btn)) continue
        const labelAttr = (btn.getAttribute('aria-label') || btn.getAttribute('title') || '').trim()
        const labelledBy = btn.getAttribute('aria-labelledby')
        const visibleText = btn.textContent.trim()
        const isBareSymbol = visibleText === '' || /^[\u00d7\u2715\u2716xX\-]$/.test(visibleText)
        if (isBareSymbol && !labelAttr && !labelledBy) {
          add('fail', 'alert-dismiss-unlabeled', labelOf(btn), 'notification dismiss button uses an unlabeled icon or "×" symbol; add aria-label (e.g., "Dismiss notification")')
        }
      }

      // Warn if alert/status banner relies on color alone without icon or semantic classification cue
      // (Skip bare aria-live="polite" data readouts such as chart hover tooltips or pagination summaries)
      const isNotificationBox = box.matches('[role="alert"], [role="status"], [data-alert], [data-toast], [data-notification], .alert, .toast, .snackbar, .banner-notice')
      if (hasLiveRole && isNotificationBox) {
        const hasIcon = Boolean(box.querySelector('svg, img, [data-icon], .icon'))
        const hasSemanticText = semanticTextRe.test(box.textContent)
        if (!hasIcon && !hasSemanticText && !validationMessages.has(box.id)) {
          add('warn', 'alert-color-only', labelOf(box), `notification "${box.textContent.trim().slice(0, 42)}" lacks an icon and explicit severity label; do not convey alert type by color alone`)
        }
      }
    }

    // 11f. Heading Outline Discipline: detect skipped heading levels (h1 -> h3, h2 -> h4) outside .ss-stage
    let prevHeadingLevel = 0
    let headingSkipCount = 0
    for (const h of document.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
      if (inStage(h) || isVisuallyHidden(h)) continue
      const lvl = Number(h.tagName.slice(1))
      if (prevHeadingLevel > 0 && lvl > prevHeadingLevel + 1) {
        headingSkipCount++
        if (headingSkipCount <= 4) {
          add('warn', 'heading-level-skip', labelOf(h), `heading <h${lvl}> "${h.textContent.trim().slice(0, 36)}" skips level(s) after <h${prevHeadingLevel}>; advance heading levels sequentially`)
        }
      }
      prevHeadingLevel = lvl
    }

    // Helper: resolve accessible name of a button/link (checking aria-label, aria-labelledby, title, img[alt], svg>title, text)
    const resolveControlName = (el) => {
      const aria = (el.getAttribute('aria-label') || '').trim()
      if (aria) return aria
      const lby = (el.getAttribute('aria-labelledby') || '').trim()
      if (lby) {
        const joined = lby
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent?.trim() || '')
          .filter(Boolean)
          .join(' ')
        if (joined) return joined
      }
      const titleAttr = (el.getAttribute('title') || '').trim()
      if (titleAttr) return titleAttr
      for (const img of el.querySelectorAll('img[alt]')) {
        const alt = (img.getAttribute('alt') || '').trim()
        if (alt) return alt
      }
      for (const svgTitle of el.querySelectorAll('svg > title')) {
        const st = svgTitle.textContent.trim()
        if (st) return st
      }
      return el.textContent.replace(/\s+/g, ' ').trim()
    }

    // 11g. Standalone Icon-Only Buttons & Links Must Have an Accessible Name (global, skipping already-checked alert/dialog close)
    let iconBtnFailCount = 0
    const bareSymbolRe = /^[\u00d7\u2715\u2716+\-\u2212xX]?$/
    for (const ctrl of document.querySelectorAll('button, a[href]')) {
      if (inStage(ctrl) || isVisuallyHidden(ctrl)) continue
      if (ctrl.closest('dialog[open], [role="dialog"], [role="alertdialog"], [role="alert"], [role="status"], .alert, .toast, [data-alert], [data-toast]')) continue
      const visibleText = ctrl.textContent.replace(/\s+/g, ' ').trim()
      const resolved = resolveControlName(ctrl)
      if ((visibleText === '' || bareSymbolRe.test(visibleText)) && (resolved === '' || bareSymbolRe.test(resolved))) {
        iconBtnFailCount++
        if (iconBtnFailCount <= 5) {
          add('fail', 'icon-button-unlabeled', labelOf(ctrl), `icon-only <${ctrl.tagName.toLowerCase()}> has no accessible name; add aria-label, aria-labelledby, or visually-hidden text`)
        }
      }
    }

    // 11h. Nested Interactive Controls (catches broken clickable cards wrapping <button> inside <a href> or vice versa)
    let nestedIntFailCount = 0
    for (const outer of document.querySelectorAll('a[href], button')) {
      if (inStage(outer) || isVisuallyHidden(outer)) continue
      const inner = outer.querySelector('a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="link"]')
      if (inner && !isVisuallyHidden(inner)) {
        nestedIntFailCount++
        if (nestedIntFailCount <= 4) {
          add(
            'fail',
            'nested-interactive',
            `${labelOf(outer)} > ${labelOf(inner)}`,
            `interactive <${inner.tagName.toLowerCase()}> is nested inside <${outer.tagName.toLowerCase()}>; use CSS stretched-link on card title instead of nesting interactive controls`
          )
        }
      }
    }

    // 11i. Forms: <label for> association, orphan labels, placeholder-only inputs, aria-invalid linkage, <fieldset>/<legend>
    let unlabeledInputCount = 0
    let placeholderOnlyCount = 0
    let invalidNoDescCount = 0
    const cssEscape = (val) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(val) : val.replace(/["\\]/g, '\\$&'))

    for (const field of document.querySelectorAll('input, select, textarea')) {
      if (inStage(field) || isVisuallyHidden(field)) continue
      const type = (field.getAttribute('type') || '').toLowerCase()
      if (field.tagName === 'INPUT' && ['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) continue

      const id = field.getAttribute('id')
      const explicitLabel = id ? document.querySelector(`label[for="${cssEscape(id)}"]`) : null
      const wrappingLabel = field.closest('label')
      const hasAnyLabel =
        (explicitLabel && explicitLabel.textContent.trim().length > 0) ||
        (wrappingLabel && wrappingLabel.textContent.trim().length > 0)
      const hasVisibleLabel =
        (explicitLabel && !isVisuallyHidden(explicitLabel) && explicitLabel.textContent.trim().length > 0) ||
        (wrappingLabel && !isVisuallyHidden(wrappingLabel) && wrappingLabel.textContent.trim().length > 0)
      const ariaLabel = (field.getAttribute('aria-label') || '').trim()
      const ariaLabelledBy = (field.getAttribute('aria-labelledby') || '').trim()
      const hasLabelledBy = Boolean(
        ariaLabelledBy &&
          ariaLabelledBy.split(/\s+/).some((refId) => (document.getElementById(refId)?.textContent?.trim() || '').length > 0)
      )
      const titleAttr = (field.getAttribute('title') || '').trim()

      if (!hasAnyLabel && !ariaLabel && !hasLabelledBy && !titleAttr) {
        unlabeledInputCount++
        if (unlabeledInputCount <= 5) {
          add('fail', 'form-input-unlabeled', labelOf(field), `form control <${field.tagName.toLowerCase()}${type ? `[type="${type}"]` : ''}> lacks an associated <label for>, wrapping <label>, or aria-label`)
        }
      } else if (
        !hasVisibleLabel &&
        field.hasAttribute('placeholder') &&
        type !== 'search' &&
        !['checkbox', 'radio', 'range'].includes(type)
      ) {
        placeholderOnlyCount++
        if (placeholderOnlyCount <= 4) {
          add('warn', 'form-placeholder-only', labelOf(field), `form field relies on placeholder ("${field.getAttribute('placeholder')?.slice(0, 32)}") without a visible <label>; placeholders disappear while typing`)
        }
      }

      if (field.getAttribute('aria-invalid') === 'true') {
        const descIds = `${field.getAttribute('aria-describedby') || ''} ${field.getAttribute('aria-errormessage') || ''}`.trim()
        const hasValidDesc = Boolean(
          descIds &&
            descIds.split(/\s+/).some((refId) => {
              const target = document.getElementById(refId)
              return target && !isVisuallyHidden(target) && target.textContent.trim().length > 0
            })
        )
        if (!hasValidDesc) {
          invalidNoDescCount++
          if (invalidNoDescCount <= 4) {
            add('warn', 'form-invalid-no-describedby', labelOf(field), 'invalid form field (aria-invalid="true") lacks aria-describedby/aria-errormessage pointing to a visible error message')
          }
        }
      }
    }

    let orphanLabelCount = 0
    for (const lbl of document.querySelectorAll('label[for]')) {
      if (inStage(lbl) || isVisuallyHidden(lbl)) continue
      const targetId = (lbl.getAttribute('for') || '').trim()
      if (targetId && !document.getElementById(targetId)) {
        orphanLabelCount++
        if (orphanLabelCount <= 4) {
          add('fail', 'form-label-orphan', labelOf(lbl), `<label for="${targetId}"> references a non-existent element ID`)
        }
      }
    }

    for (const fs of document.querySelectorAll('fieldset')) {
      if (inStage(fs) || isVisuallyHidden(fs)) continue
      if (!fs.querySelector('input, select, textarea')) continue
      const legend = fs.querySelector(':scope > legend')
      if (!legend || legend.textContent.trim().length === 0) {
        add('warn', 'fieldset-missing-legend', labelOf(fs), '<fieldset> grouping form inputs lacks a descriptive <legend>')
      }
    }

    // 11j. Modals & Dialogs: accessible name, focusable close button, labeled dismiss button
    const dialogCandidates = [...document.querySelectorAll('dialog[open], [role="dialog"], [role="alertdialog"]')].filter(
      (d) => !inStage(d) && !isVisuallyHidden(d)
    )
    const dialogRoots = dialogCandidates.filter((d) => !dialogCandidates.some((other) => other !== d && other.contains(d)))
    for (const dlg of dialogRoots) {
      const dlgLabel = (dlg.getAttribute('aria-label') || '').trim()
      const dlgLby = (dlg.getAttribute('aria-labelledby') || '').trim()
      const hasDlgName = Boolean(
        dlgLabel ||
          (dlgLby && dlgLby.split(/\s+/).some((id) => (document.getElementById(id)?.textContent?.trim() || '').length > 0))
      )
      if (!hasDlgName) {
        add('fail', 'dialog-missing-accessible-name', labelOf(dlg), 'open dialog lacks an accessible name via aria-labelledby or aria-label')
      }

      const focusableBtns = [...dlg.querySelectorAll('button')].filter(
        (b) => !isVisuallyHidden(b) && !isDisabledEl(b)
      )
      if (focusableBtns.length === 0) {
        add('fail', 'dialog-missing-close', labelOf(dlg), 'open dialog has no keyboard-focusable close or action <button>')
      }
      for (const btn of focusableBtns) {
        const visibleText = btn.textContent.replace(/\s+/g, ' ').trim()
        const resolved = resolveControlName(btn)
        if ((visibleText === '' || bareSymbolRe.test(visibleText)) && (resolved === '' || bareSymbolRe.test(resolved))) {
          add('fail', 'dialog-close-unlabeled', labelOf(btn), 'dialog close button uses an unlabeled icon or "×" symbol; add aria-label="Close dialog"')
        }
      }
    }

    // 11k. Custom Dropdown / Combobox / Menu Trigger ARIA
    let dropdownAriaFails = 0
    for (const trig of document.querySelectorAll('[role="combobox"], [aria-haspopup="listbox"], [aria-haspopup="menu"]')) {
      if (inStage(trig) || isVisuallyHidden(trig)) continue
      const expanded = trig.getAttribute('aria-expanded')
      if (expanded !== 'true' && expanded !== 'false') {
        dropdownAriaFails++
        if (dropdownAriaFails <= 4) {
          add('fail', 'dropdown-trigger-missing-aria', labelOf(trig), `custom dropdown/combobox trigger lacks aria-expanded="true|false"`)
        }
      }
    }
    // 11l. Document Head Hygiene: pinch-zoom lock (WCAG 1.4.4) & theme-color
    const viewportMeta = document.querySelector('meta[name="viewport"]')
    if (viewportMeta) {
      const vpContent = viewportMeta.getAttribute('content') || ''
      if (/user-scalable\s*=\s*(?:no|0)\b|maximum-scale\s*=\s*1(?:\.0+)?(?=\s|[,;'"\x3e]|$)/i.test(vpContent)) {
        add('fail', 'zoom-disabled', 'meta[name="viewport"]', 'viewport meta disables pinch-to-zoom (remove user-scalable=no and maximum-scale=1)')
      }
    }
    if (document.head && !document.querySelector('meta[name="theme-color"][content]')) {
      add('warn', 'missing-theme-color', 'head', 'document <head> lacks <meta name="theme-color" content="..."> matching the page background')
    }
  }

  return { findings, metrics }
}
