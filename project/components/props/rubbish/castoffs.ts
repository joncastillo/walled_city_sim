import { contact } from './contact'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Bigger things on a tip that a passer-by would name: a tied bag neck, a shoe, a foam meal box,
// a rolled mattress. Metres, resting on y = 0. r() gives 0 to 1.
type Rand = () => number
const made = new Map<string, T.MeshStandardMaterial>()
const finish = (color: string, roughness: number, side: T.Side = T.FrontSide) => {
  const key = color + roughness + side
  if (!made.has(key)) made.set(key, new T.MeshStandardMaterial({ color, roughness, side }))
  return made.get(key)!
}
const add = (g: T.Object3D, geometry: T.BufferGeometry, material: T.Material) => {
  const mesh = new T.Mesh(geometry, material)
  g.add(mesh)
  return mesh
}

// Tie off a bag: a twisted neck with two loose ears, set on the highest point of the placed bag.
export function tieBag(g: T.Group, bag: T.Mesh, r: Rand) {
  bag.updateMatrix()
  const at = bag.geometry.attributes.position, p = new T.Vector3(), top = new T.Vector3(0, -1, 0)
  for (let i = 0; i < at.count; i++) if (p.fromBufferAttribute(at, i).applyMatrix4(bag.matrix).y > top.y) top.copy(p)
  const knot = new T.Group()
  knot.position.copy(top).y -= .012
  // The loaded bag presses a dark seat into the heap under it.
  const size = bag.scale.x * .42
  contact(g, size, size, .009).position.set(bag.position.x, .009, bag.position.z)
  knot.rotation.set((r() - .5) * .7, r() * 6.3, (r() - .5) * .7)
  g.add(knot)
  const neck = new T.CylinderGeometry(.011, .03, .045, 14, 4, true), v = neck.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i), y = v.getY(i), z = v.getZ(i), a = Math.atan2(z, x), pleat = 1 + .28 * Math.sin(a * 7 + y * 140)
    v.setXYZ(i, x * pleat, y, z * pleat)
  }
  neck.computeVertexNormals()
  add(knot, neck.translate(0, .022, 0), bag.material as T.Material)
  add(knot, new T.TorusKnotGeometry(.0085, .0052, 32, 6, 2, 3).rotateX(Math.PI / 2).translate(0, .048, 0), bag.material as T.Material)
  // Red raffia wound twice under the knot, its cut tail hanging down the film.
  const raffia = finish('#a83a2c', .55)
  for (const y of [.012, .02]) add(knot, new T.TorusGeometry(.0225 - y * .25, .0022, 4, 18).rotateX(Math.PI / 2), raffia).position.y = y
  wire(knot, [[.02, .016, 0], [.045, .004, .008], [.06, -.035, .012 + r() * .02]], .0016, '#a83a2c')
  for (const s of [-1, 1]) {
    const ear = new T.ConeGeometry(.017, .055 + r() * .025, 7, 3, true)
    ear.translate(0, .03, 0).scale(1, 1, .3).rotateZ(-s * (.7 + r() * .5)).translate(s * .006, .048, 0)
    add(knot, ear, bag.material as T.Material)
  }
}

// A cast-off cloth shoe or plimsoll: moulded sole, rounded upper, dark opening and lace.
export function shoe(g: T.Object3D, tone: string, r: Rand) {
  const outline = new T.Shape()
  outline.moveTo(-.115, -.026)
  outline.bezierCurveTo(-.06, -.048, .02, -.03, .06, -.043)
  outline.bezierCurveTo(.135, -.052, .14, .05, .06, .044)
  outline.bezierCurveTo(.02, .034, -.06, .046, -.115, .028)
  outline.bezierCurveTo(-.132, .012, -.132, -.01, -.115, -.026)
  const sole = new T.ExtrudeGeometry(outline, { depth: .016, bevelEnabled: true, bevelSize: .004, bevelThickness: .003, bevelSegments: 2 })
  add(g, sole.rotateX(-Math.PI / 2).translate(0, .004, 0), finish('#8d8676', .75))
  // The upper: a dome drawn in over the toe and raised round the heel.
  const upper = new T.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), at = upper.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    at.setXYZ(i, x * .12, y * (.042 + .026 * Math.max(0, -x) + .004 * Math.sin(x * 14)), z * (.038 + .007 * Math.max(0, x)))
  }
  upper.computeVertexNormals()
  add(g, upper.translate(.002, .019, 0), finish(tone, .9))
  const mouth = add(g, new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2), finish('#14110e', 1))
  mouth.scale.set(.048, 1, .024)
  mouth.position.set(-.052, .074, 0)
  mouth.rotation.z = -.12
  const lip = add(g, new T.TorusGeometry(1, .1, 6, 28).rotateX(Math.PI / 2), finish(tone, .9))
  lip.scale.set(.05, .05, .026)
  lip.position.copy(mouth.position)
  lip.rotation.z = -.12
  for (let i = 0; i < 4; i++) {
    const x = .006 + i * .017, y = .075 - i * .006
    wire(g, [[x, y - .012, -.02], [x + .006, y, 0], [x, y - .012, .02]], .0019, '#b8b09a')
  }
  wire(g, [[.006, .074, 0], [-.01, .06, .045], [.02, .008, .07 + r() * .03]], .0019, '#b8b09a')
  // A rubbed toe cap, a heel stay and the stitched welt that joins upper to sole.
  const cap = add(g, new T.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), finish('#8d8676', .7))
  cap.scale.set(.028, .03, .036)
  cap.position.set(.096, .019, 0)
  add(g, new T.BoxGeometry(.006, .045, .022), finish('#6b5a44', .85)).position.set(-.118, .046, 0)
  for (let i = 0; i < 22; i++) for (const s of [-1, 1]) {
    const x = -.095 + i * .0085
    add(g, new T.BoxGeometry(.004, .0016, .0016), finish('#c4bba4', .9)).position.set(x, .0215, s * (.0395 + .006 * Math.max(0, x * 9)))
  }
  contact(g, .34, .15)
}

// A foam meal box left gaping, with rice stuck in the bottom and a pair of chopsticks.
export function mealBox(g: T.Object3D, r: Rand) {
  const foam = finish('#b7b4a6', .85)
  const half = (lid: boolean) => {
    const part = new T.Group()
    add(part, new RoundedBoxGeometry(.19, .008, .13, 2, .004).translate(0, .004, 0), foam)
    for (const [x, z, w, d] of [[0, .066, .19, .006], [0, -.066, .19, .006], [.096, 0, .006, .132], [-.096, 0, .006, .132]])
      add(part, new RoundedBoxGeometry(w, lid ? .022 : .036, d, 2, .0028).translate(x, lid ? .012 : .019, z), foam)
    if (lid) for (const x of [-.05, 0, .05]) add(part, new RoundedBoxGeometry(.012, .005, .1, 2, .002).translate(x, .009, 0), foam)
    return part
  }
  g.add(half(false))
  const lid = half(true)
  lid.position.set(0, .034, -.132)
  lid.rotation.x = .3 + r() * .3
  g.add(lid)
  const rice = finish('#a89c7c', .7)
  for (let i = 0; i < 46; i++) {
    const grain = add(g, new T.SphereGeometry(.0032, 5, 4).scale(2, 1, 1), rice)
    grain.position.set((r() - .6) * .14, .011, (r() - .5) * .09)
    grain.rotation.y = r() * 6
  }
  for (const z of [.012, .03]) rod(g, [-.11, .012, z], [.12, .046, z - .03], .0028, '#8a6c40', 6)
  // Sauce left in the corners, a few greens and the red rubber band that held it shut.
  const sauce = finish('#5c3413', .2), green = finish('#5c6b2a', .6)
  for (let i = 0; i < 6; i++) {
    const blot = add(g, new T.CircleGeometry(.008 + r() * .016, 9).rotateX(-Math.PI / 2), sauce)
    blot.position.set((r() - .5) * .15, .0088 + i * .0001, (r() - .5) * .09)
    blot.scale.z = .5 + r() * .5
  }
  for (let i = 0; i < 5; i++) {
    const leaf = add(g, new T.SphereGeometry(.009, 8, 4).scale(1.6, .25, .8), green)
    leaf.position.set(.02 + r() * .05, .013, (r() - .5) * .07)
    leaf.rotation.y = r() * 6
  }
  const band = add(g, new T.TorusGeometry(.04, .0018, 5, 28).rotateX(Math.PI / 2), finish('#9c3024', .5))
  band.position.set(.13, .003, .07)
  band.scale.z = .6
  // A soy sachet torn at one corner and a white china-style plastic spoon.
  const sachet = add(g, new RoundedBoxGeometry(.05, .006, .032, 2, .0028), finish('#3b1c10', .25))
  sachet.position.set(-.13, .004, .065)
  sachet.rotation.y = r() * 3
  const bowl = add(g, new T.SphereGeometry(.018, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.35, .5, 1), finish('#cfcabb', .35, T.DoubleSide))
  bowl.position.set(-.03, .019, .012)
  rod(g, [-.012, .019, .014], [.075, .026, .045], .004, '#cfcabb', 6)
  contact(g, .3, .24)
  contact(g, .26, .2).position.z = -.13
}

let ticking: T.Material | undefined
// A thin cotton mattress rolled and tied, its spiral ends showing, sagging under its own weight.
export function mattressRoll(g: T.Object3D, r: Rand) {
  ticking ??= new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    c.fillStyle = '#9c927c'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#4c5668'
    for (let x = 6; x < 256; x += 32) { c.fillRect(x, 0, 7, 256); c.fillRect(x + 11, 0, 2, 256) }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(70,48,22,${.07 + r() * .2})`
      c.beginPath(); c.arc(r() * 256, r() * 256, 2 + r() * r() * 34, 0, 7); c.fill()
    }
  }) })
  // A spiral ribbon with thickness, drawn as one outline and pushed along the roll.
  const turns = 2.6, steps = 90, spiral = (k: number, inset: number) => {
    const a = k * turns * Math.PI * 2, far = .035 + k * .095 - inset
    return new T.Vector2(Math.cos(a) * far, Math.sin(a) * far)
  }
  const outline = [...Array.from({ length: steps + 1 }, (_, i) => spiral(i / steps, 0)),
    ...Array.from({ length: steps + 1 }, (_, i) => spiral(1 - i / steps, .026))]
  const roll = new T.ExtrudeGeometry(new T.Shape(outline), { depth: .58, steps: 14, bevelEnabled: false })
  roll.translate(0, 0, -.29).rotateY(Math.PI / 2)
  const at = roll.attributes.position, uv = roll.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    uv.setXY(i, x * 2.2, (Math.atan2(y, z) / 6.283 + Math.hypot(y, z) * 3))
    const waist = 1 - .13 * Math.exp(-(((Math.abs(x) - .17) / .03) ** 2))
    at.setXYZ(i, x + .012 * Math.sin(y * 40 + z * 23), y * waist * .82 * (1 + .05 * Math.sin(x * 21)), z * waist * 1.06)
  }
  roll.computeVertexNormals()
  add(g, roll.translate(0, .105, 0), ticking)
  // Piped edges round both spiral ends, stuffing bursting from a split, and the weight on the ground.
  for (const end of [-.29, .29]) {
    const edge = Array.from({ length: 48 }, (_, i) => spiral(i / 47, 0))
    const cord = new T.CatmullRomCurve3(edge.map(p => new T.Vector3(end, .105 + p.y * .83, -p.x * 1.06)))
    add(g, new T.TubeGeometry(cord, 90, .0055, 5), finish('#39404e', .9))
  }
  for (let i = 0; i < 7; i++) {
    const tuft = add(g, new T.IcosahedronGeometry(.012 + r() * .012, 1).scale(1.4, .7, 1), finish('#cfc7b0', 1))
    tuft.position.set(.06 + r() * .07, .17 + r() * .02, .07 + r() * .03)
    tuft.rotation.set(r(), r() * 6, r())
  }
  contact(g, .72, .4)
  // The end that stood in the gutter has drunk brown water, and a loop of spare twine lies by it.
  const soak = new T.MeshStandardMaterial({ color: '#3a2a16', roughness: .5, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const stain = add(g, new T.CylinderGeometry(1, 1, .13, 30, 1, true, Math.PI * 1.05, Math.PI * .9).rotateZ(Math.PI / 2), soak)
  stain.scale.set(1, .114, .139)
  stain.position.set(.22, .106, 0)
  wire(g, [[-.17, .03, .14], [-.25, .006, .2], [-.34, .006, .16], [-.3, .006, .24], [-.2, .006, .27]], .0035, '#6a5636')
  for (const x of [-.17, .17]) {
    const tie = add(g, new T.TorusGeometry(1, .03, 5, 40).rotateY(Math.PI / 2), finish('#6a5636', .9))
    tie.scale.set(.14, .091, .12)
    tie.position.set(x, .106, 0)
    wire(g, [[x, .198, .01], [x + .03, .17, .09], [x + .02, .07, .15]], .0035, '#6a5636')
  }
}
