// Live interactive Playwright behavioral test across all 3 UIFusion works:
// 1. Kestrel (Mode A+C): Pause/Play toggle, workflow tabs, copy button
// 2. Meridian (Mode B): Region segmented filter, time range switch, table search,
//    row click opening native <dialog> drawer, rollback mutation in place, Esc dismiss
// 3. Fjordline (Mode A): Chassis finish switcher, sensor pack radio price calculation,
//    barometric range slider updating SVG needle rotation & live trend label, reserve CTA
import { createServer } from 'vite'
import { resolve } from 'node:path'
import { launch } from '../skills/uifusion/scripts/browser.mjs'

async function withVite(dir, fn) {
  const server = await createServer({
    configFile: resolve(dir, 'vite.config.ts'),
    server: { host: '127.0.0.1', port: 0 },
    logLevel: 'error',
  })
  await server.listen()
  const { port } = server.httpServer.address()
  const url = `http://127.0.0.1:${port}/`
  try {
    return await fn(url)
  } finally {
    await server.close()
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`)
}

const browser = await launch()
try {
  // 1. Kestrel interactions
  await withVite('live-tests/01-kinetic-saas', async (url) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(url, { waitUntil: 'load' })
    await page.getByRole('button', { name: 'Pause demo' }).click()
    assert(await page.getByRole('button', { name: 'Play demo' }).isVisible(), 'Pause toggled to Play demo')
    await page.getByRole('tab', { name: 'CLI output' }).click()
    assert(await page.locator('pre.ks-code-block').textContent().then((t) => t.includes('kestrel verify')), 'CLI tab rendered code')
    await page.getByRole('button', { name: 'Copy' }).click()
    assert(await page.getByRole('button', { name: 'Copied' }).isVisible(), 'Copy button mutated in place')
    await page.close()
    console.log('INTERACTION PASS [01-kinetic-saas]: pause/play, workflow tabs, in-place copy')
  })

  // 2. Meridian workspace interactions (including native <dialog> slide-over drawer)
  await withVite('live-tests/02-live-workspace', async (url) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
    await page.goto(url, { waitUntil: 'load' })
    await page.getByRole('tab', { name: 'eu-central' }).click()
    const rowsAfterFilter = await page.locator('tbody tr').count()
    assert(rowsAfterFilter === 2, `Expected 2 eu-central rows, got ${rowsAfterFilter}`)
    await page.getByRole('tab', { name: '24h' }).click()
    assert(await page.locator('.mr-panel__meta').first().textContent().then((t) => t.includes('24h')), 'Time window switched to 24h')
    await page.locator('tbody tr').first().click()
    const dialogOpen = await page.locator('dialog.mr-drawer').evaluate((d) => d.open)
    assert(dialogOpen, 'Native <dialog> inspection drawer opened via showModal()')
    await page.getByRole('button', { name: 'Rollback release' }).click()
    assert(await page.getByRole('button', { name: 'Revision rolled back' }).isVisible(), 'Rollback button mutated in place')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(260)
    const dialogClosed = await page.locator('dialog.mr-drawer').evaluate((d) => !d.open)
    assert(dialogClosed, 'Native <dialog> closed cleanly via Escape')
    await page.close()
    console.log('INTERACTION PASS [02-live-workspace]: region filter, chart range, native <dialog> drawer, rollback, Esc')
  })

  // 3. Fjordline editorial storefront interactions
  await withVite('live-tests/03-chromatic-editorial', async (url) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(url, { waitUntil: 'load' })
    await page.getByRole('tab', { name: 'Baltic Slate' }).click()
    assert((await page.locator('.fl-dial-stage').getAttribute('data-finish')) === 'slate', 'Finish switched to Baltic Slate')
    await page.getByLabel('Full Polar Logger').check()
    assert((await page.locator('.fl-total').textContent())?.trim() === '$590', 'Total price updated to $590')
    await page.locator('#pressure-slider').fill('975')
    await page.locator('#pressure-slider').dispatchEvent('input')
    await page.locator('#pressure-slider').dispatchEvent('change')
    assert(
      (await page.locator('.fl-dial-trend').textContent())?.includes('squall warning'),
      'Barometer dial trend updated to squall warning'
    )
    await page.getByRole('button', { name: 'Reserve batch unit' }).click()
    assert(await page.getByRole('button', { name: 'Reserved for March batch' }).isVisible(), 'Reserve button mutated in place')
    await page.close()
    console.log('INTERACTION PASS [03-chromatic-editorial]: finish segmented control, radio pricing, live dial slider, reserve CTA')
  })

  console.log('\nALL LIVE INTERACTION TESTS PASSED!')
} finally {
  await browser.close()
}
