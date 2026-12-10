// Shared headless Chromium launcher for UIFusion audit & filming scripts.
// Uses CHROME_PATH if set, otherwise installed Google Chrome, then Edge on Windows.
export async function launch() {
  let chromium
  try {
    ;({ chromium } = await import('playwright-core'))
  } catch {
    console.error('UIFusion verification needs playwright-core: run `npm i -D playwright-core` in this project, then try again.')
    process.exit(2)
  }
  const path = process.env.CHROME_PATH
  if (path) {
    try {
      return await chromium.launch({ executablePath: path })
    } catch (err) {
      console.error(`Couldn't start Chromium at CHROME_PATH=${path}: ${err.message}`)
      process.exit(2)
    }
  }
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel })
    } catch {
      // try next installed browser channel
    }
  }
  try {
    return await chromium.launch()
  } catch {
    console.error("Couldn't start Chrome or Edge. Install Google Chrome, or set CHROME_PATH to a Chrome/Chromium binary.")
    process.exit(2)
  }
}
