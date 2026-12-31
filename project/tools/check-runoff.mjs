// Run from project/. Prebuilt streets must have water before procedural wiring has ever run.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({
  configFile: false, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: ['three'] },
  plugins: [{
    name: 'runoff-test',
    resolveId(id) { if (id === '/test-scene.js') return '\0test-scene' },
    load(id) { if (id === '\0test-scene') return "export { Scene } from 'three'" },
  }],
})
let browser
try {
  await server.listen()
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'package.json')
  const result = await page.evaluate(async () => {
    window.__TEXTURE_TIERS__ = {}
    window.__SURFACE_HASHES__ = {}
    const { Scene } = await import('/test-scene.js')
    const { leaks } = await import('/world/kowloon/ground/kwong-ming/leaks.ts')
    const { runoffEdge } = await import('/world/kowloon/ground/kwong-ming/wiring.ts')
    const scene = new Scene()
    scene.userData.readyMade = true
    const tick = leaks(scene)
    const edge = runoffEdge()
    const outlets = scene.children.map(o => o.userData.chunkRain).filter(Boolean)
    const streams = outlets.filter(o => o.count > 1 && edge.some(([x,y,z]) =>
      o.west === x && o.north === z && Math.abs(o.height - y) < .02))
    tick(.01, 1)
    const moving = scene.children.filter(o => o.visible && o.position.y > 1 && o.userData.movedInDraw)
    const heights = moving.map(o => o.position.y)
    tick(.04, 1)
    const falling = moving.filter((o,i) => o.position.y < heights[i] - .001).length
    const pours = scene.children.filter(o => o.userData.doc === 'lane-waterfall')
    const shownAt = rain => { tick(.01, rain); return pours.filter(o => o.visible).length }
    const poured = [0, .29, .45, 1].map(shownAt), edges = scene.children.filter(o => o.userData.chunkRain?.curtain).length
    scene.userData.dry = true
    tick(.01, 0)
    return { poured, edges, streams: streams.length, falling, remaining: moving.filter(o => o.visible).length }
  })
  assert.equal(result.streams, 3)
  // Dry and light rain have no waterfall. Rain brings the threads, and a storm the whole sheet.
  assert.equal(result.poured[0] + result.poured[1], 0)
  assert.ok(result.poured[2] >= 2)
  assert.equal(result.poured[3], 3)
  assert.equal(result.edges, 1)
  assert.ok(result.falling > 10)
  assert.equal(result.remaining, 0)
  console.log('Prebuilt runoff passed', result)
} finally {
  await browser?.close()
  await server.close()
}
