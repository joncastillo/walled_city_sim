// node tools/bake-surfaces.mjs <folder with bake-scene.ts> <path to blender>
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'

const [folder, blender = 'blender'] = process.argv.slice(2)
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false }, logLevel: 'error' })
const browser = await chromium.launch({ channel: 'chrome' })
const temp = mkdtempSync(join(tmpdir(), 'surfaces-'))
try {
  await server.listen()
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'package.json')
  const data = await page.evaluate(async folder => {
    const { bakeScene } = await import('/' + folder + '/bake-scene.ts')
    const { unwrapBoxes } = await import('/engine/lighting/surface-bake.ts')
    const { room, size, lamp, lampColor, sky, samples } = await bakeScene()
    await (await import('/materials/scans.ts')).scansReady()
    room.updateMatrixWorld(true)
    const { meshes, key } = unwrapBoxes(room, size)
    const chosen = new Set(meshes), objects = []
    room.traverse(o => {
      if (!o.isMesh || o.material.transparent || o.material.alphaTest) return
      const m = o.material, geo = o.geometry.clone().applyMatrix4(o.matrixWorld)
      const color = m.color.clone()
      if (m.map?.image?.width) {
        const c = document.createElement('canvas').getContext('2d')
        c.drawImage(m.map.image, 0, 0, 1, 1)
        const [r, g, b] = c.getImageData(0, 0, 1, 1).data
        color.multiply(m.color.clone().setRGB(r / 255, g / 255, b / 255, 'srgb'))
      }
      objects.push({ vertices: Array.from(geo.attributes.position.array),
        indices: geo.index ? Array.from(geo.index.array) : null, color: color.toArray(),
        uv: chosen.has(o) ? Array.from(geo.attributes.uv1.array) : null,
        lamp: m.isMeshBasicMaterial ? lamp : 0, metal: m.shininess > 65 || m.metalness > .6 })
    })
    return { objects, size, sky, samples, lampColor, key }
  }, folder)
  const input = join(temp, 'room.json'), output = join(temp, 'light.npy')
  writeFileSync(input, JSON.stringify(data))
  const bake = spawnSync(blender, ['-b', '--factory-startup', '--python-exit-code', '1', '-P',
    'engine/lighting/surface_bake.py', '--', input, output], { encoding: 'utf8', windowsHide: true })
  if (bake.status !== 0) throw Error((bake.stdout + bake.stderr).slice(-1500))
  execFileSync('python', ['tools/pack_surfaces.py', output, folder, data.key], { stdio: 'inherit' })
} finally {
  await browser.close()
  await server.close()
  rmSync(temp, { recursive: true, force: true })
}
