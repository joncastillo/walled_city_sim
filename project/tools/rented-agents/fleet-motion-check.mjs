// From project/ run node tools/rented-agents/fleet-motion-check.mjs
// Static page with local fixtures. No controller, rental or contributor calls.
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  const root = 'http://fleet.test'
  const files = {
    '/fleet': ['fleet_page.html', 'text/html'],
    '/fleet.js': ['fleet.js', 'text/javascript'],
    '/fleet.css': ['fleet.css', 'text/css'],
    '/fleet-robot.js': ['../../apps/robot.ts', 'text/javascript']
  }
  const now = Date.now() / 1000
  const cpus = [
    { state: 'running', recipe: 'soma-walk', name: 'mei-leave-counter', attempt: 2, tries: 3, misses: 1 },
    { state: 'running', recipe: 'bake-walk', name: 'operating-patient-rest-hands' },
    { state: 'release', recipe: 'soma-walk', name: 'street-front-a4-continue' },
    { state: 'empty' }
  ]
  const machines = cpus.map((cpu, i) => ({
    id: String(8000 + i), nick: '(vast-astra) ' + ['Wren', 'Finch', 'Swift', 'Robin'][i], card: 'Example',
    place: 'Example', price: 0, model: 'astra', state: 'running', ready: true, reached: true,
    checked: i === 3 ? now - 3600 : now, helper: true, submitted: 2, activity: i === 0 ? 'working' : 'waiting', cpu
  }))
  const report = { machines, settings: { model: 'astra', held: [] }, actions: [], hourly: 0, inventory_at: now }
  await page.route('**/*', route => {
    const { origin, pathname } = new URL(route.request().url())
    if (origin !== root || route.request().method() !== 'GET') return route.abort()
    if (pathname === '/api/fleet/status') return route.fulfill({ json: report })
    if (!Object.hasOwn(files, pathname)) return route.abort()
    const [name, contentType] = files[pathname]
    return route.fulfill({ body: readFileSync(new URL(name, import.meta.url)), contentType })
  })
  await page.goto(root + '/fleet')
  const rows = page.locator('.machine')
  await rows.first().waitFor({ timeout: 8000 })
  assert.equal(await rows.count(), 4)
  assert.equal(await page.locator('#working-count').textContent(), '1')
  assert.match(await page.locator('#cpu-summary').innerText(), /1 generating . 1 checking . 1 refreshing/)
  assert.match(await rows.first().innerText(), /CPU motion . mei leave counter . take 2/i)
  assert.match(await rows.nth(2).innerText(), /Returned CPU motion/)
  assert.match(await rows.last().innerText(), /Refreshing CPU status/)
  for (const width of [1360, 390]) {
    await page.setViewportSize({ width, height: 874 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    if (process.argv[2]) await page.screenshot({ path: process.argv[2] + '-' + width + '.jpg', fullPage: true })
    await page.fill('#search', 'rest-hands')
    assert.equal(await page.locator('.machine:visible').count(), 1)
    await page.fill('#search', '')
  }
  await rows.last().locator('button').last().click()
  assert.match(await page.locator('#detail-note').innerText(), /Refreshing CPU status/)
  assert.doesNotMatch(await page.locator('#detail-note').innerText(), /No CPU/)
  await page.keyboard.press('Escape')
  Object.assign(cpus[0], { name: 'mei-shops', attempt: 3 })
  Object.assign(cpus[1], { state: 'finished' })
  machines[3].checked = Date.now() / 1000
  await page.click('#refresh')
  await page.getByText(/mei shops . take 3/i).waitFor({ timeout: 8000 })
  assert.match(await rows.nth(1).innerText(), /Finished CPU check/)
  assert.match(await page.locator('#cpu-summary').innerText(), /1 generating . 0 checking$/)
  assert.deepEqual(errors, [])
  console.log('Checked Fleet alongside AI work, stale status, release, finish, search and live updates at both widths')
} finally {
  await browser.close()
}
