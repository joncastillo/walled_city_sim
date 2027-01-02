import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFileSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const dir = 'world/kowloon/studies/hairdresser'
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
const browser = await chromium.launch({ channel: 'chrome' })
const temp = mkdtempSync(join(tmpdir(), 'salon-'))
const file = join(temp, 'room.json')
try {
  await server.listen()
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'package.json')
  const objects = await page.evaluate(async folder => {
    const { loadCushions } = await import('/'+folder+'/cushions.ts')
    await loadCushions()
    const { hairdresser } = await import('/'+folder+'/index.ts')
    const room = hairdresser()
    await (await import('/materials/scans.ts')).scansReady()
    room.updateMatrixWorld()
    const objects = []
    room.traverse(o => {
      if (!o.isMesh || o.material.transparent) return
      const geo = o.geometry.clone().applyMatrix4(o.matrixWorld)
      const m = o.material
      const color = m.color.clone()
      if (m.map?.image?.width) {
        const c = document.createElement('canvas').getContext('2d')
        c.drawImage(m.map.image,0,0,1,1)
        const pixel = c.getImageData(0,0,1,1).data
        color.multiply(m.color.clone().setRGB(pixel[0]/255,pixel[1]/255,pixel[2]/255,'srgb'))
      }
      objects.push({ vertices: Array.from(geo.attributes.position.array),
        indices: geo.index ? Array.from(geo.index.array) : null,
        color: color.toArray(), lamp: !!m.isMeshBasicMaterial, metal: m.shininess > 65 })
    })
    return objects
  }, dir)
  writeFileSync(file, JSON.stringify(objects))
  execFileSync(process.argv[2] || 'blender', ['-b','--factory-startup','--python-exit-code','1',
    '-P',dir+'/bake.py','--',file], { stdio: 'inherit', windowsHide: true })
} finally {
  await browser.close()
  await server.close()
  try { unlinkSync(file) } catch {}
  rmdirSync(temp)
}
