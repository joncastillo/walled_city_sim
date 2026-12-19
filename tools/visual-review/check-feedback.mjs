// node tools/visual-review/check-feedback.mjs
import { strict as assert } from 'node:assert'
import { spawn, execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { inbox } from './feedback.mjs'

mkdirSync('.local', { recursive: true })
const folder = mkdtempSync('.local/check-feedback-')
const agent = (...args) => execFileSync(process.execPath, ['tools/visual-review/feedback.mjs', folder, ...args], { encoding: 'utf8' })
const browser = await chromium.launch({ channel: 'chrome' })
let server
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const formal = process.argv.includes('--formal')
  const dir = folder + (formal ? '/blind' : '/blind/test')
  mkdirSync(dir, { recursive: true })
  if (formal) writeFileSync(dir + '/review.json', JSON.stringify({ criteria: { contact: { question: 'Check contact' } } }))
  for (const side of formal ? ['A-test', 'B-test', 'A-near', 'B-near'] : ['X', 'Y']) {
    await page.setContent('<h1>Sample</h1>')
    await page.screenshot({ path: dir + '/' + side + '.png', clip: { x: 0, y: 0, width: 200, height: 200 } })
  }
  server = spawn(process.execPath, ['tools/visual-review/blind-page.mjs', folder, '0'])
  const [line] = await once(server.stdout, 'data')
  await page.goto(line.toString().trim().split(' ').pop())
  const queued = () => page.getByText('Queued for agent', { exact: true }).waitFor()
  const image = page.locator('.pane[data-side=A] img')
  await image.evaluate(el => el.decode())
  const bounds = await image.boundingBox()
  await image.click({ position: { x: 5, y: 50 } })
  assert.equal(JSON.parse(agent()), null)
  await image.click({ position: { x: bounds.width / 2 - bounds.height / 4, y: bounds.height / 2 } })
  await queued()
  const first = JSON.parse(agent())
  const pin = first.pairs[0].notes[0]
  assert.ok(Math.abs(pin.x - .25) < .01 && Math.abs(pin.y - .5) < .01)
  assert.equal(pin.side, 'A')
  await page.locator('#notes input').fill('Check edge')
  await page.locator('#choices span').nth(1).click()
  await queued()
  const latest = JSON.parse(agent())
  assert.equal(latest.pairs[0].vote, 'B')
  assert.equal(latest.pairs[0].notes[0].text, 'Check edge')
  assert.throws(() => inbox(folder).acknowledge(first.revision))
  agent('--ack', latest.revision)
  await page.getByText('Read by agent').waitFor()
  assert.equal(JSON.parse(agent()), null)
  await page.reload()
  await page.locator('.dot').waitFor()
  await page.locator('input[value=full]').check()
  await page.locator('#choices span').first().click()
  await page.getByText('Full review draft saved').waitFor()
  if (formal) {
    await page.locator('#next').click()
    assert.equal(await page.locator('input[value=A]').isChecked(), true)
    await page.locator('#sc0').fill('4')
    await page.getByText('Full review draft saved').waitFor()
    const exported = page.waitForResponse(r => r.url().endsWith('/export/full'))
    await page.locator('#exportBtn').click()
    assert.ok((await exported).ok())
    const full = JSON.parse(readFileSync(folder + '/review-answers.json'))
    assert.equal(full.criteria.contact.score, 4)
    assert.equal(full.winner, 'A')
    await page.locator('#prev').click()
  }
  assert.equal(JSON.parse(agent()), null)
  await page.locator('input[value=quick]').check()
  await page.locator('#notes button').click()
  await queued()
  assert.deepEqual(JSON.parse(agent()).pairs[0].notes, [])
  await page.route('**/draft', route => route.fulfill({ status: 500 }))
  await page.locator('#choices span').last().click()
  await page.locator('#retry').waitFor()
  await page.unroute('**/draft')
  await page.locator('#retry').click()
  await queued()
  assert.equal(JSON.parse(agent()).pairs[0].vote, 'Neither')
  assert.deepEqual(errors, [])
  console.log('Passed: pins, votes, edits, acknowledgment, reload, formal isolation, deletion and retry')
} finally {
  server?.kill()
  await browser.close()
  rmSync(folder, { recursive: true, force: true })
}
