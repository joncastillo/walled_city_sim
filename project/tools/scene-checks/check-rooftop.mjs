// Check the New Map link against the packaged game and walk the Yi Hok ladder both ways.
import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { preview } from 'vite'

const project = fileURLToPath(new URL('../../', import.meta.url))
const args = process.argv.slice(2)
const live = args.includes('--live'), phone = !args.includes('--desktop')
const dirs = args.filter(arg => !arg.startsWith('--'))
if (dirs.length > (live ? 0 : 1) || args.some(a => a.startsWith('--') && !['--live', '--desktop'].includes(a))) {
  throw Error('Usage: node project/tools/scene-checks/check-rooftop.mjs [game-dist | --live] [--desktop]')
}
const dist = dirs.length ? resolve(dirs[0]) : resolve(project, 'dist')
if (!live) await access(resolve(dist, 'ready/phone.json'))
const label = (live ? 'live' : 'built') + (phone ? '-phone' : '-desktop')
const output = resolve(project, '.local/rooftop', label)
const viewport = phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const server = live ? null : await preview({
  configFile: false, build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error',
})
const base = live ? 'https://kowloon.joncastillo.dev' : server.resolvedUrls.local[0]
let browser, page

async function entrance(route, source, selector) {
  const body = live
    ? await (await page.request.get(new URL(route, base).href, { failOnStatusCode: true })).text()
    : await readFile(resolve(project, 'progress', source), 'utf8')
  const link = await page.evaluate(([html, selector]) =>
    new DOMParser().parseFromString(html, 'text/html').querySelector(selector)?.getAttribute('href'), [body, selector])
  assert(link, 'Missing rooftop link on ' + route)
  return new URL(link, base)
}

async function checkPosition(position, action) {
  const button = page.locator('#roof-cross').filter({ hasText: action })
  await button.waitFor({ state: 'visible', timeout: 120000 })
  const box = await button.boundingBox(), size = page.viewportSize()
  assert(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= size.width + 1 &&
    box.y + box.height <= size.height + 1, 'Roof control outside the viewport at ' + position)
  await page.screenshot({ path: resolve(output, position + '.jpg'), quality: 90 })
  console.log(label, position, size.width + 'x' + size.height, action)
  return button
}

try {
  const path = process.env.CHROMIUM_PATH
  browser = await chromium.launch(path ? { executablePath: path } : { channel: 'chrome' })
  page = await browser.newPage({ viewport, isMobile: phone, hasTouch: phone })
  page.setDefaultTimeout(90000)
  const url = await entrance('/', 'welcome.html', '.city-entry[href*="city=experimental"]')
  const note = await entrance('/development_log', 'index.html', 'article a[href*="yiHokRoof"]')
  assert.equal(url.href, note.href, 'The welcome page and Developer Notes point to different starts')
  assert.equal(url.origin, new URL(base).origin)
  assert.equal(url.pathname, '/play')
  for (const [key, value] of Object.entries({ guest: '1', city: 'experimental', area: 'lane', start: 'yiHokRoof' })) {
    assert.equal(url.searchParams.get(key), value, key)
  }
  const errors = [], pieces = new Set()
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => {
    const name = new URL(r.url()).pathname
    if (!name.startsWith('/ready/')) return
    if (!r.ok()) errors.push(name + ' ' + r.status())
    else pieces.add(name)
  })
  const began = Date.now()
  await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  const setup = page.locator('#graphics-setup')
  await setup.locator('[name=engine]').selectOption('webgl')
  await setup.locator('[name=textures]').selectOption('low')
  await Promise.all([
    page.waitForEvent('domcontentloaded'),
    setup.locator('button[type=submit]').click(),
  ])
  const started = new URL(page.url())
  assert.equal(started.searchParams.get('start'), 'yiHokRoof', 'Graphics setup lost the rooftop start')
  await page.locator('#startup').waitFor({ state: 'hidden', timeout: 600000 })
  assert.equal(await page.locator('#roof-cross').count(), 1, 'Loaded game has no roof control')
  const down = await checkPosition('start', 'Climb down')
  console.log('Start took', Math.round((Date.now() - began) / 1000), 'seconds')
  assert(pieces.has('/ready/phone.json') && [...pieces].some(p => p.endsWith('.bin')), 'Phone pack was unused')
  if (phone) await down.tap()
  else await page.keyboard.press('Space')
  const up = await checkPosition('landing', 'Climb up')
  if (phone) {
    await page.setViewportSize({ width: viewport.height, height: viewport.width })
    await up.tap()
  } else await page.keyboard.press('Space')
  await checkPosition('return', 'Climb down')
  assert.deepEqual(errors, [])
  console.log(pieces.size, 'pack files loaded. Captures in', output)
} catch (error) {
  await page?.screenshot({ path: resolve(output, 'failed.jpg'), timeout: 10000 }).catch(() => {})
  throw error
} finally {
  await browser?.close()
  await server?.close()
}
