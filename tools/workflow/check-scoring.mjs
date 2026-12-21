// Run against the imported published fixtures on a private dev server.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
try {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(process.env.SCENE_URL + '/progress/#scoring')
    const board = page.locator('#study-board')
    await board.getByText('Photos saturated').waitFor({ timeout: 8000 })
    assert.match(await board.innerText(), /57.5 \/ 100/)
    assert.doesNotMatch(await board.innerText(), /Self score|self-graded/)
    await board.locator('img').first().evaluate(img => img.decode())
    await board.getByLabel('status').selectOption('stalled')
    assert.match(await board.innerText(), /Done \(0\)/)
    assert.equal(await board.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true)
    await board.getByLabel('scene', { exact:true }).selectOption('north-block')
    await board.getByText('0 / 44', { exact:true }).waitFor({ timeout:5000 })
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally { await browser.close() }
