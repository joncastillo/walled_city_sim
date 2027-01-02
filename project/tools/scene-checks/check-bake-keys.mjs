// Fails when a floor of Mei's building no longer matches its baked light. The game silently drops the whole floor's
// bake when the boxes it was made from change, so a part that replaces a baked box must hide it, not skip it.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const dir = 'world/kowloon/buildings/mei-building/lighting/'
const floors = readdirSync(dir).filter(n => existsSync(dir + n + '/surface-light.json') && existsSync(dir + n + '/bake-scene.ts'))
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null }, logLevel: 'error' })
let browser
const stale = []
try {
  await server.listen()
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
  for (const floor of floors) {
    const page = await browser.newPage()
    await page.goto(server.resolvedUrls.local[0] + 'package.json')
    const key = await page.evaluate(async floor => {
      window.__TEXTURE_TIERS__ = {}
      await (await import('/components/architecture/b1-parts/index.ts')).loadB1Parts()
      const { bakeScene } = await import('/world/kowloon/buildings/mei-building/lighting/' + floor + '/bake-scene.ts')
      const { unwrapBoxes } = await import('/engine/lighting/surface-bake.ts')
      const { room, size } = await bakeScene()
      const moving = []
      room.traverse(o => { if (o.userData.excludeFromBake) moving.push(o) })
      moving.forEach(o => o.removeFromParent())
      return unwrapBoxes(room, size).key
    }, floor)
    const baked = JSON.parse(readFileSync(dir + floor + '/surface-light.json')).key
    if (key !== baked) stale.push('floor ' + floor + ': ' + key + ', baked ' + baked)
    await page.close()
  }
} finally { await browser?.close(); await server.close() }
if (stale.length) {
  console.error('Lightmap bake is out of date with the b1 parts loaded:\n' + stale.join('\n'))
  process.exit(1)
}
console.log('Bake keys match on ' + floors.length + ' floors.')
