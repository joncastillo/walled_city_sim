import * as T from 'three'
import { cellUV, sheet, type Parts, type V3 } from './canvas-lorry-kit'

// Shapes that the motorbike, the bicycles and the handcart share: a wire-spoked wheel, a roller chain, toothed
// wheels, lofted pressed-steel bodies and mudguards. Wheels and chains lie in the x-y plane with the axle along z.

// A thin straight wire with no end caps (spokes, basket wire).
export function wire(k: Parts, m: T.Material, a: V3, b: V3, r = .0011, sides = 3) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b), long = from.distanceTo(to)
  const g = new T.CylinderGeometry(r, r, long, sides, 1, true)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize()))
  return k.put(m, g, from.lerp(to, .5).toArray() as V3)
}

// A round bar between two points whose picture is one cell of a sheet (the kit's rod tiles its picture instead).
export function bar(k: Parts, m: T.Material, cell: number[], a: V3, b: V3, r: number, sides = 10, r2 = r) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b), long = from.distanceTo(to)
  const g = cellUV(new T.CylinderGeometry(r2, r, long, sides, 1), cell)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize()))
  return k.put(m, g, from.lerp(to, .5).toArray() as V3)
}

// A label wrapped part of the way round a tube that runs from a to b in the x-y plane, on its +z or -z side. Its
// picture reads along the tube, upright from that side.
export function sleeve(k: Parts, m: T.Material, cell: number[], a: V3, b: V3, r: number, facing: 1 | -1, sweep = 1.8) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b), long = from.distanceTo(to)
  const g = new T.CylinderGeometry(r, r, long, 8, 1, true, facing > 0 ? -sweep / 2 : Math.PI - sweep / 2, sweep), uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) { const round = uv.getX(i), along = uv.getY(i); uv.setXY(i, facing > 0 ? along : 1 - along, facing > 0 ? 1 - round : round) }
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize()))
  return k.put(m, cellUV(g, cell), from.lerp(to, .5).toArray() as V3)
}

// A strap, rope or cable through points, showing one cell of a sheet again and again along its length (each
// repeat mirrored, so no seam shows). repeat: metres of rope to one picture.
export function cord(k: Parts, m: T.Material, cell: number[], points: V3[], r: number, sides = 6, tension = .3, repeat = .08, closed = false) {
  const g = k.pipe(m, points, r, sides, tension, repeat, closed, Math.max(.008, r * 2.5)), uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) { const u = uv.getX(i) % 2, back = u > 1 ? 2 - u : u; uv.setXY(i, cell[0] + (cell[2] - cell[0]) * back, cell[1] + (cell[3] - cell[1]) * uv.getY(i)) }
  return g
}

// A box whose every face shows one cell of a sheet.
export const block = (k: Parts, m: T.Material, cell: number[], at: V3, size: V3, turn: V3 = [0, 0, 0]) => k.put(m, cellUV(new T.BoxGeometry(...size), cell), at, turn)

// r: outer radius of the tyre; tyre: radius of its section; half: half the rim's width; flange, span, barrel: the
// hub's flange radius, the distance between flanges and the radius of its body; tread: repeats of the tread picture.
export type Wheel = { r: number, tyre: number, half: number, flange: number, span: number, barrel: number, spokes: number, tread: number }
type WheelSkins = { tyre: T.Material, rim: T.Material, spoke: T.Material, hub: T.Material }

export function spokedWheel(k: Parts, skin: WheelSkins, w: Wheel, at: V3) {
  const [x, y, z] = at, t = w.tyre, mid = w.r - t, section: T.Vector2[] = []
  for (let i = 0; i <= 8; i++) { const a = (-140 + i * 35) * Math.PI / 180; section.push(new T.Vector2(mid + t * Math.cos(a), t * Math.sin(a))) }
  const tyre = new T.LatheGeometry(section, 44), uv = tyre.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w.tread, uv.getY(i))
  k.put(skin.tyre, tyre.rotateX(Math.PI / 2), at)
  // The rim: two raised edges holding the tyre and a well where the spoke nipples sit.
  const bead = w.r - 2 * t + .005, h = w.half
  const rim = new T.LatheGeometry([[bead + .007, -h], [bead - .003, -h * .9], [bead - .011, -h * .35], [bead - .011, h * .35], [bead - .003, h * .9], [bead + .007, h]].map(([r, a]) => new T.Vector2(r, a)), 44)
  k.put(skin.rim, rim.rotateX(Math.PI / 2), at)
  const along = (r: number, len: number, sides = 14) => new T.CylinderGeometry(r, r, len, sides).rotateX(Math.PI / 2)
  k.put(skin.hub, along(w.barrel, w.span + .012), at)
  for (const s of [-1, 1]) {
    k.put(skin.hub, along(w.flange, .003, 18), [x, y, z + s * w.span / 2])
    k.put(skin.rim, along(.0085, .008, 6), [x, y, z + s * (w.span / 2 + .034)])
  }
  k.put(skin.rim, along(.0045, w.span + .07, 8), at)
  // Spokes leave each flange at a slant, alternately leading and trailing, and cross three others on the way out.
  const n = w.spokes, reach = bead - .011, lead = Math.PI * 12 / n
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, side = i % 2 ? 1 : -1, b = a + (i % 4 < 2 ? lead : -lead)
    wire(k, skin.spoke, [x + w.flange * .93 * Math.cos(b), y + w.flange * .93 * Math.sin(b), z + side * w.span / 2], [x + reach * Math.cos(a), y + reach * Math.sin(a), z + side * .004])
  }
  // The valve.
  wire(k, skin.rim, [x + reach * Math.cos(1.1), y + reach * Math.sin(1.1), z], [x + (reach - .03) * Math.cos(1.1), y + (reach - .03) * Math.sin(1.1), z], .003, 5)
}

// A roller chain round a front and a rear toothed wheel, each [x, y, pitch radius]: a link every half inch, wide
// outer plates and narrow inner ones in turn, the slack lower run hanging by sag.
export function chain(k: Parts, m: T.Material, cell: number[], front: V3, rear: V3, z: number, sag = .01) {
  const [fx, fy, fr] = front, [rx, ry, rr] = rear, d = Math.hypot(fx - rx, fy - ry), phi = Math.atan2(fy - ry, fx - rx), gamma = Math.acos((rr - fr) / d)
  const pts: T.Vector2[] = []
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
    const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / .004))
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(new T.Vector2(cx + r * Math.cos(a), cy + r * Math.sin(a))) }
  }
  arc(fx, fy, fr, phi + gamma, phi - gamma)
  const low0 = pts[pts.length - 1].clone(), low1 = new T.Vector2(rx + rr * Math.cos(phi - gamma), ry + rr * Math.sin(phi - gamma))
  for (let i = 1; i < 24; i++) { const t = i / 24; pts.push(low0.clone().lerp(low1, t).add(new T.Vector2(0, -sag * 4 * t * (1 - t)))) }
  arc(rx, ry, rr, phi - gamma, phi + gamma - Math.PI * 2)
  pts.push(pts[0].clone())
  const pitch = .0127
  let carry = 0, link = 0
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], len = a.distanceTo(b), turn = Math.atan2(b.y - a.y, b.x - a.x)
    let s = carry
    for (; s < len; s += pitch) {
      const p = a.clone().lerp(b, s / len), outer = link++ % 2 === 0
      block(k, m, cell, [p.x, p.y, z], [pitch * (outer ? 1.3 : .85), outer ? .0088 : .0074, outer ? .0078 : .0046], [0, 0, turn])
    }
    carry = s - len
  }
}

// A flat toothed wheel about the origin, its axle along z, with a ring of round lightening holes if asked.
export function toothed(teeth: number, r: number, thick: number, holes = 0, holeAt = 0, holeR = 0, bore = 0) {
  const s = new T.Shape()
  for (let i = 0; i < teeth * 4; i++) {
    const a = i / (teeth * 4) * Math.PI * 2, rad = i % 4 < 2 ? r + .0035 : r - .0035
    if (i) s.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); else s.moveTo(Math.cos(a) * rad, Math.sin(a) * rad)
  }
  s.closePath()
  const hole = (x: number, y: number, rad: number) => { const h = new T.Path(); h.absarc(x, y, rad, 0, Math.PI * 2, true); s.holes.push(h) }
  for (let i = 0; i < holes; i++) hole(Math.cos(i / holes * Math.PI * 2) * holeAt, Math.sin(i / holes * Math.PI * 2) * holeAt, holeR)
  if (bore) hole(0, 0, bore)
  return new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -thick / 2)
}

// A pressed or cast body drawn through stations along a path in the x-y plane: [x, y, half width (along z), half
// height (square to the path), squareness]. Squareness 2 is an ellipse; more is boxier. The skin's picture runs
// u along the path and v round it, starting underneath.
export type Station = [number, number, number, number, number?]
export function loft(stations: Station[], sub = 4, around = 16) {
  const path = new T.CatmullRomCurve3(stations.map(s => new T.Vector3(s[0], s[1], 0)), false, 'catmullrom', .5)
  const size = new T.CatmullRomCurve3(stations.map(s => new T.Vector3(s[2], s[3], s[4] ?? 2.4)), false, 'catmullrom', .5)
  const rows = (stations.length - 1) * sub + 1
  const soft = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
  return sheet(rows, around + 1, (i, j) => {
    const t = i / (rows - 1), p = path.getPoint(t), tan = path.getTangent(t), s = size.getPoint(t), a = -Math.PI / 2 + j / around * Math.PI * 2, e = 2 / Math.max(1.2, s.z)
    const up = soft(Math.sin(a), e) * Math.max(0, s.y), out = soft(Math.cos(a), e) * Math.max(0, s.x)
    return [[p.x - tan.y * up, p.y + tan.x * up, out], [t, j / around], null]
  })
}

// A mudguard: a strip bent round a wheel centre from angle a0 to a1 (radians from +x), its section given as
// [distance across, distance out from radius r]. Picture: u along the strip, v across.
export function guard(cx: number, cy: number, r: number, a0: number, a1: number, section: [number, number][], steps = 30) {
  return sheet(steps + 1, section.length, (i, j) => {
    const a = a0 + (a1 - a0) * i / steps, rad = r + section[j][1]
    return [[cx + rad * Math.cos(a), cy + rad * Math.sin(a), section[j][0]], [i / steps, j / (section.length - 1)], null]
  })
}

// Stretch a picture's coordinates, so a tiling paint keeps its scale on a lofted part.
export function scaleUV(geo: T.BufferGeometry, su: number, sv: number) {
  const uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv)
  return geo
}

// A coil spring between two points.
export function coil(k: Parts, m: T.Material, a: V3, b: V3, r: number, turns: number, gauge: number) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b), axis = to.clone().sub(from), long = axis.length()
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize()), pts: V3[] = [], n = Math.round(turns * 8)
  for (let i = 0; i <= n; i++) { const t = i / n, ang = t * turns * Math.PI * 2; pts.push(new T.Vector3(Math.cos(ang) * r, t * long, Math.sin(ang) * r).applyQuaternion(q).add(from).toArray() as V3) }
  return k.pipe(m, pts, gauge, 4, .5, .25, false, Math.hypot(turns * Math.PI * 2 * r, long) / (turns * 7))
}

// Put every mesh of a finished group into a collector, moved by a matrix: so a part built in its own space (a
// steered front end, a whole leaning bicycle) still ends up in one mesh a material.
export function bake(k: Parts, g: T.Object3D, m: T.Matrix4) {
  g.updateMatrixWorld(true)
  g.traverse(o => {
    const mesh = o as T.Mesh
    if (mesh.isMesh) k.put(mesh.material as T.Material, mesh.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(m, mesh.matrixWorld)))
  })
}

// A turn about a line through a point.
export function turnAbout(point: V3, axis: V3, angle: number) {
  const p = new T.Vector3(...point)
  return new T.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new T.Matrix4().makeRotationAxis(new T.Vector3(...axis).normalize(), angle)).multiply(new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z))
}
