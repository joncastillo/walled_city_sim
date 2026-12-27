// node tools-project/placement_support.mjs http://localhost:5173 area=lane out.json
// Turns every visible surface of one map into 15 cm blocks and reports what a box check cannot:
// groups joined to nothing (floating), and named things lying wholly inside a square solid box (buried).
// Distant backdrop and light beams show up as groups and are expected. Sloped walls are not tested for burial.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const [origin, query, out] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'chrome', args: ['--js-flags=--max-old-space-size=4096'] })
const page = await b.newPage({ viewport: { width: 320, height: 240 } })
await page.addInitScript(() => {
  window.__noBake = true
  window.__watch = proto => { const add = proto.add; proto.add = function (...o) {
    const f = (new Error().stack.match(/\/(world|components|apps-project)\/[^\s?:)]+\.ts/g) || []).map(x => x.slice(1))
    const from = f.find(x => x.startsWith('world/') && !/(furnishing|old-home|\/kit|\/mesh)\.ts$/.test(x)) || f[0]
    for (const c of o) if (from && c?.userData) c.userData.from ??= from
    return add.apply(this, o) } }
})
await page.goto(new URL('/?' + query + '&time=day&textures=high&story=off&studyCapture=1', origin).href)
await page.waitForFunction(() => window.renderStudy !== undefined, null, { timeout: 600000 })
const found = await page.evaluate(() => {
  const root = window.sceneEntities('scene').next().value.node
  root.updateMatrixWorld(true)
  const S = .15, X0 = -110, Y0 = -4, Z0 = -170, NX = 1500, NY = 520, NZ = 1800
  const occ = new Uint8Array(Math.ceil(NX * NY * NZ / 8))
  const has = k => occ[k >>> 3] & (1 << (k & 7))
  const cells = []
  const keyOf = (x, y, z) => { const i = Math.floor((x - X0) / S), j = Math.floor((y - Y0) / S), k = Math.floor((z - Z0) / S)
    return i < 1 || j < 1 || k < 1 || i >= NX - 1 || j >= NY - 1 || k >= NZ - 1 ? -1 : (k * NY + j) * NX + i }
  const seen = m => { const a = [].concat(m.material); return a.some(x => x && x.visible && x.colorWrite !== false && !(x.transparent && x.opacity < .05)) }
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true }
  // Calls put(x,y,z) for points at most 7 cm apart over every triangle or line of a mesh.
  function sample(o, put) {
    const g = o.geometry, p = g.attributes.position, idx = g.index, e0 = o.matrixWorld.elements
    const count = idx ? idx.count : p.count, line = o.isLine
    const mats = []
    if (o.isInstancedMesh) { const m = o.matrixWorld.clone(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); mats.push(m.elements.slice()) } } else mats.push(e0)
    for (const e of mats) {
      const at = n => { const v = idx ? idx.getX(n) : n, x = p.getX(v), y = p.getY(v), z = p.getZ(v)
        return [e[0]*x+e[4]*y+e[8]*z+e[12], e[1]*x+e[5]*y+e[9]*z+e[13], e[2]*x+e[6]*y+e[10]*z+e[14]] }
      for (let t = 0; t + (line ? 1 : 2) < count; t += line ? (o.isLineSegments ? 2 : 1) : 3) {
        const A = at(t), B = at(t + 1), C = line ? A : at(t + 2)
        const len = (P, Q) => Math.hypot(P[0]-Q[0], P[1]-Q[1], P[2]-Q[2])
        const n = Math.min(1500, Math.max(1, Math.ceil(Math.max(len(A,B), len(B,C), len(C,A)) / .07)))
        for (let u = 0; u <= n; u++) for (let v = 0; v <= (line ? 0 : n - u); v++) {
          const a = u / n, c = v / n, d = 1 - a - c
          put(A[0]*d+B[0]*a+C[0]*c, A[1]*d+B[1]*a+C[1]*c, A[2]*d+B[2]*a+C[2]*c)
        }
      }
    }
  }
  const drawable = []
  root.traverse(o => { if ((o.isMesh || o.isLine) && o.geometry?.attributes.position && shown(o) && seen(o)) drawable.push(o) })
  for (const o of drawable) sample(o, (x, y, z) => { const k = keyOf(x, y, z); if (k >= 0 && !has(k)) { occ[k >>> 3] |= 1 << (k & 7); cells.push(k) } })
  const near = []
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let d = -1; d <= 1; d++) if (a || c || d) near.push((a * NY + c) * NX + d)
  const label = new Map(), groups = []
  const pos = k => [k % NX, Math.floor(k / NX) % NY, Math.floor(k / NX / NY)]
  const done = new Uint8Array(occ.length)
  for (const first of cells) {
    if (done[first >>> 3] & (1 << (first & 7))) continue
    done[first >>> 3] |= 1 << (first & 7)
    const stack = [first], mine = []
    const lo = [1e9, 1e9, 1e9], hi = [-1, -1, -1]
    let total = 0
    while (stack.length) {
      const k = stack.pop(), q = pos(k)
      total++
      if (mine.length < 4000) mine.push(k)
      for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q[i]); hi[i] = Math.max(hi[i], q[i]) }
      for (const n of near) { const m = k + n; if (has(m) && !(done[m >>> 3] & (1 << (m & 7)))) { done[m >>> 3] |= 1 << (m & 7); stack.push(m) } }
    }
    groups.push({ total, mine, lo, hi })
  }
  groups.sort((a, b) => b.total - a.total)
  const things = []
  const walk = o => {
    const name = o.userData.furnishing || o.userData.entity?.name || o.userData.doc || o.name
    if (name && o !== root) { const meshes = []; o.traverse(m => { if (drawable.includes(m)) meshes.push(m) }); if (meshes.length) things.push({ name, from: o.userData.from, meshes }) }
    for (const c of o.children) walk(c)
  }
  const set = new Set(drawable); drawable.includes = m => set.has(m)
  walk(root)
  { let n = 1; while (n < groups.length && n <= 600 && groups[n].total >= 6) n++; groups.splice(n) }
  const owner = new Map()
  for (const [n, g] of groups.entries()) if (n > 0 && g.total < 200000) for (const k of g.mine) owner.set(k, n)
  const specks = groups.filter(g => g.total < 6).length
  const names = groups.map(() => new Set())
  for (const t of things) {
    const own = new Set()
    for (const m of t.meshes) sample(m, (x, y, z) => { const k = keyOf(x, y, z); if (k >= 0) own.add(k) })
    if (!own.size) continue
    for (const k of own) { const n = owner.get(k); if (n !== undefined) names[n].add(t.name + ' | ' + (t.from || '')) }
  }
  // Things lying wholly inside a solid box that is not their own: built into a wall or a building.
  const solids = []
  const bb = o => { o.geometry.computeBoundingBox(); const list = []
    const mats = []; if (o.isInstancedMesh) { const m = o.matrixWorld.clone(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); mats.push(m.elements.slice()) } } else mats.push(o.matrixWorld.elements)
    const { min, max } = o.geometry.boundingBox
    for (const e of mats) { const lo = [1e9,1e9,1e9], hi = [-1e9,-1e9,-1e9]
      for (let c = 0; c < 8; c++) { const x = c & 1 ? max.x : min.x, y = c & 2 ? max.y : min.y, z = c & 4 ? max.z : min.z
        const p = [e[0]*x+e[4]*y+e[8]*z+e[12], e[1]*x+e[5]*y+e[9]*z+e[13], e[2]*x+e[6]*y+e[10]*z+e[14]]
        for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]) } }
      list.push([lo, hi]) }
    return list }
  for (const o of drawable) if (o.geometry.type === 'BoxGeometry' && ![].concat(o.material).some(m => m.transparent || m.alphaTest || !m.visible || m.side !== 0)) { o.geometry.computeBoundingBox(); const q = o.geometry.attributes.position, b3 = o.geometry.boundingBox
    let square = true
    for (let n = 0; n < q.count && square; n++) for (const [v, a, z] of [[q.getX(n), b3.min.x, b3.max.x], [q.getY(n), b3.min.y, b3.max.y], [q.getZ(n), b3.min.z, b3.max.z]]) if (Math.abs(v - a) > .001 && Math.abs(v - z) > .001) square = false
    if (square) bb(o).forEach(([lo, hi], n) => { if (Math.min(hi[0]-lo[0], hi[1]-lo[1], hi[2]-lo[2]) >= .1) solids.push({ o, n, lo, hi }) }) }
  const cellMap = new Map()
  for (const s of solids) for (let i = Math.floor(s.lo[0]/2); i <= Math.floor(s.hi[0]/2); i++) for (let k = Math.floor(s.lo[2]/2); k <= Math.floor(s.hi[2]/2); k++) { const id = i + ',' + k; (cellMap.get(id) || cellMap.set(id, []).get(id)).push(s) }
  // Invert each solid's placing, so containment is tested against its true, turned shape.
  const inv = e => { const [a,b2,c,,d,f,g,,h,i,j,,x,y,z] = e, A = f*j-g*i, B = g*h-d*j, C = d*i-f*h, det = a*A + b2*B + c*C
    const m = [A/det, (c*i-b2*j)/det, (b2*g-c*f)/det, B/det, (a*j-c*h)/det, (c*d-a*g)/det, C/det, (b2*h-a*i)/det, (a*f-b2*d)/det]
    return (px,py,pz) => { const u=px-x, v=py-y, w=pz-z; return [m[0]*u+m[3]*v+m[6]*w, m[1]*u+m[4]*v+m[7]*w, m[2]*u+m[5]*v+m[8]*w] } }
  for (const s of solids) { const o = s.o; const mats = []
    if (o.isInstancedMesh) { const m = o.matrixWorld.clone(); for (let n = 0; n < o.count; n++) { o.getMatrixAt(n, m); m.premultiply(o.matrixWorld); mats.push(m.elements.slice()) } } else mats.push(o.matrixWorld.elements)
    const e = mats[s.n], { min, max } = o.geometry.boundingBox, to = inv(e)
    const scale = [0,1,2].map(c => Math.hypot(e[c*4], e[c*4+1], e[c*4+2]))
    s.holds = (x,y,z) => { const p = to(x,y,z); return p[0] > min.x + .012/scale[0] && p[0] < max.x - .012/scale[0] && p[1] > min.y + .012/scale[1] && p[1] < max.y - .012/scale[1] && p[2] > min.z + .012/scale[2] && p[2] < max.z - .012/scale[2] }
    s.size = [max.x-min.x, max.y-min.y, max.z-min.z].map((v,c) => +(v*scale[c]).toFixed(2)) }
  const inside = []
  for (const t of things) {
    const own = new Set(t.meshes)
    let n = 0, hidden = 0, by = null
    const lo = [1e9,1e9,1e9]
    for (const m of t.meshes) sample(m, (x,y,z) => { if (n++ % 7) return
      lo[0] = Math.min(lo[0], x); lo[1] = Math.min(lo[1], y); lo[2] = Math.min(lo[2], z)
      const s = (cellMap.get(Math.floor(x/2) + ',' + Math.floor(z/2)) || []).find(s => !own.has(s.o) && s.holds(x,y,z))
      if (s) { hidden++; by = s } })
    const share = hidden / Math.ceil(n / 7)
    if (share >= .9) inside.push({ name: t.name, from: t.from, share: +share.toFixed(2), lo: lo.map(v => +v.toFixed(2)), solid: [by.o.userData.doc || by.o.name || '', by.o.userData.from || '', ...by.size] })
  }
  const tagOf = new Map()
  for (const [n, g] of groups.entries()) if (n > 0 && g.total < 2000) for (const k of g.mine) tagOf.set(k, n)
  const makers = groups.map(() => new Set())
  for (const o of drawable) { let from = o.userData.from, p = o; while (!from && p) { from = p.userData.from; p = p.parent }
    sample(o, (x, y, z) => { const n = tagOf.get(keyOf(x, y, z)); if (n !== undefined) makers[n].add((from || '?').replace('world/kowloon/', '') + ' ' + (o.userData.doc || o.name || o.geometry.type) + ' ' + (o.material?.name || o.material?.type || '') + ' #' + (o.material?.color?.getHexString?.() || '')) }) }
  const w = (v, o) => +(o + v * S).toFixed(2)
  return { meshes: drawable.length, things: things.length, inside, specks, filled: cells.length, main: groups[0].total,
    islands: groups.slice(1).map((g, i) => ({ total: g.total, lo: [w(g.lo[0],X0), w(g.lo[1],Y0), w(g.lo[2],Z0)], hi: [w(g.hi[0]+1,X0), w(g.hi[1]+1,Y0), w(g.hi[2]+1,Z0)], names: [...names[i+1]].slice(0, 6), makers: [...makers[i+1]].slice(0, 3), above: (() => { for (const k of g.mine) { for (let u = 1; u < 60; u++) { const m = k + u * NX, p = pos(k); if (p[1] + u >= NY) break; if (has(m) && !g.mine.includes(m)) return +(u * S).toFixed(2) } } return null })() })) }
})
writeFileSync(out, JSON.stringify(found))
for (const g of found.islands) console.log('apart', g.total, g.lo.join(), g.hi.join(), g.names.join('; ') || g.makers.join('; '))
for (const i of found.inside) console.log('inside', i.name, i.lo.join(), i.from || '')
console.log('meshes', found.meshes, 'things', found.things, 'groups apart', found.islands.length, 'buried', found.inside.length, 'specks', found.specks)
await b.close()
