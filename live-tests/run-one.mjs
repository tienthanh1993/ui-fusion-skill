// Boots a Vite dev server for a live-test directory, runs UIFusion's audit.mjs --gate,
// and optionally runs Stageshow's film.mjs --gate (wide, 390, states) on embedded .ss-stage demos.
import { createServer } from 'vite'
import { resolve, join } from 'node:path'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const appDir = resolve(args[0])
const name = args[1] || appDir.split(/[\\/]/).pop()
const mode = args.includes('--mode') ? args[args.indexOf('--mode') + 1] : 'hero'
const dark = args.includes('--dark')
const film = args.includes('--film')

const outDir = resolve(process.env.UIFUSION_REPORT_DIR || 'live-tests/reports', name)

function runNode(scriptPath, scriptArgs) {
  return new Promise((resolveDone) => {
    const child = spawn(process.execPath, [scriptPath, ...scriptArgs], {
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let out = ''
    let err = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (err += d))
    child.on('close', (code) => resolveDone({ code, out, err }))
  })
}

const server = await createServer({
  configFile: resolve(appDir, 'vite.config.ts'),
  server: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
await server.listen()
const address = server.httpServer.address()
const url = `http://127.0.0.1:${address.port}/`
console.log(`=== Live Test [${name}] at ${url} (mode=${mode}${dark ? ', dark' : ''}) ===`)

let failed = false
try {
  // Stage 0: Fast static source-hygiene gate (strict)
  const sRes = await runNode(resolve('skills/uifusion/scripts/source-lint.mjs'), [
    appDir,
    '--gate',
    '--strict',
    '--out',
    join(outDir, 'source-lint-report.json'),
  ])
  console.log(sRes.out)
  if (sRes.err) console.error(sRes.err)
  if (sRes.code !== 0) failed = true

  const auditArgs = [url, '--out', outDir, '--mode', mode, '--gate']
  if (dark) auditArgs.push('--dark')
  if (args.includes('--scenarios')) auditArgs.push('--scenarios', join(appDir, 'scenarios.json'))
  if (args.includes('--matrix')) auditArgs.push('--matrix')
  const aRes = await runNode(resolve('skills/uifusion/scripts/audit.mjs'), auditArgs)
  console.log(aRes.out)
  if (aRes.err) console.error(aRes.err)
  if (aRes.code !== 0) failed = true

  const report = film && (aRes.code === 0 || aRes.code === 1)
    ? JSON.parse(readFileSync(join(outDir, 'audit-report.json'), 'utf8')) : null
  if (film && report?.metrics?.stageCount > 0) {
    const checkFilm = (label, f) => {
      console.log(f.out)
      if (f.err) console.error(f.err)
      const gatePassed = /\brehearsal passed\b/.test(f.out)
      if (!gatePassed || f.code !== 0) {
        console.error(`Film gate failed on ${label} (exit ${f.code})`)
        failed = true
      }
    }

    console.log('\n--- Running Stageshow film.mjs --gate (wide loop) ---')
    checkFilm(
      'wide-loop',
      await runNode(resolve('skills/uifusion/scripts/film.mjs'), [
        url,
        '--out',
        join(outDir, 'stage-wide-loop.png'),
        '--every',
        '800',
        '--count',
        '14',
        '--gate',
      ])
    )

    console.log('\n--- Running Stageshow film.mjs --gate (390 compact loop) ---')
    checkFilm(
      'mobile-loop',
      await runNode(resolve('skills/uifusion/scripts/film.mjs'), [
        url,
        '--out',
        join(outDir, 'stage-mobile-loop.png'),
        '--width',
        '390',
        '--every',
        '1000',
        '--count',
        '10',
        '--gate',
      ])
    )

    console.log('\n--- Running Stageshow film.mjs --states --gate ---')
    checkFilm(
      'states',
      await runNode(resolve('skills/uifusion/scripts/film.mjs'), [
        url,
        '--out',
        join(outDir, 'stage-states.png'),
        '--states',
        '--states-for',
        '10000',
        '--gate',
      ])
    )
  }
} finally {
  await server.close()
}

if (failed) {
  console.error(`\nLIVE TEST FAILED: ${name}`)
  process.exit(1)
}
console.log(`\nLIVE TEST PASSED: ${name}`)
