// Run after the site build. Exercise the exchange with the film without a GPU or a network.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, webkit } from 'playwright'

const dist = fileURLToPath(new URL('../../.local/site-dist/', import.meta.url))
const site = 'https://kowloon.joncastillo.dev', film = site + '/film/'
const wk = process.argv.includes('--webkit')
const browser = wk ? await webkit.launch() : await chromium.launch({ channel: 'chrome' })
// 'gpu' says whether the browser offers WebGPU, and 'card' whether a graphics card answers.
const liveDevice = { gpu: {}, card: true, hardwareConcurrency: 8, deviceMemory: 8 }

async function visit(hash = '', low = false, device, { chosen = true, crashed = false } = {}) {
  const page = await browser.newPage({
    hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, reducedMotion: 'no-preference'
  })
  page.setDefaultTimeout(6000)
  await page.addInitScript(({ low, device, chosen, crashed }) => {
    if (top !== window) return
    for (const [name, value] of Object.entries(device ?? {})) {
      if (name === 'card') continue
      Object.defineProperty(navigator, name, { value, configurable: true })
    }
    if (device?.gpu) navigator.gpu.requestAdapter = async () => device.card ? {} : null
    if (chosen) localStorage.setItem('kowloon.quality', low ? 'low' : 'high')
    if (crashed) sessionStorage.setItem('kowloon.film-open', '1')
    window.flashes = []
    function check() {
      const main = document.querySelector('body > main')
      if (main && getComputedStyle(main).visibility === 'visible' && Number(getComputedStyle(main).opacity) > .01) {
        window.flashes.push(performance.now())
      }
      requestAnimationFrame(check)
    }
    requestAnimationFrame(check)
  }, { low, device, chosen, crashed })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.href.startsWith(film)) return route.fulfill({ contentType: 'text/html', body: '<body>Film</body>' })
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
  const first = await visit('', false, liveDevice)
  await first.page.waitForTimeout(700)
  assert.equal(await first.page.locator('.page-backdrops iframe').getAttribute('src'), film + '?intro')
  await first.send('kowloon-intro')
  await first.page.waitForSelector('.playing iframe.ready')
  await first.page.waitForTimeout(650)
  assert.deepEqual(await first.page.evaluate(() => window.flashes), [])
  await first.send('kowloon-apartment')
  await first.visible()
  await first.page.click('#back-to-apartments')
  await first.page.waitForSelector('.playing iframe.ready')
  await first.page.close()
  for (const [signal, limit] of [
    ['kowloon-unavailable', { gpu: null }],
    ['kowloon-unavailable', { card: false }],
    ['kowloon-ready', { hardwareConcurrency: 2 }],
    ['kowloon-seen', { deviceMemory: 2 }],
  ]) {
    const viewer = await visit('', false, { ...liveDevice, ...limit })
    assert.equal(await viewer.page.locator('.page-backdrops iframe').getAttribute('src'), film + '?intro&mobile')
    await viewer.send(signal)
    await viewer.visible()
    await viewer.page.close()
  }
  // Without WebGPU, and after a crash, the page starts on Low at once. High still opens the film.
  for (const [limit, crashed, live] of [
    [{ gpu: null }, false, false], [{ card: false }, false, false], [{}, true, false], [{}, false, true],
  ]) {
    const viewer = await visit('', false, { ...liveDevice, ...limit }, { chosen: crashed, crashed })
    const frame = viewer.page.locator('.page-backdrops iframe'), [low, high] = await viewer.page.$$('#view-quality button')
    assert.equal(await frame.count(), live ? 1 : 0)
    assert.equal(await low.getAttribute('aria-pressed'), String(!live))
    if (!live) {
      await viewer.visible()
      await high.click()
      assert.equal((await frame.getAttribute('src')).endsWith('&mobile'), !crashed)
    } else {
      // An ordinary reload is no crash.
      await viewer.page.reload()
      await frame.waitFor({ state: 'attached' })
      await viewer.send('kowloon-unavailable')
      await viewer.visible()
      assert.equal(await viewer.page.evaluate(() => sessionStorage.getItem('kowloon.film-open')), null)
    }
    await viewer.page.close()
  }
  for (const low of [true, false]) {
    const viewer = await visit(low ? '' : '#city', low)
    await viewer.visible()
    if (low) assert.equal(await viewer.page.locator('.page-backdrops iframe').count(), 0)
    else assert.match(await viewer.page.locator('.page-backdrops iframe').getAttribute('src'), /apartment&behind/)
    await viewer.page.close()
  }
  console.log(wk ? 'WebKit' : 'Chrome', 'passed live and recorded intro, apartment, back, still, no WebGPU, crash, seen, failure and deep link checks')
} finally {
  await browser.close()
}
