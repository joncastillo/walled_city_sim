// node tools-project/realism/capture.mjs <label> <port> <start,start,...> [tier]
// Captures fixed start views of the game into .local/realism/<label>/<start>.png. Run score.py afterwards.
import { chromium, devices } from 'playwright'
import { mkdirSync } from 'node:fs'
const [label, port, list, tier = 'high'] = process.argv.slice(2)
const dir = '.local/realism/' + label
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
for (const start of list.split(',')) {
  // PHONE=1 uses an iPhone profile, so the game takes its phone path (no desktop film pass).
  const context = await browser.newContext(process.env.PHONE ? { ...devices['iPhone 13 landscape'] } : { viewport: { width: 1280, height: 720 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.addInitScript(() => {
    window.requestAnimationFrame = cb => { window.frame = cb; return 1 }
    let time = 0
    window.move = frames => { for (let i = 0; i < frames; i++) window.frame((time += 50)) }
  })
  await page.goto('http://127.0.0.1:' + port + '/?time=day&story=off&start=' + start + '&textures=' + tier)
  await page.waitForFunction(() => window.frame !== undefined, null, { polling: 50, timeout: 150000 })
  await page.evaluate(async () => (await import('/materials/scans.ts')).scansReady())
  await page.evaluate(() => window.move(30))
  await page.waitForTimeout(1500)
  await page.evaluate(() => window.move(6))
  await page.addStyleTag({ content: 'main, #textures, select, .hud, header { visibility: hidden !important }' })
  await page.screenshot({ path: dir + '/' + start + '.png' })
  console.log(start, errors.length ? 'ERRORS ' + errors.slice(0, 3).join(' | ') : 'ok')
  await context.close()
}
await browser.close()
