import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch, box, random, rod, type XYZ } from '../../../../../../engine/objects'
import { tier } from '../../../../../../engine/quality'
import { tag } from '../../../../../../engine/tag'
import { rustRun, standpipeFinishes, wetFoot } from './standpipe-finishes'

type Finishes = ReturnType<typeof standpipeFinishes>
const low = tier === 'low'
const round = low ? 8 : 18

function put(g: T.Group, geometry: T.BufferGeometry, finish: T.Material, at: XYZ = [0, 0, 0]) {
  const m = new T.Mesh(geometry, finish)
  m.position.set(...at)
  g.add(m)
  return m
}

// Straight runs joined by true bends, unlike a spline, which bows the straights.
function pipe(g: T.Group, points: XYZ[], radius: number, bend: number, finish: T.Material) {
  const p = points.map(v => new T.Vector3(...v)), path = new T.CurvePath<T.Vector3>()
  let from = p[0]
  for (let i = 1; i < p.length - 1; i++) {
    const into = p[i].clone().addScaledVector(p[i - 1].clone().sub(p[i]).normalize(), bend)
    const out = p[i].clone().addScaledVector(p[i + 1].clone().sub(p[i]).normalize(), bend)
    path.add(new T.LineCurve3(from, into))
    path.add(new T.QuadraticBezierCurve3(into, p[i], out))
    from = out
  }
  path.add(new T.LineCurve3(from, p[p.length - 1]))
  const length = path.getLength()
  const geometry = new T.TubeGeometry(path, Math.ceil(length / (low ? .04 : .008)), radius, low ? 6 : 14)
  const uv = geometry.attributes.uv, tile = finish.userData.grain
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * length / tile, uv.getY(i))
  put(g, geometry, finish)
}

// A six-sided nut or union with flat faces.
function hex(g: T.Group, from: XYZ, to: XYZ, radius: number, finish: T.Material) {
  const nut = rod(g, from, to, radius, finish, 6)
  const flat = nut.geometry.toNonIndexed()
  flat.computeVertexNormals()
  nut.geometry = flat
}

function ring(g: T.Group, at: XYZ, radius: number, thick: number, finish: T.Material, axis: 'x' | 'y' | 'z', arc = Math.PI * 2) {
  const m = put(g, new T.TorusGeometry(radius, thick, low ? 4 : 8, round, arc), finish, at)
  if (axis === 'y') m.rotation.x = Math.PI / 2
  if (axis === 'x') m.rotation.y = Math.PI / 2
  return m
}

// A screwed socket on an upright pipe: the sleeve, its two lips and a few threads left showing above it.
function socket(g: T.Group, x: number, y: number, z: number, f: Finishes) {
  rod(g, [x, y - .021, z], [x, y + .021, z], .0245, f.zinc, round)
  for (const e of [-.019, .019]) ring(g, [x, y + e, z], .023, .0028, f.zinc, 'y')
  for (const e of [.026, .0305]) ring(g, [x, y + e, z], .0188, .0011, f.rust, 'y')
}

// A U strap round the riser with its two legs screwed to a plate on the post, and the rust that has run from it.
function clip(g: T.Group, x: number, y: number, z: number, face: number, run: T.Material, f: Finishes) {
  const strap = ring(g, [x, y, z], .0222, .0034, f.rust, 'y', Math.PI)
  strap.rotation.z = Math.PI / 2
  for (const dz of [-.0222, .0222]) box(g, [(x + face - .006) / 2, y, z + dz], [face - .006 - x, .009, .0045], f.rust)
  box(g, [face - .0046, y, z], [.0062, .03, .09], f.rust)
  for (const dz of [-.035, .035]) {
    hex(g, [face - .0075, y, z + dz], [face - .0125, y, z + dz], .0065, f.rust)
    rod(g, [face - .012, y, z + dz], [face - .0145, y, z + dz], .0028, f.zinc, 8)
  }
  const streak = put(g, new T.PlaneGeometry(.085, .15), run, [face - .0009, y - .09, z])
  streak.rotation.y = -Math.PI / 2
}

// A brass bib tap facing away from the post: inlet socket, swelled body, down-turned nose, gland nut and cross head.
function tap(g: T.Group, x: number, y: number, z: number, turn: number, face: number, run: T.Material, f: Finishes) {
  // Stay bar back to a screwed flange on the post.
  rod(g, [x + .018, y, z], [face - .006, y, z], .0085, f.zinc, 10)
  rod(g, [face - .0062, y, z], [face - .0012, y, z], .027, f.rust, round)
  for (const dz of [-.018, .018]) hex(g, [face - .006, y, z + dz], [face - .0105, y, z + dz], .005, f.rust)
  const streak = put(g, new T.PlaneGeometry(.06, .13), run, [face - .0009, y - .09, z])
  streak.rotation.y = -Math.PI / 2
  hex(g, [x + .032, y, z], [x + .014, y, z], .0215, f.brass)
  // Body turned as one piece along the tap's run.
  const profile = [[.012, 0], [.0155, .006], [.0135, .012], [.02, .026], [.021, .036], [.016, .048], [.0115, .056]]
  const body = put(g, new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), round), f.brass, [x + .016, y, z])
  body.rotation.z = Math.PI / 2
  pipe(g, [[x - .036, y, z], [x - .068, y, z], [x - .068, y - .05, z]], .0112, .022, f.brass)
  ring(g, [x - .068, y - .05, z], .0102, .0028, f.brass, 'y')
  const bore = put(g, new T.CircleGeometry(.0095, round), new T.MeshBasicMaterial({ color: '#0b0906' }), [x - .068, y - .0505, z])
  bore.rotation.x = Math.PI / 2
  // Gland nut, spindle and the head, each tap left turned a different way.
  hex(g, [x - .014, y + .016, z], [x - .014, y + .031, z], .0135, f.brass)
  rod(g, [x - .014, y + .03, z], [x - .014, y + .054, z], .0055, f.brass, 10)
  const dx = Math.sin(turn) * .032, dz = Math.cos(turn) * .032
  rod(g, [x - .014 - dx, y + .052, z - dz], [x - .014 + dx, y + .052, z + dz], .0052, f.brass, 10)
  rod(g, [x - .014, y + .046, z], [x - .014, y + .059, z], .0095, f.brass, round)
  for (const e of [-1, 1]) put(g, new T.SphereGeometry(.0082, round, 8), f.brass, [x - .014 + dx * e, y + .052, z + dz * e])
}

// Water from a tap's nose to the floor: it thins as it gathers speed, wavers, breaks near the foot and splashes.
function fallingWater(g: T.Group, x: number, top: number, z: number) {
  const water = new T.MeshStandardMaterial({ color: '#c4dadd', emissive: '#27363a', roughness: .04, metalness: .2, transparent: true, opacity: .48, depthWrite: false })
  const r = random(5531), breaks = .17, foot = .014
  const at = (y: number) => {
    const fallen = (top - y) / top
    return new T.Vector3(x - .022 * Math.sqrt(fallen) + Math.sin(y * 71) * .0016 * fallen, y, z + Math.sin(y * 53 + 2) * .0014 * fallen)
  }
  const rings = low ? 14 : 50, sides = low ? 6 : 10
  const body = new T.CylinderGeometry(1, 1, 1, sides, rings, true), p = body.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = breaks + (top - breaks) * (p.getY(i) + .5), c = at(y)
    const wide = .0072 * Math.pow(1 + (top - y) * 11, -.3) * (1 + Math.sin(y * 190) * .16 * (top - y) / top)
    p.setXYZ(i, c.x + p.getX(i) * wide, y, c.z + p.getZ(i) * wide)
  }
  body.computeVertexNormals()
  put(g, body, water)
  const drop = (c: T.Vector3, size: number, long = 1) => {
    const m = put(g, new T.SphereGeometry(size, low ? 5 : 8, low ? 4 : 6), water, [c.x, c.y, c.z])
    m.scale.y = long
  }
  for (let y = breaks - .006; y > foot + .008; y -= .016 + r() * .012) drop(at(y), .0032 + r() * .0016, 1.6 + r())
  const hit = at(foot)
  for (let i = 0; i < (low ? 10 : 34); i++) {
    const a = r() * 6.28, d = .012 + r() * .06
    drop(new T.Vector3(hit.x + Math.cos(a) * d, foot + r() * .05 * (1 - d / .08), hit.z + Math.sin(a) * d), .0011 + r() * .0022, 1.3)
  }
  // Broken, off-centre ripples: the water is too rough to hold a whole circle.
  for (const [radius, y, from, arc] of [[.016, .0134, .4, 2.6], [.018, .0131, 3.8, 1.7], [.033, .0127, 1.9, 1.9], [.049, .0124, 4.6, 1.4]]) {
    const ripple = ring(g, [hit.x + Math.cos(from) * .003, y, hit.z + Math.sin(from) * .003], radius, .0007, water, 'y', arc)
    ripple.rotation.z = from
  }
  return hit
}

// The mortar made good round the riser where it leaves the ground, lumpy and never level.
function mortar(g: T.Group, x: number, z: number, finish: T.Material) {
  const profile = [[.052, .0012], [.047, .006], [.036, .0095], [.027, .015], [.0185, .017]]
  const geometry = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), round)
  const p = geometry.attributes.position, uv = geometry.attributes.uv, tile = finish.userData.grain
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), pz = p.getZ(i), a = Math.atan2(pz, px), far = Math.hypot(px, pz)
    const lump = far > .03 ? .86 + .09 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 7) : 1
    p.setXYZ(i, px * lump, p.getY(i), pz * lump)
    // Mapped from above, or the slope draws the grit out into rings.
    uv.setXY(i, (x + px) / tile, (z + pz) / tile)
  }
  geometry.computeVertexNormals()
  put(g, geometry, finish, [x, 0, z])
}

// Pipe, taps and cap for the washing post on the pavement. In world metres, on the post of the clinic's model.
export function standpipeFittings() {
  const g = new T.Group(), x = 18.685, z = 15.91
  const f = standpipeFinishes(), run = rustRun()
  // Cap in two courses, its arrises knocked about.
  const slab = (w: number, h: number, y: number, edge: number) => {
    const shape = new RoundedBoxGeometry(w, h, w, 5, edge)
    // Mapped at one size on every face, or the thin sides draw the pits out into stripes.
    const at = shape.attributes.position, n = shape.attributes.normal, uv = shape.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i))
      uv.setXY(i, (ax > ay && ax > az ? at.getZ(i) : at.getX(i)) / .4, (ay >= ax && ay >= az ? at.getZ(i) : at.getY(i)) / .4)
      const px = at.getX(i), py = at.getY(i), pz = at.getZ(i)
      const chip = Math.max(0, Math.sin(px * 83 + py * 191 + 1) * Math.sin(pz * 97 + px * 41)) * .012
      // Only the corners and arrises lose stone; the faces stay true.
      if (Math.abs(px) > w / 2 - edge && Math.abs(pz) > w / 2 - edge) at.setXYZ(i, px * (1 - chip / w * 2), py, pz * (1 - chip / w * 2))
      else if (Math.abs(py) > h / 2 - edge * .5 && (Math.abs(px) > w / 2 - edge || Math.abs(pz) > w / 2 - edge))
        at.setXYZ(i, px * (1 - chip / w), py * (1 - chip / h), pz * (1 - chip / w))
    }
    put(g, shape, f.stone, [x, y, z])
  }
  slab(.375, .052, .955, .014)
  slab(.29, .026, .989, .01)

  // The supply comes up out of the ground on the side away from the washer, clear of the cap, and crooks over the top.
  const face = x - .155, side = x - .215, back = z + .1
  pipe(g, [[side, 0, back], [side, 1.085, back], [x - .06, 1.085, z + .03], [x - .06, 1.035, z + .03]], .019, .045, f.zinc)
  ring(g, [x - .06, 1.035, z + .03], .018, .0035, f.rust, 'y')
  const mouth = put(g, new T.CircleGeometry(.0165, round), new T.MeshBasicMaterial({ color: '#0b0906' }), [x - .06, 1.0346, z + .03])
  mouth.rotation.x = Math.PI / 2
  mortar(g, side, back, f.stone)
  for (const y of [.14, .53, .875]) socket(g, side, y, back, f)
  for (const y of [.2, .76]) clip(g, side, y, back, face, run, f)

  // Stop valve low down, with its red wheel.
  rod(g, [side, .25, back], [side, .31, back], .026, f.brass, round)
  for (const y of [.252, .308]) hex(g, [side, y - .008, back], [side, y + .008, back], .0305, f.brass)
  hex(g, [side - .02, .28, back], [side - .04, .28, back], .015, f.brass)
  rod(g, [side - .038, .28, back], [side - .074, .28, back], .0055, f.brass, 10)
  ring(g, [side - .068, .28, back], .036, .0058, f.red, 'x')
  rod(g, [side - .062, .28, back], [side - .074, .28, back], .01, f.red, round)
  for (const a of [.4, 2.49, 4.59]) rod(g, [side - .068, .28, back], [side - .068, .28 + Math.cos(a) * .034, back + Math.sin(a) * .034], .0038, f.red, 8)
  hex(g, [side - .074, .28, back], [side - .08, .28, back], .0065, f.rust)

  for (const [y, along, turn] of [[.66, -.07, .25], [.4, .06, 1.2]]) {
    const tz = z + along, toward = Math.sign(back - tz)
    // A tee on the riser and the branch across to the tap.
    rod(g, [side, y - .026, back], [side, y + .026, back], .0235, f.zinc, round)
    for (const e of [-.025, .025]) ring(g, [side, y + e, back], .022, .0028, f.zinc, 'y')
    rod(g, [side, y, back], [side, y, tz], .0125, f.zinc, 12)
    hex(g, [side, y, back - toward * .018], [side, y, back - toward * .034], .0175, f.rust)
    rod(g, [side, y, tz - .019], [side, y, tz + .019], .0165, f.brass, round)
    tap(g, side, y, tz, turn, face, run, f)
  }

  // Water running from the upper tap, and the wet it leaves. The sheet stops short of the post and the mortar.
  const hit = fallingWater(g, side - .068, .609, z - .07)
  const west = 18.08, east = face - .006, north = z - .34, south = z + .036
  const wet = put(g, new T.PlaneGeometry(east - west, south - north).rotateX(-Math.PI / 2),
    wetFoot((hit.x - west) / (east - west), (hit.z - north) / (south - north), east - west, south - north),
    [(west + east) / 2, .0115, (north + south) / 2])
  wet.renderOrder = -1
  g.userData.excludeFromBake = true
  // Tagged before the merge, so the joined meshes keep the name.
  tag(g, 'shop-standpipe')
  batch(g)
  return g
}
