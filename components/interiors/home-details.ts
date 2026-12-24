// Small fittings and things left about on 5/F (family home) and 6/F (dumpling works).
// Added after the baked light, so the baked meshes and their order stay as they are.
// Each is placed from the bounds of the piece it belongs to, or against the surface found by a ray.
import * as T from 'three'
import { box, rod, paint, random, type XYZ } from '../../engine/objects'
import { tradeDrafts } from '../household/trade-drafts'
import { cookThings } from './cook-things'
import { hungThings } from './hung-things'
import { rushMat } from './rush-mat'
import { slungBedding, slungRig } from './slung-bed'

const steel = '#66675f', iron = '#2e2b26', wood = '#5c3f29', paper = '#b9ae90', enamel = '#b8b6aa'
const red = '#7e2c24', blue = '#3c5670', flour = '#cfc9b8', dough = '#c9bb95', rubber = '#24221f'

const slab = (g: T.Object3D, at: XYZ, size: XYZ, colour: string, turn = 0) => { const m = box(g as T.Group, at, size, paint(colour)); m.rotation.y = turn; return m }
const bar = (g: T.Object3D, a: XYZ, b: XYZ, r: number, colour: string) => rod(g as T.Group, a, b, r, paint(colour), 8)
const run = (g: T.Object3D, points: XYZ[], r: number, colour: string) => points.slice(1).forEach((p, i) => bar(g, points[i], p, r, colour))
const ring = (g: T.Object3D, at: XYZ, r: number, tube: number, colour: string, flat = true) => {
  const m = new T.Mesh(new T.TorusGeometry(r, tube, 6, 20), paint(colour))
  if (flat) m.rotation.x = Math.PI / 2
  m.position.set(...at)
  g.add(m)
  return m
}
// A soft, speckled patch lying flat: spilt flour or a wet stain.
const spills = new Map<string, T.Material>()
function spill(colour: string) {
  let made = spills.get(colour)
  if (made) return made
  const canvas = document.createElement('canvas'), rand = random(91)
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!
  c.fillStyle = '#fff'
  for (let i = 0; i < 2600; i++) {
    const a = rand() * Math.PI * 2, far = rand() ** .8 * 62 * (.75 + .25 * Math.sin(a * 3 + 1))
    c.globalAlpha = .28 * (1 - far / 70)
    c.beginPath()
    c.arc(64 + Math.cos(a) * far, 64 + Math.sin(a) * far, .6 + rand() * 2.6, 0, 7)
    c.fill()
  }
  made = new T.MeshLambertMaterial({ color: colour, map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false })
  spills.set(colour, made)
  return made
}
function patch(g: T.Object3D, x: number, y: number, z: number, r: number, colour: string, seed: number) {
  const m = new T.Mesh(new T.PlaneGeometry(r * 2.3, r * 2).rotateX(-Math.PI / 2), spill(colour))
  m.position.set(x, y + .004, z)
  m.rotation.y = seed
  g.add(m)
}
function slippers(g: T.Object3D, x: number, z: number, turn: number, colour: string) {
  for (const s of [-1, 1]) {
    const one = new T.Group()
    one.position.set(x + s * .06 * Math.cos(turn), 0, z - s * .06 * Math.sin(turn))
    one.rotation.y = turn + s * .12
    slab(one, [0, .01, 0], [.085, .02, .22], rubber)
    bar(one, [-.04, .02, .02], [0, .055, .05], .01, colour)
    bar(one, [0, .055, .05], [.04, .02, .02], .01, colour)
    g.add(one)
  }
}
// A cloth over a rail or edge, hanging in two uneven falls.
function towel(g: T.Object3D, at: XYZ, wide: number, fall: number, colour: string, turn = 0) {
  const one = new T.Group()
  one.position.set(...at)
  one.rotation.y = turn
  bar(one, [-wide / 2, 0, 0], [wide / 2, 0, 0], .014, colour)
  for (const [z, long, lean] of [[.016, fall, .04], [-.016, fall * .7, -.03]]) for (let i = 0; i < 4; i++) {
    const h = long * (1 - .07 * (i % 2)), m = slab(one, [-wide / 2 + (i + .5) * wide / 4, -h / 2, z + (i % 2) * .006], [wide / 4 + .002, h, .008], colour)
    m.rotation.x = -lean * (i % 2 ? .4 : 1)
  }
  for (const d of [.06, .09]) slab(one, [0, -fall + d, .027], [wide, .012, .004], paper)
  g.add(one)
}
function mug(g: T.Object3D, x: number, y: number, z: number) {
  bar(g, [x, y, z], [x, y + .085, z], .038, enamel)
  ring(g, [x, y + .086, z], .037, .004, blue)
  ring(g, [x + .046, y + .044, z], .024, .006, enamel, false)
}

// A drafted shape, standing with its foot at the point given. Shared geometry is cloned per use.
function draft(g: T.Object3D, name: string, at: XYZ, turn = 0) {
  const made = tradeDrafts.get(name)!.clone()
  made.traverse(o => { if (o instanceof T.Mesh) o.geometry = o.geometry.clone() })
  made.position.set(...at)
  made.rotation.y = turn
  g.add(made)
  return made
}

const unseen = new T.MeshBasicMaterial({ visible: false })
type Bounds = T.Box3
type Dress = (g: T.Group, b: Bounds, top: (x: number, z: number) => number, seed: number, piece: T.Object3D) => void

const people: Dress = (g, b, _, seed) => {
  // By a worker's feet: a tea mug, spilt flour and a dusting cloth.
  const rand = random(seed), x = b.max.x + .01 + rand() * .05, z = b.max.z - .02 - rand() * .12
  if (seed % 3) mug(g, x, 0, z)
  patch(g, 0, 0, b.max.z + .02, .11 + rand() * .06, '#6f6a5c', seed)
  patch(g, x - .14, 0, z + .1, .09, '#7d786a', seed + 3)
  // The cloth lies crumpled, not folded.
  const cloth = new T.Mesh(new T.IcosahedronGeometry(.075, 1), paint(seed % 2 ? '#77725f' : '#56636c'))
  const at = cloth.geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const fold = 1 + .3 * Math.sin(at.getX(i) * 90 + seed) * Math.cos(at.getZ(i) * 70)
    at.setXYZ(i, at.getX(i) * fold * 1.3, Math.max(0, at.getY(i)) * .4 * fold, at.getZ(i) * fold)
  }
  cloth.geometry.computeVertexNormals()
  cloth.position.set(b.min.x - .02 + rand() * .06, .004, z - .08)
  cloth.rotation.y = rand() * 3
  g.add(cloth)
}

const byKind: Record<string, Dress> = {
  shelving: (g, b) => {
    // Lining paper on the shelf edges, scalloped, pinned at the ends.
    for (let i = 1; i < 5; i++) {
      const y = .05 + i * .36
      slab(g, [0, y - .006, b.max.z - .0], [.83, .024, .004], i % 2 ? paper : '#a89a78')
      for (let k = 0; k < 11; k++) bar(g, [-.375 + k * .075, y - .02, b.max.z - .003], [-.375 + k * .075, y - .02, b.max.z + .004], .016, i % 2 ? paper : '#a89a78')
      for (const s of [-1, 1]) bar(g, [s * .43, y, b.max.z - .004], [s * .43, y, b.max.z + .008], .007, iron)
    }
  },
  sidetable: (g, b) => {
    slab(g, [0, .17, 0], [.31, .016, .27], wood)
    for (let i = 0; i < 4; i++) slab(g, [.01 * (i % 2), .184 + i * .011, 0], [.22, .01, .17], i % 2 ? paper : '#968d76', i * .07)
    slippers(g, -.03, b.max.z + .14, .25, blue)
  },
  sink: (g, b, top) => {
    run(g, [[0, top(0, 0) - .06, -.02], [0, .34, -.02], [0, .3, -.1], [0, .26, -.02], [0, .24, b.min.z + .02], [0, .02, b.min.z + .02]], .022, steel)
    for (const y of [.5, .34]) ring(g, [0, y, -.02], .024, .006, iron)
    slab(g, [b.max.x - .06, top(b.max.x - .06, b.max.z - .05) + .018, b.max.z - .05], [.085, .032, .055], '#a99a52', .2)
    towel(g, [-.04, top(-.04, b.max.z - .02) + .006, b.max.z + .004], .17, .25, '#7d857a')
    patch(g, .03, 0, b.max.z + .06, .17, '#2b2b27', 5)
    // An enamel basin hung on its nail above, hollow side out.
    draft(g, 'washbasin', [-.02, b.max.y + .34, b.min.z + .012]).rotation.x = Math.PI / 2
    bar(g, [-.02, b.max.y + .49, b.min.z], [-.02, b.max.y + .49, b.min.z + .045], .007, iron)
  },
  studydesk: (g, b) => {
    // A school satchel against a leg, a timetable pinned above and paper on the floor.
    const x = b.max.x + .07
    slab(g, [x, .13, .02], [.1, .26, .3], '#5f4a32').rotation.z = .1
    slab(g, [x + .055, .17, .02], [.02, .14, .29], '#4d3a27').rotation.z = .1
    run(g, [[x, .26, -.12], [x - .02, .42, 0], [x, .26, .14]], .008, iron)
    const z = b.min.z + .006
    slab(g, [-.1, b.max.y + .3, z], [.26, .34, .004], paper)
    slab(g, [-.1, b.max.y + .44, z + .003], [.24, .045, .002], red)
    for (let i = 0; i < 7; i++) slab(g, [-.1, b.max.y + .39 - i * .033, z + .003], [.22, .004, .002], '#4c4a40')
    for (const s of [-1, 0, 1]) slab(g, [-.1 + s * .058, b.max.y + .29, z + .003], [.003, .22, .002], '#4c4a40')
    for (const [dx, dz, t] of [[-.28, .34, .5], [.05, .44, -.3]]) slab(g, [dx, .004, b.max.z + dz - .28], [.14, .004, .19], paper, t)
  },
  tubebunk: (g, b) => {
    towel(g, [b.min.x - .012, 1.25, .08], .34, .5, '#8a6a62', -Math.PI / 2)
    slippers(g, -.3, b.max.z + .13, Math.PI + .2, red)
    slippers(g, .22, b.max.z + .11, Math.PI - .35, blue)
    mug(g, b.min.x + .16, 0, b.max.z + .1)
  },
  tubebunk2: (g, b) => {
    towel(g, [b.min.x - .012, 1.2, -.05], .32, .46, '#617a72', -Math.PI / 2)
    slippers(g, .35, b.max.z + .12, Math.PI + .4, '#54643c')
    slippers(g, -.4, b.max.z + .1, Math.PI - .1, red)
    // A school bag hung from the upper rail.
    run(g, [[.55, 1.45, b.max.z + .005], [.62, 1.3, b.max.z + .03], [.69, 1.45, b.max.z + .005]], .007, iron)
    slab(g, [.62, 1.17, b.max.z + .05], [.24, .27, .09], '#56633f')
    slab(g, [.62, 1.2, b.max.z + .1], [.22, .15, .012], '#47532f')
  },
  tv: (g, b) => {
    // A crocheted cover under the set, its points over the chest, and the aerial lead.
    slab(g, [0, -.004, b.max.z - .12], [.4, .006, .2], paper)
    for (let k = 0; k < 7; k++) slab(g, [-.18 + k * .06, -.04 - (k === 3 ? .04 : k % 2 * .02), b.max.z - .012], [.05, .075, .004], paper).rotation.z = Math.PI / 4
    run(g, [[-.1, .14, b.min.z + .01], [-.22, .02, b.min.z - .03], [-.32, -.25, b.min.z - .02], [-.3, -.72, b.min.z + .02], [-.5, -.73, b.min.z + .1]], .007, rubber)
    slab(g, [.17, .33, .03], [.07, .05, .05], '#8a7a5a', .3)
  },
  wallart: g => {
    for (const [x, high, half] of [[0, 1.78, .11], [.3, 1.8, .07], [.52, 1.615, .045]]) {
      for (const s of [-1, 1]) bar(g, [x, high + .09, .012], [x + s * half, high, .022], .0035, iron)
      bar(g, [x, high + .09, 0], [x, high + .09, .03], .008, iron)
    }
    // A tear-off calendar and a few snapshots below.
    slab(g, [.2, 1.22, .012], [.17, .24, .012], paper)
    slab(g, [.2, 1.31, .022], [.17, .06, .008], red)
    slab(g, [.2, 1.19, .022], [.07, .09, .004], '#35302a')
    slab(g, [.2, 1.095, .024], [.16, .012, .014], '#9a917a')
    for (const [x, y, t] of [[.42, 1.25, .08], [.53, 1.2, -.1], [-.08, 1.27, -.06]]) {
      slab(g, [x, y, .008], [.09, .065, .004], enamel).rotation.z = t
      slab(g, [x, y, .012], [.072, .048, .002], '#6b6252').rotation.z = t
    }
  },
  cookcorner: cookThings,
  'mei-hungbags': (g, _, __, ___, piece) => {
    // Out in the room there is no wall for the bags' shade or for a batten: hide both, and hang a pole.
    let rail = 0
    piece.traverse(o => {
      if (!(o instanceof T.Mesh) || Array.isArray(o.material)) return
      o.geometry.computeBoundingBox()
      const size = o.geometry.boundingBox!.getSize(new T.Vector3())
      const flat = o.material.transparent && o.geometry.type === 'PlaneGeometry'
      // The batten and the two cords that held it are the only long rods; the batten is the thick one.
      const long = o.geometry.type === 'CylinderGeometry' && Math.max(size.x, size.y, size.z) > .75
      if (long && Math.min(size.x, size.z) > .015) rail = o.getWorldPosition(new T.Vector3()).y
      if (flat || long) o.material = unseen
    })
    hungThings(g, rail)
  },
  canesettee: (g, _, __, ___, piece) => {
    // The boards painted on the floor before the settee give way to the room's tiles, with a mat laid on them.
    piece.traverse(o => {
      if (!(o instanceof T.Mesh)) return
      const b = new T.Box3().setFromObject(o)
      if (b.max.y - b.min.y < .001 && b.max.y < .02 && b.max.x - b.min.x > 1.5 && b.max.z - b.min.z > 1.1) o.material = unseen
    })
    const mat = rushMat(1.56, .8)
    mat.position.set(0, .0055, .66)
    mat.rotation.y = .035
    g.add(mat)
  },
  hungbed: g => {
    slungBedding(g)
    slungRig(g)
  },
  bottles: () => {},
  mahjong: (g, b) => {
    for (const [i, [x, z]] of ([[.34, .42], [-.45, .3], [.2, -.48], [-.3, -.4], [.5, -.1]] as const).entries())
      bar(g, [x, .006, z], [x + .03 * Math.cos(i * 2), .006, z + .03 * Math.sin(i * 2)], .005, i % 2 ? paper : '#a98a55')
    mug(g, b.max.x + .02, 0, .3)
  },
  homeplay2: (g, b) => {
    // A thermos and a glass of tea by this player's stool, slippers kicked off.
    const x = b.max.x + .1, z = b.max.z - .04
    bar(g, [x, 0, z], [x, .3, z], .055, red)
    bar(g, [x, .3, z], [x, .36, z], .04, enamel)
    ring(g, [x + .066, .18, z], .045, .008, steel, false)
    bar(g, [x - .13, 0, z + .05], [x - .13, .1, z + .05], .03, '#8a6a34')
    slippers(g, b.min.x - .06, b.max.z - .05, -.5, '#54643c')
  },
  tubelight: (g, b) => {
    const x = Math.min(Math.abs(b.min.x), b.max.x) * .7, y = b.max.y
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) ring(g, [s * x, y + i * .026, 0], .012, .0028, iron, false).rotation.y = i % 2 * Math.PI / 2
    run(g, [[x, y, 0], [x + .07, y + .09, -.02], [x + .1, y + .16, b.min.z - .1]], .006, rubber)
    bar(g, [b.min.x + .05, y, .0], [b.min.x + .05, y + .04, 0], .017, enamel)
  },
  roller: (g, b, top) => {
    // The rolled sheet of dough leaving the rollers, a flour box, and the motor's lead.
    const y = top(0, b.max.z - .3)
    slab(g, [0, y + .012, b.max.z - .3], [.24, .012, .3], dough)
    slab(g, [0, y - .06, b.max.z - .14], [.24, .15, .01], dough).rotation.x = -.12
    patch(g, .05, 0, b.max.z - .1, .24, '#827d6d', 11)
    slab(g, [b.max.x + .1, .045, .2], [.2, .09, .28], wood)
    patch(g, b.max.x + .1, .088, .2, .085, flour, 13)
    bar(g, [b.max.x + .1, .1, .22], [b.max.x + .16, .2, .08], .012, steel)
    run(g, [[-.2, .3, b.min.z + .06], [-.3, .03, b.min.z + .03], [-.5, .02, b.min.z + .02], [-.55, 1.0, b.min.z + .005]], .011, rubber)
    slab(g, [-.55, 1.07, b.min.z + .02], [.1, .14, .045], iron)
    bar(g, [-.55, 1.09, b.min.z + .04], [-.55, 1.09, b.min.z + .06], .022, red)
  },
  packtable: (g, b, top) => {
    // Pencil slips and the pencil.
    for (let i = 0; i < 3; i++) slab(g, [b.min.x + .14 + i * .02, top(b.min.x + .14, b.max.z - .1) + .004 + i * .002, b.max.z - .1], [.09, .002, .12], paper, i * .3)
    bar(g, [b.min.x + .12, top(b.min.x + .12, b.max.z - .12) + .012, b.max.z - .12], [b.min.x + .22, top(b.min.x + .12, b.max.z - .12) + .012, b.max.z - .08], .005, '#9a7a2a')
    patch(g, -.1, 0, .25, .2, '#77725f', 17)
  },
  floursacks: (g, b) => {
    patch(g, .12, 0, b.max.z + .03, .2, flour, 19)
    patch(g, b.max.x + .03, 0, .05, .11, flour, 23)
    const scoop = new T.Mesh(new T.CylinderGeometry(.045, .045, .11, 12), paint(steel))
    scoop.rotation.z = Math.PI / 2
    scoop.position.set(.1, .05, b.max.z + .06)
    g.add(scoop)
    bar(g, [.155, .05, b.max.z + .06], [.25, .06, b.max.z + .06], .012, wood)
    // Twine tying each neck, its ends loose.
    for (const [x, y] of [[-.34, .68], [-.31, .43]]) run(g, [[x, y + .05, .05], [x - .05, y + .02, .09], [x - .045, y - .08, .12]], .005, '#8a7650')
  },
  buncrates: (g, b) => {
    patch(g, .05, 0, b.max.z + .08, .12, '#8a7c5e', 29)
    // An empty slatted crate on the taller stack.
    draft(g, 'cratebasket', [-.195, .3, -.085], .06)
  },
  hood: (g, b) => {
    const y = b.min.y
    for (let i = 0; i <= 8; i++) bar(g, [b.min.x + .04 + i * (b.max.x - b.min.x - .08) / 8, y + .025, b.max.z - .004], [b.min.x + .04 + i * (b.max.x - b.min.x - .08) / 8, y + .025, b.max.z + .006], .008, iron)
    // Grease cup hung under the front corner, with its drip.
    bar(g, [b.max.x - .07, y, b.max.z - .05], [b.max.x - .07, y - .06, b.max.z - .05], .003, iron)
    bar(g, [b.max.x - .07, y - .12, b.max.z - .05], [b.max.x - .07, y - .06, b.max.z - .05], .032, '#7a5a24')
    for (const s of [-1, 1]) run(g, [[s * .12, b.max.y - .08, b.max.z * .4], [s * .12, b.max.y, b.min.z + .03]], .006, iron)
    ring(g, [0, b.max.y - .12, (b.min.z + b.max.z) * .3], .11, .008, iron)
  },
  gasbottle: (g, b) => {
    // The drafted cylinder, with its shoulder and valve, stands where the plain one was.
    const y = b.max.y
    draft(g, 'gasbottle', [0, 0, 0]).scale.setScalar(y / .66)
    run(g, [[.02, y - .04, 0], [.13, y - .01, .03], [.19, y - .22, .06], [.17, .05, .1], [.3, .015, .12]], .012, '#7a3a20')
    ring(g, [0, .005, 0], Math.max(.1, b.max.x * .8), .006, '#4a2c16')
  },
  cupboard: (g, b, _, seed) => {
    const z = b.max.z + .004, w = b.max.x - b.min.x, y = (b.min.y + b.max.y) / 2
    for (const x of [b.min.x + .03, b.max.x - .03]) for (const dy of [-.1, .1]) slab(g, [x, y + dy, z], [.02, .06, .006], iron)
    slab(g, [(b.min.x + b.max.x) / 2, y, z + .004], [.07, .025, .008], steel)
    ring(g, [(b.min.x + b.max.x) / 2, y - .035, z + .012], .018, .005, steel, false)
    slab(g, [(b.min.x + b.max.x) / 2, y - .068, z + .012], [.045, .045, .018], '#7a6430')
    slab(g, [b.min.x + w * .2, y + .03, z], [.09, .13, .002], seed % 2 ? red : paper).rotation.z = Math.PI / 4
  },
  counter: (g, b, top) => {
    // The day's book open with its pencil, and a tin of coins.
    const x = b.min.x + .16, z = b.max.z - .13, y = top(x, z)
    for (const s of [-1, 1]) {
      slab(g, [x + s * .066, y + .012, z], [.128, .016, .17], paper).rotation.z = -s * .05
      for (let i = 0; i < 6; i++) slab(g, [x + s * .066, y + .022, z - .06 + i * .023], [.1, .001, .003], '#55503f')
    }
    bar(g, [x - .02, y + .028, z + .06], [x + .09, y + .028, z - .02], .005, red)
    bar(g, [b.max.x - .1, top(b.max.x - .1, z), z], [b.max.x - .1, top(b.max.x - .1, z) + .09, z], .045, '#8a6a34')
  },
  dumplingtable: (g, b, top, seed) => {
    // A bowl of water with its spoon, a stack of wrappers, flour under the work.
    const x = b.min.x + .1, z = b.max.z - .09, y = top(x, z)
    bar(g, [x, y, z], [x, y + .04, z], .06, enamel)
    bar(g, [x, y + .04, z], [x, y + .043, z], .05, '#7d9296')
    ring(g, [x, y + .043, z], .06, .005, blue)
    bar(g, [x, y + .045, z], [x + .11, y + .09, z - .03], .006, steel)
    const wx = b.max.x - .11, wy = top(wx, z)
    for (let i = 0; i < 8; i++) bar(g, [wx, wy + i * .007, z], [wx + .003, wy + i * .007 + .005, z], .05, i % 2 ? dough : '#bfae84')
    patch(g, 0, 0, b.max.z - .05, .26, '#77725f', seed)
    patch(g, -.2, 0, -.05, .15, '#807a69', seed + 2)
    const fx = b.max.x - .15, fz = b.min.z + .13
    draft(g, 'dumplingbowl', [fx, top(fx, fz), fz], seed)
  },
  kneading: (g, b, top) => {
    const x = 0, z = b.max.z - .2, y = top(x, z)
    draft(g, 'doughtray', [x, y, z])
    patch(g, x, y + .012, z, .14, flour, 31)
    for (let i = 0; i < 3; i++) {
      const lump = new T.Mesh(new T.SphereGeometry(.07 - i * .012, 14, 10), paint(dough))
      lump.scale.y = .6
      lump.position.set(x - .12 + i * .12, y + .048, z + (i % 2) * .05)
      g.add(lump)
    }
    bar(g, [-.2, y + .03, z + .12], [.18, y + .03, z + .13], .024, '#8a6440')
    for (const [a, c] of [[-.25, -.2], [.18, .23]]) bar(g, [a, y + .03, z + .12 + (c > 0 ? .01 : 0)], [c, y + .03, z + .12 + (c > 0 ? .01 : 0)], .01, wood)
    patch(g, .1, 0, b.max.z + .04, .16, '#827d6d', 37)
  },
  basinshelf: (g, b) => {
    const y = b.min.y + .02
    for (const x of [b.min.x + .08, (b.min.x + b.max.x) / 2, b.max.x - .08]) {
      run(g, [[x, y, b.max.z - .05], [x, y - .2, b.min.z + .012], [x, y, b.min.z + .012]], .009, iron)
      for (const dy of [-.19, -.04]) bar(g, [x, y + dy, b.min.z], [x, y + dy, b.min.z + .022], .011, steel)
    }
  },
  bags: (g, b) => {
    // A batten with nails, from which the bundles hang.
    const y = b.max.y + .08
    slab(g, [(b.min.x + b.max.x) / 2, y, b.min.z + .012], [b.max.x - b.min.x + .14, .055, .024], wood)
    for (let i = 0; i < 5; i++) {
      const x = b.min.x + .07 + i * (b.max.x - b.min.x - .14) / 4
      bar(g, [x, y, b.min.z + .02], [x, y + .012, b.min.z + .07], .007, iron)
      run(g, [[x, y + .006, b.min.z + .05], [x + (i % 2 ? .025 : -.02), y - .14, b.min.z + .045]], .0035, '#8a7650')
    }
  },
  ceilfan: (g, b) => {
    const y = b.max.y
    bar(g, [0, y - .06, 0], [0, y, 0], .065, iron)
    bar(g, [.05, b.min.y + .02, 0], [.052, b.min.y - .34, 0], .0035, enamel)
    const knob = new T.Mesh(new T.SphereGeometry(.016, 10, 8), paint(red))
    knob.position.set(.052, b.min.y - .355, 0)
    g.add(knob)
    run(g, [[.05, y - .02, 0], [.3, y - .012, .04], [.62, y - .012, .06]], .007, rubber)
  },
  hatchwin: (g, b) => {
    // A sill with a chit spike, and a rag of curtain to one side.
    const y = b.min.y, w = b.max.x - b.min.x, mid = (b.min.x + b.max.x) / 2
    slab(g, [mid, y - .015, b.min.z + .06], [w + .06, .03, .12], wood)
    bar(g, [mid - .15, y, b.min.z + .07], [mid - .15, y + .15, b.min.z + .07], .003, steel)
    for (let i = 0; i < 4; i++) slab(g, [mid - .15, y + .02 + i * .012, b.min.z + .07], [.07, .002, .09], paper, i * .5)
    mug(g, mid + .18, y, b.min.z + .07)
    bar(g, [b.min.x - .02, b.max.y + .03, b.max.z + .02], [b.max.x + .02, b.max.y + .03, b.max.z + .02], .007, iron)
    for (let i = 0; i < 5; i++) slab(g, [b.min.x + .03 + i * .035, (b.min.y + b.max.y) / 2 + .02, b.max.z + .02 + i % 2 * .018], [.04, b.max.y - b.min.y - .02 - (i % 3) * .02, .008], '#7a5248')
  },
  cook2: people, pincher1: people, pincher2: people, pincher3: people,
}

/** Dresses each stood piece. Call after the baked light is applied. */
export function detailHome(pieces: T.Object3D[]) {
  const ray = new T.Raycaster()
  for (const [index, piece] of pieces.entries()) {
    const dress = byKind[piece.userData.furnishing]
    if (!dress) continue
    // Measure in the piece's own frame.
    const at = piece.position.clone(), turn = piece.rotation.y
    piece.position.set(0, 0, 0)
    piece.rotation.y = 0
    piece.updateMatrixWorld(true)
    const b = new T.Box3().setFromObject(piece), solid: T.Object3D[] = []
    piece.traverse(o => { if (o instanceof T.Mesh && !(o instanceof T.SkinnedMesh)) solid.push(o) })
    const g = new T.Group()
    // Hidden by material: the meshes stay, in their order, for the bakes.
    if (piece.userData.furnishing === 'gasbottle') for (const o of solid) (o as T.Mesh).material = unseen
    dress(g, b, (x, z) => {
      ray.set(new T.Vector3(x, b.max.y + .1, z), new T.Vector3(0, -1, 0))
      return ray.intersectObjects(solid, false)[0]?.point.y ?? b.max.y
    }, 41 + index * 7, piece)
    g.traverse(o => { o.userData.excludeFromBake = true })
    piece.add(g)
    piece.position.copy(at)
    piece.rotation.y = turn
    piece.updateMatrixWorld(true)
  }
}
