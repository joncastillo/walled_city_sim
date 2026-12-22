// node tools-project/placement_harvest.mjs http://localhost:5173 area=lane out.json
// Every named thing in one map with its world box, for tools-project/placement_record.py.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const [origin, query, out] = process.argv.slice(2)
const url = new URL('/', origin)
url.search = query + '&time=day&textures=high&story=off&studyCapture=1'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 320, height: 240 } })
const errors = []
page.on('pageerror', e => errors.push(e.message))
await page.addInitScript(() => {
  window.__noBake = true
  window.__watch = proto => {
    const add = proto.add
    proto.add = function (...objects) {
      const files = (new Error().stack.match(/\/(world|components|apps-project)\/[^\s?:)]+\.ts/g) || []).map(f => f.slice(1))
      const from = files.find(f => f.startsWith('world/') && !/(furnishing|old-home|\/kit|\/mesh)\.ts$/.test(f)) || files[0]
      for (const o of objects) if (from && o?.userData) o.userData.from ??= from
      return add.apply(this, objects)
    }
  }
})
await page.goto(url.href, { waitUntil: 'domcontentloaded' })
await page.waitForFunction(() => window.renderStudy !== undefined, null, { timeout: 600000 })
const found = await page.evaluate(() => {
  const root = window.sceneEntities('scene').next().value.node
  root.updateMatrixWorld(true)
  const out = []
  const boxOf = o => {
    let b = null
    o.traverse(m => {
      if (!m.geometry || !m.visible) return
      m.geometry.computeBoundingBox()
      const list = []
      if (m.isInstancedMesh) { const mat = m.matrixWorld.clone(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, mat); mat.premultiply(m.matrixWorld); list.push(m.geometry.boundingBox.clone().applyMatrix4(mat)) } }
      else list.push(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))
      for (const c of list) b = b ? b.union(c) : c
    })
    return b
  }
  const walk = (o, depth, parent) => {
    const e = o.userData.entity
    const name = o.userData.furnishing || e?.name || o.userData.doc || o.name
    let mine = parent
    if (name && o !== root) {
      const b = boxOf(o)
      if (b) {
        const r = n => Math.round(n * 100) / 100
        mine = out.length
        out.push({ i: mine, parent, name, furnishing: !!o.userData.furnishing, from: o.userData.from, min: [r(b.min.x), r(b.min.y), r(b.min.z)], max: [r(b.max.x), r(b.max.y), r(b.max.z)] })
      }
    }
    for (const c of o.children) walk(c, depth + 1, mine)
  }
  walk(root, 0, -1)
  return out
})
writeFileSync(out, JSON.stringify(found))
console.log(found.length, errors.slice(0, 3))
await browser.close()
