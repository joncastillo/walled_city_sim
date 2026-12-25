import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod, wire } from '../../../engine/objects'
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

/** A tooth running along +z from the spine: thick at the root, thinned to a rounded point, centred on height y. */
function combTooth(x: number, wide: number, deep: number, from: number, to: number, y: number) {
  const reach = to - from
  // Sections along the tooth, each a diamond with flattened faces: [z, half width, half depth].
  const sections = [[from, .5, .5], [from + reach * .55, .43, .36], [to - reach * .1, .3, .2], [to, .06, .05]]
    .map(([z, w, d]) => [[1, 0], [.55, 1], [-.55, 1], [-1, 0], [-.55, -1], [.55, -1]]
      .map(([u, v]) => new T.Vector3(x + u * wide * w, y + v * deep * d, z)))
  const points: number[] = [], uvs: number[] = []
  const face = (...corners: T.Vector3[]) => {
    for (const c of corners) { points.push(c.x, c.y, c.z); uvs.push(c.x, -c.z) }
  }
  for (let i = 1; i < sections.length; i++) for (let k = 0; k < 6; k++) {
    const a = sections[i - 1][k], b = sections[i - 1][(k + 1) % 6], c = sections[i][(k + 1) % 6], d = sections[i][k]
    face(a, b, c)
    face(a, c, d)
  }
  const end = sections[sections.length - 1]
  for (let k = 1; k < 5; k++) face(end[0], end[k], end[k + 1])
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.computeVertexNormals()
  return geometry
}

/** A flat dressing comb, wide teeth at one end and fine at the other. Its spine runs along x.
 *  hairs is how many cut hairs are still caught in the teeth. */
export function comb(material: T.Material, length = .19, width = .034, thick = .004, hairs = 0) {
  const g = new T.Group(), half = length / 2, root = -width * .08, tip = width / 2
  // The spine: a rounded back, dropping at each end into the guard tooth.
  const back = -width / 2, guard = .0042, turn = .006
  const shape = new T.Shape()
  shape.moveTo(-half, -root)
  shape.lineTo(-half, -(back + turn))
  shape.quadraticCurveTo(-half, -back, -half + turn, -back)
  shape.lineTo(half - turn, -back)
  shape.quadraticCurveTo(half, -back, half, -(back + turn))
  shape.lineTo(half, -root)
  const bevel = thick * .3
  const spine = new T.ExtrudeGeometry(shape, { depth: thick - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 8 })
  spine.rotateX(-Math.PI / 2)
  spine.translate(0, bevel, 0)
  const parts: T.BufferGeometry[] = [spine]
  // The stout end teeth that guard the rest.
  const start = root - .0008
  for (const s of [-1, 1]) parts.push(combTooth(s * (half - guard / 2), guard, thick * .92, start, tip, thick / 2))
  const inner = half - guard - .0007
  for (let x = inner; x > -inner + .001;) {
    const pitch = x > 0 ? .0056 : .0034
    parts.push(combTooth(x - pitch * .3, pitch * .56, thick * .72, start, tip - .0004, thick / 2))
    x -= pitch
  }
  g.add(new T.Mesh(mergeGeometries(parts)!, material))
  parts.forEach(part => part.dispose())
  const q = random(1931)
  for (let i = 0; i < hairs; i++) {
    // Each lies over a few teeth near the root and trails off past the tips.
    const x = (q() - .5) * length * .7, z = root + (tip - root) * (.1 + .35 * q()), lean = q() < .5 ? -1 : 1
    wire(g, [[x, thick * .5, z], [x + lean * .006, thick + .0004, z + .002], [x + lean * .014, thick + .001 + .002 * q(), z + .008 * q()],
      [x + lean * (.018 + .012 * q()), thick * .6, tip + .006 * q()]], .00011, '#15100c')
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

/** A bent steel bar lying through points in the x, z plane. */
function steelBar(g: T.Group, points: [number, number][], radius: number, material: T.Material) {
  const path = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, .0017, z)))
  g.add(new T.Mesh(new T.TubeGeometry(path, 16, radius, 8), material))
}

/** Barber's scissors lying a little open, pivot at the origin and blades to +x. */
export function scissors(open = .13) {
  const g = new T.Group(), steel = toolSteel()
  for (const s of [-1, 1]) {
    const half = new T.Group(), y = s > 0 ? .0032 : 0
    half.add(slab([[-.01, 0], [.1, 0], [.104, s * .0012], [.07, s * .0058], [.012, s * .0105], [-.008, s * .007]], .0032, steel, .0007))
    // The shank runs back across the pivot to the finger ring on the other side.
    steelBar(half, [[-.004, s * .002], [-.022, -s * .008], [-.042, -s * .018], [-.053, -s * .022]], .0032, steel)
    const ring = new T.Mesh(new T.TorusGeometry(.0155, .0036, 10, 28), s > 0 ? combFinish('red') : bakelite())
    ring.rotation.x = Math.PI / 2
    ring.position.set(-.067, .0036, -s * .027)
    half.add(ring)
    // The little rest for the last finger.
    if (s > 0) steelBar(half, [[-.076, -.040], [-.087, -.046], [-.092, -.040]], .0018, steel)
    half.position.y = y
    half.rotation.y = -s * open
    g.add(half)
  }
  rod(g, [0, 0, 0], [0, .0075, 0], .0045, shopFinish('oldbrass', .3, .85), 16)
  return g
}
