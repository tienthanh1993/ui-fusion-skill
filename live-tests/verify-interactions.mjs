// Live interactive Playwright behavioral test across all 3 UIFusion works:
// 1. Kestrel (Mode A+C): Pause/Play toggle, workflow tabs, copy button
// 2. Meridian (Mode B): Region segmented filter, time range switch, table search,
//    native row button opening <dialog> drawer, rollback mutation in place, Esc dismiss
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

  // 2. Meridian workspace interactions (sort, pagination + URL sync, Intl disclosure, ARIA alerts, native <dialog> drawer)
  await withVite('live-tests/02-live-workspace', async (url) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
    await page.goto(url, { waitUntil: 'load' })

    // Verify default deterministic sort (Deployed descending) & context summary
    assert(
      (await page.locator('th[aria-sort="descending"]').textContent())?.includes('Deployed'),
      'Default sort column Deployed is marked aria-sort="descending"'
    )
    assert(
      (await page.locator('.mr-pag-context').textContent())?.includes('Showing 1\u20135 of 12 deployments'),
      'Pagination displays initial context summary (Showing 1–5 of 12 deployments)'
    )
    assert(
      (await page.locator('nav.mr-pagination button[aria-current="page"]').textContent())?.trim() === '1',
      'Active page 1 marked with aria-current="page"'
    )

    // Verify Intl compact-number accessible disclosure & <time datetime>
    const rpsFull = await page.locator('.mr-kpi__trigger').getAttribute('data-full-value')
    assert(rpsFull === '48,214 req/s', `Expected compact-number full value 48,214 req/s, got ${rpsFull}`)
    const timeAttrs = await page.locator('tbody time[datetime]').count()
    assert(timeAttrs === 5, `Expected 5 <time datetime> cells on page 1, got ${timeAttrs}`)

    // Pagination navigation + URL state sync + page-size reset
    await page.locator('nav.mr-pagination').getByRole('button', { name: '2', exact: true }).click()
    assert(
      (await page.locator('nav.mr-pagination button[aria-current="page"]').textContent())?.trim() === '2',
      'Page 2 became active with aria-current="page"'
    )
    assert(page.url().includes('page=2'), `Expected URL to sync page=2, got ${page.url()}`)
    assert(
      (await page.locator('.mr-pag-context').textContent())?.includes('Showing 6\u201310 of 12 deployments'),
      'Page 2 updated context to Showing 6–10 of 12 deployments'
    )

    await page.locator('#mr-page-size').selectOption('10')
    assert(
      (await page.locator('nav.mr-pagination button[aria-current="page"]').textContent())?.trim() === '1',
      'Changing page size reset pagination back to page 1'
    )
    assert(page.url().includes('pageSize=10'), `Expected URL to sync pageSize=10, got ${page.url()}`)

    // Column sort toggle updates aria-sort & URL query
    await page.getByRole('button', { name: 'p95 latency' }).click()
    assert(
      (await page.locator('th[aria-sort="descending"]').textContent())?.includes('p95 latency'),
      'Clicking p95 latency sorted descending'
    )
    assert(page.url().includes('sort=p95Ms%3Adesc') || page.url().includes('sort=p95Ms:desc'), `Expected URL sort sync, got ${page.url()}`)

    // Region filter + empty state + clear filters
    await page.getByRole('tab', { name: 'eu-central' }).click()
    const rowsAfterFilter = await page.locator('tbody tr').count()
    assert(rowsAfterFilter === 4, `Expected 4 eu-central rows, got ${rowsAfterFilter}`)

    await page.locator('.mr-search').fill('nonexistent-service-xyz')
    assert(await page.getByRole('button', { name: 'Clear filters' }).isVisible(), 'Empty filter match shows Clear filters button')
    await page.getByRole('button', { name: 'Clear filters' }).click()
    assert((await page.locator('tbody tr').count()) === 10, 'Clear filters restored dataset rows')

    // Chart time range switch
    await page.getByRole('tab', { name: '24h' }).click()
    assert(await page.locator('.mr-panel__meta').first().textContent().then((t) => t.includes('24h')), 'Time window switched to 24h')

    // Only the native row button opens the drawer; non-action cells remain passive.
    const deploymentRow = page.locator('tbody tr', { hasText: 'auth-gateway' }).first()
    const inspectButton = deploymentRow.getByRole('button', { name: 'auth-gateway' })
    await deploymentRow.locator('td').first().click()
    assert(await page.locator('dialog.mr-drawer[open]').count() === 0, 'Non-action cell click did not open the drawer')
    await inspectButton.click()
    assert(await page.locator('dialog.mr-drawer[open]').count() === 1, 'Native row button opened the drawer on pointer click')
    await page.keyboard.press('Escape')
    await page.locator('dialog.mr-drawer[open]').waitFor({ state: 'hidden' })

    // Enter on the same button opens the drawer for the rollback journey.
    await inspectButton.focus()
    await page.keyboard.press('Enter')
    const dialogOpen = await page.locator('dialog.mr-drawer').evaluate((d) => d.open)
    assert(dialogOpen, 'Native <dialog> inspection drawer opened via keyboard Enter')
    await page.getByRole('button', { name: 'Rollback release' }).click()
    assert(await page.getByRole('button', { name: 'Revision rolled back' }).isVisible(), 'Rollback button mutated in place')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(260)
    const dialogClosed = await page.locator('dialog.mr-drawer').evaluate((d) => !d.open)
    assert(dialogClosed, 'Native <dialog> closed cleanly via Escape')

    // Verify persistent role="alert" banner after rollback & dismiss
    assert(
      (await page.locator('[role="alert"]').textContent())?.includes('Rollback active:'),
      'Rollback raised persistent role="alert" banner'
    )
    await page.getByRole('button', { name: 'Dismiss alert' }).click()
    assert((await page.locator('[role="alert"]').count()) === 0, 'Dismiss alert button closed the banner')

    // Verify native <dialog> Release Form Modal: <optgroup>, blur/submit validation, aria-invalid/describedby, focus restore & toast
    await page.getByRole('button', { name: 'New release' }).click()
    assert(await page.locator('dialog.mr-modal').evaluate((d) => d.open), 'Deploy release <dialog> opened via showModal()')
    assert((await page.locator('#deploy-service optgroup').count()) === 2, 'Target service <select> groups options via <optgroup>')

    // Escape closes modal and restores focus to trigger
    await page.keyboard.press('Escape')
    assert(await page.locator('dialog.mr-modal').evaluate((d) => !d.open), 'Deploy modal closed via Escape')
    await page.waitForTimeout(80)
    const restoredToTrigger = await page.evaluate(() => document.activeElement?.textContent?.trim() === 'New release')
    assert(restoredToTrigger, 'Closing deploy modal restored keyboard focus to New release trigger')

    // Re-open, submit invalid SHA -> aria-invalid + aria-describedby error + focus moves to invalid field
    await page.getByRole('button', { name: 'New release' }).click()
    await page.locator('#deploy-sha').fill('bad!')
    await page.getByRole('button', { name: 'Queue release' }).click()
    assert((await page.locator('#deploy-sha').getAttribute('aria-invalid')) === 'true', 'Invalid SHA sets aria-invalid="true"')
    assert((await page.locator('#deploy-sha').getAttribute('aria-describedby')) === 'deploy-sha-err', 'Invalid SHA links aria-describedby to error')
    assert(await page.locator('#deploy-sha-err').isVisible(), 'Actionable SHA error message is visible')

    // Fixing SHA clears error immediately on change, submitting adds row & shows dismissible role="status" toast
    await page.locator('#deploy-sha').fill('9a4f2c1')
    assert((await page.locator('#deploy-sha').getAttribute('aria-invalid')) === null, 'Valid SHA immediately cleared aria-invalid')
    await page.getByRole('button', { name: 'Queue release' }).click()
    assert(await page.locator('dialog.mr-modal').evaluate((d) => !d.open), 'Valid submit closed deploy modal')
    assert(
      (await page.locator('.mr-toast[role="status"]').last().textContent())?.includes('Queued rel-815'),
      'Valid release submit triggered accessible role="status" toast'
    )
    assert(
      (await page.locator('.mr-pag-context').textContent())?.includes('of 13 deployments'),
      'New release incremented deployment count to 13'
    )
    // Verify Undo recovery action removes the newly queued release cleanly
    await page.locator('.mr-toast[role="status"]').last().getByRole('button', { name: 'Undo' }).click()
    assert(
      (await page.locator('tbody tr', { hasText: '9a4f2c1' }).count()) === 0,
      'Undo toast button reverted the queued release'
    )
    assert(
      (await page.locator('.mr-pag-context').textContent())?.includes('of 12 deployments'),
      'Undo decremented deployment count back to 12'
    )
    while ((await page.getByRole('button', { name: 'Dismiss notification' }).count()) > 0) {
      await page.getByRole('button', { name: 'Dismiss notification' }).first().click()
    }
    assert((await page.locator('.mr-toast[role="status"]').count()) === 0, 'Dismiss notification closed remaining toast(s)')

    await page.close()
    console.log('INTERACTION PASS [02-live-workspace]: sort, pagination+URL sync, empty state, Intl disclosure, Enter drawer, modal form validation+<optgroup>+Esc restore, ARIA alert/toast')
  })

  // 3. Fjordline editorial storefront interactions
  await withVite('live-tests/03-chromatic-editorial', async (url) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(url, { waitUntil: 'load' })
    assert(
      (await page.locator('fieldset.fl-radios > legend').textContent())?.trim() === 'Sensor module',
      'Fjordline radio fieldset exposes semantic <legend>'
    )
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
