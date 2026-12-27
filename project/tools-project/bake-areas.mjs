// Bakes again the path traced light of every place that changed since its bake, and leaves the others alone:
//   npm run bake:areas              bake what changed
//   npm run bake:areas -- --list    only say what changed
// A place has changed when a mesh that takes its light is not in the bake, when a baked mesh is gone, or when the
// place was never baked. A new colour or a new lamp alone does not count: bake that place by name instead
// (npm run bake:area -- clinic). One bake keeps the graphics card for 3 to 20 minutes, so follow the rules for the
// card in docs-project/scene-workflow.md first.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { bar, clock, step, watchPage } from './build-steps.mjs'

const listOnly = process.argv.includes('--list')

step(1, 4, 'Starting the local server')
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser, found, stopWatch
try {
  await server.listen()
  step(2, 4, 'Opening Chrome')
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } })
  step(3, 4, 'Loading the game to see which places changed. This takes some minutes.')
  stopWatch = watchPage(page)
  // The graphics a bake exports with. The frame counter (stats) tells when the whole game stands.
  // A cold start can take more than four minutes to load every file, so only the page itself is awaited here.
  await page.goto(server.resolvedUrls.local[0] + '?textures=high&stats&start=' + (process.env.AREA_START ?? 'provisions'), { timeout: 240000, waitUntil: 'commit' })
  await page.waitForFunction(() => window.kowloonStats, null, { timeout: 1500000, polling: 500 })
  found = await page.evaluate(async () => (await import('/engine/lighting/area-light.ts')).areaChanges)
} finally { stopWatch?.(); await browser?.close(); await server.close() }
step(4, 4, 'Comparing each place with its bake')

const changed = []
for (const [place, { baked, missed, gone }] of Object.entries(found).sort()) {
  const count = Object.values(missed).reduce((sum, n) => sum + n, 0)
  const why = baked ? [count && count + ' meshes new or moved', gone && gone + ' baked meshes gone'].filter(Boolean).join(', ') : 'never baked'
  console.log(place.padEnd(9), why || 'unchanged')
  // What the new or moved meshes belong to, the most first.
  const most = Object.entries(missed).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, n]) => n + ' ' + (name || 'unnamed'))
  if (most.length) console.log(' '.repeat(10) + most.join(', '))
  if (why) changed.push(place)
}
if (!changed.length) console.log('Every place matches its bake.')
if (listOnly) process.exit(0)
// One place that fails must not cost the others their turn.
const failed = []
for (const [index, place] of changed.entries()) {
  console.log('\n' + bar(index / changed.length) + ' Baking ' + place + ' (' + (index + 1) + ' of ' + changed.length + '; ' + clock() + ' so far)')
  try {
    execFileSync(process.execPath, ['tools-project/bake-area.mjs', place], { stdio: 'inherit' })
  } catch {
    failed.push(place)
  }
}
if (failed.length) {
  console.error('\nNot baked: ' + failed.join(', ') + '. Run this command again for them.')
  process.exit(1)
}
