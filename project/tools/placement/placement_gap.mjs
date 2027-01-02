// node tools/placement/placement_gap.mjs <query> <objects.json> <out.json>, with the dev server on port 5391.
// The distance from each object's surface to the nearest other surface; lists those more than 2 cm clear.
// objects.json is [{key, name, box}] from placement_record.objects. Skinned people are measured in their bind pose.
import { chromium } from 'playwright'
import { writeFileSync, readFileSync } from 'node:fs'
const [query, list, out] = process.argv.slice(2)
const objects = JSON.parse(readFileSync(list))
const b = await chromium.launch({ channel: 'chrome', args: ['--js-flags=--max-old-space-size=4096'] })
const page = await b.newPage({ viewport: { width: 320, height: 240 } })
page.on('console', m => m.text().startsWith('gap') && console.log(m.text()))
await page.addInitScript(() => { window.__noBake = true })
await page.goto('http://localhost:5391/?' + query + '&time=day&textures=high&story=off&studyCapture=1')
await page.waitForFunction(() => window.renderStudy !== undefined, null, { timeout: 600000 })
const found = await page.evaluate(async objects => {
  const T = await import('/@id/three')
  const root = window.sceneEntities('scene').next().value.node
  root.updateMatrixWorld(true)
  const nameOf = o => o.userData.furnishing || o.userData.entity?.name || o.userData.doc || o.name
  const parts = [], grid = new Map(), G = 1
  root.traverse(m => {
    if (!(m.isMesh || m.isLine) || !m.visible || !m.geometry?.attributes.position) return
    const names = new Set()
    for (let n = m; n && n !== root; n = n.parent) if (nameOf(n)) names.add(nameOf(n))
    const mats = [].concat(m.material)
    const solid = mats.some(x => x && x.visible && x.colorWrite !== false && !(x.transparent && x.opacity < .05))
    if (!solid) return
    m.geometry.computeBoundingBox()
    const list = []
    if (m.isInstancedMesh) { const w = new T.Matrix4(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, w); list.push(w.clone().premultiply(m.matrixWorld)) } } else list.push(m.matrixWorld)
    for (const matrix of list) {
      const box = m.geometry.boundingBox.clone().applyMatrix4(matrix)
      if (!isFinite(box.min.x)) continue
      const part = { m, matrix, box, names }
      parts.push(part)
      if (box.max.x - box.min.x > 30 || box.max.z - box.min.z > 30) { (grid.get('big') || grid.set('big', []).get('big')).push(part); continue }
      for (let i = Math.floor(box.min.x / G); i <= Math.floor(box.max.x / G); i++) for (let k = Math.floor(box.min.z / G); k <= Math.floor(box.max.z / G); k++) { const id = i + ',' + k; (grid.get(id) || grid.set(id, []).get(id)).push(part) }
    }
  })
  const triangles = part => {
    if (part.tris) return part.tris
    const g = part.m.geometry, p = g.attributes.position, idx = g.index, n = idx ? idx.count : p.count, v = new T.Vector3()
    const step = part.m.isLine ? (part.m.isLineSegments ? 2 : 1) : 3, out = []
    for (let t = 0; t + (part.m.isLine ? 1 : 2) < n; t += step) for (let c = 0; c < 3; c++) {
      v.fromBufferAttribute(p, idx ? idx.getX(t + Math.min(c, part.m.isLine ? 1 : 2)) : t + Math.min(c, part.m.isLine ? 1 : 2)).applyMatrix4(part.matrix)
      out.push(v.x, v.y, v.z)
    }
    return part.tris = Float32Array.from(out)
  }
  const near = box => {
    const set = new Set(grid.get('big') || [])
    for (let i = Math.floor(box.min.x / G); i <= Math.floor(box.max.x / G); i++) for (let k = Math.floor(box.min.z / G); k <= Math.floor(box.max.z / G); k++) for (const q of grid.get(i + ',' + k) || []) set.add(q)
    return [...set].filter(q => q.box.intersectsBox(box))
  }
  const tri = new T.Triangle(), at = new T.Vector3(), hit = new T.Vector3()
  // Is any sample of own surface within 'reach' of another surface? Returns the smallest distance found, or Infinity.
  function gap(own, others, box, reach, stop) {
    const area = box.clone().expandByScalar(reach), C = Math.max(.1, reach), cells = new Map(), tris = [], wide = []
    for (const q of others) {
      const a = triangles(q)
      for (let t = 0; t < a.length; t += 9) {
        const lo = [0, 1, 2].map(c => Math.min(a[t + c], a[t + 3 + c], a[t + 6 + c]) - reach), hi = [0, 1, 2].map(c => Math.max(a[t + c], a[t + 3 + c], a[t + 6 + c]) + reach)
        const from = [area.min.x, area.min.y, area.min.z], to = [area.max.x, area.max.y, area.max.z]
        if (lo.some((v, c) => v > to[c]) || hi.some((v, c) => v < from[c])) continue
        const n = tris.push([a, t]) - 1
        const s = lo.map((v, c) => Math.floor(Math.max(v, from[c]) / C)), e = hi.map((v, c) => Math.floor(Math.min(v, to[c]) / C))
        if ((e[0] - s[0] + 1) * (e[1] - s[1] + 1) * (e[2] - s[2] + 1) > 400) { wide.push(n); continue }
        for (let x = s[0]; x <= e[0]; x++) for (let y = s[1]; y <= e[1]; y++) for (let z = s[2]; z <= e[2]; z++) { const id = x + ',' + y + ',' + z; (cells.get(id) || cells.set(id, []).get(id)).push(n) }
      }
    }
    let best = Infinity
    const test = n => { const [a, t] = tris[n]; tri.a.fromArray(a, t); tri.b.fromArray(a, t + 3); tri.c.fromArray(a, t + 6); tri.closestPointToPoint(at, hit); const d = hit.distanceTo(at); if (d < best) best = d }
    for (const q of own) {
      const a = triangles(q)
      for (let t = 0; t < a.length; t += 9) {
        const P = [0, 3, 6].map(o => [a[t + o], a[t + o + 1], a[t + o + 2]])
        const len = (i, j) => Math.hypot(...[0, 1, 2].map(c => P[i][c] - P[j][c]))
        const n = Math.min(60, Math.max(1, Math.ceil(Math.max(len(0, 1), len(1, 2), len(2, 0)) / .015)))
        for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
          const i = u / n, j = v / n, k = 1 - i - j
          at.set(...[0, 1, 2].map(c => P[0][c] * k + P[1][c] * i + P[2][c] * j))
          for (const m of cells.get(Math.floor(at.x / C) + ',' + Math.floor(at.y / C) + ',' + Math.floor(at.z / C)) || []) { test(m); if (best <= stop) return best }
          for (const m of wide) { test(m); if (best <= stop) return best }
        }
      }
    }
    return best
  }
  const apart = [], missing = []
  let done = 0
  for (const o of objects) {
    if (++done % 2000 === 0) console.log('gap', done, apart.length)
    const box = new T.Box3(new T.Vector3(...o.box.slice(0, 3)), new T.Vector3(...o.box.slice(3))), mine = box.clone().expandByScalar(.02)
    const around = near(box.clone().expandByScalar(.3))
    const own = around.filter(q => q.names.has(o.name) && mine.containsBox(q.box))
    if (!own.length) { missing.push(o.key); continue }
    const set = new Set(own), others = around.filter(q => !set.has(q))
    if (gap(own, others, box, .02, .02) <= .02) continue
    const d = gap(own, others, box, .3, 0)
    apart.push({ key: o.key, name: o.name, box: o.box, gap: isFinite(d) ? +d.toFixed(3) : .3 })
  }
  return { checked: objects.length - missing.length, missing, apart }
}, objects)
writeFileSync(out, JSON.stringify(found))
console.log(list, 'checked', found.checked, 'not matched', found.missing.length, 'more than 2 cm clear', found.apart.length)
await b.close()
