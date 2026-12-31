// Run from the repository root: node project/tools/city/check-guide.mjs [picture folder]
// Tries the real guide panel, its keys and its settings on a computer and on phones, with no 3D street.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { build } from 'esbuild'

const pictures = process.argv[2]
const page = readFileSync('project/index.html', 'utf8')
const main = page.slice(page.indexOf('<main hidden>'), page.indexOf('</main>') + 7).replace('<main hidden>', '<main>')
const code = `
import './project/apps/style.css'
import './project/apps/surroundings.css'
import * as T from 'three'
import { cityGuide } from './project/apps/city-guide'
import { objectMetadata } from './project/apps/object-metadata'
import { walkingMap } from './project/apps/walking-map'
import { walkingView } from './project/apps/perspective'
import { controls } from './apps/controls'
walkingView()
const canvas = document.querySelector('canvas'), scene = new T.Scene(), camera = new T.PerspectiveCamera(68, innerWidth / innerHeight, .1, 70)
const lamp = new T.Mesh(new T.BoxGeometry()); lamp.name = 'test-lamp'; lamp.position.z = -3; scene.add(lamp)
scene.updateMatrixWorld(true)
const input = controls(canvas), map = walkingMap()
const guide = cityGuide(scene, camera, input.view, map.show)
window.reports = []
const inspect = objectMetadata(canvas, camera, scene, ray => ray.intersectObject(lamp)[0], () => undefined, (...all) => reports.push(all), guide, () => {})
Object.assign(window, { guide, scene, camera, input, inspect })
`
const built = await build({ stdin: { contents: code, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'browser', format: 'iife',
  write: false, outdir: 'unused', define: { 'import.meta.env': 'viteEnv', 'import.meta.glob': 'viteGlob' }, loader: { '.svg': 'dataurl', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl' } })
const text = end => built.outputFiles.find(file => file.path.endsWith(end)).text
const html = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + text('.css') +
  ' body{background:#4c5243}</style><canvas></canvas>' + main + '<script>const viteEnv={},viteGlob=()=>({});' + text('.js').replaceAll('</script', '<\\/script') + '</script>'
const answers = {
  '/progress/news.json': { notes: [{ title: 'Current priority', text: 'We are fixing lighting.' }] },
  '/api/contribute/working': { agents: 1, reports: [{ source: 'A helper', doing: 'Painting a sign', done: false }] },
  '/api/contribute/object/test-lamp': { title: 'Street lamp', description: 'It lights the lane.', narrations: [], triggered: [], contributors: [] },
}
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu'] })

async function check([width, height, phone]) {
  const tab = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone, reducedMotion: 'reduce' })
  tab.setDefaultTimeout(5000)
  const errors = []
  tab.on('pageerror', error => errors.push(error.message))
  await tab.route('**/*', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: html })
    return answers[path] ? route.fulfill({ json: answers[path] }) : route.abort()
  })
  await tab.goto('http://localhost/')
  await tab.waitForFunction(() => window.guide)
  const panel = tab.locator('#guide-panel'), heading = tab.locator('#guide-heading'), at = () => tab.evaluate(() => guide.page)
  const value = name => tab.locator('[data-value=' + name + ']').textContent()
  const press = name => tab.locator('[data-do=' + name + ']').click()
  const shot = async name => { if (pictures) await tab.screenshot({ path: pictures + '/' + width + 'x' + height + '-' + name + '.png' }) }
  // Every visible button must lie on the screen, and no panel may be wider than it.
  const fits = async name => assert.deepEqual(await tab.evaluate(() => {
    const frame = document.querySelector('#guide-panel').getBoundingClientRect()
    const out = [...document.querySelectorAll('#city-guide nav button, #guide-panel > button, .guide-foot:not([hidden]) > *')]
      .filter(e => e.offsetParent).filter(e => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight })
    return [frame.left >= 0 && frame.right <= innerWidth + .5, out.map(e => e.textContent.trim())]
  }), [true, []], width + 'x' + height + ' ' + name)

  assert.ok(await panel.isHidden())
  await shot('closed')
  await tab.keyboard.press('f')
  assert.equal(await at(), 'inspect')
  await heading.filter({ hasText: 'Street lamp' }).waitFor()
  assert.equal(await tab.locator('[data-object-id]').textContent(), 'Object ID: test-lamp')
  assert.match(await tab.locator('[data-object-body]').textContent(), /2.5 m from the camera.*It lights the lane/)
  assert.ok(await tab.evaluate(() => !document.querySelector('#guide-marker').hidden))
  await fits('inspect'); await shot('inspect')
  await tab.keyboard.press('f')
  assert.equal(await at(), undefined)
  await tab.keyboard.press('n')
  await tab.locator('[data-news] h3').waitFor(); await tab.locator('[data-work] h3').waitFor()
  await fits('news'); await shot('news')
  // Mei's words use Escape too. It must still leave the panel.
  await tab.evaluate(() => document.body.addEventListener('keydown', event => event.preventDefault(), { once: true }))
  await tab.keyboard.press('Escape')
  assert.ok(await panel.isHidden())
  for (const key of ['Escape', 'Tab']) {
    await tab.keyboard.press(key)
    assert.equal(await at(), 'settings')
    if (key === 'Escape') await tab.keyboard.press('Escape')
  }
  await fits('settings'); await shot('settings')
  assert.equal(await value('time'), 'Night'); await press('time'); assert.equal(await value('time'), 'Day')
  await press('rain'); assert.equal(await value('rain'), 'Rain   90%')
  await press('brighter'); assert.equal(await tab.evaluate(() => scene.userData.exposureStops), .5)
  await press('wide'); assert.equal(await tab.evaluate(() => camera.fov), 73)
  await press('fast'); assert.equal(await tab.evaluate(() => input.view.sensitivity), 1.25)
  await press('view'); assert.equal(await value('view'), 'First person')
  await press('reset')
  assert.deepEqual(await tab.evaluate(() => [camera.fov, input.view.sensitivity, scene.userData.exposureStops]), [68, 1, 0])
  await tab.locator('[data-return]').click()
  assert.equal(await at(), undefined)
  await tab.keyboard.press('m')
  await tab.locator('#street-plan').waitFor()
  await tab.keyboard.press('f')
  assert.equal(await at(), undefined, 'F must do nothing under the map')
  await tab.keyboard.press('Escape')
  await tab.locator('#street-plan').waitFor({ state: 'hidden' })
  if (!phone) { await tab.locator('#map-toggle').click(); await tab.locator('#street-plan').waitFor() }
  assert.deepEqual(errors, [])
  await tab.close()
  return width + 'x' + height + ' ok'
}
try {
  const sizes = [[1280, 720, false], [1920, 1080, false], [390, 844, true], [844, 390, true], [320, 568, true]]
  console.log((await Promise.all(sizes.map(check))).join('\n'))
} finally { await browser.close() }
