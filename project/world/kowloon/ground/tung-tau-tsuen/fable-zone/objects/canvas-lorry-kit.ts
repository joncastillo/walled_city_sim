import * as T from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// A collector of geometry for one prop: every part is baked where it stands and the parts that share a material are
// merged into one mesh, so a detailed prop costs one draw call a material. Metres. Used by the lorry and the lamp.
export type V3 = [number, number, number]

// Texture coordinates in metres over tile, projected along each face's own axis, so a repeating paint or rust
// picture keeps one scale on parts of any size. For flat-faced geometry (boxes, extrusions).
export function metreUV(geo: T.BufferGeometry, tile: number, shift = 0) {
  const flat = geo.index ? geo.toNonIndexed() : geo
  const p = flat.attributes.position, n = flat.attributes.normal, uv = flat.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], face = a.indexOf(Math.max(...a))
    const [u, v] = face === 0 ? [p.getZ(i), p.getY(i)] : face === 1 ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)]
    uv.setXY(i, u / tile + shift, v / tile + shift * 1.7)
  }
  return flat
}

// Fit a geometry's own 0 to 1 texture coordinates into a cell of an atlas: [u0, v0, u1, v1].
export function cellUV(geo: T.BufferGeometry, [u0, v0, u1, v1]: number[]) {
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0))
  return geo
}

export function parts() {
  const lists = new Map<T.Material, T.BufferGeometry[]>()
  const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1)
  // Bake a geometry at a place and turn (Euler angles in radians) and keep it under its material.
  const put = (m: T.Material, geo: T.BufferGeometry, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0], size: V3 = [1, 1, 1]) => {
    let g = geo.index ? geo.toNonIndexed() : geo
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name)
    g.applyMatrix4(m4.compose(new T.Vector3(...at), q.setFromEuler(e.set(...turn)), one.set(...size)))
    if (!lists.has(m)) lists.set(m, [])
    lists.get(m)!.push(g)
    return g
  }
  // A box with its paint at true scale: tile is the width in metres of one repeat of the material's picture.
  const box = (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, turn: V3 = [0, 0, 0], tile = 1) =>
    put(m, metreUV(new T.BoxGeometry(w, h, d), tile, (x * 7 + y * 13 + z * 29) % 1), [x, y, z], turn)
  // A round bar between two points.
  const rod = (m: T.Material, a: V3, b: V3, r: number, sides = 10, tile = 1) => {
    const from = new T.Vector3(...a), to = new T.Vector3(...b), long = from.distanceTo(to)
    const g = new T.CylinderGeometry(r, r, long, sides, 1).toNonIndexed()
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(6.28 * r / tile)), uv.getY(i) * long / tile)
    g.applyQuaternion(q.setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize()))
    return put(m, g, from.lerp(to, .5).toArray() as V3)
  }
  // A bent bar or rope through points. step is the length of one straight piece of it.
  const pipe = (m: T.Material, points: V3[], r: number, sides = 8, tension = .3, tile = 1, closed = false, step = .03) => {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed, 'catmullrom', tension)
    const long = path.getLength(), g = new T.TubeGeometry(path, Math.max(4, Math.round(long / step)), r, sides, closed)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * long / tile, uv.getY(i))
    return put(m, g)
  }
  // One mesh for each material.
  const finish = (name: string) => {
    const g = new T.Group()
    g.name = name
    for (const [m, list] of lists) {
      const mesh = new T.Mesh(mergeGeometries(list), m)
      mesh.name = name + '-' + (m.name || 'part')
      g.add(mesh)
    }
    return g
  }
  return { put, box, rod, pipe, finish }
}
export type Parts = ReturnType<typeof parts>

// Smooth shading that keeps edges sharper than the given angle crisp.
export const creased = (geo: T.BufferGeometry, angle = .6) => toCreasedNormals(geo, angle)

// A closed outline from corner points [x, y, radius]: each corner is rounded with a small arc.
export function roundedOutline(corners: [number, number, number][], steps = 5) {
  const out: T.Vector2[] = [], n = corners.length
  for (let i = 0; i < n; i++) {
    const [x, y, r] = corners[i], p = new T.Vector2(x, y)
    const a = new T.Vector2(corners[(i + n - 1) % n][0], corners[(i + n - 1) % n][1]).sub(p), b = new T.Vector2(corners[(i + 1) % n][0], corners[(i + 1) % n][1]).sub(p)
    if (r <= 0) { out.push(p); continue }
    const half = Math.acos(T.MathUtils.clamp(a.clone().normalize().dot(b.clone().normalize()), -1, 1)) / 2
    const cut = Math.min(r / Math.tan(half), a.length() * .45, b.length() * .45)
    const from = p.clone().add(a.normalize().multiplyScalar(cut)), to = p.clone().add(b.normalize().multiplyScalar(cut))
    for (let k = 0; k <= steps; k++) {
      const t = k / steps
      // A quadratic curve through the corner is close enough to an arc at these sizes.
      out.push(new T.Vector2((1 - t) * (1 - t) * from.x + 2 * t * (1 - t) * p.x + t * t * to.x, (1 - t) * (1 - t) * from.y + 2 * t * (1 - t) * p.y + t * t * to.y))
    }
  }
  return out
}

// Seeded random numbers, so every build paints the same picture.
export function seeded(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// A sheet of rows x cols points. at(i, j) gives [position, texture coordinate, normal or null]; quads for which
// skip(i, j) is true are left out (an opening). Without normals the sheet is smoothed.
export function sheet(rows: number, cols: number, at: (i: number, j: number) => [V3, [number, number], V3 | null], skip?: (i: number, j: number) => boolean) {
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], index: number[] = []
  let given = true
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const [p, t, n] = at(i, j)
    pos.push(...p); uv.push(...t)
    if (n) nor.push(...n); else given = false
  }
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) {
    if (skip?.(i, j)) continue
    const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1
    index.push(a, c, b, b, c, d)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  if (given) g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); else g.computeVertexNormals()
  return g
}

// Turn every triangle to face the way its normals point, so a sheet built in any order lights from outside.
export function faceOut(geo: T.BufferGeometry) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), m = new T.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2)
    m.fromBufferAttribute(n, i).add(b.clone().fromBufferAttribute(n, i + 1)).add(c.clone().fromBufferAttribute(n, i + 2))
    b.fromBufferAttribute(p, i + 1)
    if (b.clone().sub(a).cross(c.clone().sub(a)).dot(m) >= 0) continue
    for (const name of ['position', 'normal', 'uv']) {
      const attr = g.attributes[name], size = attr.itemSize
      for (let k = 0; k < size; k++) { const keep = attr.getComponent(i + 1, k); attr.setComponent(i + 1, k, attr.getComponent(i + 2, k)); attr.setComponent(i + 2, k, keep) }
    }
  }
  return g
}
