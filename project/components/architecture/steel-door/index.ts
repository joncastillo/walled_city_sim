import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { aged } from '../../../materials/oxidation'
import { painted } from '../../../materials/painted'
import { letterCase } from './letter-case'
import { sheetSkin } from './sheet-skin'
import { doorSkin } from './skin'

// Unlit, so an opening reads as the dark room behind it and not as a painted panel.
const hollow = new T.MeshBasicMaterial({ color: '#070605' })

const dulled = new Map<T.Material, T.MeshStandardMaterial>()
// The door's own paint, darker: it shares the picture, so it follows the sheet when the picture arrives.
function curled(skin: T.MeshStandardMaterial) {
  let made = dulled.get(skin)
  if (!made) {
    made = skin.clone()
    made.color.set('#a89c88')
    dulled.set(skin, made)
  }
  return made
}

// Origin at the foot of the door, front faces +Z. Sizes in metres. Nothing reaches past the leaf's width.
export function steelDoor(width = .9, height = 2.1, finish: 'teal' | 'gate' = 'teal', tint = '#ffffff') {
  const g = new T.Group()
  const rails = [.026, height * .36, height * .7, height - .026], hinges = [.24, height / 2, height - .24]
  const kickTop = height * .235 + .012
  const lock = height * .49, side = width / 2 - .1, grip = height * .58, vent = height * .87, post = height * .61
  const kw = width - .11, low = .062, top = height * .235, vw = width * .5
  // Where the coat has lifted: on open sheet only, clear of the rails and fittings, and mostly low down.
  const loose = random(Math.round(width * 613 + height * 331))
  const scabs: [number, number, number][] = []
  for (let i = 0; i < 400 && scabs.length < 7; i++) {
    const r = .009 + loose() ** 2 * .02, x = (loose() - .5) * (width - .17), y = top + .03 + loose() ** 1.7 * (height - top - .09)
    const near = (at: number, half: number) => Math.abs(y - at) < half + r * 1.4
    if (rails.some(at => near(at, .03)) || near(vent, .09) || near(height * .755, .03)) continue
    if (near(post, .095) && x - r < .07 && x + r > -.21) continue
    if (x + r > side - .14 && (near(lock - .02, .06) || near(grip, .12))) continue
    if (scabs.some(([a, b, c]) => Math.hypot(x - a, y - b) < r + c + .02)) continue
    scabs.push([x, y, r])
  }
  // Rivets and screws, set out by hand: none quite on its mark. About one in four has lost its paint.
  const punch = random(Math.round(width * 977 + height * 449))
  const rivets: [x: number, y: number, z: number, radius: number, bare: boolean][] = []
  const rivet = (x: number, y: number, z: number, radius: number) =>
    rivets.push([x + (punch() - .5) * .007, y + (punch() - .5) * .004, z, radius * (.9 + punch() * .22), punch() < .27])
  for (const y of rails) for (let x = -width / 2 + .085; x < width / 2 - .06; x += .1) rivet(x, y, .032, .0064)
  const stile = width / 2 - .021
  for (const s of [-1, 1]) for (let y = .12; y < height - .08; y += .16) {
    if (s < 0 ? hinges.some(at => Math.abs(at - y) < .075) : Math.abs(lock - y) < .05) continue
    rivet(s * stile, y, .034, .0058)
  }
  const skin = doorSkin(finish, tint, { width, height, rails, hinges, vent, box: post, grip, lock, side, scabs, rivets })
  // Rivets are painted over with the door, a shade darker where dirt lodges.
  const edge = painted(finish, '#' + new T.Color(tint).multiplyScalar(.8).getHexString(), .7), iron = painted('iron', '#b7a795', .4), brass = aged('#9a8148')
  const rust = aged('#5b4333'), stud = aged('#6a655a'), dark = '#0f0d0b'
  const next = random(Math.round(width * 1000 + height * 100))
  // The leaf, its vent cut right through and its foot eaten ragged where it stands in the wet.
  const sheet = new T.Shape()
  sheet.moveTo(-width / 2, height)
  for (let i = 0; i <= 26; i++) sheet.lineTo(-width / 2 + width * i / 26, i % 26 ? .004 + next() ** 3 * .022 : .006)
  sheet.lineTo(width / 2, height)
  const slot = new T.Path()
  slot.moveTo(-vw / 2, vent - .064); slot.lineTo(vw / 2, vent - .064); slot.lineTo(vw / 2, vent + .064); slot.lineTo(-vw / 2, vent + .064)
  sheet.holes.push(slot)
  const leaf = new T.ExtrudeGeometry(sheet, { depth: .0334, bevelEnabled: false }).translate(0, 0, -.017)
  const spread = leaf.attributes.uv, corner = leaf.attributes.position
  const facing = leaf.attributes.normal
  for (let i = 0; i < spread.count; i++) {
    // The cut edges take their paint across the thickness, so it does not smear.
    const x = corner.getX(i), y = corner.getY(i), z = corner.getZ(i), flat = Math.abs(facing.getZ(i)) > .5
    const upright = Math.abs(facing.getX(i)) > Math.abs(facing.getY(i))
    spread.setXY(i, (flat || !upright ? x : z) / width + .5, (flat || upright ? y : z + height / 2) / height)
  }
  g.add(new T.Mesh(leaf, skin))
  // The face the walker sees. Welding has drawn the thin sheet into shallow swells between the rails, and knocks
  // have left soft dents, so the light slides across it. It lies flat again wherever something is fixed to it.
  const flat: [x0: number, x1: number, y0: number, y1: number][] = [
    [-vw / 2 - .02, vw / 2 + .02, vent - .09, vent + .09], [-.2, .06, post - .09, post + .09], [-.03, .03, height * .755 - .03, height * .755 + .03],
    [side - .13, side + .07, lock - .09, lock + .04], [side - .03, side + .03, grip - .13, grip + .13]]
  const knock = random(Math.round(width * 389 + height * 211))
  const knocks = [...Array(7)].map(() => [(knock() - .5) * (width - .2), kickTop + knock() * (height - kickTop - .1), .025 + knock() * .05])
  const swell = (x: number, y: number) => {
    let z = 0
    for (let i = 1; i < rails.length; i++) {
      const from = rails[i - 1] + .026, to = rails[i] - .026
      if (y > from && y < to) z = .0034 * Math.sin(Math.PI * (y - from) / (to - from)) ** .8 * Math.max(0, 1 - (x / (width / 2 - .042)) ** 2)
    }
    for (const [dx, dy, r] of knocks) z *= 1 - .8 * Math.exp(-((x - dx) ** 2 + (y - dy) ** 2) / (r * r))
    // Nothing rises under the kick plate.
    z *= T.MathUtils.smoothstep(y, kickTop, kickTop + .06)
    for (const [x0, x1, y0, y1] of flat)
      z *= T.MathUtils.smoothstep(Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)), 0, .05)
    return z
  }
  const across = tier === 'low' ? 14 : 30, up = tier === 'low' ? 40 : 96
  const points: number[] = [], places: number[] = [], faces: number[] = []
  const lines = (from: number, to: number, count: number, also: number[]) =>
    [...new Set([...Array(count + 1)].map((_, i) => from + (to - from) * i / count).concat(also))].sort((a, b) => a - b)
  // Grid lines run along the vent's edges, so the opening is cut square.
  const xs = lines(-width / 2 + .03, width / 2 - .03, across, [-vw / 2, vw / 2])
  const ys = lines(.03, height - .03, up, [vent - .064, vent + .064])
  for (const y of ys) for (const x of xs) {
    points.push(x, y, .0171 + swell(x, y))
    places.push(x / width + .5, y / height)
  }
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    if (Math.abs(xs[i] + xs[i + 1]) < vw && Math.abs((ys[j] + ys[j + 1]) / 2 - vent) < .064) continue
    const a = j * xs.length + i, b = a + xs.length
    faces.push(a, a + 1, b + 1, a, b + 1, b)
  }
  const front = new T.BufferGeometry()
  front.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  front.setAttribute('uv', new T.Float32BufferAttribute(places, 2))
  front.setIndex(faces)
  front.computeVertexNormals()
  g.add(new T.Mesh(front, skin))
  const shade = new T.Mesh(new T.PlaneGeometry(vw - .002, .126), hollow)
  shade.position.set(0, vent, -.0155)
  g.add(shade)

  // Curls of dead paint, still held along the top and standing off below. Grime has dulled them.
  const dead = curled(skin)
  for (const [x, y, r] of scabs) {
    const under = y - r * .1, reach = r * (.5 + loose() * .3), lift = .001 + loose() * .0026, skew = (loose() - .5) * .5
    const at: number[] = [], index: number[] = [], steps = 9
    // Three rows from the held top edge to the free rim: half way down, then the rim curling further out.
    const ragged = [...Array(steps + 1)].map((_, i) => i % steps ? .55 + loose() * .6 : .25)
    for (const [share, out] of [[0, 0], [.55, .25], [1, 1]]) for (let i = 0; i <= steps; i++) {
      const u = i / steps * 2 - 1, hang = Math.sqrt(1 - u * u * .85) * ragged[i] * reach * share
      at.push(x + u * r * .7 + hang * skew, under - hang + (share ? 0 : (loose() - .5) * r * .16),
        .0174 + swell(x, y) + lift * out * (.4 + .6 * ragged[i]))
    }
    for (let row = 0; row < 2; row++) for (let i = 0; i < steps; i++) {
      const p = row * (steps + 1) + i, q = p + steps + 1
      index.push(p, q, q + 1, p, q + 1, p + 1)
    }
    const curl = new T.BufferGeometry()
    curl.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    // It is the door's own paint, taken from the sound coat just above, so it matches the sheet round it.
    curl.setAttribute('uv', new T.Float32BufferAttribute(at.filter((_, i) => i % 3 < 2)
      .map((v, i) => i % 2 ? (v + r * 2.4) / height : v / width + .5), 2))
    curl.setIndex(index)
    curl.computeVertexNormals()
    g.add(new T.Mesh(curl, dead))
  }

  // A bar or plate with eased edges, so each catches a thin line of light.
  // Parts in the door's own coat take their paint from where they sit on the leaf, so wear runs across them.
  const bar = (at: XYZ, size: XYZ, material: T.Material, round = .0025) => {
    const geometry = new RoundedBoxGeometry(...size, 1, Math.min(round, Math.min(...size) * .45))
    const tile = material.userData.grain as number
    const { position, normal, uv } = geometry.attributes
    const long = size.indexOf(Math.max(...size))
    for (let i = 0; i < uv.count; i++) {
      const n = [normal.getX(i), normal.getY(i), normal.getZ(i)].map(Math.abs), face = n.indexOf(Math.max(...n))
      const p = [position.getX(i), position.getY(i), position.getZ(i)]
      const u = face === long ? (long + 1) % 3 : long, v = 3 - face - u
      if (material === skin) uv.setXY(i, (at[0] + p[0] + p[2] * .5) / width + .5, (at[1] + p[1] + p[2] * .5) / height)
      else uv.setXY(i, p[u] / tile + at[1] * 3.1, p[v] / tile + at[0] * 5.3)
    }
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(...at)
    g.add(mesh)
    return mesh
  }
  // Domed rivet and screw heads, their backs on the face they pin.
  const dome = new T.SphereGeometry(1, tier === 'low' ? 6 : 10, tier === 'low' ? 2 : 4, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2)
  const head = (x: number, y: number, z: number, radius: number, material: T.Material) => {
    const mesh = new T.Mesh(dome, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(radius, radius, radius * .7)
    g.add(mesh)
  }

  // Angle iron welded round the sheet, with two cross rails; the foot rail has rusted through its paint.
  // Their feet have rotted back by different amounts.
  for (const s of [-1, 1]) {
    const foot = s < 0 ? .008 : .021
    bar([s * stile, (height + foot) / 2, .025], [.042, height - foot, .018], skin, .004)
  }
  for (const [i, y] of rails.entries()) {
    bar([0, y, .024], [width - .0848, .046, .016], i ? skin : rust, .0035)
    // A lumpy weld run at each end of the rail.
    for (const s of [-1, 1]) {
      const x = s * (width / 2 - .0428)
      wire(g, [-.02, -.01, 0, .01, .02].map((d): XYZ => [x + (next() - .5) * .003, y + d, .0315 + next() * .0012]), .0026, edge)
    }
  }
  for (const [x, y, z, radius, bare] of rivets) head(x, y, z, radius, bare ? stud : edge)

  // Butt hinges on the left stile: a knuckle in three turns with its pin, and the leaf screwed to the angle.
  const pivot = -width / 2 + .012
  for (const y of hinges) {
    for (const k of [-1, 0, 1]) rod(g, [pivot, y + k * .034 - .016, .044], [pivot, y + k * .034 + .016, .044], .0105, iron, 12)
    rod(g, [pivot, y - .058, .044], [pivot, y + .058, .044], .0045, stud, 8)
    bar([pivot + .019, y, .0362], [.022, .092, .0036], iron, .001)
    for (const d of [-.028, .028]) head(pivot + .022, y + d, .038, .0045, stud)
  }

  // Hasp on a welded packing plate, its staple through the slot and a padlock hung from it.
  bar([side - .035, lock, .02525], [.17, .062, .0167], skin)
  bar([side - .025, lock, .0376], [.19, .044, .0068], iron, .002)
  rod(g, [side - .075, lock - .024, .0425], [side - .075, lock + .024, .0425], .0055, iron, 10)
  for (const x of [-.105, -.09]) for (const y of [-.011, .011]) head(side + x, lock + y, .041, .0045, stud)
  const hang = side + .035
  bar([hang, lock + .006, .0418], [.012, .046, .0012], stud, .0004)
  const loop = (radius: number, tube: number, x: number, y: number, z: number, material: T.Material) => {
    const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 8, 18, Math.PI), material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  loop(.017, .0038, hang, lock + .006, .042, iron).rotation.set(0, -Math.PI / 2, 0)
  loop(.017, .0046, hang, lock - .014, .054, stud)
  bar([hang, lock - .041, .054], [.058, .054, .022], brass, .008)
  for (const x of [-.017, .017]) head(hang + x, lock - .022, .065, .0035, iron)
  rod(g, [hang, lock - .047, .0652], [hang, lock - .047, .0662], .0075, stud, 14)
  box(g, [hang, lock - .047, .0665], [.0024, .009, .0005], dark)

  // A round bar pull, bent back into two bolted feet.
  for (const s of [-1, 1]) {
    rod(g, [side, grip + s * .088, .0172], [side, grip + s * .088, .0215], .019, iron, 14)
    head(side, grip + s * .102, .0215, .0035, stud)
  }
  const pull = new T.CatmullRomCurve3([[-.088, .02], [-.085, .052], [-.066, .072], [0, .076], [.066, .072], [.085, .052], [.088, .02]]
    .map(([y, z]) => new T.Vector3(side, grip + y, z)))
  g.add(new T.Mesh(new T.TubeGeometry(pull, 24, .0085, tier === 'low' ? 6 : 10), stud))

  letterCase(g, post, stud, hollow)
  // A card holder under the slot, the card long since faded.
  bar([-.07, post - .028, .073], [.092, .046, .0016], brass, .0006)
  for (const x of [-.11, .11]) for (const y of [-.066, .066]) head(-.07 + x, post + y, .0722, .0046, stud)

  // Peephole in a raised brass collar.
  rod(g, [0, height * .755, .0172], [0, height * .755, .022], .017, brass, 16)
  rod(g, [0, height * .755, .022], [0, height * .755, .026], .0095, brass, 14)
  rod(g, [0, height * .755, .0261], [0, height * .755, .0265], .0055, dark, 12)

  // Kick plate: a later patch of bare sheet, buckled by boots, one top corner sprung and its foot rotted ragged.
  const kh = top - low
  const dents = [[-.17, .2, .05], [.12, .16, .075], [.25, .31, .045]]
  const bulge = (x: number, y: number) => {
    let z = .0026 * Math.exp(-((x - kw / 2) ** 2 + (y - top) ** 2) / .006)
    for (const [dx, dy, r] of dents) z += .0032 * Math.exp(-((x - dx) ** 2 + (y - dy) ** 2) / (r * r))
    return z
  }
  const patch = new T.BoxGeometry(kw, kh, .0022, 28, 16, 1)
  const spot = patch.attributes.position
  const teeth = [...Array(29)].map(() => next() * next() * .022)
  const drawn = patch.attributes.uv
  for (let i = 0; i < spot.count; i++) {
    const x = spot.getX(i), v = spot.getY(i) / kh + .5
    const foot = teeth[Math.round((x / kw + .5) * 28)]
    const head = top - Math.max(0, x / kw - .34) * .13
    // Only the lowest rows follow the rotted edge.
    const y = low + foot * (1 - v) ** 5 + v * (head - low)
    drawn.setXY(i, x / kw + .5, (y - low) / kh)
    spot.setXYZ(i, x, y, .0187 + spot.getZ(i) + bulge(x, y))
  }
  patch.computeVertexNormals()
  g.add(new T.Mesh(patch, sheetSkin('kick')))
  for (const x of [-.46, -.15, .16, .46]) {
    const up = top - .032, down = height * .12
    head(x * kw, up, .0197 + bulge(x * kw, up), .0058, rust)
    if (Math.abs(x) > .2) head(x * kw, down, .0197 + bulge(x * kw, down), .0058, rust)
  }

  // Barred vent: the opening in a flat-bar surround.
  for (const s of [-1, 1]) {
    bar([0, vent + s * .073, .0262], [vw + .036, .018, .018], skin)
    bar([s * (vw / 2 + .009), vent, .0245], [.018, .127, .0146], skin)
    for (const x of [-1, 1]) head(x * (vw / 2 + .007), vent + s * .073, .0352, .0042, stud)
  }
  // Behind the bars, a rusted wire mesh stapled inside the sheet: two layers of strands crossing on the slant.
  const ventIron: T.BufferGeometry[] = [], half = vw / 2 - .001, high = .063
  for (const slope of [-1, 1]) for (let c = -half - high; c < half + high; c += tier === 'low' ? .032 : .016) {
    // The strand is x = c + slope * y, cut off at the sides of the opening.
    const ends = [-half, half].map(x => (x - c) * slope).sort((a, b) => a - b)
    const y0 = Math.max(-high, ends[0]), y1 = Math.min(high, ends[1])
    if (y1 - y0 < .006) continue
    const strand = new T.BoxGeometry(.0013, (y1 - y0) * Math.SQRT2, .0008)
    strand.rotateZ(-slope * Math.PI / 4).translate(c + slope * (y0 + y1) / 2, vent + (y0 + y1) / 2, -.005 + slope * .0006)
    ventIron.push(strand)
  }
  for (let k = -4; k <= 4; k++) {
    // One bar has been sprung sideways.
    const x = k * vw * .104, bend = k === 2 ? .009 : 0
    // Short tapered welds seat the bars inside the opening. Keep the bent ends square to the seats.
    for (const sign of [-1, 1]) {
      const seat = new T.CylinderGeometry(.0056, .008, .004, tier === 'low' ? 6 : 10)
      seat.rotateZ(sign < 0 ? 0 : Math.PI)
      seat.translate(x, vent + sign * .0618, .0262)
      ventIron.push(seat)
    }
    const barAt = (dy: number, offset = 0): XYZ => [x + offset, vent + dy, .0262]
    const upright = bend
      ? wire(g, [barAt(-.0596), barAt(-.047), barAt(-.004, bend), barAt(.047), barAt(.0596)], .0052, stud)
      : rod(g, barAt(-.0596), barAt(.0596), .0052, stud, 8)
    // Equal lengths otherwise sample the same streaks of rust.
    const uv = upright.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + x, uv.getY(i) + k * .137)
  }
  g.add(new T.Mesh(mergeGeometries(ventIron), rust))
  return g
}
