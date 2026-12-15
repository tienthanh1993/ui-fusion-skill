import { createRequire } from 'node:module'
import { resolve } from 'node:path'

// Shared headless Chromium launcher for UIFusion audit & filming scripts.
// Uses CHROME_PATH if set, otherwise installed Google Chrome, then Edge on Windows.
export async function launch() {
  let chromium
  try {
    ;({ chromium } = await import('playwright-core'))
  } catch {
    // A globally installed skill isn't a descendant of the app's node_modules.
    try {
      const fromProject = createRequire(resolve('package.json'))
      chromium = fromProject('playwright-core').chromium
    } catch {
      console.error('UIFusion needs playwright-core in the skill or current project. Run `npm i -D playwright-core` in the project.')
      process.exit(2)
    }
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
