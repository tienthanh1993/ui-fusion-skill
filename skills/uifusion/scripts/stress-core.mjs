// Runs inside headless Chromium via page.evaluate().
// Provides two self-contained browser functions:
//   1. injectStressContent({ profiles }) — injects realistic oversized/hostile content
//      (unbroken tokens, 2.5x-3x long copy, extreme numbers/currencies, Vietnamese diacritics)
//      into real page UI outside fixed .ss-stage illustrations.
//   2. runResilienceAudit({ phase, includeOverflow }) — detects horizontal blowout,
//      viewport edge bleed (even under body overflow-x: clip), container overflow,
//      silent text clipping, critical element truncation, sibling overlap, crushed flex
//      siblings, Vietnamese diacritic clipping, and defensive min-width:0 / tooltip gaps.

export function injectStressContent(options = {}) {
  const profiles = new Set(options.profiles || ['unbroken', 'long-copy', 'numbers', 'vi-i18n'])
  const mutations = []
  const mutated = new WeakSet()

  const inStage = (el) => Boolean(el && el.closest && el.closest('.ss-stage'))
  const isHidden = (el) => {
    if (!el || el.nodeType !== 1) return true
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return true
    // Exempt intentionally off-screen screen-reader skip links (e.g. left: -9999px)
    if (r.right < -500 || r.bottom < -500) return true
    for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
      const cs = getComputedStyle(a)
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return true
      if (cs.clipPath === 'inset(50%)') return true
    }
    return false
  }

  const labelOf = (el) => {
    const tag = el.tagName.toLowerCase()
    const id = el.id ? `#${el.id}` : ''
    const cls =
      typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
        : ''
    return `${tag}${id}${cls}`
  }

  const firstTextNode = (el) => {
    for (const n of el.childNodes) {
      if (n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0) return n
    }
    return null
  }

  const setText = (el, nextText, profile, slot) => {
    if (!el || mutated.has(el) || inStage(el) || isHidden(el)) return false
    const prevText = el.textContent.trim()
    if (el.children.length === 0) {
      el.textContent = nextText
      if (el.hasAttribute('title') && el.getAttribute('title').trim() === prevText) {
        el.setAttribute('title', nextText)
      }
    } else {
      const tn = firstTextNode(el)
      if (tn) {
        tn.textContent = nextText
      } else {
        // Find first text-bearing leaf span inside buttons/links (e.g. icon + <span>Label</span>)
        const leaf = [...el.querySelectorAll('span, strong, b')].find(
          (c) => !c.querySelector('*') && c.textContent.trim().length > 0
        )
        if (!leaf || mutated.has(leaf)) return false
        const prevLeaf = leaf.textContent.trim()
        leaf.textContent = nextText
        if (leaf.hasAttribute('title') && leaf.getAttribute('title').trim() === prevLeaf) {
          leaf.setAttribute('title', nextText)
        }
        mutated.add(leaf)
      }
    }
    mutated.add(el)
    mutations.push({ profile, slot, element: labelOf(el), sample: nextText.slice(0, 72) })
    return true
  }

  const root = document.querySelector('main') || document.body

  // 1. UNBROKEN: long space-free identifier / route / URL in data-bearing rows, cells, or cards
  if (profiles.has('unbroken')) {
    const token =
      'edge_checkout_verification_pipeline_eu_central_v2026_production_shard_09.internal.service'
    const candidates = [
      ...root.querySelectorAll('tbody tr:first-child th, tbody tr:first-child td:first-child'),
      ...root.querySelectorAll('ul li:first-child > span:first-child, ul li:first-child'),
      ...root.querySelectorAll('article p, .card p'),
    ].filter((el) => !inStage(el) && !isHidden(el) && !el.closest('pre, nav'))
    let done = 0
    for (const el of candidates) {
      if (done >= 2) break
      if (el.closest('pre')) continue
      // Prefer elements with direct text or leaf span
      if (setText(el, token, 'unbroken', 'identifier-or-row')) done++
    }
  }

  // 2. LONG-COPY: expand representative card title, card body, tab/segment label, and list item 2.5x-3x
  if (profiles.has('long-copy')) {
    const h3 = [...root.querySelectorAll('h3')].find((el) => !inStage(el) && !isHidden(el))
    if (h3) {
      setText(
        h3,
        `${h3.textContent.trim()} across multi-region distributed production environments with continuous telemetry safeguards`,
        'long-copy',
        'card-title'
      )
    }
    const cardPara = [...root.querySelectorAll('article p, section p')].find(
      (el) => !inStage(el) && !isHidden(el) && !mutated.has(el) && !el.closest('[data-hero]')
    )
    if (cardPara) {
      const base = cardPara.textContent.trim()
      setText(
        cardPara,
        `${base} Additional extended real-world operational notes describing fallback behavior, audit retention policies, regional failover verification, and multi-team approval rules when datasets scale dramatically.`,
        'long-copy',
        'card-description'
      )
    }
    const tab = [...root.querySelectorAll('[role="tab"]')].find(
      (el, idx) => idx === 1 && !inStage(el) && !isHidden(el)
    )
    if (tab) {
      setText(tab, `${tab.textContent.trim()} & Extended Diagnostics`, 'long-copy', 'tab-label')
    }
  }

  // 3. NUMBERS: extreme figures and long currency values on stats / KPIs / prices
  if (profiles.has('numbers')) {
    const stats = [
      ...root.querySelectorAll('[data-stat], [data-display-stat]'),
    ].filter((el) => !inStage(el) && !isHidden(el))
    let count = 0
    for (const el of stats) {
      if (count >= 3) break
      const txt = el.textContent.trim()
      let next = '1,248,930,450'
      if (/\$|vnd|€|£/i.test(txt)) next = '$1,248,930'
      else if (/req\/s/i.test(txt)) next = '99,482,190 req/s'
      else if (/hpa/i.test(txt)) next = '10,248 hPa'
      else if (/ms\b/i.test(txt)) next = '12,480 ms'
      else if (/%/.test(txt)) next = '99.998%'
      else if (/services/i.test(txt)) next = '1,248 services'
      if (setText(el, next, 'numbers', 'stat-figure')) count++
    }
  }

  // 4. VI-I18N: stacked Vietnamese diacritics + long German/CJK text on heading, CTA button, and paragraph
  if (profiles.has('vi-i18n')) {
    const h2 = [...root.querySelectorAll('h2')].find((el) => !inStage(el) && !isHidden(el))
    if (h2) {
      setText(
        h2,
        'Kiểm thử đường dẫn hiệu năng ở ngưỡng chịu tải cực đại (Überprüfungsprotokoll)',
        'vi-i18n',
        'section-heading'
      )
    }
    const btn = [...root.querySelectorAll('button, a')].find((el) => {
      if (inStage(el) || isHidden(el) || mutated.has(el) || el.closest('[role="tablist"], nav')) return false
      const cs = getComputedStyle(el)
      const bgA = parseFloat((cs.backgroundColor.match(/[\d.]+\)$/) || ['1)'])[0]) || 1
      return (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && bgA > 0.1) || parseFloat(cs.borderTopWidth) >= 1
    })
    if (btn) {
      setText(btn, 'Xác nhận triển khai hệ thống mới', 'vi-i18n', 'action-button')
    }
    const p = [...root.querySelectorAll('p')].find(
      (el) => !inStage(el) && !isHidden(el) && !mutated.has(el)
    )
    if (p) {
      setText(
        p,
        'Hệ thống tự động đối chiếu dữ liệu đường truyền, phát hiện nghẽn cổ chai ở từng tầng dịch vụ và cảnh báo tức thì trước khi ảnh hưởng người dùng cuối trên toàn cầu (系統延遲驗證).',
        'vi-i18n',
        'localized-prose'
      )
    }
  }

  return { mutations }
}

export function runResilienceAudit(options = {}) {
  const phase = options.phase || 'desktop'
  const checkDocOverflow = Boolean(options.checkDocOverflow)
  const findings = []
  const counts = {
    checkedElements: 0,
    checkedFlexRows: 0,
    checkedDiacritics: 0,
  }

  const add = (severity, rule, element, message, evidence = {}) => {
    findings.push({ severity, rule, phase, element, message, evidence })
  }

  const px = (v) => parseFloat(v) || 0
  const round = (v) => Math.round(v * 100) / 100
  const inStage = (el) => Boolean(el && el.closest && el.closest('.ss-stage'))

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

  const isHidden = (el) => {
    if (!el || el.nodeType !== 1) return true
    const r = el.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return true
    // Exempt intentionally off-screen screen-reader skip links (e.g. left: -9999px)
    if (r.right < -500 || r.bottom < -500) return true
    for (let a = el; a && a.nodeType === 1; a = a.parentElement) {
      const cs = getComputedStyle(a)
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return true
      if (cs.clip === 'rect(0px, 0px, 0px, 0px)' || cs.clipPath === 'inset(50%)') return true
    }
    return false
  }

  const hasDirectText = (el) => {
    for (const n of el.childNodes) {
      if (n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0) return true
    }
    return false
  }

  const isInsideScrollableX = (el) => {
    for (let a = el; a && a.nodeType === 1 && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const ox = getComputedStyle(a).overflowX
      if (ox === 'auto' || ox === 'scroll') return true
    }
    return false
  }

  const isInsideScrollableY = (el) => {
    for (let a = el; a && a.nodeType === 1 && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const oy = getComputedStyle(a).overflowY
      if (oy === 'auto' || oy === 'scroll') return true
    }
    return false
  }

  const isCriticalText = (el) => {
    if (el.matches('h1, button, [role="button"], [data-stat], [data-display-stat]')) return true
    if (el.matches('a')) {
      const cs = getComputedStyle(el)
      const hasBox =
        (cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') ||
        px(cs.borderTopWidth) >= 1
      if (hasBox) return true
    }
    return false
  }

  const hasDisclosure = (el) => {
    for (let a = el; a && a.nodeType === 1 && a !== document.body; a = a.parentElement) {
      if (a.hasAttribute('title') && a.getAttribute('title').trim().length >= el.textContent.trim().length) return true
      if (a.hasAttribute('aria-expanded') || a.hasAttribute('aria-describedby') || a.hasAttribute('data-full-text')) return true
      if (a.matches('details, summary')) return true
    }
    return false
  }

  const hasStackedDiacritics = (str) =>
    /[ĂÂĐÊÔƠƯăâđêôơưÀÁẠẢÃẦẤẬẨẪẰẮẶẲẴÈÉẸẺẼỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕỒỐỘỔỖỜỚỢỞỠÙÚỤỦŨỪỨỰỬỮỲÝỴỶỸ\u0E00-\u0E7F]/.test(str)

  const isClippedBetween = (nodeEl, boundaryEl, axis) => {
    for (let a = nodeEl; a && a !== boundaryEl && a.nodeType === 1; a = a.parentElement) {
      if (a.matches('.ss-stage')) return true
      const ov = axis === 'x' ? getComputedStyle(a).overflowX : getComputedStyle(a).overflowY
      if (ov !== 'visible') return true
    }
    return false
  }

  const isOutOfFlowBetween = (nodeEl, boundaryEl) => {
    for (let a = nodeEl; a && a !== boundaryEl && a.nodeType === 1; a = a.parentElement) {
      const pos = getComputedStyle(a).position
      if (pos === 'absolute' || pos === 'fixed') return true
    }
    return false
  }

  const visibleInkRect = (el) => {
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    const clipX = cs.overflowX !== 'visible'
    const clipY = cs.overflowY !== 'visible'
    let left = r.left
    let right = r.right
    let top = r.top
    let bottom = r.bottom
    if (!clipX || !clipY) {
      const range = document.createRange()
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      for (let node; (node = walker.nextNode()); ) {
        if (!node.textContent.trim()) continue
        const p = node.parentElement
        if (!p || p.closest('.ss-stage') || isHidden(p) || isOutOfFlowBetween(p, el)) continue
        const nodeClipX = clipX || isClippedBetween(p, el, 'x')
        const nodeClipY = clipY || isClippedBetween(p, el, 'y')
        if (nodeClipX && nodeClipY) continue
        range.selectNodeContents(node)
        for (const cr of range.getClientRects()) {
          if (cr.width < 1 || cr.height < 1) continue
          if (!nodeClipX) {
            if (cr.left < left) left = cr.left
            if (cr.right > right) right = cr.right
          }
          if (!nodeClipY) {
            if (cr.top < top) top = cr.top
            if (cr.bottom > bottom) bottom = cr.bottom
          }
        }
      }
    }
    return { left, right, top, bottom, width: right - left, height: bottom - top }
  }

  // 1. Document horizontal overflow (used during stress phases; desktop/mobile checked by audit-core)
  if (checkDocOverflow) {
    const overflow = document.documentElement.scrollWidth - window.innerWidth
    if (overflow > 1) {
      add(
        'fail',
        'horizontal-overflow',
        'html',
        `page overflows viewport horizontally by ${round(overflow)}px at ${window.innerWidth}px under content stress`,
        { scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }
      )
    }
  }

  const all = [...document.querySelectorAll('body *')].filter(
    (el) => !inStage(el) && !el.closest('svg, script, style, noscript') && !isHidden(el)
  )

  const capped = {
    viewportBleed: 0,
    containerOverflow: 0,
    silentClip: 0,
    criticalTrunc: 0,
    textOverlap: 0,
    siblingCrushed: 0,
    diacriticClip: 0,
    missingMinW: 0,
    ellipsisNoDisc: 0,
  }

  for (const el of all) {
    counts.checkedElements++
    const cs = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    const directText = hasDirectText(el)
    const txt = el.textContent.trim()
    const scrollX = isInsideScrollableX(el)
    const scrollY = isInsideScrollableY(el)
    const intentionalCrop = Boolean(el.closest('[data-crop]'))

    // 2. Viewport edge bleed (catches blowout even when body sets overflow-x: clip!)
    if (
      !scrollX &&
      !intentionalCrop &&
      (directText || el.matches('button, input, select, a')) &&
      txt.length > 0 &&
      !el.matches('img, video, picture, canvas')
    ) {
      const ink = visibleInkRect(el)
      if ((ink.right > window.innerWidth + 2 || ink.left < -2) && capped.viewportBleed < 6) {
        capped.viewportBleed++
        add(
          'fail',
          'viewport-edge-bleed',
          labelOf(el),
          `content "${txt.slice(0, 38)}" extends outside ${window.innerWidth}px viewport edge (right=${round(ink.right)}px, left=${round(ink.left)}px)`,
          { right: round(ink.right), left: round(ink.left), viewportWidth: window.innerWidth }
        )
      }
    }

    // 3. Container horizontal overflow (child poking past its non-scrollable parent box)
    if (
      !scrollX &&
      !intentionalCrop &&
      (directText || el.matches('button, input, select')) &&
      el.parentElement &&
      el.parentElement !== document.body &&
      el.parentElement !== document.documentElement
    ) {
      const p = el.parentElement
      const pcs = getComputedStyle(p)
      if (
        pcs.display !== 'inline' &&
        pcs.overflowX === 'visible' &&
        !['absolute', 'fixed'].includes(cs.position)
      ) {
        const pr = p.getBoundingClientRect()
        if (pr.width >= 60 && r.right > pr.right + 3 && capped.containerOverflow < 6) {
          capped.containerOverflow++
          add(
            'fail',
            'container-overflow',
            labelOf(el),
            `overflows parent ${labelOf(p)} horizontally by ${round(r.right - pr.right)}px ("${txt.slice(0, 36)}")`,
            { overflowPx: round(r.right - pr.right), parent: labelOf(p) }
          )
        }
      }
    }

    // 4. Silent text clipping & critical truncation
    if (
      !intentionalCrop &&
      !el.matches('input, textarea, select, pre, code, table, caption') &&
      txt.length > 0 &&
      (directText || isCriticalText(el))
    ) {
      const clipX = (cs.overflowX === 'hidden' || cs.overflowX === 'clip') && el.scrollWidth > el.clientWidth + 2
      const clipY =
        !scrollY &&
        (cs.overflowY === 'hidden' || cs.overflowY === 'clip') &&
        el.scrollHeight > el.clientHeight + 3

      const hasEllipsis = cs.textOverflow === 'ellipsis'
      const hasLineClamp =
        (cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && parseInt(cs.webkitLineClamp, 10) > 0) ||
        (cs.lineClamp && cs.lineClamp !== 'none')
      const hasMask =
        (cs.maskImage && cs.maskImage !== 'none') ||
        (cs.webkitMaskImage && cs.webkitMaskImage !== 'none')

      if (clipX || clipY) {
        if (isCriticalText(el)) {
          if (capped.criticalTrunc < 6) {
            capped.criticalTrunc++
            add(
              'fail',
              'critical-text-truncated',
              labelOf(el),
              `critical element (${el.tagName.toLowerCase()}) truncates "${txt.slice(0, 42)}" (${el.clientWidth}x${el.clientHeight} vs scroll ${el.scrollWidth}x${el.scrollHeight})`,
              { clientWidth: el.clientWidth, scrollWidth: el.scrollWidth, clientHeight: el.clientHeight, scrollHeight: el.scrollHeight }
            )
          }
        } else if ((clipX && !hasEllipsis && !hasMask) || (clipY && !hasLineClamp && !hasMask)) {
          if (capped.silentClip < 6) {
            capped.silentClip++
            add(
              'fail',
              'silent-text-clip',
              labelOf(el),
              `text "${txt.slice(0, 42)}" is silently clipped (${clipX ? `x: ${el.scrollWidth}px > ${el.clientWidth}px` : ''}${clipX && clipY ? ', ' : ''}${clipY ? `y: ${el.scrollHeight}px > ${el.clientHeight}px` : ''}) without ellipsis, line-clamp, or scroll`,
              { clipX, clipY, clientWidth: el.clientWidth, scrollWidth: el.scrollWidth, clientHeight: el.clientHeight, scrollHeight: el.scrollHeight }
            )
          }
        } else if ((hasEllipsis || hasLineClamp) && !hasDisclosure(el)) {
          if (capped.ellipsisNoDisc < 6) {
            capped.ellipsisNoDisc++
            add(
              'warn',
              'ellipsis-no-disclosure',
              labelOf(el),
              `truncated text "${txt.slice(0, 36)}" uses ellipsis/line-clamp without title attribute or full-text disclosure`,
              { text: txt.slice(0, 60) }
            )
          }
        }
      }
    }

    // 5. Stat / Display Stat wrapping check during stress
    if (el.matches('[data-stat], [data-display-stat]') && phase.startsWith('stress')) {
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
          add('fail', 'unit-wrapped', labelOf(el), `display stat "${txt}" wraps across lines under stress`, {
            text: txt,
          })
        }
      }
    }

    // 6. Vietnamese / stacked diacritic vertical clipping check
    if (directText && txt.length > 0 && hasStackedDiacritics(txt)) {
      counts.checkedDiacritics++
      const fontSize = px(cs.fontSize)
      const lhRaw = cs.lineHeight
      const lh = lhRaw === 'normal' ? fontSize * 1.25 : px(lhRaw)
      const clipsY = cs.overflowY === 'hidden' || cs.overflowY === 'clip'
      const tightParentClip =
        !clipsY &&
        el.parentElement &&
        ['hidden', 'clip'].includes(getComputedStyle(el.parentElement).overflowY) &&
        el.parentElement.getBoundingClientRect().height <= fontSize * 2.1
      if ((clipsY || tightParentClip) && capped.diacriticClip < 6) {
        const padY = px(cs.paddingTop) + px(cs.paddingBottom)
        const boxH = clipsY ? r.height : el.parentElement.getBoundingClientRect().height
        if (lh / fontSize < 1.18 || (boxH < fontSize * 1.26 && padY < 4)) {
          capped.diacriticClip++
          add(
            'fail',
            'diacritic-clip',
            labelOf(el),
            `stacked diacritics in "${txt.slice(0, 38)}" risk top/bottom clipping inside overflow:hidden box (line-height ratio ${round(lh / fontSize)}, box ${round(boxH)}px for ${round(fontSize)}px font)`,
            { fontSize: round(fontSize), lineHeight: round(lh), boxHeight: round(boxH) }
          )
        }
      }
    }

    // 7. Flex row checks: sibling crushing + defensive min-width: 0 warning
    if (
      (cs.display === 'flex' || cs.display === 'inline-flex') &&
      cs.flexDirection.startsWith('row')
    ) {
      const kids = [...el.children].filter(
        (c) => !isHidden(c) && !['absolute', 'fixed'].includes(getComputedStyle(c).position)
      )
      if (kids.length >= 2) {
        counts.checkedFlexRows++
        const noWrap = cs.flexWrap === 'nowrap'
        for (const kid of kids) {
          const kcs = getComputedStyle(kid)
          const kr = kid.getBoundingClientRect()

          // Check crushed SVG/icon/button siblings
          if (noWrap && capped.siblingCrushed < 6) {
            if (kid.matches('svg')) {
              const attrW = parseFloat(kid.getAttribute('width') || '0')
              if (attrW >= 12 && kr.width < attrW * 0.72) {
                capped.siblingCrushed++
                add(
                  'fail',
                  'sibling-crushed',
                  labelOf(kid),
                  `icon squeezed to ${round(kr.width)}px (authored ${attrW}px) inside flex row ${labelOf(el)}; add flex: none`,
                  { renderedWidth: round(kr.width), authoredWidth: attrW }
                )
              }
            } else if (
              kid.matches('button, [role="button"]') &&
              kid.textContent.trim().length > 0 &&
              kid.scrollWidth > kid.clientWidth + 2
            ) {
              capped.siblingCrushed++
              add(
                'fail',
                'sibling-crushed',
                labelOf(kid),
                `button "${kid.textContent.trim().slice(0, 28)}" crushed to ${kid.clientWidth}px (needs ${kid.scrollWidth}px) inside flex row ${labelOf(el)}; add flex: none or allow wrapping`,
                { clientWidth: kid.clientWidth, scrollWidth: kid.scrollWidth }
              )
            }
          }

          // Advisory WARN: flex child holding substantial text without min-width: 0 or overflow guard
          if (
            !phase.startsWith('stress') &&
            capped.missingMinW < 5 &&
            noWrap &&
            !kid.matches('button, a, svg, img, input, select, nav') &&
            kid.textContent.trim().length >= 16 &&
            kr.width >= 120 &&
            kcs.minWidth === 'auto' &&
            kcs.overflowX === 'visible' &&
            parseFloat(kcs.flexShrink) > 0
          ) {
            capped.missingMinW++
            add(
              'warn',
              'missing-min-width-zero',
              labelOf(kid),
              `flex item in ${labelOf(el)} lacks defensive min-width: 0; long unbroken tokens can blow out the row`,
              { parent: labelOf(el) }
            )
          }
        }
      }
    }

    // 8. Sibling text/control visual overlap check inside flex/grid/block containers
    if (
      el.children.length >= 2 &&
      el.children.length <= 24 &&
      !el.matches('table, thead, tbody, tr, svg, select') &&
      capped.textOverlap < 6
    ) {
      const flowKids = [...el.children].filter((c) => {
        if (isHidden(c) || c.matches('script, style')) return false
        const ccs = getComputedStyle(c)
        if (['absolute', 'fixed'].includes(ccs.position)) return false
        if (px(ccs.marginLeft) < -2 || px(ccs.marginRight) < -2 || px(ccs.marginTop) < -2) return false
        return c.textContent.trim().length > 0 || c.matches('button, input, select, svg')
      })
      for (let i = 0; i < flowKids.length && capped.textOverlap < 6; i++) {
        const a = flowKids[i]
        const aDisp = getComputedStyle(a).display
        const ar = visibleInkRect(a)
        for (let j = i + 1; j < flowKids.length && capped.textOverlap < 6; j++) {
          const b = flowKids[j]
          // Inline text siblings (e.g. <strong> + <span> inside a wrapping paragraph) share multi-line bounding boxes without colliding
          if (aDisp === 'inline' && getComputedStyle(b).display === 'inline') continue
          const br = visibleInkRect(b)
          const ox = Math.min(ar.right, br.right) - Math.max(ar.left, br.left)
          const oy = Math.min(ar.bottom, br.bottom) - Math.max(ar.top, br.top)
          if (ox > 4 && oy > 4 && ox * oy > 24) {
            capped.textOverlap++
            add(
              'fail',
              'text-overlap',
              `${labelOf(a)} / ${labelOf(b)}`,
              `sibling elements visually collide by ${round(ox)}x${round(oy)}px inside ${labelOf(el)}`,
              { overlapW: round(ox), overlapH: round(oy), parent: labelOf(el) }
            )
          }
        }
      }
    }
  }

  return { findings, counts }
}
