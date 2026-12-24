// Small working parts and wear added to the modelled furnishings, in each piece's own frame: back to -Z, floor at y 0.
// Positions follow tools-project/blender/trade-props.py.
import * as T from 'three'
import { clothPouch, filmBag, hangUp, netBag, paperBag } from '../../../components/household/hung-bags'

const finish = new Map<string, T.MeshStandardMaterial>()
function skin(color: string, roughness = .6, metalness = 0, opacity = 1) {
  const key = [color, roughness, metalness, opacity].join()
  if (!finish.has(key)) finish.set(key, new T.MeshStandardMaterial({ color, roughness, metalness, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: T.DoubleSide }))
  return finish.get(key)!
}
const chrome = () => skin('#aeb2b0', .25, .85)
type V = [number, number, number]
function add(to: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: V, turn: V = [0, 0, 0]) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.rotation.set(...turn)
  to.add(mesh)
  return mesh
}
const box = (to: T.Object3D, size: V, material: T.Material, at: V, turn?: V) => add(to, new T.BoxGeometry(...size), material, at, turn)
const ball = (to: T.Object3D, r: number, material: T.Material, at: V) => add(to, new T.SphereGeometry(r, 10, 8), material, at)
const ring = (to: T.Object3D, r: number, thick: number, material: T.Material, at: V, turn: V = [Math.PI / 2, 0, 0]) => add(to, new T.TorusGeometry(r, thick, 6, 28), material, at, turn)
function tube(to: T.Object3D, points: V[], r: number, material: T.Material) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', .2)
  return add(to, new T.TubeGeometry(curve, points.length * 8, r, 6), material, [0, 0, 0])
}

// The piece's own extent, for things set on or around it.
const extent = (g: T.Object3D) => new T.Box3().setFromObject(g)

// Bags hung on a modelled piece go in a group of their own, so that code which remakes a piece's boxes leaves them.
function hung(to: T.Object3D, x: number, y: number, z: number) {
  const own = new T.Group()
  own.position.set(x, y, z)
  to.add(own)
  return own
}
// A paper bag and a string bag of oranges on the two end frames of a bunk.
function bunkBags(g: T.Object3D) {
  const own = hung(g, 0, 0, .385)
  hangUp(own, paperBag(.062, .21, -.09, 2.3), -.83, 1.31, .062, .21, -.09)
  hangUp(own, netBag(-.06, 4.4), .84, 1.31, .07, .24, -.06)
}
// Little drawstring pouches under the top shelf and a cloth satchel lower down.
function wallBags(g: T.Object3D) {
  const own = hung(g, 0, 0, 0)
  for (const [i, x, colour] of [[0, -.52, '#8a8578'], [1, -.4, '#9a6a3c'], [2, -.27, '#b5a27a']] as const)
    hangUp(own, clothPouch(colour, .038, .12 + i % 2 * .025, -.07 - i * .012, i * 2.1), x, 1.84, .04, .12, -.07)
  hangUp(own, clothPouch('#7c5a63', .085, .23, -.1, .8), .06, 1.36, .085, .23, -.1)
}

const fittings: Record<string, (g: T.Object3D) => void> = {
  pedsink(g) {
    for (const x of [-.14, .14]) {
      add(g, new T.CylinderGeometry(.018, .024, .055, 10), chrome(), [x, .925, .07])
      tube(g, [[x, .945, .07], [x, .965, .1], [x, .95, .14]], .011, chrome())
      box(g, [.07, .012, .016], chrome(), [x, .975, .07])
      box(g, [.016, .012, .06], chrome(), [x, .975, .07])
    }
    tube(g, [[0, 1.0, .06], [.05, .93, .12], [.08, .9, .2], [.06, .9, .27]], .0035, chrome())
    add(g, new T.CylinderGeometry(.026, .022, .014, 14), skin('#1b1a18', .7), [.06, .905, .275])
    box(g, [.075, .028, .048], skin('#c9a860', .35), [-.22, .905, .26], [0, .3, 0])
    box(g, [.022, .2, .003], skin('#8a5a2c', .5, 0, .55), [-.13, 1.06, .062])
  },
  stool(g) {
    const bounds = new T.Box3().setFromObject(g), size = bounds.getSize(new T.Vector3()), mid = bounds.getCenter(new T.Vector3())
    const r = Math.min(size.x, size.z) / 2, top = bounds.max.y, wood = skin('#5c3a22', .55)
    ring(g, r * .93, .011, skin('#8a6238', .4), [mid.x, top - .012, mid.z])
    ring(g, r * .7, .009, wood, [mid.x, bounds.min.y + size.y * .3, mid.z])
    for (const a of [Math.PI / 4, -Math.PI / 4]) box(g, [r * 1.35, .018, .018], wood, [mid.x, bounds.min.y + size.y * .48, mid.z], [0, a, 0])
  },
  screen(g) {
    const cloth = skin('#c9c3ac', .9), brass = skin('#8d7538', .4, .75)
    for (let i = 0; i < 3; i++) {
      const x = -.44 + i * .44, z = [0, .06, 0][i], turn = [-.28, .28, -.28][i]
      for (let k = -4; k <= 4; k++) add(g, new T.CylinderGeometry(.011, .015, 1.31, 6), cloth, [x + Math.cos(turn) * k * .044, 1.0, z - Math.sin(turn) * k * .044])
      if (i) for (const y of [.45, 1.0, 1.55]) add(g, new T.CylinderGeometry(.011, .011, .07, 8), brass, [-.66 + i * .44, y, .03])
    }
    box(g, [.19, .46, .012], skin('#b8b4a6', .95), [.38, 1.48, .045], [0, -.28, .03])
    box(g, [.19, .03, .004], skin('#8a2f28', .9), [.38, 1.3, .054], [0, -.28, .03])
  },
  swivelchair(g) {
    const black = skin('#1d1c1a', .45, .3), wood = skin('#4a2a18', .4)
    for (const a of [0, 1.57, 3.14, 4.71]) {
      add(g, new T.CylinderGeometry(.026, .026, .022, 12), black, [Math.cos(a) * .22, .028, Math.sin(a) * .22], [Math.PI / 2, a, 0])
      box(g, [.03, .025, .03], chrome(), [Math.cos(a) * .22, .055, Math.sin(a) * .22])
    }
    tube(g, [[.03, .43, .02], [.14, .41, .08], [.2, .4, .11]], .008, chrome())
    ball(g, .018, black, [.2, .4, .11])
    for (const x of [-.19, .19]) {
      tube(g, [[x * .9, .47, .06], [x * 1.08, .66, .05], [x * 1.08, .66, -.14], [x * .65, .66, -.19]], .012, black)
      box(g, [.045, .022, .19], wood, [x * 1.08, .677, -.045])
    }
    ring(g, .174, .006, skin('#8d7538', .4, .75), [0, .475, 0])
  },
  trolley(g) {
    const steel = chrome()
    for (const z of [-.19, .19]) tube(g, [[-.27, .9, z], [.27, .9, z]], .006, steel)
    tube(g, [[.27, .86, -.17], [.34, .9, -.17], [.34, .9, .17], [.27, .86, .17]], .011, steel)
    for (const [x, z, h] of [[-.19, -.06, .13], [-.11, .07, .1], [-.21, .09, .08]]) {
      add(g, new T.CylinderGeometry(.03, .03, h, 12), skin('#5a3212', .15, .2), [x, .36 + h / 2, z])
      add(g, new T.CylinderGeometry(.015, .015, .03, 10), skin('#d8d4c4', .5), [x, .375 + h, z])
      add(g, new T.CylinderGeometry(.0305, .0305, h * .45, 12, 1, true), skin('#d9cfae', .9), [x, .36 + h * .45, z])
    }
    const dish = add(g, new T.TorusGeometry(.055, .014, 8, 20, Math.PI * 1.5), steel, [.14, .368, .02], [Math.PI / 2, 0, .4])
    dish.scale.set(1.4, 1, 1)
  },
  tubelight(g) {
    const cream = skin('#d8d2bc', .5), black = skin('#171614', .6)
    for (const x of [-.53, .53]) box(g, [.03, .07, .05], cream, [x, 2.38, 0])
    add(g, new T.CylinderGeometry(.016, .016, .045, 10), chrome(), [.3, 2.445, 0])
    box(g, [.16, .045, .05], skin('#55564f', .5, .5), [-.18, 2.452, 0])
    tube(g, [[-.55, 2.41, 0], [-.6, 2.46, .03], [-.58, 2.5, .02], [-.72, 2.515, 0]], .006, black)
  },
  tvlegs(g) {
    for (let k = 0; k < 6; k++) box(g, [.09, .006, .006], skin('#2a1c10', .5), [.17, .66 - k * .014, .352])
    const lace = skin('#e2ded0', .95)
    box(g, [.3, .006, .2], lace, [-.05, .893, .19])
    for (let k = 0; k < 9; k++) add(g, new T.CircleGeometry(.018, 8, Math.PI, Math.PI), lace, [-.18 + k * .0325, .892, .355])
    tube(g, [[.18, .66, .03], [.24, .4, .02], [.2, .02, .05], [.34, .008, .02], [.45, .008, .0]], .006, skin('#171614', .6))
    add(g, new T.CylinderGeometry(.04, .046, .02, 14), skin('#8a2f28', .4), [.1, .902, .17])
    ball(g, .028, skin('#c9a23b', .35, .3), [.1, .936, .17])
  },
  wallbasin(g) {
    box(g, [.075, .012, .016], chrome(), [0, 1.215, .032])
    box(g, [.016, .012, .06], chrome(), [0, 1.215, .032])
    ring(g, .212, .008, skin('#e4e1d4', .2), [0, .942, .2])
    box(g, [.05, .012, .004], skin('#2a2824', .8), [0, .9, .4])
    tube(g, [[.06, 1.02, .05], [.12, .97, .09], [.13, .955, .17], [.08, .948, .23]], .0035, chrome())
    add(g, new T.CylinderGeometry(.026, .022, .012, 14), skin('#1b1a18', .7), [.08, .95, .23])
    box(g, [.1, .008, .075], chrome(), [-.15, 1.022, .08])
    box(g, [.07, .025, .045], skin('#b9a65a', .35), [-.15, 1.038, .08], [0, .2, 0])
  },
  wallclock(g) {
    ring(g, .133, .009, skin('#9a7b35', .35, .8), [0, 2.0, .058], [0, 0, 0])
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6
      box(g, [.004, k % 3 ? .01 : .02, .002], skin('#141210', .6), [Math.sin(a) * .112, 2.0 + Math.cos(a) * .112, .0565], [0, 0, -a])
    }
    box(g, [.0025, .14, .002], skin('#a3241c', .5), [-.022, 1.973, .065], [0, 0, -.68])
    ball(g, .009, skin('#9a7b35', .35, .8), [0, 2.0, .065])
  },
  wallframes(g) {
    const cord = skin('#3a2a1a', .9), nail = chrome()
    for (const [x, top, half] of [[-.08, 1.76, .04], [.08, 1.76, .04], [.4, 2.02, .08]]) {
      tube(g, [[x - half, top, .012], [x, top + .07, .008], [x + half, top, .012]], .0022, cord)
      ball(g, .008, nail, [x, top + .072, .008])
    }
    const ink = skin('#3f372b', .9)
    add(g, new T.CircleGeometry(.033, 16), ink, [.4, 1.925, .0295])
    add(g, new T.CircleGeometry(.055, 16, 0, Math.PI), ink, [.4, 1.83, .0295])
    for (const x of [-.08, .08]) for (let k = 0; k < 9; k++) box(g, [.03 - (k % 3) * .006, .012, .001], ink, [x + (k % 2 ? .006 : -.004), 1.69 - k * .033, .029])
  },
  washstand(g) {
    const enamel = skin('#d8d6c8', .25), blue = skin('#2c4a63', .3)
    add(g, new T.CylinderGeometry(.032, .03, .07, 16, 1, true), enamel, [.19, .86, .33])
    ring(g, .033, .003, blue, [.19, .895, .33])
    tube(g, [[.18, .84, .32], [.215, .95, .35]], .005, skin('#a3453a', .5))
    box(g, [.4, .014, .34], skin('#5c3a22', .6), [0, .3, .2])
    add(g, new T.CylinderGeometry(.045, .045, .17, 14), skin('#24503a', .15, .3), [-.1, .395, .2])
    add(g, new T.CylinderGeometry(.015, .02, .05, 10), skin('#24503a', .15, .3), [-.1, .505, .2])
    box(g, [.11, .02, .075], chrome(), [.08, .318, .2])
    box(g, [.075, .025, .048], skin('#c9a860', .35), [.08, .34, .2], [0, .25, 0])
  },
  xray(g) {
    const bone = skin('#6e767a', .5, 0, .75)
    for (const x of [-.15, .15]) {
      for (let k = 0; k < 6; k++) for (const side of [-1, 1]) add(g, new T.TorusGeometry(.055 - k * .003, .0035, 4, 14, 2.2), bone, [x + side * .012, 1.66 - k * .034, .068], [0, 0, side > 0 ? -.55 : 1.55])
      box(g, [.012, .28, .002], bone, [x, 1.585, .068])
      box(g, [.06, .03, .02], chrome(), [x, 1.825, .072])
    }
    tube(g, [[.33, 1.36, .03], [.36, 1.1, .015], [.33, .7, .012], [.38, .3, .012]], .006, skin('#171614', .6))
  },
  surgeon(g) {
    add(g, new T.CylinderGeometry(.11, .09, .2, 18, 1, true), skin('#d8d6c8', .25), [.3, .1, -.12])
    ring(g, .11, .006, skin('#2c4a63', .3), [.3, .2, -.12])
    add(g, new T.CircleGeometry(.09, 16), skin('#8a8a80', .6), [.3, .012, -.12], [-Math.PI / 2, 0, 0])
    for (let k = 0; k < 6; k++) add(g, new T.IcosahedronGeometry(.035, 0), skin(k % 3 ? '#d9d5c6' : '#8a3a30', .95), [.3 + Math.cos(k * 2.3) * .045, .15 + (k % 2) * .025, -.12 + Math.sin(k * 2.3) * .045])
  },
  waiting(g) {
    const net = skin('#3f6a5a', .7)
    for (const [x, z] of [[0, 0], [.07, .02], [.035, .06], [.035, .025]]) ball(g, .038, skin('#d9821e', .6), [.24 + x, .038 + (x === .035 && z === .025 ? .055 : 0), -.05 + z])
    for (const a of [0, .8, 1.6, 2.4]) tube(g, [[.275 - Math.cos(a) * .085, .02, -.02 - Math.sin(a) * .085], [.275, .15, -.02], [.275 + Math.cos(a) * .085, .02, -.02 + Math.sin(a) * .085]], .0025, net)
    ring(g, .02, .004, net, [.275, .17, -.02], [0, 0, 0])
    box(g, [.05, .001, .075], skin('#d9a0a0', .9), [.2, .024, .14], [0, .5, 0])
  },
  trayforceps(g) {
    const b = extent(g), top = b.max.y - .02, x = b.max.x - .06, z = (b.min.z + b.max.z) / 2
    const dish = ring(g, .045, .012, chrome(), [x, top + .012, z + .05])
    dish.scale.set(1.5, 1, 1)
    add(g, new T.CircleGeometry(.045, 20), chrome(), [x, top + .004, z + .05], [-Math.PI / 2, 0, 0]).scale.set(1.5, 1, 1)
    for (const k of [0, 1]) add(g, new T.CylinderGeometry(.018, .018, .055, 12), skin('#e6e3d6', .95), [x - .03 + k * .042, top + .019, z - .07], [Math.PI / 2, 0, .2])
    add(g, new T.CylinderGeometry(.022, .022, .085, 12), skin('#5a3212', .15, .2), [x + .04, top + .043, z - .03])
  },
  clinicEastWindow(g) {
    const b = extent(g), size = b.getSize(new T.Vector3()), mid = b.getCenter(new T.Vector3())
    const brass = skin('#8d7538', .4, .75), along = size.x > size.z
    const at = (u: number, y: number, out: number): V => along ? [mid.x + u, y, b.max.z + out] : [b.max.x + out, y, mid.z + u]
    const span = along ? size.x : size.z
    for (const u of [-.04, .04]) {
      ball(g, .011, brass, at(u, mid.y, .006))
      box(g, [.008, .06, .008], brass, at(u, mid.y - .03, .008))
    }
    for (const side of [-1, 1]) tube(g, [at(side * span * .36, b.min.y + .1, .002), at(side * span * .2, b.min.y + .06, .03)], .005, brass)
    add(g, new T.CylinderGeometry(.04, .03, .07, 12), skin('#8a4a30', .8), at(span * .28, b.min.y + .06, .035))
    for (let k = 0; k < 9; k++) add(g, new T.SphereGeometry(.022, 6, 4), skin('#3f5a2c', .9), at(span * .28 + Math.cos(k * 2.4) * .03, b.min.y + .11 + (k % 3) * .015, .035 + Math.sin(k * 2.4) * .02)).scale.set(1, .35, .8)
  },
  attendant(g) {
    add(g, new T.CylinderGeometry(.13, .145, .055, 24), skin('#7a2a20', .95), [-.27, .028, .08])
    ring(g, .132, .006, skin('#c9a23b', .7), [-.27, .054, .08])
    for (let k = 0; k < 9; k++) add(g, new T.CylinderGeometry(.004, .004, .34, 5), skin('#a86a3a', .9), [.26 + (k % 3) * .009, .006 + Math.floor(k / 3) * .008, .04], [Math.PI / 2, 0, 0])
    box(g, [.04, .034, .05], skin('#a3241c', .8), [.269, .015, .04])
  },
  almirah2(g) {
    const b = extent(g), front = b.max.z, brass = skin('#8d7538', .4, .75)
    for (const x of [-.05, .05]) {
      box(g, [.022, .075, .008], brass, [x, 1.2, front - .038])
      tube(g, [[x, 1.27, front - .034], [x, 1.28, front - .01], [x, 1.33, front - .01], [x, 1.34, front - .034]], .006, brass)
      box(g, [.005, .016, .002], skin('#141210', .6), [x, 1.19, front - .033])
    }
    ring(g, .012, .003, brass, [.05, 1.175, front - .028], [0, 0, 0])
    for (let k = 0; k < 5; k++) box(g, [.003, .075, .003], skin('#a3241c', .8), [.042 + k * .004, 1.125, front - .028], [0, 0, (k - 2) * .07])
    box(g, [.36, .11, .26], skin('#a8895a', .95), [-.16, b.max.y + .055, 0], [0, .18, 0])
    for (const [w, d] of [[.008, .27], [.37, .008]]) box(g, [w, .114, d], skin('#8a6a34', .9), [-.16, b.max.y + .056, 0], [0, .18, 0])
  },
  banners(g) {
    const gold = skin('#b9912c', .45, .5), red = skin('#a3241c', .8)
    for (const x of [-.56, .56]) ball(g, .03, gold, [x, 2.12, .08])
    for (const [x, low, wide] of [[-.42, 1.14, .15], [0, 1.14, .15], [.42, 1.14, .15], [-.21, 1.21, .06], [.21, 1.21, .06]]) {
      for (let k = 0; k < Math.round(wide / .011); k++) box(g, [.004, .07 + (k % 3) * .006, .004], wide > .1 ? gold : red, [x - wide / 2 + .006 + k * .011, low - .048, .08])
    }
  },
  bedcurtain(g) {
    const brass = skin('#8d7538', .4, .75), red = skin('#8a2a22', .8)
    tube(g, [[-.62, 1.945, .0], [.62, 1.945, .0]], .009, brass)
    for (const x of [-.63, .63]) ball(g, .022, brass, [x, 1.945, 0])
    for (let k = 0; k < 12; k++) ring(g, .016, .0028, brass, [-.52 + k * .094, 1.93, 0], [0, Math.PI / 2, 0])
    tube(g, [[.56, 1.12, -.02], [.45, 1.04, .06], [.33, 1.1, .02]], .008, red)
    for (let k = 0; k < 6; k++) box(g, [.004, .09, .004], red, [.45 + (k - 2.5) * .006, .99, .062], [0, 0, (k - 2.5) * .06])
  },
  cases(g) {
    const metal = chrome()
    for (const [z, w, d, y0, h] of [[0, .7, .42, 0, .3], [.3, .64, .4, .3, .22], [.52, .56, .36, .52, .17]]) {
      void z
      for (const x of [-1, 1]) for (const y of [y0 + .015, y0 + h - .015]) box(g, [.032, .03, .008], metal, [x * (w / 2 - .016), y, d / 2 + .002])
      for (const x of [-.14, .14]) box(g, [.035, .045, .012], metal, [x, y0 + h - .045, d / 2 + .004])
      tube(g, [[-.055, y0 + h * .45, d / 2], [-.04, y0 + h * .45, d / 2 + .028], [.04, y0 + h * .45, d / 2 + .028], [.055, y0 + h * .45, d / 2]], .007, skin('#2a1a10', .6))
    }
    box(g, [.11, .065, .002], skin('#d9cfae', .9), [.2, .15, .213], [0, 0, -.08])
    box(g, [.085, .006, .001], skin('#3a3228', .9), [.2, .16, .215], [0, 0, -.08])
  },
  ceilfan(g) {
    add(g, new T.CylinderGeometry(.075, .095, .04, 20), skin('#6e6a5e', .5, .5), [0, 2.502, 0])
    for (const o of [-.012, .012]) tube(g, [[o, 2.515, .05], [o * 2, 2.51, .25], [o, 2.515, .55]], .004, skin('#3a2a1a', .9))
    add(g, new T.CylinderGeometry(.03, .03, .02, 14), skin('#d8d2bc', .5), [0, 2.508, .56])
    ring(g, .1, .006, skin('#8d7538', .4, .75), [0, 2.245, 0])
  },
  clothespole(g) {
    const peg = skin('#b08a52', .8)
    const cloth = (w: number, h: number, color: string, x: number, z: number) => {
      const sheet = new T.PlaneGeometry(w, h, 10, 8), at = sheet.attributes.position
      for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) * 40) * .012 * (.5 - at.getY(i) / h))
      sheet.computeVertexNormals()
      add(g, sheet, skin(color, .95), [x, 2.105 - h / 2, z])
      for (const side of [-1, 1]) box(g, [.014, .06, .022], peg, [x + side * w * .38, 2.125, z])
    }
    cloth(.11, .46, '#d8cfb8', -.73, .02)
    cloth(.05, .22, '#4a5a6a', .63, .025)
    cloth(.05, .2, '#4a5a6a', .775, .025)
  },
  cookcorner(g) {
    const b = extent(g), back = b.min.z
    for (let k = 0; k < 9; k++) ball(g, .027, skin(k % 4 ? '#d8d0bc' : '#c2b49a', .85), [-.335 + (k % 2) * .028, 1.27 - k * .032, back + .05]).scale.set(1, .85, 1)
    tube(g, [[-.32, 1.4, back + .03], [-.322, 1.29, back + .05]], .003, skin('#b5a272', 1))
    add(g, new T.CylinderGeometry(.036, .03, .12, 14), skin('#8a6a44', .8), [.3, 1.49, back + .11])
    for (let k = 0; k < 7; k++) add(g, new T.CylinderGeometry(.0035, .0035, .19, 5), skin('#c9a86a', .8), [.3 + Math.cos(k) * .018, 1.575, back + .11 + Math.sin(k * 2) * .018], [Math.sin(k * 2) * .12, 0, Math.cos(k) * .14])
    tube(g, [[.33, 1.34, back + .05], [.33, 1.12, back + .06]], .006, chrome())
    add(g, new T.SphereGeometry(.035, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), chrome(), [.33, 1.115, back + .06])
  },
  tubebunk: bunkBags,
  tubebunk2: bunkBags,
  hungbed2: g => fittings.hungbed(g),
  hungwall: wallBags,
  hungwall2: wallBags,
  hungbed(g) {
    // Two bags on nails in the edge of the upper bed, in front of the curtain.
    const own = hung(g, 0, 0, .42)
    hangUp(own, filmBag('red', .07, .22, -.08, 1.4), .36, 1.55, .07, .22, -.08)
    hangUp(own, clothPouch('#9a8456', .062, .19, -.1, 3.6), .57, 1.55, .062, .19, -.1)
    const b = extent(g), iron = skin('#3a3a34', .5, .6)
    for (const x of [b.min.x + .03, b.max.x - .03]) for (const z of [b.min.z + .03, .3]) {
      box(g, [.07, .012, .07], iron, [x, 2.512, z])
      ring(g, .02, .005, iron, [x, 2.485, z], [0, 0, 0])
    }
    for (const x of [-.09, .04]) {
      const sole = box(g, [.095, .02, .24], skin('#5a2a22', .8), [x, .012, .2], [0, x * 1.5, 0])
      void sole
      tube(g, [[x - .047, .022, .22], [x, .062, .24], [x + .047, .022, .22]], .012, skin('#2c4a63', .7))
    }
  },
  crowd18rail(g) {
    const bamboo = skin('#b59455', .7), wire = skin('#3a3a34', .5, .6), rope = skin('#a8895a', 1)
    tube(g, [[-.88, 2.28, .1], [.88, 2.28, .1]], .014, bamboo)
    for (const x of [-.72, -.24, .24, .72]) tube(g, [[x, 2.38, .06], [x, 2.3, .115], [x, 2.262, .1], [x, 2.29, .086]], .003, wire)
    for (const x of [-.6, -.1, .4]) ring(g, .016, .003, skin('#6a5426', .8), [x, 2.28, .1], [0, Math.PI / 2, 0])
    add(g, new T.ConeGeometry(.05, .55, 8), skin('#22262c', .6), [.55, 1.95, .1], [Math.PI, 0, 0])
    tube(g, [[.55, 2.22, .1], [.55, 2.29, .1], [.55, 2.3, .13], [.55, 2.27, .135]], .007, skin('#5c3a22', .5))
    for (let k = 0; k < 5; k++) ring(g, .075 - k * .004, .007, rope, [-.45 + k * .004, 2.19, .09 + k * .006], [0, 0, 0])
  },
  crowd18up(g) {
    const paper = skin('#c9c2ac', .95)
    for (let x = -.86; x < .87; x += .06) add(g, new T.CircleGeometry(.032, 3), paper, [x, 2.074, .222], [0, 0, -Math.PI / 2])
    box(g, [1.8, .016, .002], paper, [0, 2.096, .222])
    for (const [x, color] of [[-.55, '#7d8a58'], [.15, '#a44a3a'], [.68, '#5b7f96']] as const) {
      tube(g, [[x, 2.09, .16], [x, 1.93, .16]], .0035, skin('#352a20', .9))
      // A cloth bundle gathered at the neck: pleats that deepen towards the knot, the belly sagging.
      const bundle = new T.SphereGeometry(.068, 32, 24), at = bundle.attributes.position
      for (let i = 0; i < at.count; i++) {
        const u = at.getX(i), v = at.getY(i), w = at.getZ(i), up = Math.max(0, v / .068)
        const pleat = 1 + Math.sin(Math.atan2(w, u) * 11) * .09 * Math.min(1, up + .25)
        const waist = pleat * (1 - .5 * up ** 2) * (1 + .12 * Math.max(0, -v / .068))
        at.setXYZ(i, u * waist, v * .9, w * waist * .75)
      }
      bundle.computeVertexNormals()
      add(g, bundle, skin(color, .95), [x, 1.877, .16])
      ring(g, .016, .006, skin('#352a20', .9), [x, 1.938, .16])
      for (const s of [-1, 1]) add(g, new T.ConeGeometry(.018, .06, 14, 1, true), skin(color, .95), [x + s * .022, 1.962, .16], [0, 0, -s * .75])
    }
  },
}

export function fittingDetail(piece: T.Object3D, kind: string) {
  fittings[kind === 'clinicSouthWindow' ? 'clinicEastWindow' : kind]?.(piece)
}
