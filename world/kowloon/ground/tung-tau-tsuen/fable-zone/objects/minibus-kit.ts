import * as T from 'three'
import type { XYZ } from './lot-9-kit'

// The form of the minibus and the tools that lay panels on it. Metres; the bus stands on the ground with its middle
// at the origin and its nose toward -x. The kerb (door) side is +z, the driver's side -z.
// Sizes follow the Toyota Coaster of 1982 to 1992 in its short form: 6.2 m long, 2 m wide, 3.2 m wheelbase.
export type P2 = [number, number]
export type Place = (a: number, b: number, out?: number) => XYZ
export type Px = (p: XYZ, a: number, b: number) => P2
export const LONG = 6.2, HALF = LONG / 2, HW = 1, TOPW = .94
export const SILL = .4, ARCH_TOP = .92, BELT = 1.3, WIN0 = 1.37, WIN1 = 2.16, GUTTER = 2.3, ROOF = .2
export const AXLES = [-2.05, 1.15], WHEEL = .37, ARCH = .47, FLOOR = .76
// The windscreen leans back by this much for each metre it rises.
export const RAKE = .4

// Half the width of the body at a height: upright to the waist, then leaning in to the gutter.
export const hw = (y: number) => y <= BELT ? HW : HW - (y - BELT) / (GUTTER - BELT) * (HW - TOPW)
const noseX = (y: number) => -HALF + (y <= BELT ? (BELT - y) * .035 : (y - BELT) * RAKE)
const tailX = (y: number) => HALF - (y <= BELT ? (BELT - y) * .02 : (y - BELT) * .07)

// Each end of the body is bowed in plan and runs into the sides through a round corner. u goes across the end from
// -1 (where it meets the driver's side) to 1 (the kerb side); the bowed middle takes |u| up to UC.
export const UC = .78
const ends = { front: { corner: .2, bow: .1 }, rear: { corner: .14, bow: .05 } }
// Where the bow hands over to the corner, so that the two meet without a crease.
function join(w: number, corner: number, bow: number) {
  let zj = w - corner, a0 = 0
  for (let i = 0; i < 6; i++) { a0 = Math.atan(2 * bow / zj); zj = w - corner + corner * Math.sin(a0) }
  return { zj, a0 }
}
// A point of an end wall, pushed `out` along the wall's own normal in plan. Also gives that normal's turn about y.
export function endPoint(front: boolean, u: number, y: number, out = 0): { p: XYZ, yaw: number } {
  const { corner, bow } = front ? ends.front : ends.rear, w = hw(y), { zj, a0 } = join(w, corner, bow)
  const au = Math.min(1, Math.abs(u)), s = u < 0 ? -1 : 1
  let z: number, d: number, a: number
  if (au <= UC) { z = au / UC * zj; d = bow * (z / zj) ** 2; a = Math.atan(2 * bow * z / (zj * zj)) }
  else { a = a0 + (au - UC) / (1 - UC) * (Math.PI / 2 - a0); z = zj - corner * Math.sin(a0) + corner * Math.sin(a); d = bow + corner * Math.cos(a0) - corner * Math.cos(a) }
  z += Math.sin(a) * out; d -= Math.cos(a) * out
  const x = front ? noseX(y) + d : tailX(y) - d
  // A thing that faces +z when unturned is turned by yaw to face out of the wall.
  return { p: [x, y, s * z], yaw: front ? -Math.PI / 2 - s * a : Math.PI / 2 + s * a }
}
export const front: Place = (u, y, out = 0) => endPoint(true, u, y, out).p
export const rear: Place = (u, y, out = 0) => endPoint(false, u, y, out).p
// Where the side walls begin and end at a height.
export const frontEdge = (y: number) => endPoint(true, 1, y).p[0]
export const rearEdge = (y: number) => endPoint(false, 1, y).p[0]

// The side walls. Panels are drawn in plain (x, y), but the front window's leading edge leans with the windscreen
// pillar: FRONT and BACK stand for the wall's own ends, and x between FRONT and LEAN is sheared to suit.
export const FRONT = -9, BACK = 9, LEAN = -2.66, UPRIGHT = -1.62
function sideX(x: number, y: number) {
  if (x === FRONT) return frontEdge(y)
  if (x === BACK) return rearEdge(y)
  if (x >= UPRIGHT) return x
  const lean = LEAN + Math.max(0, y - WIN0) * RAKE
  if (x <= LEAN) return frontEdge(y) + (lean - frontEdge(y)) * Math.max(0, (x + 2.9) / (LEAN + 2.9))
  return lean + (UPRIGHT - lean) * (x - LEAN) / (UPRIGHT - LEAN)
}
export const side = (s: number): Place => (x, y, out = 0) => [sideX(x, y), y, s * (hw(y) + out)]

// The outline of the body at the gutter, as a closed ring of points all round, pushed out or raised as asked.
export function gutterRing(out = 0, y = GUTTER) {
  const ring: XYZ[] = [], n = 22, m = 10
  for (let i = 0; i <= n; i++) ring.push(front(-1 + 2 * i / n, y, out))
  for (let i = 1; i < m; i++) { const x = frontEdge(y) + (rearEdge(y) - frontEdge(y)) * i / m; ring.push([x, y, hw(y) + out]) }
  for (let i = 0; i <= n; i++) ring.push(rear(1 - 2 * i / n, y, out))
  for (let i = 1; i < m; i++) { const x = rearEdge(y) + (frontEdge(y) - rearEdge(y)) * i / m; ring.push([x, y, -hw(y) - out]) }
  return ring
}

// The point every outside face of the bus looks away from: the nearest point of its spine.
const spine = (p: T.Vector3) => new T.Vector3(T.MathUtils.clamp(p.x, -2.2, 2.2), Math.min(p.y, 1.5), 0)
type Facing = { toward?: XYZ, away?: XYZ }
// Wind every triangle to face out of the bus (or toward / away from a given point) and give it smooth normals.
export function faced(shape: T.BufferGeometry, facing: Facing = {}, smooth = true) {
  const geo = shape.index ? shape.toNonIndexed() : shape, at = geo.getAttribute('position'), uv = geo.getAttribute('uv')
  const p = [new T.Vector3(), new T.Vector3(), new T.Vector3()], n = new T.Vector3(), mid = new T.Vector3()
  for (let i = 0; i < at.count; i += 3) {
    p.forEach((v, k) => v.fromBufferAttribute(at, i + k))
    n.crossVectors(p[1].clone().sub(p[0]), p[2].clone().sub(p[0]))
    mid.copy(p[0]).add(p[1]).add(p[2]).divideScalar(3)
    const ref = facing.toward ? new T.Vector3(...facing.toward).sub(mid) : mid.clone().sub(facing.away ? new T.Vector3(...facing.away) : spine(mid))
    if (n.dot(ref) >= 0) continue
    const [x, y, z, u, v] = [at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1), uv.getX(i + 1), uv.getY(i + 1)]
    at.setXYZ(i + 1, at.getX(i + 2), at.getY(i + 2), at.getZ(i + 2)); uv.setXY(i + 1, uv.getX(i + 2), uv.getY(i + 2))
    at.setXYZ(i + 2, x, y, z); uv.setXY(i + 2, u, v)
  }
  geo.computeVertexNormals()
  if (smooth) weld(geo)
  return geo
}
// Average the normals of corners that share a place, so a curved panel shades as one surface.
function weld(geo: T.BufferGeometry) {
  const at = geo.getAttribute('position'), nor = geo.getAttribute('normal'), sums = new Map<string, T.Vector3>(), keys: string[] = []
  for (let i = 0; i < at.count; i++) {
    const key = Math.round(at.getX(i) * 2000) + ',' + Math.round(at.getY(i) * 2000) + ',' + Math.round(at.getZ(i) * 2000)
    keys.push(key)
    const sum = sums.get(key) ?? new T.Vector3()
    sums.set(key, sum.add(new T.Vector3(nor.getX(i), nor.getY(i), nor.getZ(i))))
  }
  for (let i = 0; i < at.count; i++) { const n = sums.get(keys[i])!.clone().normalize(); nor.setXYZ(i, n.x, n.y, n.z) }
}

// Evenly spaced cuts from one value to another.
export const cuts = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n)
export type Hole = [number, number, number, number]
const inside = (a: number, b: number, [a0, b0, a1, b1]: Hole) => a > a0 && a < a1 && b > b0 && b < b1

// A panel as a grid of cells over the cuts `as` by `bs`, leaving out the cells that fall in a hole (a0, b0, a1, b1).
// The edges of the holes must be among the cuts. `px` finds the texture of each point; without it the panel is plain.
export function grid(as: number[], bs: number[], place: Place, px: Px | null, size = 1024, holes: Hole[] = [], out = 0, facing: Facing = {}) {
  const pos: number[] = [], uvs: number[] = []
  const corner = (a: number, b: number) => { const p = place(a, b, out), t = px ? px(p, a, b) : [0, 0]; pos.push(...p); uvs.push(t[0] / size, 1 - t[1] / size) }
  for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < bs.length - 1; j++) {
    if (holes.some(h => inside((as[i] + as[i + 1]) / 2, (bs[j] + bs[j + 1]) / 2, h))) continue
    corner(as[i], bs[j]); corner(as[i + 1], bs[j]); corner(as[i + 1], bs[j + 1])
    corner(as[i], bs[j]); corner(as[i + 1], bs[j + 1]); corner(as[i], bs[j + 1])
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  return faced(geo, facing)
}

// A closed outline through the points with its corners eased, as a run of points close enough to follow a curve.
export function rounded(points: P2[], r: number, step = .12): P2[] {
  const out: P2[] = [], n = points.length
  for (let i = 0; i < n; i++) {
    const b = new T.Vector2(...points[i]), a = new T.Vector2(...points[(i + n - 1) % n]).sub(b), c = new T.Vector2(...points[(i + 1) % n]).sub(b)
    const from = b.clone().add(a.clone().setLength(r)), to = b.clone().add(c.clone().setLength(r))
    for (let k = 0; k <= 5; k++) { const t = k / 5, q = from.clone().multiplyScalar((1 - t) ** 2).add(b.clone().multiplyScalar(2 * t * (1 - t))).add(to.clone().multiplyScalar(t * t)); out.push([q.x, q.y]) }
    const next = new T.Vector2(...points[(i + 1) % n]).add(b.clone().sub(new T.Vector2(...points[(i + 1) % n])).setLength(r)), run = to.distanceTo(next), parts = Math.floor(run / step)
    for (let k = 1; k < parts; k++) { const q = to.clone().lerp(next, k / parts); out.push([q.x, q.y]) }
  }
  return out
}
// The same outline made larger (or smaller) all round.
export const grown = (points: P2[], by: number): P2[] => {
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length, cy = points.reduce((s, p) => s + p[1], 0) / points.length
  return points.map(([x, y]) => [x + Math.sign(x - cx) * by, y + Math.sign(y - cy) * by])
}

// A flat drawing (an outline and holes) lifted onto the bus by `place`.
export function sheet(outline: P2[] | T.Shape, holes: P2[][], place: Place, px: Px | null, size = 1024, out = 0, facing: Facing = {}) {
  const shape = outline instanceof T.Shape ? outline : new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
  for (const hole of holes) shape.holes.push(new T.Path(hole.map(([x, y]) => new T.Vector2(x, y))))
  const geo = new T.ShapeGeometry(shape, 8), at = geo.getAttribute('position'), uv = geo.getAttribute('uv')
  for (let i = 0; i < at.count; i++) {
    const a = at.getX(i), b = at.getY(i), p = place(a, b, out), t = px ? px(p, a, b) : [0, 0]
    at.setXYZ(i, ...p); uv.setXY(i, t[0] / size, 1 - t[1] / size)
  }
  return faced(geo, facing)
}

// A skin stretched over rings of points (each ring closed, all of one length), from the first ring to the last.
export function loft(rings: XYZ[][], px: ((p: XYZ) => P2) | null, size = 1024, closed = true) {
  const pos: number[] = [], uvs: number[] = [], n = rings[0].length
  const corner = (p: XYZ) => { const t = px ? px(p) : [0, 0]; pos.push(...p); uvs.push(t[0] / size, 1 - t[1] / size) }
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = rings[k][i], b = rings[k][(i + 1) % n], c = rings[k + 1][(i + 1) % n], d = rings[k + 1][i]
    corner(a); corner(b); corner(c); corner(a); corner(c); corner(d)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  return geo
}

// A block with eased edges: seat cushions, the dash, lamp housings.
export function soft(w: number, h: number, d: number, r: number) {
  const shape = new T.Shape(rounded([[-w / 2 + r, -h / 2 + r], [w / 2 - r, -h / 2 + r], [w / 2 - r, h / 2 - r], [-w / 2 + r, h / 2 - r]], r * .9, 9).filter((_, i) => i % 2 === 0).map(([x, y]) => new T.Vector2(x, y)))
  const geo = new T.ExtrudeGeometry(shape, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 3 })
  return geo.translate(0, 0, -d / 2 + r)
}

// A band of even width round a closed outline, lifted onto the bus: the rubber round a window. It is built as a
// strip, point for point, so that no long triangle cuts across a curved wall.
export function rim(inner: P2[], wide: number, place: Place, out = 0) {
  const n = inner.length, cx = inner.reduce((s, q) => s + q[0], 0) / n, cy = inner.reduce((s, q) => s + q[1], 0) / n
  const outer = inner.map(([x, y], i): P2 => {
    const a = inner[(i + n - 1) % n], c = inner[(i + 1) % n], t = new T.Vector2(c[0] - a[0], c[1] - a[1]).normalize(), normal = new T.Vector2(t.y, -t.x)
    if (normal.dot(new T.Vector2(x - cx, y - cy)) < 0) normal.negate()
    return [x + normal.x * wide, y + normal.y * wide]
  })
  return faced(loft([inner.map(([a, b]) => place(a, b, out)), outer.map(([a, b]) => place(a, b, out))], null))
}
