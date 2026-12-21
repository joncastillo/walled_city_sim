// node tools-project/blender/wah-sing/capture.mjs <outdir> [quality] [shots] [extra query]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const [dir, q = 'high', only, extra = ''] = process.argv.slice(2)
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
// Cameras are in the store room's own frame (front at z = 0, +z into the shop), so the shop can move.
const shots = { road: [0, 1.55, -4.2, 0, 1.35, 1.4], door: [0, 1.55, -.5, .05, 1.25, 3.4], inside: [0, 1.55, .5, -.1, 1.2, 3.4], angle: [.8, 1.55, -.3, -1, 1.2, 2.9] }
const place = async page => page.evaluate(() => {
  const { scene, T } = window.__kw, rooms = []
  scene.traverse(o => { if (o.userData.rooms) rooms.push(...o.userData.rooms) })
  for (const room of rooms) {
    let hit = false
    room.traverse(o => { if (o.isMesh && /tex_sign_store/.test(o.material.name)) hit = true })
    if (!hit) continue
    room.updateMatrixWorld(true)
    return { m: room.matrixWorld.elements }
  }
  return null
})
// First load finds the store.
const finder = await browser.newPage()
await finder.goto('http://127.0.0.1:5181/?preview=block&view=road&debug=1&textures=' + q)
await finder.waitForFunction(() => window.__kw, null, { timeout: 180000 })
let room = null
for (let i = 0; i < 120 && !room; i++) { await finder.waitForTimeout(1000); room = await place(finder) }
if (!room) throw new Error('store room not found')
await finder.close()
const world = (x, y, z) => { const m = room.m; return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]].map(v => +v.toFixed(2)) }
console.log('store at', world(0, 0, 0))
for (const [name, c] of Object.entries(shots)) {
  const cam = [...world(c[0], c[1], c[2]), ...world(c[3], c[4], c[5])].join()
  if (only && only !== 'all' && !only.split(',').includes(name)) continue
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const page = await context.newPage(), errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.addInitScript(() => {
    window.requestAnimationFrame = cb => { window.frame = cb; return 1 }
    let t = 0; window.draws = 0
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
      const f = WebGL2RenderingContext.prototype[k]
      WebGL2RenderingContext.prototype[k] = function (...a) { window.draws++; return f.apply(this, a) }
    }
    window.move = n => { for (let i = 0; i < n; i++) window.frame((t += 50)) }
  })
  await page.goto('http://127.0.0.1:5181/?preview=block&view=road&debug=1&textures=' + q + extra + '&cam=' + cam)
  await page.waitForFunction(() => window.frame !== undefined, null, { polling: 50, timeout: 180000 })
  await page.evaluate(() => window.move(20)); await page.waitForTimeout(4000); await page.evaluate(() => window.move(6))
  const draws = await page.evaluate(() => { window.draws = 0; window.move(1); return window.draws })
  await page.screenshot({ path: dir + '/' + name + '.png' })
  console.log(name, 'draws', draws, errors.length ? 'ERRORS ' + errors.slice(0, 3).join(' | ') : 'ok')
  await context.close()
}
await browser.close()
