// Builds the game once in a hidden Chrome and keeps it open, so that export.mjs can read the scene many times.
// node tools/chunks/host.mjs URL [PORT] [TIME]
// URL is a local dev server. PORT is where Chrome listens for export.mjs (9333 if left out). TIME is day or night
// (night if left out: only then are the lamps and signs lit, and a client can still switch them off). Stop it with Ctrl+C.
import { chromium } from 'playwright'

const [origin, port = '9333', time = 'night'] = process.argv.slice(2)
const url = new URL('/', origin)
if (!['localhost', '127.0.0.1'].includes(url.hostname)) throw Error('Use a local server')
// The same full build the capture tools use: every picture painted, nothing left for later. 'stats' hands the export
// the renderer, to measure the colours of patched finishes.
url.search = new URLSearchParams({ time, textures: 'high', story: 'off', studyCapture: '1', area: 'lane', stats: '1' })

// Chrome draws on the processor unless told otherwise, and that slows every other program on this PC.
const card = ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist']
const browser = await chromium.launch({ channel: 'chrome', args: [...card, '--remote-debugging-port=' + port] })
const page = await browser.newPage({ viewport: { width: 320, height: 240 } })
page.on('pageerror', error => console.error('page error:', error.message))
const began = Date.now()
await page.goto(url.href, { waitUntil: 'domcontentloaded' })
await page.waitForFunction(() => window.renderStudy !== undefined, null, { timeout: 1800000 })
console.log('ready after ' + Math.round((Date.now() - began) / 1000) + ' s, listening on ' + port)
await new Promise(() => {})
