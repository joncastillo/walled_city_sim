import * as T from 'three'
import { lampLights } from '../../../../../../components/street/lamp-post'
import { cellUV, parts, sheet, type Parts, type V3 } from './canvas-lorry-kit'
import { groundShade } from './canvas-lorry-skins'
import { lantern } from './street-lamp-lantern'
import { footRelief, lampCell, lampSkins } from './street-lamp-skins'

// A tall road lamp of the 1980s: a tubular steel column 9.5 m to the top of its sweep, a wide base compartment
// with a service door, a one-piece arm curving 2.4 m out over the road and a flat low-pressure sodium lantern
// (street-lamp-lantern.ts).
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

// The newest bill on the column, a sheet of thin paper pasted on the side toward the shops and the road's east:
// it follows the tube, cockles a little, and its top corner has come away and curled over, showing its blank back.
// It lies where the base picture has the paste for it: from 0.83 to 1.05 m, a fifth of the way round.
function bill(k: Parts) {
  const s = lampSkins(), n = 14
  const leaf = (back: boolean) => sheet(n + 1, n + 1, (i, j) => {
    // The printed side's columns run backwards round the tube so that it faces outward.
    const across = back ? j / n : 1 - j / n, up = i / n
    // How far this spot has peeled: nothing over most of the sheet, 3 cm at the top corner.
    const peel = T.MathUtils.smoothstep((across + up) / 2, .7, 1) ** 1.4
    const cockle = .0007 * (1 + Math.sin(across * 17 + up * 5) * Math.sin(up * 23))
    const a = (52 + across * 104) / 512 * Math.PI * 2 - peel * .1, r = BASE.radius + .0006 + cockle + peel * .03 + (back ? -.0003 : 0)
    return [[Math.sin(a) * r, 1.05 - (1 - up) * .22 - peel * .035 + across * .004, Math.cos(a) * r], back ? [.02, .02] : [across, up], null]
  })
  k.put(s.bill, leaf(false))
  k.put(s.bill, leaf(true))
}

export function build(): T.Object3D {
  const k = parts(), s = lampSkins()
  const tip = column(k)
  door(k)
  signPlate(k)
  bill(k)
  const g = k.finish('street-lamp')
  // The lantern sits on the end of the arm, tipped up five degrees.
  const head = lantern()
  head.position.set(0, tip.y + .008, tip.x - .1)
  head.rotation.x = -.09
  g.add(head)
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
