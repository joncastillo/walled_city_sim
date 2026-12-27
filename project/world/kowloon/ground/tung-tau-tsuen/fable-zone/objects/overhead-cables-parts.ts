import * as T from 'three'
import type { Kit, Tint, XYZ } from './lot-7-kit'
import { iron, matte, SHADE, shadeFilm } from './lot-7-paint'
import { FACE, faces, tubeLight } from './overhead-cables-paint'
import { rnd } from './roofscape-parts'

// The small electrical fittings of a Kowloon street front in 1989 and the cables between them. Units are metres;
// fronts face -z. Sizes are those of common fittings of the time, judged by eye; none is copied from a record.
const GALV = '#8f918a', RUST = '#6e4a34'
// Sheathing of the time: black and grey PVC, old red and green cores, a cream aerial flat-twin gone yellow.
export const SHEATHS = ['#1f1e1c', '#262422', '#2d2b28', '#3a3936', '#55534e', '#1c1b1a', '#5a2a22', '#c9c2a4', '#2c3a30', '#6a685f']

// The line a cable takes through its hooks: it sags between each pair, more on a long span than a short one.
export function slung(nodes: XYZ[], sag: number, each = 7): XYZ[] {
  const out: XYZ[] = [nodes[0]]
  for (let n = 0; n < nodes.length - 1; n++) {
    const a = nodes[n], b = nodes[n + 1], long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), drop = Math.min(sag, long * .055)
    const steps = Math.max(2, Math.min(each, Math.round(long * 3)))
    // The steps are short at both ends so that the cable turns over each hook in a tight curve, not a corner.
    for (let i = 1; i <= steps; i++) {
      const even = i / steps, t = long > .6 ? even + Math.sin(even * Math.PI * 2) * -.07 : even
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * drop, a[2] + (b[2] - a[2]) * t])
    }
  }
  return out
}

// One cable through points.
export function strand(k: Kit, points: XYZ[], radius: number, tint: Tint, sides = 5) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'centripetal')
  // Rings are placed by point, not by length: one on every point and one between each pair. So the short steps
  // beside a hook get as many rings as the long ones, and the turn over the hook comes out round.
  curve.getPointAt = (u, target) => curve.getPoint(u, target)
  curve.getTangentAt = (u, target) => curve.getTangent(u, target)
  k.solid(matte(), new T.TubeGeometry(curve, (points.length - 1) * 2, radius, sides, false), tint)
}

// A bundle of cables along a line: each strand keeps its own place in the bundle, wanders a little, and one or
// two hang looser than the rest. Tape or wire ties it every half metre or so.
export function bundle(k: Kit, line: XYZ[], count: number, seed: number, thick = 1) {
  const r = rnd(seed)
  let widest = 0
  for (let s = 0; s < count; s++) {
    const radius = (.0038 + r() * r() * .0062) * thick, ring = s === 0 ? 0 : .007 + Math.sqrt(s) * .0068 * thick, turn = s * 2.4, loose = r() < .22 ? .03 + r() * .05 : 0, phase = r() * 6
    widest = Math.max(widest, ring + radius)
    strand(k, line.map((p, i) => {
      const a = turn + i * .21, ends = Math.sin(Math.min(1, i / 3, (line.length - 1 - i) / 3) * Math.PI / 2)
      return [p[0], p[1] + Math.sin(a) * ring - loose * ends * (.6 + .4 * Math.sin(i * .9 + phase)), p[2] + Math.cos(a) * ring] as XYZ
    }), radius, SHEATHS[Math.floor(r() * SHEATHS.length)])
  }
  for (let i = 2; i < line.length - 1; i += 2) {
    const p = line[i], q = line[i + 1]
    k.solid(matte(), new T.CylinderGeometry(widest + .004, widest + .004, .022, 6, 1, true).rotateZ(Math.PI / 2).rotateY(Math.atan2(-(q[2] - p[2]), q[0] - p[0])).translate(...p), i % 4 ? '#161514' : '#6a6a64')
  }
  return widest
}

// What holds a bundle at a node: a hook on a short arm back to the surface behind it (`back` metres toward +z),
// with a pair of porcelain reels when the bundle carries the mains.
export function hook(k: Kit, at: XYZ, back: number, mains: boolean) {
  const I = iron()
  k.strut(I, [at[0], at[1] + .04, at[2]], [at[0], at[1] + .09, at[2] + back], .028, .008, RUST)
  k.bar(I, at[0], at[1] + .09, at[2] + back - .004, .07, .09, .008, RUST)
  k.solid(I, new T.TorusGeometry(.03, .005, 4, 8, Math.PI * 1.4).rotateY(Math.PI / 2).rotateX(.6).translate(at[0], at[1] + .012, at[2]), '#4a4038')
  if (mains) for (const s of [-1, 1]) k.solid(matte(), new T.CylinderGeometry(.021, .021, .04, 8).rotateX(Math.PI / 2).translate(at[0] + s * .04, at[1] + .06, at[2] + back * .5), '#e4e0d2')
}

// A saddle clip holding a cable or conduit to the wall.
export function clip(k: Kit, x: number, y: number, z: number, wide: number, upright = false) {
  k.bar(iron(), x, y, z, upright ? wide : .022, upright ? .022 : wide, .012, '#5c5a54')
}

// A cast iron junction box on the wall at [x, y] (its middle), its back on z. Lid toward the street.
export function junctionBox(k: Kit, x: number, y: number, z: number, w: number, h: number, seed: number, danger = false) {
  const I = iron(), r = rnd(seed), tint = ['#6f746c', '#5c5f5a', '#7a7468', '#4c4f4c'][Math.floor(r() * 4)], d = .09 + r() * .03
  k.solid(I, new T.BoxGeometry(w, h, d).translate(x, y, z - d / 2), [shade(tint, .7), tint])
  k.solid(I, new T.BoxGeometry(w + .016, h + .016, .012).translate(x, y, z - d - .006), shade(tint, .9))
  k.card(faces(), x, y, z - d - .0125, w - .01, h - .01, FACE.lid, Math.PI, tint)
  // Lugs to the wall and the glands where conduits enter.
  for (const sx of [-1, 1]) k.bar(I, x + sx * (w / 2 + .012), y + h * .3, z - .006, .03, .04, .012, RUST)
  for (const sx of [-.3, .3]) k.drum(I, x + sx * w, y + h / 2 + .012, z - d / 2, .016, .016, .024, GALV, 6)
  if (danger) k.card(faces(), x, y - h / 2 - .07, z - .004, .2, .1, FACE.danger)
}

function shade(tint: string, by: number) { return '#' + new T.Color(tint).multiplyScalar(by).getHexString() }

// Steel conduit through the points, a hand's breadth clear of nothing: it sits on the wall, held by saddles.
export function conduit(k: Kit, points: XYZ[], seed: number, radius = .0115) {
  const r = rnd(seed), tint = r() < .5 ? GALV : '#7c7468'
  k.pipe(iron(), points, radius, [shade(tint, .75), tint], 6)
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1], long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    if (Math.abs(b[2] - a[2]) > .02 || long < .3) continue
    for (let d = .2; d < long; d += .55) { const t = d / long; clip(k, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] - .004, .05, Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0])) }
  }
}

// The meter board at a stair: a tarred backboard carrying one meter for each flat that pays, a porcelain cut-out
// under each, and the iron-clad main switch. Middle of the board at [x, y], its back on z; `meters` across.
export function meterBoard(k: Kit, x: number, y: number, z: number, meters: number, seed: number) {
  const M = matte(), I = iron(), r = rnd(seed), each = .152, w = meters * each + .2, h = .5
  k.solid(M, new T.BoxGeometry(w, h, .024).translate(x, y, z - .012), ['#2c2620', '#3a3128'])
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.drum(I, x + sx * (w / 2 - .03), y + sy * (h / 2 - .03), z - .026, .008, .008, .006, '#6e4a34', 6)
  const x0 = x - w / 2 + .05
  for (let i = 0; i < meters; i++) {
    const mx = x0 + each * (i + .5), my = y + .09
    // The meter: a black case with a window, tilted a little as they were hung.
    k.solid(M, new T.BoxGeometry(.128, .165, .095).rotateZ((r() - .5) * .05).translate(mx, my, z - .024 - .0475), '#1d1c1b')
    k.card(faces(), mx, my, z - .024 - .0958, .122, .153, i % 2 ? FACE.meterA : FACE.meterB)
    // Its cut-out fuse below, white porcelain, and the tails between them.
    k.solid(M, new T.BoxGeometry(.058, .085, .055).translate(mx, y - .14, z - .024 - .0275), '#e6e2d4')
    k.bar(M, mx, y - .14, z - .024 - .057, .03, .05, .006, '#d6d2c4')
    for (const s of [-.022, .022]) strand(k, [[mx + s, my - .083, z - .06], [mx + s * 1.2, y - .06, z - .075], [mx + s * .6, y - .098, z - .05]], .004, s < 0 ? '#5a2a22' : '#1f1e1c', 3)
    // The supply tail up to the bundle overhead.
    strand(k, [[mx, my + .083, z - .06], [mx + (r() - .5) * .02, y + h / 2 + .06, z - .07], [mx + (x - mx) * .4, y + h / 2 + .2, z - .13]], .005, SHEATHS[i % 4], 3)
  }
  // The main switch: an iron-clad box with a side handle.
  const sx = x + w / 2 - .085
  k.solid(I, new T.BoxGeometry(.11, .17, .08).translate(sx, y + .05, z - .024 - .04), ['#4a4c48', '#62655f'])
  k.strut(I, [sx + .058, y + .05, z - .07], [sx + .085, y + .13, z - .08], .014, .014, '#2a2826')
  k.drum(M, sx + .087, y + .14, z - .08, .014, .014, .03, '#161514', 6)
  k.card(faces(), x, y - h / 2 - .07, z - .004, .22, .11, FACE.danger)
}

// A fluorescent batten: a white enamelled channel 1.24 m long with its ballast inside, a 4 ft tube under it in two
// holders. Middle of the tube at [x, y, z], lying along x. `trough` adds a sheet reflector over it.
export function batten(k: Kit, x: number, y: number, z: number, trough: boolean) {
  const M = matte(), I = iron()
  k.solid(M, new T.BoxGeometry(1.24, .042, .058).translate(x, y + .056, z), ['#c9c6b6', '#b3ad9a'])
  for (const s of [-1, 1]) {
    k.solid(M, new T.BoxGeometry(.022, .06, .04).translate(x + s * .608, y + .008, z), '#e2dfd2')
    k.solid(M, new T.CylinderGeometry(.0195, .0195, .05, 10, 1, true).rotateZ(Math.PI / 2).translate(x + s * .57, y, z), '#55524a')
  }
  k.solid(tubeLight(), new T.CylinderGeometry(.019, .019, 1.2, 10, 1, true).rotateZ(Math.PI / 2).translate(x, y, z), '#ffffff')
  // The starter in its socket on the side of the channel.
  k.solid(M, new T.CylinderGeometry(.011, .011, .035, 8).rotateX(Math.PI / 2).translate(x + .46, y + .05, z - .04), '#d8d4c4')
  if (trough) {
    for (const s of [-1, 1]) k.solid(I, new T.BoxGeometry(1.3, .003, .13).rotateX(s * .62).translate(x, y + .05, z + s * .078), ['#b9b5a4', '#d4d0c0'])
  }
}

// The Hong Kong street name plate: an enamelled steel sheet with a rolled edge, four screws. Middle at [x, y],
// back on z, facing the street.
export function namePlate(k: Kit, x: number, y: number, z: number, w = .96, h = .36) {
  const I = iron()
  k.solid(I, new T.BoxGeometry(w, h, .012).translate(x, y, z - .006), '#d6d2c4')
  k.card(faces(), x, y, z - .0125, w - .004, h - .004, FACE.plate)
  // The rolled edge stands a few millimetres proud of the face.
  for (const s of [-1, 1]) { k.bar(I, x, y + s * (h / 2 - .003), z - .014, w, .006, .008, '#cfcbbd'); k.bar(I, x + s * (w / 2 - .003), y, z - .014, .006, h, .008, '#cfcbbd') }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) k.solid(I, new T.SphereGeometry(.007, 6, 4).translate(x + sx * (w / 2 - .05), y + sy * (h / 2 - .05), z - .014), '#4a4640')
}

// A spare coil of cable hung on a hook: the lineman left the slack for the next flat.
export function coil(k: Kit, at: XYZ, seed: number) {
  for (let i = 0; i < 3; i++) k.solid(matte(), new T.TorusGeometry(.1 + i * .008, .006, 4, 14).rotateY(Math.PI / 2 + (seed + i) * .2).translate(at[0] + i * .012, at[1] - .11, at[2]), SHEATHS[(seed + i) % 4])
}

// A tube light held parallel to the wall on two arms of flat iron, each with a stay from above. The wall is z 0.
export function tubeOnArms(k: Kit, x: number, y: number, z: number) {
  const I = iron()
  for (const s of [-1, 1]) {
    const ax = x + s * .5
    k.strut(I, [ax, y + .08, 0], [ax, y + .08, z - .03], .03, .006, '#5a4a3c')
    k.strut(I, [ax, y + .42, 0], [ax, y + .09, z + .08], .005, .02, '#5a4a3c')
    k.bar(I, ax, y + .08, -.004, .05, .09, .008, '#4a3a2c'); k.bar(I, ax, y + .42, -.004, .04, .06, .008, '#4a3a2c')
  }
  batten(k, x, y, z, false)
}

// A tube light with a trough reflector, hung by two chains from a cross bar on the end of a pipe arm with a stay.
// Its flex comes along the pipe from `feed` on the wall.
export function tubeOnPipe(k: Kit, x: number, y: number, z: number, feed: XYZ) {
  const I = iron(), top = y + .42
  k.pipe(I, [[x, top, -.01], [x, top, z]], .017, ['#5a4a3c', '#7a7870'], 6)
  k.drum(I, x, top, -.008, .04, .04, .016, '#4a3a2c', 8)
  k.strut(I, [x, top + .5, -.005], [x, top + .01, z + .25], .006, .022, '#5a4a3c')
  k.bar(I, x, top + .5, -.004, .04, .06, .008, '#4a3a2c')
  k.pipe(I, [[x - .45, top - .02, z], [x + .45, top - .02, z]], .012, '#6a6860', 5)
  for (const s of [-1, 1]) k.strut(I, [x + s * .42, top - .03, z], [x + s * .4, y + .08, z], .005, .005, '#3a3834')
  batten(k, x, y, z, true)
  strand(k, [feed, [x - .1, top + .12, -.1], [x + .02, top + .03, -.06], [x + .025, top + .025, z + .3], [x + .1, top - .1, z + .02], [x + .2, y + .08, z]], .0045, '#c9c2a4', 3)
}

// Where a flat takes its supply or its aerial lead off a bundle: one cable leaves the hook and goes in to `to`.
export function tap(k: Kit, from: XYZ, to: XYZ, seed: number) {
  const mid: XYZ = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - .08 + (to[1] - from[1]) * .2, (from[2] + to[2]) / 2]
  strand(k, [from, mid, to], .0045, SHEATHS[seed % SHEATHS.length], 3)
}

// The shade a bundle throws on the wall it lies along: a soft dark band a little below the line of the cables,
// following their sag, soft above and below and fading out at both ends. `z` is the face of the wall.
// It is cut from the middle of the round pool of shade, which is dark at its heart and clear at every edge.
export function bundleShade(k: Kit, line: XYZ[], z: number, drop = .07, high = .26) {
  const [left, , right] = SHADE.pool, mid = (left + right) / 2, pos: number[] = [], uv: number[] = [], idx: number[] = []
  line.forEach(([x, y], i) => {
    const u = i === 0 || i === line.length - 1 ? left : mid
    pos.push(x, y - drop + high / 2, z - .004, x, y - drop - high / 2, z - .004)
    uv.push(u, 1, u, 0)
    if (i) { const a = i * 2 - 2; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1) }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  k.solid(shadeFilm(), geo)
}

// The shade under a box, board or plate on the wall: [x, y] its middle, w by h its size, z the face of the wall.
export function fittingShade(k: Kit, x: number, y: number, w: number, h: number, z = 0) {
  const F = shadeFilm()
  k.card(F, x, y - h / 2 - .08, z - .004, w + .05, .2, SHADE.fall)
  k.card(F, x, y - .03, z - .003, w + .22, h + .26, SHADE.pool)
}
