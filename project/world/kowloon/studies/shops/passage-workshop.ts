// The back workshop of city2, seen through the open door at the far end of the packing bay: a teal painted wall,
// a tall dark cupboard with bundles on top, a ribbed iron shutter, a worker in yellow on a stool with their back
// to the passage, and the small things round them. Shallow, as only the doorway shows it. The plan is inferred.
import { T, box, rod, place, plaster, random, bag, wire } from './kit'
import { door } from './rice-passage'
import { RIGHT, LEFT, FAR } from './packing-room'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { limewash } from './rice-room'
import { glossy } from '../../../../materials/shop-reflection'
import { reclaimed } from '../../../../materials/reclaimed'
import { stoneFinish } from '../../../../components/props/worn-stone'
import { aged } from '../../../../materials/oxidation'

// The opening in the far wall, and the room behind it.
const WEST = -.75, EAST = -.03, HEAD = 1.84, WALL = FAR - .12, END = FAR - 1.17, SIDE = -1.04, PIER = .12

const soft = (g: T.Object3D, w: number, h: number, d: number, m: T.Material, x: number, y: number, z: number, edge = .006) =>
  place(g, new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(edge, w / 3, h / 3, d / 3)), m), x, y, z)

// A painted plaster that keeps a little of its own colour in the gloom, as the wall does in the photograph.
function painted(tone: string, seed: number, glow: string) {
  const m = plaster(tone, seed, 1.5).clone()
  m.emissive.set(glow)
  m.emissiveMap = m.map
  return m
}

// The far wall round the opening: two cheeks and the head over the door.
function farWall(g: T.Group) {
  const from = LEFT - .12, to = RIGHT + .12, z = FAR - .06
  const piece = (a: number, b: number, low: number, high: number) =>
    box(g, [(a + b) / 2, (low + high) / 2, z], [b - a, high - low, .12], limewash(b - a, '#77756a', 38))
  piece(from, WEST, 0, 2.6)
  piece(EAST, to, 0, 2.6)
  piece(WEST, EAST, HEAD, 2.6)
}

// Inferred timber casing. Keep the grain running along each length, including the head.
// The rubbed front edges catch light, while the ends by the wet floor stay dark.
function casing(length: number, wood: T.Material, offset: number, upright: boolean) {
  const shape = new RoundedBoxGeometry(.032, length, .011, 2, .003)
  const { position, uv } = shape.attributes
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    uv.setXY(i, offset + y / 1.8, offset + (x + Math.sign(x) * (.0055 - z)) / 1.8)
    const foot = upright && y < -length / 2 + .004
    const rubbed = Math.abs(x) > .013 && z > .003
    const shade = foot ? .42 : rubbed ? 1.65 : 1
    colors.setXYZ(i, shade, shade, shade)
  }
  shape.setAttribute('color', colors)
  return new T.Mesh(shape, wood)
}

// A shallow hollow along the walking line, with a chipped lip facing the passage.
function threshold(width: number) {
  const shape = new T.BoxGeometry(width, .024, .13, 40, 1, 8)
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const wear = Math.exp(-(((x - .035) / .17) ** 2))
    const lip = z > .064 ? .003 + .004 * Math.sin(73 * x) ** 6 : 0
    if (y > 0) position.setXYZ(i, x, y - wear * (.004 + .025 * z) - lip, z - lip)
    uv.setXY(i, (x + z) * 2, (z - y) * 2)
  }
  shape.computeVertexNormals()
  return new T.Mesh(shape, stoneFinish('#534f44', .58))
}

function doorway(g: T.Group) {
  const mid = (WEST + EAST) / 2, wide = EAST - WEST
  const wood = reclaimed(5).clone()
  wood.color.set('#685942')
  const trim = wood.clone()
  trim.vertexColors = true

  // Line the reveal inside the plaster. The casing laps the wall by only 7 mm
  // beside the right pier and ends short of the conduit above the opening.
  const inset = .022, height = HEAD - inset
  for (const [edge, direction] of [[WEST, 1], [EAST, -1]]) {
    box(g, [edge + direction * .0115, height / 2, FAR - .06], [.021, height - .002, .116], wood)
    const post = casing(height - .002, trim, direction * .17, true)
    place(g, post, edge + direction * .009, height / 2, FAR + .0065)
  }
  box(g, [mid, HEAD - .011, FAR - .06], [wide - .002, .020, .116], wood)
  const cap = casing(wide + .014, trim, .45, false)
  place(g, cap, mid, height + .016, FAR + .0065).rotation.z = Math.PI / 2

  place(g, threshold(wide - .052), mid, .013, FAR - .05)
  const hinge = place(g, new T.Group(), WEST + .025, .026, WALL - .012, 1.72)
  const leaf = door(.66, 1.79, '#4a5248', 361, false)
  leaf.position.x = .33
  hinge.add(leaf)
}

function room(g: T.Group) {
  const long = WALL - END, mid = (WALL + END) / 2, east = PIER
  const green = painted('#5f8a7c', 141, '#0c1e1a')
  box(g, [(SIDE + east) / 2, -.04, mid - .003], [east - SIDE + .1, .08, long - .006], glossy({ color: '#171410' }, .35))
  box(g, [(SIDE + east) / 2, 1.16, END - .04], [east - SIDE + .1, 2.32, .08], green)
  for (const [x, e] of [[SIDE, -1], [east, 1]]) box(g, [x + e * .04, 1.16, mid - .003], [.08, 2.32, long - .006], green)
  box(g, [(SIDE + east) / 2, 2.36, mid - .003], [east - SIDE + .1, .08, long - .006], plaster('#2a2a22', 143, 2))
  // Where the paint has peeled off the back wall to the grey render, in ragged flakes.
  const r = random(147), render = plaster('#8d8c80', 144, 2)
  const taken: [number, number, number][] = []
  for (let i = 0; i < 90; i++) {
    // Gathered along the cupboard's side and up in the corner; flakes never lie over one another.
    const size = .008 + r() ** 2 * .024, x = i % 2 ? -.69 - r() * .08 : -.72 + r() * .42, y = i % 2 ? .2 + r() * 1.9 : 1.93 + r() * .3
    if (taken.some(([a, b, c]) => Math.hypot(x - a, y - b) < (size + c) * 1.5)) continue
    taken.push([x, y, size])
    const flake = new T.CircleGeometry(size, 7), at = flake.attributes.position
    for (let k = 1; k < at.count; k++) at.setXY(k, at.getX(k) * (.5 + r()), at.getY(k) * (.5 + r()))
    place(g, new T.Mesh(flake, render), x, y, END + .002)
  }
  // The white porcelain insulator high on the left, with its flex.
  const china = glossy({ color: '#e4e2d8' }, .5)
  rod(g, [-.8, 2.04, END], [-.8, 2.04, END + .025], .03, china, 16)
  rod(g, [-.8, 2.04, END + .025], [-.8, 2.04, END + .046], .017, china, 14)
  wire(g, [[-.8, 2.04, END + .03], [-.72, 2.1, END + .016], [-.4, 2.2, END + .014], [east - .004, 2.16, END + .02]], .004, '#14120e')
}

// Tall two-door cupboard in dark olive-brown, knobs at the meeting stiles, with stacked things on top.
function cupboard(g: T.Group) {
  const at = place(g, new T.Group(), -.48, 0, END + .17)
  const body = glossy({ color: '#342c18' }, .25), face = glossy({ color: '#453a20' }, .3), knob = aged('#8a7a52')
  soft(at, .38, 1.57, .3, body, 0, .845, 0)
  for (const x of [-.165, .165]) for (const z of [-.125, .125]) box(at, [x, .032, z], [.04, .064, .04], body)
  soft(at, .404, .032, .322, body, 0, 1.643, 0, .008)
  for (const s of [-1, 1]) {
    soft(at, .172, 1.47, .016, face, s * .089, .845, .156, .005)
    soft(at, .12, .56, .008, body, s * .089, 1.17, .167, .003)
    soft(at, .12, .56, .008, body, s * .089, .49, .167, .003)
    place(at, new T.Mesh(new T.SphereGeometry(.014, 12, 8), knob), s * .022, .9, .176)
  }
  // Two shallow trays stacked, and a tied bundle of cloth.
  const tin = aged('#38322a')
  soft(at, .2, .042, .19, tin, -.06, 1.681, -.01)
  soft(at, .185, .04, .175, tin, -.052, 1.723, -.006).rotation.y = .12
  const cloth = new T.SphereGeometry(.082, 20, 14), p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .14 * Math.sin(x * 70 + y * 31) * Math.sin(z * 53 + x * 19)
    p.setXYZ(i, x * k * 1.05, Math.max(y, -.045) * k * .9, z * k)
  }
  cloth.computeVertexNormals()
  place(at, new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#2a2630', roughness: .95 })), .1, 1.7, 0)
}

// The corrugated iron sheet that closes off the back, near black with the teal light on its ribs.
function shutter(g: T.Group) {
  const w = .36, h = 1.98, sheet = new T.PlaneGeometry(w, h, 120, 2), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, .012 * Math.sin(at.getX(i) / .045 * Math.PI * 2))
  sheet.computeVertexNormals()
  const iron = new T.MeshStandardMaterial({ color: '#1c2a2a', roughness: .42, metalness: .55, side: T.DoubleSide })
  place(g, new T.Mesh(sheet, iron), -.08, h / 2 + .004, END + .03)
  for (const y of [.5, 1.45]) rod(g, [-.262, y, END + .052], [.1, y, END + .052], .008, aged('#4a3424'), 8)
}

// The stool under the worker, and the things within their reach.
function things(g: T.Group, x: number, z: number) {
  const seat = place(g, new T.Group(), x, 0, z)
  const lilac = glossy({ color: '#4c3c58' }, .25), wood = glossy({ color: '#5a3a22' }, .3)
  soft(seat, .25, .035, .23, wood, 0, .4, 0)
  for (const a of [-1, 1]) for (const b of [-1, 1]) rod(seat, [a * .11, 0, b * .1], [a * .09, .39, b * .08], .016, lilac, 8)
  for (const a of [-1, 1]) rod(seat, [a * .102, .13, -.092], [a * .102, .13, .092], .009, lilac, 6)

  // A low stand with a small grey and white hand machine: a bed, a column, a lever and a tray of parts.
  const stand = place(g, new T.Group(), -.55, 0, FAR - .42, .2)
  soft(stand, .3, .03, .24, wood, 0, .5, 0)
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(stand, [a * .12, .242, b * .09], [.028, .484, .028], wood)
  const white = glossy({ color: '#c9c8c0' }, .35), grey = glossy({ color: '#6c706e' }, .4), steel = new T.MeshStandardMaterial({ color: '#9c9c96', roughness: .3, metalness: .85 })
  soft(stand, .2, .075, .15, white, -.02, .554, 0, .012)
  soft(stand, .07, .1, .07, grey, -.07, .642, -.02, .01)
  rod(stand, [-.07, .69, -.02], [.06, .72, .02], .011, steel, 10)
  place(stand, new T.Mesh(new T.SphereGeometry(.018, 12, 8), grey), .068, .722, .022)
  rod(stand, [.04, .59, -.03], [.04, .63, -.03], .024, steel, 16)
  soft(stand, .09, .016, .11, grey, .098, .524, .03, .004)
  const r = random(151)
  for (let i = 0; i < 16; i++) box(stand, [.07 + r() * .055, .536 + r() * .008, -.012 + r() * .08], [.014, .006, .008], steel).rotation.y = r() * 3

  // A white appliance with a pale blue lid on a box, and a knotted white and pink bag of pieces beside it.
  const side = place(g, new T.Group(), -.11, 0, END + .22, -.08)
  soft(side, .3, .38, .26, plaster('#8a6e48', 152, 1.4), 0, .192, 0, .012)
  soft(side, .24, .27, .2, white, 0, .519, 0, .02)
  soft(side, .252, .04, .212, glossy({ color: '#9cc0d0' }, .4), 0, .676, 0, .014)
  soft(side, .09, .05, .006, grey, 0, .54, .102, .002)
  bag(g, -.45, .076, FAR - .2, .09, .18, '#d8d0cc', 153)
  bag(g, -.57, .055, FAR - .22, .06, .13, '#c4828c', 154)
}

export function passageWorkshop(g: T.Group, worker: T.Object3D) {
  farWall(g)
  doorway(g)
  room(g)
  cupboard(g)
  shutter(g)
  const x = -.2, z = FAR - .47
  things(g, x, z)
  worker.position.set(x, 0, z)
  worker.rotation.y = Math.PI + .25
  g.add(worker)
}
