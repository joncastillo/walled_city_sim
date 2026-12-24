import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { cellUV } from './canvas-lorry-kit'
import type { Person } from '../../../../../../components/characters/people'
import { bandRound, collar, type Fit } from './constable-and-children-fit'
import { kitCell, kitSkins } from './constable-and-children-uniform'

// What the two school children carry and wear on their shirts. The rattan school case is the woven cane box
// Hong Kong primary pupils carried by a handle for decades; by 1989 it was giving way to nylon bags, so these
// two are a little old-fashioned. The school and its badge are invented.

// A rattan case. Origin: the top of the handle, where the fingers close; it hangs below. size 1 is 30 cm long.
export function rattanCase(size = 1) {
  const { cloth, gloss } = kitSkins(), g = new T.Group(), w = .3, h = .2, d = .095, top = -.052
  g.name = 'rattan-case'
  const add = (name: string, geo: T.BufferGeometry, finish: T.Material = cloth) => { const m = new T.Mesh(geo, finish); m.name = name; g.add(m); return m }
  // The body, a little bellied, with the weave running round it.
  const body = new RoundedBoxGeometry(w, h, d, 4, .016), p = body.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2); p.setZ(i, p.getZ(i) * (1 + .1 * (1 - x * x) * (1 - y * y))) }
  body.computeVertexNormals()
  add('case-body', cellUV(body, kitCell('rattan', 3))).position.y = top - h / 2
  // The lid's edge: a bound cane rim two thirds of the way up, and the same round the foot.
  const rim = (y: number, grow: number) => add('case-rim', cellUV(new RoundedBoxGeometry(w + grow, .012, d + grow + .008, 2, .005), kitCell('rattan', 60))).position.set(0, top - h + y, 0)
  rim(h * .66, .008); rim(.008, .006)
  // The handle: a hoop of thick cane on two wrapped lugs.
  const hoop = new T.CatmullRomCurve3([[-.07, top, 0], [-.062, top + .03, 0], [-.03, -.006, 0], [0, -.002, 0], [.03, -.006, 0], [.062, top + .03, 0], [.07, top, 0]].map(v => new T.Vector3(...v)))
  add('case-handle', cellUV(new T.TubeGeometry(hoop, 24, .0065, 7), kitCell('rattan', 70)))
  for (const s of [-1, 1]) add('case-lug', cellUV(new T.CylinderGeometry(.011, .011, .016, 8), kitCell('rattan', 60))).position.set(s * .07, top + .004, 0)
  // Two cane loops over pegs hold the lid shut, on the face away from the leg.
  for (const s of [-1, 1]) {
    const loop = new T.CatmullRomCurve3([[s * .08 - .012, top - h * .3, d / 2 + .008], [s * .08 - .01, top - h * .42, d / 2 + .014], [s * .08, top - h * .46, d / 2 + .015], [s * .08 + .01, top - h * .42, d / 2 + .014], [s * .08 + .012, top - h * .3, d / 2 + .008]].map(v => new T.Vector3(...v)))
    add('case-loop', cellUV(new T.TubeGeometry(loop, 12, .003, 5), kitCell('rattan', 70)))
    add('case-peg', cellUV(new T.CylinderGeometry(.005, .005, .03, 6).rotateZ(Math.PI / 2), kitCell('grip')), gloss).position.set(s * .08, top - h * .43, d / 2 + .012)
  }
  g.scale.setScalar(size)
  return g
}

// What makes the figure's plain top a school shirt: an open collar, a buttoned front, the school badge on the
// left breast, and a narrow black belt where the shirt is tucked into the shorts at waist metres.
export function shirtFittings(f: Fit, waist: number) {
  const { cloth, gloss } = kitSkins(), arm = f.rest('armL'), neck = f.rest('neck')
  const pin = (name: string, geo: T.BufferGeometry, finish: T.Material = cloth) => { const m = new T.Mesh(geo, finish); m.name = name; f.pin(name === 'school-belt' ? 'hips' : 'torso', m) }
  pin('school-collar', cellUV(collar(f, .66), kitCell('white')))
  const top = neck.y - .012, long = top - waist - .012
  pin('school-placket', cellUV(f.onFront(['Top'], 0, top - long / 2, .024, long, .0022, 7), kitCell('placket')))
  pin('school-badge', cellUV(f.onFront(['Top'], -.052, arm.y - .075, .05, .05, .0022, 4), kitCell('crest')))
  pin('school-belt', cellUV(bandRound(f.girth(['Bottom'], waist - .008, .01), waist - .012, waist + .012, .0045, 1, .003, 32), kitCell('leather', 14)), gloss)
}

// Spectacles for a schoolboy of the 1980s: round-cornered black plastic frames, a little big for his face. They
// are placed by the figure's own eyes and pinned to its head. Call before posing.
let glass: T.MeshPhysicalMaterial | undefined
export function spectacles(body: Person) {
  const { gloss } = kitSkins(), eyes = new T.Box3(), black = kitCell('leather', 14), g = new T.Group()
  body.model.updateMatrixWorld(true)
  body.model.traverse(o => { const m = o as T.Mesh; if (m.isMesh && m.name.endsWith('Eyes')) { m.geometry.computeBoundingBox(); eyes.union(m.geometry.boundingBox!) } })
  if (eyes.isEmpty()) return
  const y = (eyes.min.y + eyes.max.y) / 2 - .001, half = eyes.max.x * .66, z = eyes.min.z - .011, rw = .0185, rh = .0155
  const add = (name: string, geo: T.BufferGeometry, finish: T.Material = gloss) => { const m = new T.Mesh(geo, finish); m.name = name; g.add(m); return m }
  const tube = (points: number[][], r: number) => cellUV(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)), false, 'catmullrom', .4), 14, r, 6), black)
  glass ??= new T.MeshPhysicalMaterial({ name: 'spectacle-glass', color: '#dfe8ea', transparent: true, opacity: .16, roughness: .06, depthWrite: false })
  for (const s of [-1, 1]) {
    // The rim: a rounded square, thicker along the brow.
    const rim: T.Vector3[] = []
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), k = (Math.abs(c) ** 2.6 + Math.abs(d) ** 2.6) ** (-1 / 2.6); rim.push(new T.Vector3(s * half + c * k * rw, y + d * k * rh, z - .0015 * Math.abs(c * k))) }
    add('spectacle-rim', cellUV(new T.TubeGeometry(new T.CatmullRomCurve3(rim, true), 40, .0017, 6, true), black))
    add('spectacle-lens', new T.CircleGeometry(1, 20).scale(rw * 1.04, rh * 1.04, 1).rotateY(Math.PI).translate(s * half, y, z), glass)
    // The side: from the rim's outer corner back over the ear, then hooked down behind it.
    const ear = eyes.max.x * 2.02
    add('spectacle-side', tube([[s * (half + rw), y + .006, z], [s * (ear + .001), y + .006, z + .03], [s * (ear + .003), y + .008, z + .075], [s * (ear + .001), y + .003, z + .098], [s * (ear - .003), y - .014, z + .108]], .0015))
  }
  add('spectacle-bridge', tube([[-(half - rw), y + .005, z], [0, y + .008, z - .003], [half - rw, y + .005, z]], .0016))
  const head = body.bones.head
  g.position.sub(body.model.worldToLocal(head.getWorldPosition(new T.Vector3())))
  head.add(g)
}

// A rounder, younger face: the cheeks and the jaw are widened in this figure's own copy of its head, leaving the
// middle of the face (the eyes, the nose and the mouth, which are separate parts) where it was.
export function fullCheeks(body: Person, amount = .1) {
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.name.endsWith('Head')) return
    const geometry = mesh.geometry = mesh.geometry.clone(), at = geometry.attributes.position
    geometry.computeBoundingBox()
    const box = geometry.boundingBox!, tall = box.max.y - box.min.y, wide = box.max.x
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), t = (at.getY(i) - box.min.y) / tall
      // Fullest at the height of the mouth, nothing by the eyes or under the chin; only on the face's front half.
      const band = T.MathUtils.smoothstep(t, .1, .3) * (1 - T.MathUtils.smoothstep(t, .4, .58)), side = T.MathUtils.smoothstep(Math.abs(x) / wide, .3, .75), front = 1 - T.MathUtils.smoothstep(at.getZ(i), 0, box.max.z * .6)
      at.setX(i, x * (1 + amount * band * side * front))
      at.setZ(i, at.getZ(i) - amount * .012 * band * side * front)
    }
    geometry.computeVertexNormals()
  })
}

// Hair clipped close: the figure's loose strands are left off, so only the short hair painted on its scalp shows.
export function cropped(body: Person) { body.model.traverse(o => { if (o.name.endsWith('Strands')) o.visible = false }) }
