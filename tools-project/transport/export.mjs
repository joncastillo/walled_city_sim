import { createServer } from 'vite'
import { chromium } from 'playwright'
import { open } from 'node:fs/promises'

if (!process.argv[2]) throw Error('Usage: node tools-project/transport/export.mjs output.bin')
const server = await createServer({
  plugins: [{
    name: 'transport',
    resolveId: id => id === '/bake-scene.js' ? id : null,
    load: id => id === '/bake-scene.js' ? "export { Scene } from 'three'" : null,
  }],
  server: { host: '127.0.0.1', port: 0, hmr: false },
})
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const file = await open(process.argv[2], 'w')
try {
  await server.listen()
  const page = await browser.newPage()
  const root = server.resolvedUrls.local[0]
  await page.route(root + 'triangle-chunk', async route => {
    const data = route.request().postDataBuffer()
    await file.writeFile(data)
    await route.fulfill({status: 204})
  })
  await page.goto(root + 'package.json')
  const count = await page.evaluate(async () => {
    const { Scene } = await import('/bake-scene.js')
    const { loadCushions } = await import('/world/kowloon/studies/hairdresser/cushions.ts')
    const { loadSalonLight } = await import('/world/kowloon/studies/hairdresser/indirect.ts')
    const { loadPeople } = await import('/components/characters/people/index.ts')
    const { loadGoods } = await import('/components/retail/goods/index.ts')
    const { loadProduce } = await import('/components/retail/produce/index.ts')
    const { loadWaterCan } = await import('/components/household/water-can/index.ts')
    const { street } = await import('/world/kowloon/kwong-ming/workshop/street.ts')
    await Promise.all([loadCushions(), loadSalonLight(), loadWaterCan(), loadGoods(), loadProduce(), loadPeople()])
    const scene = new Scene()
    await street(scene, false)
    await (await import('/materials/scans.ts')).scansReady()
    scene.updateMatrixWorld()

    const ctx = document.createElement('canvas').getContext('2d', {willReadFrequently:true})
    const swatches = new Map()
    function albedo(material) {
      const rgb = material.color.clone()
      const image = material.map?.image
      if (image?.width && !image.data) {
        if (!swatches.has(image)) {
          ctx.clearRect(0,0,8,8)
          ctx.drawImage(image,0,0,8,8)
          const pixels = ctx.getImageData(0,0,8,8).data
          const average = rgb.clone().setRGB(0,0,0)
          const sample = rgb.clone()
          for (let i=0;i<pixels.length;i+=4)
            average.add(sample.setRGB(pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255,'srgb'))
          swatches.set(image,average.multiplyScalar(1/64))
        }
        rgb.multiply(swatches.get(image))
      }
      return rgb.toArray().map(v=>Math.min(.8,Math.max(0,v)))
    }

    const meshes = []
    scene.traverseVisible(o=>{
      if (o.isMesh && o.material.color && !o.material.transparent && !o.material.isMeshBasicMaterial)
        meshes.push(o)
    })
    // Each triangle stores three world-space vertices followed by linear RGB reflectance.
    const chunk = new Float32Array(16384*12)
    let cursor=0, triangles=0
    async function flush() {
      const response = await fetch('/triangle-chunk',{method:'POST',body:chunk.subarray(0,cursor)})
      if (!response.ok) throw Error('Could not write triangles')
      cursor=0
    }
    for (const mesh of meshes) {
      const geo=mesh.geometry
      const p=geo.attributes.position.clone().applyMatrix4(mesh.matrixWorld).array
      const index=geo.index?.array
      const size=index?.length ?? p.length/3
      let color
      for (let i=0;i<size;i+=3) {
        const a=(index?.[i] ?? i)*3
        const b=(index?.[i+1] ?? i+1)*3
        const c=(index?.[i+2] ?? i+2)*3
        if (Math.max(p[a],p[b],p[c]) < -6 || Math.min(p[a],p[b],p[c]) > 6 ||
            Math.max(p[a+1],p[b+1],p[c+1]) < -.2 || Math.min(p[a+1],p[b+1],p[c+1]) > 5 ||
            Math.max(p[a+2],p[b+2],p[c+2]) < -8 || Math.min(p[a+2],p[b+2],p[c+2]) > 8) continue
        color ??= albedo(mesh.material)
        for (const j of [a,b,c]) {
          chunk[cursor++]=p[j]
          chunk[cursor++]=p[j+1]
          chunk[cursor++]=p[j+2]
        }
        chunk.set(color,cursor)
        cursor+=3
        triangles++
        if (cursor===chunk.length) await flush()
      }
    }
    if (cursor) await flush()
    return triangles
  })
  if (!count || (await file.stat()).size !== 48*count) throw Error('Invalid triangle stream')
  console.log(count+' triangles written')
} finally {
  await file.close()
  await browser.close()
  await server.close()
}
