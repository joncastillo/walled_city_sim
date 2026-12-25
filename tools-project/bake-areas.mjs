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

const listOnly = process.argv.includes('--list')

// The game takes minutes to start and prints nothing meanwhile, so show how far its own loading screen is.
// In a terminal the line is redrawn in place; in a log file a line is added every half minute.
const started = Date.now(), seconds = () => Math.round((Date.now() - started) / 1000)
let lastLine = 0
function progress(share, words) {
  const done = Math.round(Math.max(0, Math.min(1, share || 0)) * 24)
  const line = '[' + '#'.repeat(done) + '.'.repeat(24 - done) + '] ' + String(seconds()).padStart(4) + ' s  ' + String(words).trim().slice(0, 60)
  if (process.stdout.isTTY) process.stdout.write('\r' + line.padEnd(100))
  else if (Date.now() - lastLine >= 30000) { lastLine = Date.now(); console.log(line) }
}
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser, found, watch
try {
  await server.listen()
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } })
  console.log('Starting the game to see which places changed. This takes some minutes.')
  watch = setInterval(async () => {
    // The page is not there yet at first, and it may load again while it starts.
    const at = await page.evaluate(() => {
      const bar = document.querySelector('#startup progress'), label = document.querySelector('#startup span')
      return { share: bar ? bar.value / (bar.max || 100) : 0, words: label?.textContent ?? '' }
    }).catch(() => ({ share: 0, words: 'opening the page' }))
    if (watch) progress(at.share, at.words)
  }, 2000)
  // The graphics a bake exports with. The frame counter (stats) tells when the whole game stands.
  await page.goto(server.resolvedUrls.local[0] + '?textures=high&stats&start=' + (process.env.AREA_START ?? 'provisions'), { timeout: 240000 })
  await page.waitForFunction(() => window.kowloonStats, null, { timeout: 900000, polling: 500 })
  found = await page.evaluate(async () => (await import('/engine/lighting/area-light.ts')).areaChanges)
  clearInterval(watch); watch = undefined
  if (process.stdout.isTTY) process.stdout.write('\r' + ' '.repeat(100) + '\r')
  console.log('The game stands after ' + seconds() + ' s.')
} finally { clearInterval(watch); watch = undefined; await browser?.close(); await server.close() }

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
  console.log('\nBaking ' + place + ' (' + (index + 1) + ' of ' + changed.length + '; ' + Math.round(seconds() / 60) + ' minutes so far)')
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
