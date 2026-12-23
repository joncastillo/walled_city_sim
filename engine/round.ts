import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// Round the low-sided upright turnings (tins, bottles, jars) inside a merged mesh.
// Each separate piece that is a regular 6 to 20 sided turning about a vertical axis gets twice the sides
// and smooth shading. Boxes and everything else are left as they were. UVs and colours are carried over.
type Vert = number[]

export function roundTurnings(mesh: T.Mesh) {
  const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
  const names = Object.keys(source.attributes), attrs = names.map(n => source.getAttribute(n))
  const sizes = attrs.map(a => a.itemSize), place = source.getAttribute('position')
  const offset = sizes.slice(0, names.indexOf('position')).reduce((a, b) => a + b, 0)
  // Join triangles that touch into pieces.
  const parent: number[] = [], seen = new Map<string, number>()
  const find = (i: number): number => parent[i] === i ? i : (parent[i] = find(parent[i]))
  for (let i = 0; i < place.count; i++) {
    const key = [place.getX(i), place.getY(i), place.getZ(i)].map(v => Math.round(v * 5000)).join()
    parent.push(seen.get(key) ?? i)
    if (!seen.has(key)) seen.set(key, i)
  }
  for (let i = 0; i < place.count; i += 3) for (const k of [1, 2]) parent[find(i + k)] = find(i)
  const pieces = new Map<number, number[]>()
  for (let i = 0; i < place.count; i += 3) {
    const root = find(i), list = pieces.get(root)
    if (list) list.push(i)
    else pieces.set(root, [i])
  }
  const read = (i: number): Vert => attrs.flatMap((a, n) => Array.from({ length: sizes[n] }, (_, k) => a.getComponent(i, k)))
  const plain: number[] = [], turned: number[] = []
  let count = 0
  for (const faces of pieces.values()) {
    const verts = faces.flatMap(f => [f, f + 1, f + 2])
    const shape = turning(place, verts)
    if (!shape) { for (const i of verts) plain.push(i); continue }
    count++
    const { x, z, step } = shape
    const polar = (v: Vert) => [Math.hypot(v[offset] - x, v[offset + 2] - z), Math.atan2(v[offset + 2] - z, v[offset] - x)]
    // The middle of an edge between neighbouring sides moves out onto the circle.
    const middle = (a: Vert, b: Vert) => {
      const m = a.map((v, k) => (v + b[k]) / 2), [ra, ta] = polar(a), [rb, tb] = polar(b)
      const turn = Math.atan2(Math.sin(tb - ta), Math.cos(tb - ta))
      const level = Math.abs(a[offset + 1] - b[offset + 1]) < 1e-4
      if (ra < 1e-4 || rb < 1e-4 || Math.abs(turn) > step * 1.2 || level && Math.abs(ra - rb) > .15 * Math.max(ra, rb)) return m
      const r = (ra + rb) / 2, t = ta + turn / 2
      m[offset] = x + Math.cos(t) * r
      m[offset + 2] = z + Math.sin(t) * r
      return m
    }
    for (const f of faces) {
      const a = read(f), b = read(f + 1), c = read(f + 2), ab = middle(a, b), bc = middle(b, c), ca = middle(c, a)
      for (const v of [a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca]) turned.push(...v)
    }
  }
  if (!count) return 0
  const width = sizes.reduce((a, b) => a + b, 0)
  const build = (data: number[]) => {
    const out = new T.BufferGeometry()
    let from = 0
    names.forEach((name, n) => {
      const list = new Float32Array(data.length / width * sizes[n])
      for (let i = 0; i < data.length / width; i++) for (let k = 0; k < sizes[n]; k++) list[i * sizes[n] + k] = data[i * width + from + k]
      out.setAttribute(name, new T.BufferAttribute(list, sizes[n]))
      from += sizes[n]
    })
    return out
  }
  const smooth = toCreasedNormals(build(turned), Math.PI * .27), rest = plain.flatMap(read), flat = build(rest)
  const joined = new T.BufferGeometry()
  for (const name of names) {
    const a = flat.getAttribute(name), b = smooth.getAttribute(name), list = new Float32Array(a.array.length + b.array.length)
    list.set(a.array as Float32Array)
    list.set(b.array as Float32Array, a.array.length)
    joined.setAttribute(name, new T.BufferAttribute(list, a.itemSize))
  }
  mesh.geometry = joined
  return count
}

// The axis and side angle of a piece, if it is a regular upright turning.
function turning(place: T.BufferAttribute | T.InterleavedBufferAttribute, verts: number[]) {
  if (verts.length < 36) return null
  const box = new T.Box3(), p = new T.Vector3()
  for (const i of verts) box.expandByPoint(p.fromBufferAttribute(place, i))
  const size = box.getSize(p), x = (box.min.x + box.max.x) / 2, z = (box.min.z + box.max.z) / 2
  if (size.x > .4 || size.z > .4) return null
  // Sides are counted from the widest ring.
  let widest = 0
  for (const i of verts) widest = Math.max(widest, Math.hypot(place.getX(i) - x, place.getZ(i) - z))
  const angles: number[] = [], rings = new Map<number, number>()
  for (const i of verts) {
    const dx = place.getX(i) - x, dz = place.getZ(i) - z, r = Math.hypot(dx, dz)
    if (r < widest * .05) continue
    const level = Math.round(place.getY(i) * 2000), before = rings.get(level)
    // Every corner at one height stands the same distance from the axis.
    if (before === undefined) rings.set(level, r)
    else if (Math.abs(before - r) > widest * .06) return null
    const angle = (Math.atan2(dz, dx) + Math.PI * 2) % (Math.PI * 2)
    if (!angles.some(a => Math.abs(Math.atan2(Math.sin(a - angle), Math.cos(a - angle))) < .04)) angles.push(angle)
    if (angles.length > 20) return null
  }
  if (angles.length < 7) return null
  angles.sort((a, b) => a - b)
  const step = Math.PI * 2 / angles.length
  const even = angles.every((a, i) => Math.abs((angles[(i + 1) % angles.length] - a + Math.PI * 2) % (Math.PI * 2) - step) < step * .2)
  return even ? { x, z, step } : null
}
