import * as T from 'three'
import { lampLights } from '../../../../../../components/street/lamp-post'
import { cellUV, parts, sheet, type Parts, type V3 } from './canvas-lorry-kit'
import { groundShade } from './canvas-lorry-skins'
import { footRelief, lampCell, lampSkins } from './street-lamp-skins'

// A tall road lamp of the 1980s: a tubular steel column 9.5 m to the top of its sweep, a wide base compartment
// with a service door, a one-piece arm curving 2.4 m out over the road and a flat low-pressure sodium lantern.
// Brief: ../plan.ts. Origin: the foot of the column on the pavement; the arm points to -z.
// Source: the kind of lamp is read from the road photographs in words only; sizes are typical of the type, not
// measured. The lamp's number, the waiting plate and the bills are invented.
// Preview: ?preview=fable&object=street-lamp&view=front
const BASE = { radius: .105, top: 1.36 }, SHAFT = { foot: .072, top: .05, tip: .04 }

// The column's centre line above the base: straight up, then one long sweep out to the lantern. [z, y] pairs.
function centreLine() {
  const line: T.Vector2[] = []
  for (let i = 0; i <= 12; i++) line.push(new T.Vector2(0, BASE.top + .14 + i / 12 * (7.3 - BASE.top - .14)))
  const sweep = new T.CubicBezierCurve(new T.Vector2(0, 7.3), new T.Vector2(0, 9.05), new T.Vector2(-.85, 9.5), new T.Vector2(-2.4, 9.56))
  return line.concat(sweep.getPoints(30).slice(1))
}

// A round tube of changing radius along a line in the plane x 0.
function tubeAlong(line: T.Vector2[], radius: (t: number) => number, sides = 14) {
  const run = [0]
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + line[i].distanceTo(line[i - 1]))
  return sheet(line.length, sides + 1, (i, j) => {
    const p = line[i], along = line[Math.min(i + 1, line.length - 1)].clone().sub(line[Math.max(i - 1, 0)]).normalize()
    // In the plane the normal is the tangent turned a quarter; the ring's other axis is x.
    const a = j / sides * Math.PI * 2, r = radius(run[i] / run[line.length - 1]), nz = -along.y, ny = along.x
    const n: V3 = [Math.cos(a), Math.sin(a) * ny, Math.sin(a) * nz]
    return [[n[0] * r, p.y + n[1] * r, p.x + n[2] * r], [j / sides, run[i] / .8], n]
  })
}

// The lowest half metre, where the rust is: a fine mesh whose surface follows the heights painted for the foot,
// so that scabs swell, chips are steps down through the paint and bills have an edge, in the outline too.
// It is mapped like the lathe above it (u once round from +z toward +x, v over 1.5 m) and meets it flush.
const FOOT = .5
function foot() {
  const rows = 61, cols = 121
  const shape = sheet(rows, cols, (i, j) => {
    // Columns run backwards round the tube so that the faces look outward.
    const y = i / (rows - 1) * FOOT, u = 1 - j / (cols - 1), a = u * Math.PI * 2
    // No relief at the top edge, where the plain tube takes over, or it would show a step.
    const swell = footRelief(u, y / 1.5) * T.MathUtils.smoothstep(FOOT - y, 0, .03)
    const r = BASE.radius + .004 * (1 - T.MathUtils.smoothstep(y, 0, .03)) + swell
    return [[Math.sin(a) * r, y, Math.cos(a) * r], [u, y / 1.5], null]
  })
  shape.computeVertexNormals()
  // The first and last columns are the same line: give them the same normal so that no seam shows.
  const n = shape.attributes.normal
  for (let i = 0; i < rows; i++) {
    const a = i * cols, b = a + cols - 1, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), long = Math.hypot(x, y, z)
    n.setXYZ(a, x / long, y / long, z / long); n.setXYZ(b, x / long, y / long, z / long)
  }
  return shape
}

function column(k: Parts) {
  const s = lampSkins()
  // Base compartment and the swaged shoulder up to the shaft, turned in one piece. v runs 0 to 1 over 1.5 m.
  const profile = [[BASE.radius, FOOT], [BASE.radius, BASE.top], [BASE.radius - .012, BASE.top + .05], [SHAFT.foot + .004, BASE.top + .12], [SHAFT.foot, BASE.top + .14]]
  const base = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 24), at = base.attributes.position, uv = base.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setY(i, at.getY(i) / 1.5)
  k.put(s.base, base)
  k.put(s.base, foot())
  const line = centreLine()
  k.put(s.shaft, tubeAlong(line, t => t < .58 ? T.MathUtils.lerp(SHAFT.foot, SHAFT.top, t / .58) : T.MathUtils.lerp(SHAFT.top, SHAFT.tip, (t - .58) / .42)))
  // Where the arm section sleeves over the column: a collar with two set screws.
  k.put(s.shaft, new T.CylinderGeometry(SHAFT.top + .008, SHAFT.top + .01, .16, 14), [0, 7.2, 0])
  for (const a of [.6, 2.2]) k.put(s.plates, cellUV(new T.CylinderGeometry(.008, .008, .016, 6).rotateZ(Math.PI / 2), lampCell('dark')), [Math.cos(a) * (SHAFT.top + .012), 7.2, Math.sin(a) * (SHAFT.top + .012)], [0, -a, 0])
  // Cement collar where the column goes into the pavement, lumpy and a little off centre.
  const collar = new T.LatheGeometry([[.21, 0], [.17, .018], [.13, .026], [.0, .026]].map(([r, y]) => new T.Vector2(r, y)), 18), cp = collar.attributes.position
  for (let i = 0; i < cp.count; i++) { const a = Math.atan2(cp.getZ(i), cp.getX(i)), lump = 1 + .07 * Math.sin(a * 3 + 1) + .04 * Math.sin(a * 7); cp.setX(i, cp.getX(i) * lump + .008); cp.setZ(i, cp.getZ(i) * lump) }
  collar.computeVertexNormals()
  const cuv = collar.attributes.uv
  for (let i = 0; i < cuv.count; i++) cuv.setXY(i, cp.getX(i) * 2 + .5, cp.getZ(i) * 2 + .5)
  k.put(s.plates, cellUV(collar, lampCell('concrete')))
  return line[line.length - 1]
}

// The service door on the side away from oncoming traffic (-x): a curved lid standing a little proud of the
// base, a dark joint all round it, a lock boss with a three-cornered key hole near the top and a stop at the foot.
function door(k: Parts) {
  const s = lampSkins(), R = BASE.radius, mid = .78, high = .58, half = .62
  const arc = (r: number, spread: number, h: number) => new T.CylinderGeometry(r, r, h, 10, 1, false, -Math.PI / 2 - spread, spread * 2)
  k.put(s.plates, cellUV(arc(R + .0015, half + .05, high + .03), lampCell('dark')), [0, mid, 0])
  const lid = arc(R + .0045, half, high), uv = lid.attributes.uv
  // The lid takes its paint from the same picture as the base, a part with no bills on it.
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .58 + uv.getX(i) * .2, .28 + uv.getY(i) * .34)
  k.put(s.base, lid, [0, mid, 0])
  k.put(s.shaft, new T.CylinderGeometry(.017, .019, .008, 12).rotateZ(Math.PI / 2), [-R - .008, mid + high / 2 - .07, 0])
  k.put(s.plates, cellUV(new T.CylinderGeometry(.008, .008, .004, 3).rotateZ(Math.PI / 2), lampCell('dark')), [-R - .013, mid + high / 2 - .07, 0])
  k.put(s.shaft, new T.BoxGeometry(.01, .025, .05), [-R - .006, mid - high / 2 - .028, 0])
}

// The yellow waiting plate, facing the traffic that comes along the kerb lane from +x: a pressed sheet with a
// turned edge on two channel brackets, each held to the shaft by a steel band and its buckle.
function signPlate(k: Parts) {
  const s = lampSkins(), y = 2.62, r = T.MathUtils.lerp(SHAFT.foot, SHAFT.top, (y - 1.5) / 6) + .001, out = r + .034
  k.put(s.plates, cellUV(new T.PlaneGeometry(.3, .45).rotateY(Math.PI / 2), lampCell('plate')), [out + .0022, y, 0])
  k.put(s.plates, cellUV(new T.BoxGeometry(.004, .45, .3), lampCell('back')), [out, y, 0])
  for (const dy of [-.15, .15]) {
    k.put(s.plates, cellUV(new T.BoxGeometry(.03, .035, .24), lampCell('back')), [out - .017, y + dy, 0])
    k.put(s.shaft, new T.CylinderGeometry(r + .003, r + .003, .019, 16, 1, true), [0, y + dy, 0])
    k.put(s.plates, cellUV(new T.BoxGeometry(.022, .024, .018), lampCell('back')), [-r - .008, y + dy, .01])
  }
  // The lamp's own number, painted on a panel that wraps the base, facing the pavement (+z).
  const panel = new T.CylinderGeometry(BASE.radius + .0012, BASE.radius + .0012, .13, 8, 1, true, -.38, .76)
  k.put(s.plates, cellUV(panel, lampCell('number')), [0, 1.22, 0])
}

// The lantern: a long shallow canopy of cast aluminium, the control gear under a tray at the column end, and a
// clear ribbed bowl over the sodium tube. Built along -z from its spigot, then tipped up five degrees.
function lantern(tip: T.Vector2) {
  const s = lampSkins(), k = parts(), long = 1.04, wide = .27
  // Half of a squared-off ellipsoid: the canopy above the joint, the tray and bowl below it.
  const shell = (rx: number, ry: number, rz: number, upper: boolean, square = .55) => {
    const g = new T.SphereGeometry(1, 20, 8, 0, Math.PI * 2, upper ? 0 : Math.PI / 2, Math.PI / 2), p = g.attributes.position
    const soft = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
    for (let i = 0; i < p.count; i++) p.setXYZ(i, soft(p.getX(i), square) * rx, soft(p.getY(i), upper ? .7 : .8) * ry, soft(p.getZ(i), square) * rz)
    g.computeVertexNormals()
    return g
  }
  k.put(s.canopy, shell(wide / 2, .085, long / 2, true), [0, 0, -long / 2])
  k.put(s.canopy, shell(wide / 2 - .012, .05, .17, false, .5), [0, -.004, -.19])
  k.put(s.plates, cellUV(new T.CylinderGeometry(1, 1, .012, 24).scale(wide / 2 - .01, 1, long / 2 - .02), lampCell('dark')), [0, -.004, -long / 2])
  k.put(s.bowl, shell(wide / 2 - .016, .105, .33, false, .62), [0, -.008, -.68])
  // The tube lies along the bowl in its two spring holders.
  k.put(s.tube, new T.CylinderGeometry(.027, .027, .5, 12).rotateX(Math.PI / 2), [0, -.045, -.68])
  for (const z of [-.45, -.91]) k.put(s.plates, cellUV(new T.BoxGeometry(.07, .06, .02), lampCell('back')), [0, -.03, z])
  // Spigot socket with two clamp bolts, and a toggle catch each side of the bowl.
  k.put(s.canopy, new T.CylinderGeometry(.052, .056, .16, 14).rotateX(Math.PI / 2), [0, -.012, .05])
  for (const x of [-.03, .03]) k.put(s.plates, cellUV(new T.CylinderGeometry(.008, .008, .02, 6), lampCell('dark')), [x, .042, .05])
  for (const x of [-1, 1]) k.put(s.plates, cellUV(new T.BoxGeometry(.012, .045, .03), lampCell('back')), [x * (wide / 2 - .006), -.012, -.68])
  const g = k.finish('street-lamp-lantern')
  g.position.set(0, tip.y, tip.x - .1)
  g.rotation.x = -.09
  return g
}

export function build(): T.Object3D {
  const k = parts(), s = lampSkins()
  const tip = column(k)
  door(k)
  signPlate(k)
  const g = k.finish('street-lamp')
  g.add(lantern(tip))
  // The damp, fouled ring round the foot.
  const shade = new T.Mesh(new T.PlaneGeometry(.9, .9).rotateX(-Math.PI / 2), groundShade())
  shade.position.y = .011
  // At night: a pool of sodium light on the road below the lantern, and one real light so nearby things take the
  // glow. Both are driven by the shared lamp level, like the road's other lamps.
  const pool = new T.Mesh(new T.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), s.pool)
  pool.position.set(0, .013, tip.x - .7)
  pool.renderOrder = 3
  const bulb = new T.PointLight('#ffb060', 0, 18, 1.7)
  bulb.position.set(0, tip.y - .4, tip.x - .7)
  lampLights.push(bulb)
  g.add(shade, pool, bulb)
  return g
}
