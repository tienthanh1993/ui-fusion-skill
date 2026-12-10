// Runs inside headless Chromium via page.evaluate().
// Deterministic rule engine fusing Gemini Frontend Design invariants with
// Stageshow optical craft, box-fit, and stage isolation checks.

export function runPageAudit(options = {}) {
  const mode = options.mode || 'hero' // 'hero' | 'workspace' | 'stage'
  const phase = options.phase || 'desktop' // 'desktop' | 'scrolled' | 'mobile' | 'reduced'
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
    return null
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
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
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
    let overMedia = false
    let hitPositionedTransparentRoot = false
    for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
      const cs = getComputedStyle(a)
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && layers.every((l) => l.a < 0.85)) {
        overMedia = true
      }
      const c = parseColor(cs.backgroundColor)
      if (c && c.a > 0) {
        layers.push(c)
        if (c.a >= 0.99) break
      }
      // Do not fall through a transparent fixed/absolute overlay (e.g. a borderless
      // fixed header floating over a dark hero) to body's background color.
      if ((cs.position === 'fixed' || cs.position === 'absolute') && layers.every((l) => l.a < 0.85)) {
        hitPositionedTransparentRoot = true
        break
      }
    }
    // Sample what is actually painted visually beneath transparent elements
    if (!overMedia && (hitPositionedTransparentRoot || layers.every((l) => l.a < 0.85))) {
      const r = el.getBoundingClientRect()
      const cx = Math.min(Math.max(r.left + r.width / 2, 1), window.innerWidth - 1)
      const cy = Math.min(Math.max(r.top + r.height / 2, 1), window.innerHeight - 1)
      if (cy >= 0 && cy <= window.innerHeight) {
        const stack = document.elementsFromPoint(cx, cy)
        for (const under of stack) {
          if (under === el || el.contains(under) || under.contains(el)) continue
          const ucs = getComputedStyle(under)
          if (under.matches('img, video, canvas, picture') || ucs.backgroundImage !== 'none') {
            overMedia = true
            break
          }
          const uc = parseColor(ucs.backgroundColor)
          if (uc && uc.a > 0) {
            layers.push(uc)
            if (uc.a >= 0.95) break
          }
        }
      }
    }
    if (overMedia) return { overMedia: true, color: null }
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
  if (phase === 'mobile') {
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
    return { findings, metrics }
  }

  // ===================== DESKTOP FULL AUDIT =====================

  // 5. Broken or stretched images
  for (const img of document.querySelectorAll('img')) {
    if (isVisuallyHidden(img)) continue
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
  if (headerEl && !isVisuallyHidden(headerEl)) {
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
  if (mode === 'hero' && h1 && heroSection) {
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
      !el.closest('button, a, label, table, [role="status"], [data-semantic-status], [role="tablist"], [role="radiogroup"], input, select') &&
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
    if (mode !== 'stage' && r.top < window.innerHeight && r.bottom > 0 && fontSize < 12.8 && !el.closest('svg')) {
      tinyAtfFailures++
      if (tinyAtfFailures <= 5) {
        add('fail', 'tiny-atf-text', labelOf(el), `above-the-fold text "${text.slice(0, 36)}" is ${round(fontSize)}px (must be >= 13px)`)
      }
    }

    // Below-the-fold body size discipline (exempt hero H1, navbar brand, display stat tiles, code, footer tiny legal if omitted)
    const isExemptSize =
      el.matches('h1') ||
      (brandEl && (el === brandEl || brandEl.contains(el))) ||
      Boolean(el.closest('[data-display-stat], [data-brand], code, pre, svg')) ||
      (mode === 'hero' && heroSection && heroSection.contains(el) && el.matches('h1, h1 *'))
    const isBelowHero = mode !== 'hero' || r.top >= heroBottomY - 4 || !heroSection?.contains(el)
    if (!isExemptSize && isBelowHero && !el.closest('header') && mode !== 'stage') {
      const bucket = Math.round(fontSize)
      if (!bodySizeBuckets.has(bucket)) {
        bodySizeBuckets.set(bucket, { px: round(fontSize), sample: `${labelOf(el)} ("${text.slice(0, 26)}")` })
      }
    }

    // Em-dash / spaced en-dash scan in direct text nodes
    if (!isCodeElement(el) && !el.closest('[data-user-verbatim]')) {
      for (const node of el.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
          const val = node.textContent
          if (/\u2014|\s\u2013\s/.test(val)) {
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

    // WCAG AA Contrast check
    const fg = parseColor(cs.color)
    const bgInfo = effectiveBg(el)
    if (fg && !bgInfo.overMedia && bgInfo.color) {
      const flatFg = fg.a < 0.99 ? composite(fg, bgInfo.color) : fg
      const ratio = contrastRatio(flatFg, bgInfo.color)
      const weight = parseInt(cs.fontWeight, 10) || 400
      const isLarge = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700)
      const threshold = isLarge ? 3.0 : 4.5
      metrics.checkedContrastNodes++
      if (ratio < threshold - 0.05) {
        contrastFailures++
        if (contrastFailures <= 6) {
          add('fail', 'wcag-contrast', labelOf(el), `contrast ratio ${round(ratio)}:1 fails WCAG AA (${threshold}:1 required) on "${text.slice(0, 32)}"`, {
            ratio: round(ratio),
            required: threshold,
            color: cs.color,
            bg: `rgb(${Math.round(bgInfo.color.r)}, ${Math.round(bgInfo.color.g)}, ${Math.round(bgInfo.color.b)})`,
          })
        }
      }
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
  if (mode === 'hero') {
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

  return { findings, metrics }
}
