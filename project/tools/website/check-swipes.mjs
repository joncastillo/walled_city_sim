// Exercise the published welcome markup without posting data or playing the preview.
// Run after the website build with node project/tools/website/check-swipes.mjs [--webkit].
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'

const dist = fileURLToPath(new URL('../../.local/site-dist/', import.meta.url))
const wk = process.argv.includes('--webkit')
const browser = wk ? await webkit.launch() : await chromium.launch({ channel: 'chrome', args: ['--disable-gpu'] })
try {
  const page = await browser.newPage({
    isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce'
  })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== 'http://localhost' || route.request().method() !== 'GET') return route.abort()
    if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 401, json: {} })
    const path = join(dist, url.pathname)
    if (path.startsWith(dist) && existsSync(path)) return route.fulfill({ path })
    return route.abort()
  })
  await page.goto('http://localhost/progress/welcome.html')
  await page.waitForSelector('.home-frame[data-cards]')
  const current = () => page.locator('.city-page > section:visible').getAttribute('id')
  const drags = (target, dx, dy, count = 1) => page.locator(target).first().evaluate((node, [dx, dy, count]) => {
    function send(type, x, y) {
      const touch = { clientX: x, clientY: y }
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.assign(event, { touches: type === 'touchend' ? [] : Array(count).fill(touch), changedTouches: [touch] })
      return !node.dispatchEvent(event)
    }
    send('touchstart', 120, 330)
    const blocked = send('touchmove', 120 + dx, 330 + dy)
    send('touchend', 120 + dx, 330 + dy)
    return blocked
  }, [dx, dy, count])

  assert.equal(await current(), 'city')
  assert.equal(await page.locator('a:has-text("About the developer")').count(), 1)
  assert.equal(await page.locator('#credits a:has-text("About the developer")').count(), 1)
  assert.equal(await page.locator('.city-credits a').count(), 2)
  assert.equal(await drags('#city-title', 1, 140), true)
  assert.equal(await drags('.home-layout', 0, 100), true)
  assert.equal(await drags('.site-header', 0, 100), true)
  assert.equal(await current(), 'city')
  assert.equal(await drags('#city-title', 0, -110, 2), false)
  assert.equal(await drags('#city-title', 120, -35), false)
  assert.equal(await current(), 'city')
  assert.equal(await drags('#city-title', 1, -125), true)
  assert.equal(await current(), 'about')
  assert.equal(await drags('#about-title', 1, 123), true)
  assert.equal(await current(), 'city')
  await page.evaluate(() => { location.hash = 'built' })
  const slider = '.about-panel[data-topic=built] input[type=range]'
  await page.waitForSelector(slider)
  assert.equal(await drags(slider, 143, 5), false)
  assert.equal(await current(), 'about')

  await page.evaluate(() => { location.hash = 'memory' })
  await page.waitForSelector('#memory[open]')
  const field = '#memory [name=text]'
  await page.fill(field, 'A recollection with several lines.\n'.repeat(20))
  await page.locator(field).evaluate(node => { node.scrollTop = 0 })
  assert.equal(await drags(field, 0, -90), false)
  await page.locator(field).evaluate(node => { node.scrollTop = 32 })
  assert.equal(await drags(field, 0, 75), false)
  await page.locator(field).evaluate(node => { node.scrollTop = 0 })
  assert.equal(await drags(field, 1, 105), true)
  assert.equal(await page.locator('#memory[open]').count(), 1)
  assert.equal(await page.evaluate(() => window.scrollY), 0)
  assert.deepEqual(errors, [])
  console.log(wk ? 'WebKit' : 'Chrome', 'Welcome card swipes, outer drag, horizontal input, zoom and inner scrolling passed')
} finally {
  await browser.close()
}
