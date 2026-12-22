// Run after building. A completed first frame alone misses uploads on turns.
import assert from 'node:assert/strict'
import { chromium, devices, webkit } from 'playwright'
import { preview } from 'vite'

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  browser = process.env.WEBKIT_PATH
    ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
    : await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
  const desktop = process.argv.includes('--desktop')
  const page = await browser.newPage(desktop ? { viewport: {width:1280,height:720} } : { ...devices['iPhone 13'], defaultBrowserType: undefined })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('crash', () => errors.push('Browser process crashed'))
  let loads = 0
  page.on('request', request => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) loads++
  })
  const safe = process.argv.includes('--safe')
  assert.ok(!desktop || !safe, 'Choose desktop or phone recovery')
  const url = new URL(server.resolvedUrls.local[0])
  url.search = '?stats&sweep' + (desktop ? '&textures=high' : safe ? '&safe=1' : '')
  const start = process.argv.find(arg => arg.startsWith('--start='))?.slice(8)
  if (start) url.searchParams.set('start',start)
  await page.goto(url.href, { waitUntil: 'commit' })
  await page.waitForFunction(() => window.kowloonSweep?.length === 8 || document.querySelector('#startup a'),
    null, { timeout: 360000 })
  const result = await page.evaluate(() => ({
    tier: document.querySelector('#textures').dataset.active,
    pixels: [document.querySelector('canvas').width, document.querySelector('canvas').height],
    headings: window.kowloonSweep?.length,
    lost: document.querySelector('canvas').getContext('webgl2').isContextLost(),
    ready: document.querySelector('#startup').hidden,
    stats: window.kowloonStats,
  }))
  console.log(result)
  assert.equal(result.tier, desktop ? 'high' : 'low')
  if (!desktop) assert.ok(result.pixels[0] >= Math.floor(390 * .8) && result.pixels[0] * result.pixels[1] <= 560000)
  assert.deepEqual(errors, [])
  assert.equal(loads, 1)
  assert.ok(result.ready && !result.lost && result.headings === 8)
} finally {
  await browser?.close()
  await server.close()
}
