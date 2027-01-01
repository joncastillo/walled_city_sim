// Exercise the actual launch form without starting the game or fetching scenery.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright'

test('desktop launch streams by default, preserves explicit choices and falls back when a pack is missing', async t => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const start = html.indexOf('<section id="graphics-setup"')
  const section = html.slice(start, html.indexOf('</section>', start))
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL('../apps/graphics-setup.ts', import.meta.url))],
    bundle: true, write: false, format: 'iife', globalName: 'launcher', external: ['three', 'three/*'],
  })
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  let pack = true
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/play') return route.fulfill({ contentType: 'text/html', body: section + '</section>' })
    if (path === '/ready/high.json' || path === '/ready/mid.json') {
      return route.fulfill({ status: pack ? 200 : 404, contentType: 'application/json', body: '' })
    }
    return route.abort()
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: async () => ({}) } })
    HTMLCanvasElement.prototype.getContext = () => ({
      MAX_TEXTURE_SIZE: 1, getParameter: key => key === 1 ? 16384 : 'GeForce RTX 4090',
      getExtension: key => key === 'WEBGL_lose_context' ? { loseContext() {} } : { UNMASKED_RENDERER_WEBGL: 2 },
    })
    Object.defineProperty(navigator, 'hardwareConcurrency', { value: 16 })
    Object.defineProperty(navigator, 'deviceMemory', { value: 8 })
  })
  async function open(query) {
    await page.goto('https://launcher.test/play?' + query)
    await page.addScriptTag({ content: outputFiles[0].text })
    await page.evaluate(() => launcher.showGraphicsSetup(document.createElement('div')))
    await page.waitForFunction(() => !document.querySelector('button[type=submit]').disabled)
    return page.locator('[name=ready]').inputValue()
  }
  async function enter() {
    await Promise.all([page.waitForURL(/graphics=play/), page.locator('button[type=submit]').click()])
    return new URL(page.url()).searchParams
  }
  assert.equal(await open('engine=webgpu&textures=high&distance=70&radius=15'), 'on')
  const ultra = await enter()
  for (const [key, value] of Object.entries({ engine: 'webgpu', textures: 'high', ready: 'on', distance: '70', radius: '15' })) {
    assert.equal(ultra.get(key), value)
  }
  assert.equal(ultra.has('arrival'), false)
  assert.equal(await open('textures=auto'), 'on')
  assert.equal(await open('textures=mid'), 'on')
  assert.equal(await open('textures=high&ready=off'), 'off')
  assert.equal((await enter()).has('ready'), false)
  assert.equal(await open('textures=high'), 'off')
  assert.equal(await open('textures=high&ready=on&arrival=preload'), 'on')
  assert.equal((await enter()).get('arrival'), 'preload')
  pack = false
  assert.equal(await open('textures=high&ready=on'), 'off')
  assert.equal((await enter()).get('textures'), 'high')
  pack = true
  assert.equal(await open('textures=high'), 'on')
  assert.equal(await open('textures=low'), 'off')
  assert.equal(await page.locator('[name=ready]').isDisabled(), true)
})
