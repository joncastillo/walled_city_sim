// Screenshots of one Fable zone object: node tools-project/fable-shot.mjs lot-3 [outdir] [origin]
// Start the dev server first (npx vite --host 127.0.0.1 --port 5190 --strictPort). Writes <outdir>/<object>-<view>.png.
import { chromium } from 'playwright'
const [object, out = '.local/fable-shots', origin = 'http://127.0.0.1:5190'] = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.setViewportSize({ width: 1600, height: 900 })
  for (const view of ['front', 'side', 'close', 'top']) {
    await page.goto(origin + '/?preview=fable&textures=high&object=' + object + '&view=' + view, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.fableReady === true, null, { timeout: 180000 })
    await page.waitForTimeout(2500)
    await page.screenshot({ path: out + '/' + object + '-' + view + '.png' })
  }
  if (errors.length) console.log('page errors', errors.slice(0, 5))
  console.log('shots written to', out)
} finally { await browser.close() }
