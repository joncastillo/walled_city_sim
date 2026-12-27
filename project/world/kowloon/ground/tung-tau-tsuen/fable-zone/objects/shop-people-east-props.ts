import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import capeShade from '../assets/shop-people-east/cape-shade.webp?url'
import capeModel from '../assets/shop-people-east/cape.glb?url'
import { Bag, painted, random, speckle } from './lot-9-kit'

// What the people of lots 5 to 8 have in their hands and about them. All of it is invented dressing for invented
// trades. Each thing is small, so two shared materials serve: a matte one with a fine weave or grain that takes
// any tint, and a brushed metal.
let kit: { matte: T.Material, metal: T.Material } | undefined
function mats() {
  return kit ??= {
    matte: Object.assign(painted(256, 256, (c, w, h) => {
      const r = random(7)
      c.fillStyle = '#e9e7e1'; c.fillRect(0, 0, w, h)
      for (let i = 0; i < w; i += 2) { c.fillStyle = 'rgba(0,0,0,' + (.02 + r() * .05) + ')'; c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1) }
      speckle(c, 0, 0, w, h, r, 1500, ['rgba(0,0,0,.07)', 'rgba(255,255,255,.1)', 'rgba(90,70,40,.06)'], 2)
    }, { tile: .1, rough: .88, both: true }), { name: 'shop-people-matte' }),
    metal: Object.assign(painted(128, 128, (c, w, h) => {
      const r = random(9)
      c.fillStyle = '#d6d6d2'; c.fillRect(0, 0, w, h)
      for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.1)'; c.fillRect(0, r() * h, w, 1) }
    }, { tile: .05, rough: .34, metal: .75 }), { name: 'shop-people-metal' }),
  }
}
const lathe = (points: [number, number][], sides = 12) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), sides)

// A watchmaker's loupe, worn in the eye. Origin: the rim against the brow; it points to -z.
export function loupe() {
  const b = new Bag(), { matte } = mats()
  b.put(matte, new T.CylinderGeometry(.013, .017, .03, 12, 1, true), { at: [0, 0, -.015], turn: [Math.PI / 2, 0, 0], tint: '#1b1a19' })
  return b.finish()
}

// A wrist watch with its back off, held by the case. Origin: the middle of the case; the dial faces +y.
export function watch() {
  const b = new Bag(), { matte, metal } = mats()
  b.put(metal, new T.CylinderGeometry(.017, .017, .008, 16), { tint: '#d9d2b8' })
  b.put(matte, new T.CylinderGeometry(.0145, .0145, .0085, 16), { tint: '#e8e4d4' })
  for (const s of [-1, 1]) b.box(matte, 0, -.002, s * .042, .016, .003, .05, '#3a2a20', [s * .25, 0, 0])
  return b.finish()
}

// A watchmaker's screwdriver. Origin: where the fingers pinch it; the blade runs to -y.
export function screwdriver() {
  const b = new Bag(), { matte, metal } = mats()
  b.rod(metal, [0, -.065, 0], [0, 0, 0], .0014, '#c9c9c4', 5); b.rod(metal, [0, 0, 0], [0, .045, 0], .004, '#b8b4a8', 8)
  b.put(matte, new T.CylinderGeometry(.0065, .0065, .006, 10), { at: [0, .048, 0], tint: '#8a2a22' })
  return b.finish()
}

// A grocer's tin scoop with rice running out of its lip. Origin: the handle in the fist; the mouth is toward -z.
export function scoop() {
  const b = new Bag(), { matte, metal } = mats()
  b.put(metal, new T.CylinderGeometry(.042, .042, .13, 12, 1, true, Math.PI / 2, Math.PI), { at: [0, 0, -.11], turn: [Math.PI / 2, 0, 0], tint: '#b9b8b0' })
  b.put(metal, new T.CircleGeometry(.042, 12, Math.PI, Math.PI), { at: [0, 0, -.045], tint: '#a9a8a0' })
  b.rod(matte, [0, -.004, -.045], [0, -.004, .05], .013, '#7a5a38', 8)
  // The rice still in it, and the stream falling from the lip.
  b.put(matte, new T.SphereGeometry(.04, 10, 6).scale(.9, .35, 1.4), { at: [0, -.022, -.1], tint: '#efece0' })
  b.put(matte, new T.CylinderGeometry(.012, .006, .12, 6), { at: [0, -.09, -.178], tint: '#efece0' })
  return b.finish()
}

// A sheet of brown paper in the pan of the balance and the rice heaped on it. Origin: the middle of the pan.
export function riceOnPaper() {
  const b = new Bag(), { matte } = mats()
  b.put(matte, lathe([[0, .012], [.1, .016], [.15, .034], [.19, .07]], 4), { turn: [0, Math.PI / 4, 0], tint: '#a98c5c' })
  b.put(matte, new T.SphereGeometry(.105, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .62, 1), { at: [0, .016, 0], tint: '#f1eee2' })
  return b.finish()
}

// A woman's purse of the clasp kind. Origin: its middle; the clasp is along +y.
export function purse() {
  const b = new Bag(), { matte, metal } = mats()
  b.put(matte, new T.SphereGeometry(.05, 12, 8).scale(1, .72, .34), { tint: '#6e2430' })
  b.rod(metal, [-.04, .03, 0], [.04, .03, 0], .004, '#c9b46a', 6)
  for (const s of [-1, 1]) b.put(metal, new T.SphereGeometry(.006, 6, 5), { at: [s * .006, .04, 0], tint: '#c9b46a' })
  return b.finish()
}

// A nylon shopping bag with two webbing handles, half full. Origin: where the handles gather; it hangs to -0.46.
export function shoppingBag() {
  const b = new Bag(), { matte } = mats(), r = random(3)
  const body = new T.BoxGeometry(.3, .28, .11, 4, 4, 2), p = body.getAttribute('position')
  // Soft sides: fuller toward the bottom, pinched toward the mouth.
  for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + .14) / .28, k = 1 - v * .28; p.setXYZ(i, p.getX(i) * k + (r() - .5) * .006, p.getY(i), p.getZ(i) * (1.25 - v * .7)) }
  body.computeVertexNormals()
  b.put(matte, body, { at: [0, -.32, 0], tint: '#3d5f8a' })
  // Two pale bands woven into the nylon, a little proud of it so they do not flicker.
  for (const s of [-1, 1]) b.put(matte, new T.BoxGeometry(.262, .014, .124), { at: [0, -.33 + s * .06, 0], tint: '#cfcab8' })
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.rod(matte, [t * .085, -.19, s * .04], [t * .012, 0, s * .008], .006, '#2c466a', 5)
  // Something green and leafy standing out of the top.
  for (let i = 0; i < 5; i++) b.put(matte, new T.SphereGeometry(.035, 6, 4).scale(.6, 1.5, .5), { at: [-.08 + i * .04, -.17 + r() * .02, (r() - .5) * .03], turn: [0, 0, (r() - .5) * .6], tint: i % 2 ? '#5d7d3f' : '#6f8f4a' })
  return b.finish()
}

// A barber's comb. Origin: the end held; it runs along +y, teeth toward -z.
export function comb() {
  const b = new Bag(), { matte } = mats()
  b.box(matte, 0, .085, 0, .003, .17, .012, '#1e1c1a')
  for (let i = 0; i < 26; i++) b.box(matte, 0, .012 + i * .006, -.014, .002, .003, .017, '#1e1c1a')
  return b.finish()
}

// Barber's scissors, a little open. Origin: between the finger rings; the blades run along +y.
export function scissors() {
  const b = new Bag(), { metal } = mats()
  for (const s of [-1, 1]) {
    b.put(metal, new T.BoxGeometry(.009, .1, .0016), { at: [s * .006, .075, 0], turn: [0, 0, -s * .1], tint: '#d2d2cc' })
    b.rod(metal, [s * .003, .025, 0], [s * .015, -.012, 0], .0022, '#c2c2bc', 5)
    b.put(metal, new T.TorusGeometry(.011, .0022, 5, 12), { at: [s * .019, -.024, 0], tint: '#c2c2bc' })
  }
  return b.finish()
}

// The white cotton cape a barber ties round the neck of a seated man. Its shape is not drawn by hand: a sheet
// with a neck hole was dropped over a seated figure and the barber's chair by Blender's cloth solver, and the
// shade of its folds baked into a picture (../assets/shop-people-east/cape.py makes both files). It is built
// about the point of the floor under his hips, his front toward -z, for a collar 1.203 m up; neck is the height
// of this man's collar, and the cloth is stretched to it. The group is empty until the model has loaded.
let capeCloth: T.MeshStandardMaterial | undefined
export function cape(neck: number) {
  const g = new T.Group(), b = new Bag(), { matte } = mats()
  g.name = 'barber-cape'
  if (!capeCloth) {
    const shade = new T.TextureLoader().load(capeShade)
    shade.colorSpace = T.SRGBColorSpace
    shade.flipY = false
    capeCloth = new T.MeshStandardMaterial({ name: 'shop-people-cape', map: shade, color: '#f1efe6', roughness: .9, side: T.DoubleSide })
  }
  new GLTFLoader().load(capeModel, file => file.scene.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh) return
    const cloth = new T.Mesh(mesh.geometry, capeCloth)
    cloth.name = 'barber-cape-cloth'
    cloth.scale.y = neck / 1.203
    g.add(cloth)
  }))
  // The strip of crepe paper tucked in at the collar.
  b.put(matte, new T.TorusGeometry(.066, .014, 6, 18), { at: [0, neck + .004, .04], turn: [Math.PI / 2 + .1, 0, 0], size: [1, 1.08, 1], tint: '#f4f2ea' })
  g.add(b.finish())
  return g
}

// A round wooden stool, its seat polished by use. Origin: the floor under its middle. Seat 0.42 m high.
export function stool() {
  const b = new Bag(), { matte } = mats()
  b.put(matte, lathe([[0, .42], [.15, .42], [.158, .405], [.15, .385], [0, .385]], 16), { tint: '#7a5c3a' })
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .6; b.rod(matte, [Math.cos(a) * .09, .39, Math.sin(a) * .09], [Math.cos(a) * .15, 0, Math.sin(a) * .15], .017, '#6a4e30', 7) }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .6, c = a + Math.PI / 2; b.rod(matte, [Math.cos(a) * .125, .17, Math.sin(a) * .125], [Math.cos(c) * .125, .17, Math.sin(c) * .125], .01, '#6a4e30', 6) }
  return b.finish()
}
