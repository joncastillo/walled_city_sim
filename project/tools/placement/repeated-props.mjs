// Compare assembled furnishings before the game batches them for rendering.
// Ignore placement and orientation. Keep relative transforms and surface colours.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { sharedSource } from '../shared-source.mjs'

const server = await createServer({
  configFile: false, logLevel: 'error',
  plugins: [sharedSource()],
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: ['three', 'three/addons/loaders/GLTFLoader.js'] },
})
let browser
try {
  await server.listen()
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: 'chrome' })
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'package.json')
  const rows = await page.evaluate(async () => {
    window.__TEXTURE_TIERS__ = {}
    window.__SURFACE_HASHES__ = {}
    const base = '/world/kowloon/buildings/kwong-wing/'
    const { loadPeople, loadCrowd } = await import('/components/characters/people/index.ts')
    await loadPeople()
    await loadCrowd()
    await (await import('/components/household/water-can/index.ts')).loadWaterCan()
    for (const kind of ['Room', 'Home', 'Trade', 'Wing']) {
      const library = await import('/components/household/' + kind.toLowerCase() + '-props/index.ts')
      await library['load' + kind + 'Props']()
    }
    const { wingOn } = await import(base + 'build.ts')
    const { bays, floorY, top } = await import(base + 'plan.ts')
    const building = wingOn({ add() {} })
    building.updateMatrixWorld(true)
    const output = []
    // Distinguish printed variations even when two meshes use the same base tint.
    const prints = new WeakMap()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 16
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    function print(map) {
      if (!map?.image?.width) return map?.name
      if (!prints.has(map)) {
        ctx.clearRect(0, 0, 16, 16)
        ctx.drawImage(map.image, 0, 0, 16, 16)
        const pixels = ctx.getImageData(0, 0, 16, 16).data
        prints.set(map, pixels.reduce((h, v) => Math.imul(h ^ v, 16777619), 2166136261))
      }
      return prints.get(map)
    }
    for (const [id, root] of building.children.entries()) {
      if (!root.userData.furnishing) continue
      const parts = []
      const inverse = root.matrixWorld.clone().invert()
      root.traverse(mesh => {
        if (!mesh.isMesh) return
        const geo = mesh.geometry
        let shape = 2166136261
        for (const values of [geo.attributes.position.array, geo.attributes.uv?.array ?? [], geo.index?.array ?? []]) {
          for (const v of values) shape = Math.imul(shape ^ Math.round(v * 10000), 16777619)
        }
        const transform = inverse.clone().multiply(mesh.matrixWorld).elements.map(x => Math.round(x * 10000))
        const finish = [mesh.material].flat().map(m => [m.type, m.color?.getHex(), print(m.map), m.roughness, m.metalness])
        parts.push([shape, transform, finish])
      })
      if (!parts.length) continue
      const { x, y, z } = root.position
      let floor = 0
      while (floor < top && y >= floorY(floor + 1) - .05) floor++
      const bay = bays.findIndex(([a,b]) => z >= a && z < b)
      const bytes = new TextEncoder().encode(JSON.stringify(parts))
      const digest = await crypto.subtle.digest('SHA-256', bytes)
      output.push({ name: root.userData.furnishing, id, floor, bay: 'ABC'[bay], x: +x.toFixed(3), z: +z.toFixed(3), signature: Array.from(new Uint8Array(digest)).join('.') })
    }
    return output
  })
  if (!rows.length) throw Error('No tagged furnishings in Kwong Wing')
  const groups = new Map()
  for (const {name, signature, ...placement} of rows) {
    if (!groups.has(name)) groups.set(name, new Map())
    const variants = groups.get(name)
    if (!variants.has(signature)) variants.set(signature, [])
    variants.get(signature).push(placement)
  }
  const report = Array.from(groups, ([name, variants]) => {
    const sets = [...variants.values()].sort((a, b) => b.length - a.length)
    return { name, placements: sets.flat().length, variants: sets.length, largestMatch: sets[0].length, sets }
  }).sort((a,b) => b.largestMatch - a.largestMatch)
  console.log(JSON.stringify(report, null, 2))
} finally {
  await browser?.close()
  await server.close()
}
