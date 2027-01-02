// Run after the site build. Exercise the cross-origin exchange without a GPU or a network.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'

const dist = fileURLToPath(new URL('../../.local/site-dist/', import.meta.url))
const site = 'https://kowloon.joncastillo.dev', film = 'https://kowloon-test.joncastillo.dev'
const wk = process.argv.includes('--webkit')
const browser = wk ? await webkit.launch() : await chromium.launch({ channel: 'chrome' })

async function visit(hash = '', low = false) {
  const page = await browser.newPage({
    hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference'
  })
  page.setDefaultTimeout(6000)
  await page.addInitScript(low => {
    if (top !== window) return
    localStorage.setItem('kowloon.quality', low ? 'low' : 'high')
    window.flashes = []
    function check() {
      const main = document.querySelector('body > main')
      if (main && getComputedStyle(main).visibility === 'visible' && Number(getComputedStyle(main).opacity) > .01) {
        window.flashes.push(performance.now())
      }
      requestAnimationFrame(check)
    }
    requestAnimationFrame(check)
  }, low)
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === film) return route.fulfill({ contentType: 'text/html', body: '<body>Film</body>' })
    if (url.origin !== site || route.request().method() !== 'GET') return route.abort()
    if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 401, json: {} })
    const file = join(dist, url.pathname === '/' ? 'progress/welcome.html' : url.pathname)
    return file.startsWith(dist) && existsSync(file) ? route.fulfill({ path: file }) : route.abort()
  })
  await page.goto(site + '/' + hash)
  await page.waitForSelector('#view-quality:not([hidden])', { state: 'attached' })
  const send = async signal => {
    const child = page.frames().find(frame => frame.url().startsWith(film))
    assert.ok(child, 'An intro frame was requested')
    await child.evaluate(({ signal, site }) => parent.postMessage(signal, site), { signal, site })
  }
  const visible = async () => page.waitForFunction(() => {
    const css = getComputedStyle(document.querySelector('main'))
    return css.visibility === 'visible' && css.opacity === '1'
  })
  return { page, send, visible }
}
try {
  const fast = await visit()
  assert.equal(await fast.page.locator('main').evaluate(main => getComputedStyle(main).transitionDuration), '0s')
  await fast.send('kowloon-intro')
  await fast.page.waitForSelector('.playing iframe.ready')
  await fast.page.waitForTimeout(600)
  assert.deepEqual(await fast.page.evaluate(() => window.flashes), [])
  await fast.page.close()
  const first = await visit()
  await first.page.waitForTimeout(700)
  assert.equal(await first.page.locator('.page-backdrops iframe').getAttribute('src'), film + '/?intro')
  await first.send('kowloon-intro')
  await first.page.waitForSelector('.playing iframe.ready')
  await first.page.waitForTimeout(650)
  assert.deepEqual(await first.page.evaluate(() => window.flashes), [])
  await first.send('kowloon-apartment')
  await first.visible()
  await first.page.click('#back-to-apartments')
  await first.page.waitForSelector('.playing iframe.ready')
  await first.page.close()
  for (const signal of ['kowloon-unavailable', 'kowloon-ready', 'kowloon-seen']) {
    const viewer = await visit()
    await viewer.send(signal)
    await viewer.visible()
    await viewer.page.close()
  }
  for (const low of [true, false]) {
    const viewer = await visit(low ? '' : '#city', low)
    await viewer.visible()
    if (low) assert.equal(await viewer.page.locator('.page-backdrops iframe').count(), 0)
    else assert.match(await viewer.page.locator('.page-backdrops iframe').getAttribute('src'), /apartment&behind/)
    await viewer.page.close()
  }
  console.log(wk ? 'WebKit' : 'Chrome', 'passed intro, apartment, back, still, seen, failure and deep link checks')
} finally {
  await browser.close()
}
