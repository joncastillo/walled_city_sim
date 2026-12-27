// Writes everyone in the alley with some seconds of what they do, for the WebGPU trial, and a list of them (list.json).
// node tools-project/chunks/cast.mjs URL [FOLDER] [TEXTURES]
// URL is a local dev server. FOLDER is where the models go (.local/chunks/world/people if left out). It takes minutes.
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const [origin, out = '.local/chunks/world/people', textures = 'high'] = process.argv.slice(2)
const url = new URL('/', origin), seconds = 10
if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('Use a local server')
url.search = new URLSearchParams({ time: 'night', textures, story: 'off', loading: 'full', start: 'alley' })
// The alley and the rooms along it, up to the first floors. The player starts at the alley's south end.
const box = { min: [-9, -1, -24], max: [8, 16, 8] }, player = [-.19, 4.15]
const card = ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist']
const browser = await chromium.launch({ channel: 'chrome', args: card })
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } })
  page.on('pageerror', error => console.error('page error:', error.message))
  await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__scene && document.querySelector('#startup')?.checkVisibility() === false, null,
    { timeout: 1200000, polling: 1000 })
  const made = await page.evaluate(async ([box, player, seconds]) =>
    (await import('/tools-project/chunks/cast-entry.ts')).recordCast(window.__scene, box, player, seconds), [box, player, seconds])
  await mkdir(resolve(out), { recursive: true })
  for (const { file, dropped, bones, data } of made.files) {
    const bytes = Buffer.from(data, 'base64')
    await writeFile(join(resolve(out), file + '.glb'), bytes)
    console.log(file + ': ' + (bytes.length / 1e6).toFixed(1) + ' MB, ' + bones + ' bones, ' + made.samples + ' samples' +
      (dropped.length ? ', pictures left off: ' + dropped.join(', ') : ''))
  }
  await writeFile(join(resolve(out), 'list.json'), JSON.stringify(made.files.map(({ file }) => file + '.glb')))
} finally {
  await browser.close()
}
