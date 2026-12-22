// The cloth thrown over Building 1's handrail must lie on it: never inside the rail, never standing off its top.
// Limits: 1.8 mm into the rail (the cloth is 4.5 mm thick) and 7.5 mm off its top.
// Both are built from one line (tools-project/blender/b1/rail.py); this catches a rail rebuilt without its cloth.
import { readFileSync } from 'node:fs'

function meshes(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12)
  const json = JSON.parse(data.subarray(20, 20 + length)), bin = data.subarray(28 + length)
  const read = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], size = { SCALAR: 1, VEC3: 3 }[a.type]
    const Type = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType]
    const from = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || size * Type.BYTES_PER_ELEMENT
    const out = []
    for (let i = 0; i < a.count; i++) {
      const at = bin.byteOffset + from + i * stride
      out.push(new Type(bin.buffer.slice(at, at + size * Type.BYTES_PER_ELEMENT)))
    }
    return out
  }
  return Object.fromEntries(json.nodes.filter(n => n.mesh !== undefined).map(n => [n.name, json.meshes[n.mesh].primitives.map(p => ({
    points: read(p.attributes.POSITION), faces: read(p.indices).map(i => i[0]) }))]))
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const at = (a, u, s, v, t) => [a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t, a[2] + u[2] * s + v[2] * t]

// Nearest point of a triangle (Ericson).
function closest(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap)
  if (d1 <= 0 && d2 <= 0) return a
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp)
  if (d3 >= 0 && d4 <= d3) return b
  const vc = d1 * d4 - d3 * d2
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(a, ab, d1 / (d1 - d3), ac, 0)
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp)
  if (d6 >= 0 && d5 <= d6) return c
  const vb = d5 * d2 - d1 * d6
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(a, ab, 0, ac, d2 / (d2 - d6))
  const va = d3 * d6 - d5 * d4
  if (va <= 0 && d4 >= d3 && d5 >= d6) return at(b, sub(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6)), ac, 0)
  const k = 1 / (va + vb + vc)
  return at(a, ab, vb * k, ac, vc * k)
}

const folder = 'components/architecture/b1-parts/'
const rail = meshes(folder + 'rail.glb'), cloth = meshes(folder + 'shirt.glb')
const cell = .03, grid = new Map(), key = (x, y, z) => x + ',' + y + ',' + z
for (const name in rail) for (const { points, faces } of rail[name]) for (let i = 0; i < faces.length; i += 3) {
  const [a, b, c] = [0, 1, 2].map(k => points[faces[i + k]])
  const u = sub(b, a), v = sub(c, a)
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], long = Math.hypot(...n)
  if (long < 1e-10) continue
  const tri = { a, b, c, n: n.map(x => x / long) }
  const low = [0, 1, 2].map(k => Math.floor((Math.min(a[k], b[k], c[k]) - cell) / cell)), high = [0, 1, 2].map(k => Math.floor((Math.max(a[k], b[k], c[k]) + cell) / cell))
  for (let x = low[0]; x <= high[0]; x++) for (let y = low[1]; y <= high[1]; y++) for (let z = low[2]; z <= high[2]; z++) {
    const k = key(x, y, z)
    if (!grid.has(k)) grid.set(k, [])
    grid.get(k).push(tri)
  }
}

let failed = false
for (const name in cloth) {
  let inside = 0, deepest = 0
  const tops = new Map()
  for (const { points } of cloth[name]) for (const p of points) {
    let best = Infinity, near, tri
    for (const t of grid.get(key(...[0, 1, 2].map(k => Math.floor(p[k] / cell)))) || []) {
      const q = closest(p, t.a, t.b, t.c), d = Math.hypot(...sub(p, q))
      if (d < best) [best, near, tri] = [d, q, t]
    }
    if (!tri) continue
    if (dot(sub(p, near), tri.n) < -.0004 && best > .0018) { inside++; deepest = Math.max(deepest, best) }
    // Cloth over the top of the rail, gathered per centimetre of plan.
    if (tri.n[1] > .85) {
      const spot = Math.round(near[0] * 100) + ',' + Math.round(near[2] * 100)
      tops.set(spot, Math.min(tops.get(spot) ?? Infinity, best))
    }
  }
  const gaps = [...tops.values()].filter(d => d > .0075)
  console.log(name + ': ' + tops.size + ' cm of top covered, ' + gaps.length + ' standing off, ' + inside + ' points inside the rail (deepest ' + (deepest * 1000).toFixed(1) + ' mm)')
  if (inside || tops.size < 10 || gaps.length > tops.size * .05) failed = true
}
if (failed) { console.error('Cloth over the handrail is not seated. Rebuild tools-project/blender/b1/shirt.py after rail.py.'); process.exit(1) }
console.log('Cloth over the handrail is seated.')
