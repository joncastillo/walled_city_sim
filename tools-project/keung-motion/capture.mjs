// Capture Uncle Keung's evening from a fixed camera at 30 fps and join it into a clip. --piece sets the seconds per browser.
// node tools-project/keung-motion/capture.mjs OUT --from 0 --to 20 [--view name] [--mei x,z] [--every 1] [--width 960]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import os from 'node:os'
import path from 'node:path'

const args = process.argv.slice(2)
const out = path.resolve(args[0])
const get = (name, fallback) => { const i = args.indexOf('--' + name); return i < 0 ? fallback : args[i + 1] }
const views = {
  counter: [[1.6, 1.62, .5], [3.15, 1.02, 1.62], 52],
  candle: [[2.45, 1.68, .55], [3.14, 1.08, 1.62], 44],
  aisle: [[1.45, 1.55, .72], [3.6, 1.05, .6], 56],
  shelf: [[1.95, 1.6, 1.15], [3.25, 1.18, .5], 48],
  shelfB: [[2.85, 1.55, 1.1], [4.05, 1.05, .45], 48],
  face: [[3.0, 1.45, .7], [2.97, 1.36, 1.77], 34],
  matches: [[2.45, 1.55, 1.05], [2.95, 1.13, 1.55], 30],
}
// --view name, or "cuts": the camera that suits what he is doing.
const chosen = get('view', 'cuts')
const cuts = { toCandle: 'counter', light: 'candle', talk: 'candle', toShelfA: 'aisle', tin: 'shelf', toShelfB: 'aisle', sauce: 'shelfB', toBack: 'aisle', rest: 'candle' }
const from = +get('from', 0), to = +get('to', 12), every = +get('every', 1)
const mei = get('mei', '.3,.63').split(',').map(Number)
const frames = path.join(out, 'frames')
rmSync(frames, { recursive: true, force: true })
mkdirSync(frames, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
// A long take in one browser grows to many gigabytes, so it runs in pieces with a fresh browser each time.
const piece = +get('piece', 20), log = [], errors = []
let browser, n = 0
// This PC runs out of memory: a game browser needs one of two slots that all agents share.
let slot
function free() {
  if (slot) rmSync(slot, { recursive: true, force: true })
  slot = undefined
}
process.on('exit', free)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(1))
async function take() {
  const tmp = process.platform === 'win32' ? 'D:/dev/tmp' : os.tmpdir()
  mkdirSync(tmp, { recursive: true })
  for (;; await new Promise(done => setTimeout(done, 5000))) {
    for (const name of [tmp + '/capture-slot-1', tmp + '/capture-slot-2']) {
      try {
        if (Date.now() - statSync(name).mtimeMs > 600000) rmSync(name, { recursive: true, force: true })
      } catch {}
      try { mkdirSync(name); slot = name; return } catch {}
    }
  }
}
async function shoot(first, last) {
  await take()
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=' + (process.platform === 'win32' ? 'd3d11' : 'vulkan')]
    .concat(process.platform === 'win32' ? [] : ['--enable-features=Vulkan']) })
  const page = await browser.newPage({ viewport: { width: +get('width', 960), height: Math.round(+get('width', 960) * .625) } })
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && !/404|decode/i.test(m.text())) errors.push(m.text()) })
  await page.addInitScript(() => {
    // The same chance every time, so the pieces of a take join up.
    let seed = 7
    Math.random = () => (seed = seed * 48271 % 2147483647) / 2147483647
    // The loader waits on frames, so they run as usual until the scene stands; then each step is driven from here.
    const real = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = callback => window.hold ? (window.frame = callback, 1) : real(callback)
  })
  if (args.includes('--captions')) await page.addInitScript(() => localStorage.setItem('subtitles', 'on'))
  await page.goto(server.resolvedUrls.local[0] + '?start=provisions')
  await page.waitForFunction(() => window.__scene && document.querySelector('#startup').hidden, null, { polling: 100, timeout: 900000 })
  await page.evaluate(() => { window.hold = true })
  await page.waitForFunction(() => window.frame !== undefined, null, { polling: 100, timeout: 60000 })
  await page.evaluate(async () => (await import('/materials/scans.ts')).scansReady())
  await page.addStyleTag({ content: '#panel, #panel-toggle, button, #inspect, #directions, #thought, h1, footer, #pad, header { display: none !important }' })
  await page.evaluate(({ views, chosen, cuts, mei }) => {
    let view = views[chosen] ?? views.counter
    window.doing = () => window.__scene.userData.keung()
    window.clock = performance.now()
    window.step = (n, at) => {
      for (let i = 0; i < n; i++) {
        const walker = window.__scene.userData.walker
        walker.position.x = at[0]; walker.position.z = at[1]
        if (chosen === 'cuts') view = views[cuts[window.doing()]] ?? view
        window.frame(window.clock += 1000 / 30)
      }
      return window.doing()
    }
    window.__shot = camera => {
      const [eye, aim, fov] = view
      camera.position.set(...eye); camera.lookAt(...aim)
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
    }
    window.step(3, mei)
  }, { views, chosen, cuts, mei })
  // Run up to the start of the take without saving pictures.
  for (let t = 0; t < first; t += 30) await page.evaluate(([n, mei]) => window.step(n, mei), [Math.min(30, first - t), mei])
  for (let f = first; f < last; f += every) {
    const doing = await page.evaluate(([n, mei]) => window.step(n, mei), [every, mei])
    if (log.at(-1)?.[1] !== doing) log.push([n, doing])
    await page.screenshot({ path: path.join(frames, String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 88 })
  }
  await browser.close()
  free()
}
try {
  await server.listen()
  for (let first = Math.round(from * 30); first < to * 30; first += piece * 30) await shoot(first, Math.min(to * 30, first + piece * 30))
  writeFileSync(path.join(out, 'log.json'), JSON.stringify({ from, every, log }))
  if (errors.length) console.log('ERRORS', errors.slice(0, 5).join(' | ').slice(0, 1500))
} finally {
  await browser?.close()
  free()
  await server.close()
}
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(30 / every), '-i', path.join(frames, '%05d.jpg'),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', path.join(out, 'clip.mp4')])
// A strip of 24 frames across the take, in reading order.
const count = Math.ceil((to * 30 - Math.round(from * 30)) / every)
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(out, 'clip.mp4'), '-vf',
  `select='not(mod(n,${Math.max(1, Math.floor(count / 24))}))',scale=480:-1,tile=4x6`, '-frames:v', '1', '-q:v', '3', path.join(out, 'strip.jpg')])
console.log(out)
