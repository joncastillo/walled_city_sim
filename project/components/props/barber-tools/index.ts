import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod, wire } from '../../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'

// The hand tools of a small salon. Each lies on y = 0 with its length along x.
export const toolSteel = () => shopFinish('zinc', .24, .92, '#e4e2da', .25)
export const bakelite = () => shopFinish('castiron', .3, .15, '#4c443e', .3)

/** A flat or bevelled solid from an outline in the x, z plane, standing on y = 0. */
function slab(outline: [number, number][], thick: number, material: T.Material, bevel = 0) {
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
  const geometry = new T.ExtrudeGeometry(shape, { depth: thick - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 16 })
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, bevel, 0)
  return new T.Mesh(geometry, material)
}

/** An electric hair clipper: waisted bakelite body, steel comb blade, taper lever and flex. */
export function clipper(flex: [number, number, number][] = []) {
  const g = new T.Group(), steel = toolSteel(), body = bakelite()
  g.add(slab([[-.07, -.015], [-.055, -.021], [-.02, -.019], [.015, -.024], [.055, -.026], [.063, -.022],
    [.063, .022], [.055, .026], [.015, .024], [-.02, .019], [-.055, .021], [-.07, .015]], .044, body, .01))
  const plate = slab([[.058, -.024], [.084, -.024], [.084, .024], [.058, .024]], .007, steel, .0012)
  plate.position.y = .012
  g.add(plate)
  for (let i = 0; i < 19; i++) {
    const z = -.0225 + i * .0025
    const tooth = slab([[.083, z - .0008], [.097, z - .0002], [.097, z + .0002], [.083, z + .0008]], .0025, steel)
    tooth.position.y = .013
    g.add(tooth)
  }
  for (const z of [-.012, .012]) rod(g, [.069, .019, z], [.069, .0215, z], .0035, steel, 10)
  // Name plate, switch and the taper lever on the side.
  const badge = slab([[-.012, -.008], [.026, -.008], [.026, .008], [-.012, .008]], .0015, shopFinish('oldbrass', .35, .8), .0003)
  badge.position.y = .0435
  g.add(badge)
  rod(g, [-.042, .042, 0], [-.042, .049, 0], .006, shopFinish('castiron', .4, .2, '#d0584a', .3), 12)
  rod(g, [.03, .024, .024], [.03, .024, .031], .006, steel, 10)
  rod(g, [.03, .024, .03], [-.004, .024, .037], .0028, steel, 8)
  rod(g, [-.068, .022, 0], [-.092, .02, 0], .0075, body, 10)
  if (flex.length) wire(g, [[-.09, .02, 0], ...flex], .0038, '#1c1b19')
  return g
}

/** Celluloid and vulcanite for combs. */
export const combFinish = (tint: 'black' | 'tortoise' | 'amber' | 'red') => tint === 'black' ? shopFinish('castiron', .24, .1, '#17161a', .15)
  : tint === 'amber' ? shopFinish('manila', .22, 0, '#ffc445', .15)
  : tint === 'red' ? shopFinish('rosewood', .2, 0, '#ff6a55', .15) : shopFinish('manila', .2, 0, '#8a5526', .15)

// How far the comb's lowest face stands above y = 0, so it never shares the plane of what it lies on.
const CLEAR = .00015

/** Points [x, y, z] joined into a smooth indexed skin. rows run along the loft, each the same number of points. */
function loft(rows: number[][][]) {
  const points: number[] = [], index: number[] = [], wide = rows[0].length
  for (const row of rows) for (const p of row) points.push(...p)
  for (let i = 1; i < rows.length; i++) for (let k = 0; k < wide - 1; k++) {
    const a = (i - 1) * wide + k, d = i * wide + k
    index.push(a, a + 1, d + 1, a, d + 1, d)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // A ring ends on the point it began on: share the two normals so no seam shows.
  const normal = geometry.attributes.normal, n = new T.Vector3()
  for (let i = 0; i < rows.length; i++) {
    const a = i * wide, b = a + wide - 1
    if (rows[i][0].some((v, k) => Math.abs(v - rows[i][wide - 1][k]) > 1e-7)) continue
    n.fromBufferAttribute(normal, a).add(new T.Vector3().fromBufferAttribute(normal, b)).normalize()
    normal.setXYZ(a, n.x, n.y, n.z)
    normal.setXYZ(b, n.x, n.y, n.z)
  }
  return geometry
}

/** A tooth running along +z out of the spine, centred on height y. Its root flares into a rounded gap,
 *  it thins evenly towards the point and the point is blunted so it does not scratch the scalp. */
function combTooth(x: number, wide: number, flare: number, deep: number, from: number, to: number, y: number) {
  const reach = to - from
  // [z, width, depth]
  const sections = [[from, flare, .72], [from + .0008, flare * .98, .72], [from + .0013, wide * 1.12, .71],
    [from + .0022, wide, .69], [from + reach * .55, wide * .82, .55], [to - .0016, wide * .6, .4],
    [to - .0005, wide * .42, .29], [to, wide * .02, .01]]
  const ring = [[1, -.3], [1, .3], [.5, 1], [-.5, 1], [-1, .3], [-1, -.3], [-.5, -1], [.5, -1], [1, -.3]]
  return loft(sections.map(([z, w, d]) => ring.map(([u, v]) => [x + u * w / 2, y + v * deep * d / 2, z])))
}

/** The spine: a rolled bead along the back, thinning to the tooth roots, gently arched with rounded ends. */
function combSpine(length: number, width: number, thick: number, root: number) {
  const half = length / 2, turn = .0065
  // [share of the way from the roots to the back, share of the full thickness]
  const section = [[0, .74], [.3, .76], [.52, .8], [.6, .98], [.7, 1], [.86, .96], [.95, .74], [1, .34]]
  const stations: number[] = []
  for (const u of [0, .03, .1, .22, .4, .65, 1]) stations.push(-half + turn * u, half - turn * u)
  for (let i = 1; i < 64; i++) stations.push(-half + turn + (length - turn * 2) * i / 64)
  stations.sort((a, b) => a - b)
  const rows = stations.map(x => {
    const end = Math.max(0, Math.abs(x) - (half - turn)) / turn
    const arched = -width / 2 * (1 - .1 * (x / half) ** 2)
    const back = arched + turn * (1 - Math.sqrt(Math.max(0, 1 - end * end)))
    const at = ([u, h]: number[], s: number) => [x, thick / 2 + s * h * thick / 2 * (1 - .5 * end ** 3 * u), root + (back - root) * u]
    // Underside from the roots to the back, then over the top to the roots again.
    return [...section.map(p => at(p, -1)), ...[...section].reverse().map(p => at(p, 1))]
  })
  // The face between the teeth and the two ends have vertices of their own, so their edges stay crisp.
  const face = loft(rows.map(row => [row[row.length - 1], row[0]]))
  const ends = [rows[0], rows[rows.length - 1]].map((row, side) => {
    const mid = row.reduce((sum, p) => [sum[0] + p[0] / row.length, sum[1] + p[1] / row.length, sum[2] + p[2] / row.length], [0, 0, 0])
    const geometry = new T.BufferGeometry(), index: number[] = []
    geometry.setAttribute('position', new T.Float32BufferAttribute([...row, mid].flat(), 3))
    for (let k = 0; k < row.length; k++) {
      const a = k, b = (k + 1) % row.length
      index.push(row.length, side ? a : b, side ? b : a)
    }
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    return geometry
  })
  return [loft(rows), face, ...ends]
}

// A used comb is not one even colour: pomade and scurf dull the tooth roots, fingers leave the spine patchy,
// and tortoiseshell celluloid is clouded right through. Painted per point over the finish.
const worn = new Map<T.Material, T.Material>()

function combWear(geometry: T.BufferGeometry, material: T.Material, length: number, root: number) {
  const p = geometry.attributes.position, colour: number[] = [], uv: number[] = []
  const tint = (material as T.MeshStandardMaterial).color
  const dark = !!tint && tint.r * .21 + tint.g * .72 + tint.b * .07 < .03
  // What the residue does to the finish: greys a black comb, browns a pale one.
  const film = dark ? [13, 11.5, 9] : [.72, .62, .45]
  const clouded = material === combFinish('tortoise')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    uv.push(x, -z)
    const patch = .5 + .3 * Math.sin(x * 190 + Math.sin(x * 71) * 3) + .2 * Math.sin(x * 830 + z * 610 + y * 900)
    const near = Math.max(0, 1 - Math.abs(z - root - .0012) / .0048)
    // More of it at the coarse end, which does the dressing.
    const amount = Math.min(1, near * patch * patch * (x > 0 ? 1.25 : .8) + .07 * patch * (1 - Math.abs(x) * 2 / length))
    const blot = clouded ? Math.max(.35, 1 + .85 * Math.sin(x * 260 + Math.sin(z * 420) * 2) * Math.sin(z * 330 + x * 140)) : 1
    for (const f of film) colour.push(blot * (1 + (f - 1) * amount))
  }
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
}

/** A flat dressing comb, wide teeth at one end and fine at the other. Its spine runs along x and it
 *  rests just clear of y = 0. hairs is how many cut hairs are still caught in the teeth. */
export function comb(material: T.Material, length = .19, width = .034, thick = .004, hairs = 0) {
  const g = new T.Group(), half = length / 2, root = -width * .08, tip = width / 2
  const guard = .0042
  const parts = combSpine(length, width, thick, root)
  // Each tooth starts just inside the spine.
  const start = root - .0008
  // The stout end teeth that guard the rest, a hair's breadth inside the ends of the spine.
  for (const s of [-1, 1]) parts.push(combTooth(s * (half - guard / 2 - .0001), guard, guard, thick * .94, start, tip, thick / 2))
  const inner = half - guard - .0007
  for (let x = inner; x > -inner + .001;) {
    const pitch = x > 0 ? .0056 : .0034
    parts.push(combTooth(x - pitch * .3, pitch * .54, pitch * .8, thick * .92, start, tip - .0004, thick / 2))
    x -= pitch
  }
  const geometry = mergeGeometries(parts)!
  parts.forEach(part => part.dispose())
  combWear(geometry, material, length, root)
  geometry.translate(0, CLEAR, 0)
  if (!worn.has(material)) {
    const own = material.clone() as T.MeshStandardMaterial
    own.vertexColors = true
    worn.set(material, own)
  }
  g.add(new T.Mesh(geometry, worn.get(material)!))
  const q = random(1931)
  for (let i = 0; i < hairs; i++) {
    // Each lies across a few teeth near the root, slips off them and ends on whatever the comb lies on.
    const x = (q() - .5) * length * .7, z = root + (tip - root) * (.15 + .3 * q()), lean = q() < .5 ? -1 : 1
    // The top of the teeth here, and the hair's own radius above it.
    const on = CLEAR + thick * .84, far = .009 + .009 * q(), bend = (q() - .5) * .004
    wire(g, [[x, on, z], [x + lean * .004, on + .0001, z + .0015 + bend], [x + lean * far * .65, on, z + .004],
      [x + lean * far, thick * .45, z + .006 + bend], [x + lean * (far + .004), .0004, z + .008 + q() * .003],
      [x + lean * (far + .009 + .006 * q()), .0003, tip + .001 + bend / 2]], .00008, '#15100c')
  }
  return g
}

/** A hand mirror laid face down: chased brass back, rolled rim and turned wooden handle. */
export function handMirror() {
  const g = new T.Group()
  const brass = shopFinish('oldbrass', .3, .85, '#e2c686', .7), wood = shopFinish('rosewood', .3, 0, '#b98a68', .5)
  const back = new T.Mesh(new T.LatheGeometry([[0, 0], [.058, 0], [.062, .003], [.062, .006], [.059, .01], [.055, .0095], [.052, .0075], [.03, .012], [.018, .0125], [.016, .011], [0, .0135]]
    .map(([r, y]) => new T.Vector2(r, y)), 48), brass)
  g.add(back)
  const ring = (radius: number, tube: number, y: number) => {
    const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 6, 48), brass)
    mesh.rotation.x = Math.PI / 2
    mesh.position.y = y
    g.add(mesh)
  }
  ring(.06, .0022, .007)
  ring(.038, .0014, .011)
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8
    const bead = new T.Mesh(new T.SphereGeometry(.0028, 8, 6), brass)
    bead.position.set(Math.cos(a) * .046, .0092, Math.sin(a) * .046)
    g.add(bead)
  }
  const grip = new T.Mesh(new T.LatheGeometry([[0, 0], [.009, 0], [.011, .008], [.007, .02], [.0085, .045], [.0105, .068], [.009, .08], [0, .085]]
    .map(([r, y]) => new T.Vector2(r, y)), 20), wood)
  grip.rotation.x = Math.PI / 2
  grip.position.set(0, .0085, .068)
  g.add(grip)
  rod(g, [0, .0075, .056], [0, .008, .07], .0085, brass, 14)
  return g
}

/** A cut-throat razor lying open: tortoise scales, steel tang and a hollow ground blade. */
export function razor(open = 2.5) {
  const g = new T.Group(), steel = toolSteel(), scale = combFinish('tortoise'), brass = shopFinish('oldbrass', .35, .8)
  // The two scales, pivot at the origin, the tail to -x.
  g.add(slab([[-.125, -.006], [-.11, -.009], [-.06, -.007], [-.005, -.008], [.007, -.004], [.007, .004], [-.005, .008], [-.06, .006], [-.11, .007], [-.125, .002]], .011, scale, .0022))
  for (const x of [0, -.112]) rod(g, [x, .0105, 0], [x, .0122, 0], .0028, brass, 10)
  const blade = new T.Group()
  blade.add(slab([[-.004, -.003], [.028, -.0025], [.028, .0025], [-.004, .003]], .003, steel, .0006))
  blade.add(slab([[.024, -.011], [.098, -.012], [.102, -.006], [.096, .008], [.03, .008], [.024, .002]], .0014, steel, .0003))
  // Thick spine and the little tail on the tang.
  rod(blade, [.026, .0016, -.0105], [.097, .0016, -.0115], .0017, steel, 8)
  wire(blade, [[-.003, .0015, 0], [-.014, .0015, .004], [-.022, .0015, .012]], .0018, '#b9bcb6')
  blade.rotation.y = Math.PI - open
  blade.position.y = .0045
  g.add(blade)
  return g
}

/** A leather strop hanging from a swivel: origin at the hanging ring, strap down -y, broad face to x. */
export function strop(length = .48) {
  const g = new T.Group(), brass = shopFinish('oldbrass', .35, .8), leather = shopFinish('manila', .5, 0, '#8a4a24', .8)
  const ring = new T.Mesh(new T.TorusGeometry(.016, .0028, 8, 24), brass)
  ring.rotation.y = Math.PI / 2
  ring.position.y = -.016
  g.add(ring)
  const cuff = (y: number, h: number) => {
    const mesh = new T.Mesh(new T.BoxGeometry(.011, h, .052), brass)
    mesh.position.y = y
    g.add(mesh)
  }
  rod(g, [0, -.03, 0], [0, -.05, 0], .006, brass, 10)
  cuff(-.06, .022)
  const strap = new T.Mesh(new T.BoxGeometry(.006, length, .048, 1, 24, 1), leather)
  const p = strap.geometry.attributes.position
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin((p.getY(i) / length + .5) * Math.PI) * .007)
  strap.geometry.computeVertexNormals()
  strap.position.y = -.07 - length / 2
  g.add(strap)
  // Canvas backing strap behind the leather, then the pull handle.
  const backing = new T.Mesh(new T.BoxGeometry(.003, length, .044), shopFinish('hessian', .9, 0, '#d8cbb0', .8))
  backing.position.set(-.006, -.07 - length / 2, 0)
  g.add(backing)
  cuff(-.08 - length, .022)
  rod(g, [0, -.09 - length, 0], [0, -.11 - length, 0], .004, brass, 8)
  const grip = new T.Mesh(new T.CylinderGeometry(.009, .009, .06, 16), shopFinish('rosewood', .3, 0, '#b98a68'))
  grip.rotation.x = Math.PI / 2
  grip.position.y = -.115 - length
  g.add(grip)
  for (const z of [-.031, .031]) {
    const knob = new T.Mesh(new T.SphereGeometry(.0105, 12, 8), brass)
    knob.position.set(0, -.115 - length, z)
    g.add(knob)
  }
  return g
}

/** A bent steel bar lying through points. */
function steelBar(g: T.Group, points: [number, number, number][], radius: number, material: T.Material) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  g.add(new T.Mesh(new T.TubeGeometry(path, 16, radius, 10), material))
  // Round off both ends of the bar.
  for (const p of [points[0], points[points.length - 1]]) {
    const end = new T.Mesh(new T.SphereGeometry(radius, 10, 6), material)
    end.position.set(...p)
    g.add(end)
  }
}

// One shear blade from tang to point: x, cutting edge, spine, thickness.
const BLADE = [[-.012, 0, .0055, .0032], [-.004, 0, .0095, .0032], [.012, 0, .0105, .0032], [.04, 0, .0084, .003],
  [.07, 0, .006, .0026], [.092, .0002, .0038, .002], [.104, .0009, .0015, .0009]]
// Its section, as parts of the width and the thickness: flat inner face, ground bevel, hollow, ridge and rounded back.
const SECTION = [[0, 0], [0, .25], [.2, .82], [.52, .6], [.8, 1], [1, .6], [.94, 0]]

/** The faces of the blade between the named section points. s = -1 turns it over for the lower half. */
function bladeGeometry(sides: number[], s: number, ends: boolean) {
  const position: number[] = [], uv: number[] = []
  const at = (i: number, j: number) => {
    const [x, edge, spine, thick] = BLADE[i], [w, h] = SECTION[j % SECTION.length]
    return [x, h * thick, edge + (spine - edge) * w]
  }
  const face = (...corners: number[][]) => {
    for (const [x, y, z] of corners) {
      position.push(x, y, z)
      uv.push(x * 8, (z + y) * 8)
    }
  }
  for (let i = 0; i < BLADE.length - 1; i++) for (const j of sides) {
    face(at(i, j), at(i + 1, j + 1), at(i + 1, j))
    face(at(i, j), at(i, j + 1), at(i + 1, j + 1))
  }
  if (ends) for (let j = 1; j < SECTION.length - 1; j++) {
    const last = BLADE.length - 1
    face(at(0, 0), at(0, j + 1), at(0, j))
    face(at(last, 0), at(last, j), at(last, j + 1))
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  // Half a turn about the blade: the ground face looks down and the edge faces the other blade.
  if (s < 0) geometry.rotateX(Math.PI).translate(0, .0032, 0)
  return geometry
}

/** Barber's scissors lying a little open, pivot at the origin and blades to +x. The first two children are the halves. */
export function scissors(open = .13) {
  const g = new T.Group(), steel = toolSteel()
  // The freshly stropped bevel is brighter than the body; the screw has tarnished.
  const honed = shopFinish('zinc', .12, .95, '#ffffff', .05), dull = shopFinish('zinc', .42, .8, '#8d877b', .3)
  for (const s of [-1, 1]) {
    const half = new T.Group()
    half.add(new T.Mesh(bladeGeometry([0, 2, 3, 4, 5, 6], s, true), steel), new T.Mesh(bladeGeometry([1], s, false), honed))
    // The shank runs back across the pivot to the finger ring on the other side.
    steelBar(half, [[-.006, .0028, s * .003], [-.022, .0028, -s * .008], [-.042, .0032, -s * .0175], [-.053, .0035, -s * .022]], .0027, steel)
    // Oval eyes, longer along the handle than across it.
    const ring = new T.Mesh(new T.TorusGeometry(.0154, .0034, 12, 40), steel)
    ring.rotation.x = Math.PI / 2
    ring.scale.x = 1.12
    ring.position.set(-.067, .0036, -s * .027)
    half.add(ring)
    // The rest for the last finger curls off the finger's ring; the thumb's ring carries the little stop.
    if (s < 0) steelBar(half, [[-.077, .0036, .04], [-.086, .0036, .046], [-.093, .0036, .044], [-.095, .0036, .039]], .0018, steel)
    else {
      const stop = new T.Mesh(new T.SphereGeometry(.0024, 10, 8), bakelite())
      stop.position.set(-.064, .0036, -.012)
      half.add(stop)
    }
    half.position.y = s > 0 ? .0032 : 0
    half.rotation.y = -s * open
    g.add(half)
  }
  // Snippets of the last head still cling by the pivot.
  const top = g.children[1] as T.Group, hair = shopFinish('castiron', .5, 0, '#241811', .1)
  for (const [x, z, dx, dz] of [[.014, .004, .011, .006], [.021, .008, .009, -.004], [.031, .002, .007, .007], [.047, .005, .012, .002]])
    rod(top, [x, .0034, z], [x + dx, .0034, z + dz], .00022, hair, 4)
  // Pivot screw with its washer and slot.
  rod(g, [0, 0, 0], [0, .0068, 0], .0048, steel, 20)
  rod(g, [0, .0067, 0], [0, .0076, 0], .0033, dull, 20)
  const slot = new T.Mesh(new T.BoxGeometry(.0054, .0003, .0009), bakelite())
  slot.position.y = .0076
  slot.rotation.y = .7
  g.add(slot)
  return g
}
