// node tools-project/map-trace/block-shot.mjs <port> <label> <view,view,...>
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const [port, label, list] = process.argv.slice(2)
const dir = '.local/realism/' + label
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
for (const view of list.split(',')) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.addInitScript(() => {
    window.requestAnimationFrame = cb => { window.frame = cb; return 1 }
    let time = 0
    window.move = n => { for (let i = 0; i < n; i++) window.frame((time += 50)) }
  })
  await page.goto('http://127.0.0.1:' + port + '/?preview=block&view=' + view + '&textures=high')
  await page.waitForFunction(() => window.frame !== undefined, null, { polling: 50, timeout: 120000 })
  await page.evaluate(() => window.move(20))
  await page.waitForTimeout(1500)
  await page.evaluate(() => window.move(4))
  await page.screenshot({ path: dir + '/' + view + '.png' })
  console.log(view, errors.length ? 'ERRORS ' + errors.slice(0, 3).join(' | ') : 'ok')
  await page.context().close()
}
await browser.close()
