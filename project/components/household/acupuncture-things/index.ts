// An acupuncturist's household things: the herb cabinet, the point chart, an old refrigerator and washing on a pole.
// No photo shows the home that uses them, so these are period analogues inferred from the family's trade. Each has its back to -Z and its origin on the
// floor, like the other kinds in furnishing.ts.
import { asCloth } from '../../../materials/grain'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { b1Part } from '../../architecture/b1-parts'
import { paintTubes, type Rub } from './tube-paint'
import { bedLint, footDrag, footRust, wallRub } from './wear'

type XYZ = [number, number, number]
type Draw = (c: CanvasRenderingContext2D, r: () => number) => void
const finishes = new Map<string, T.MeshStandardMaterial>()
export function printed(key: string, w: number, h: number, draw: Draw, roughness = .8, metalness = 0) {
  if (!finishes.has(key)) {
    const r = random(key.length * 97 + w + h)
    finishes.set(key, new T.MeshStandardMaterial({ map: canvasMap(w, h, c => draw(c, r)), roughness, metalness }))
  }
  return finishes.get(key)!
}
// Grain, blotches and runs of dirt over whatever was painted.
export function grime(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, amount = 1) {
  for (let i = 0; i < w * h / 10; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,240,205,.11)' : 'rgba(38,24,12,.16)'
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
  }
  for (let i = 0; i < 34 * amount; i++) {
    const x = r() * w, y = r() * h, s = 4 + r() * w / 6, spot = c.createRadialGradient(x, y, 0, x, y, s)
    spot.addColorStop(0, 'rgba(66,42,18,.24)')
    spot.addColorStop(1, 'rgba(66,42,18,0)')
    c.fillStyle = spot
    c.fillRect(x - s, y - s, s * 2, s * 2)
  }
}
export const flat = (key: string, color: string, roughness = .8, metalness = 0, amount = 1) => printed(key, 128, 128, (c, r) => {
  c.fillStyle = color
  c.fillRect(0, 0, 128, 128)
  grime(c, r, 128, 128, amount)
}, roughness, metalness)
export function add(g: T.Object3D, shape: T.BufferGeometry, finish: T.Material, at: XYZ) {
  const mesh = new T.Mesh(shape, finish)
  mesh.position.set(...at)
  mesh.castShadow = mesh.receiveShadow = true
  g.add(mesh)
  return mesh
}
export const slab = (g: T.Object3D, size: XYZ, at: XYZ, finish: T.Material, round = 0) =>
  add(g, round ? new RoundedBoxGeometry(...size, 2, round) : new T.BoxGeometry(...size), finish, at)
export const turned = (g: T.Object3D, profile: [number, number][], at: XYZ, finish: T.Material, sides = 14) =>
  add(g, new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), sides), finish, at)

const herbs = ['當歸', '人參', '黃芪', '甘草', '白朮', '川芎', '熟地', '茯苓', '杜仲', '枸杞', '陳皮', '艾葉', '丹參', '防風', '桂枝', '半夏']
// A blue and white or brown glazed medicine jar with its paper label.
export function jar(g: T.Object3D, at: XYZ, size: number, kind: number) {
  const glaze = [flat('jar-white', '#cfd2c4', .25), flat('jar-brown', '#5b3319', .3), flat('jar-blue', '#4f6a80', .25)][kind % 3]
  turned(g, [[0, 0], [.34, 0], [.46, .12], [.5, .5], [.42, .78], [.26, .86], [.26, .95], [0, .95]].map(([x, y]) => [x * size, y * size]), at, glaze)
  turned(g, [[.3, 0], [.3, .1], [.08, .14], [0, .18]].map(([x, y]) => [x * size, y * size]), [at[0], at[1] + size * .93, at[2]], flat('jar-lid', '#6d4a2b', .6))
  const name = herbs[kind % herbs.length]
  const label = printed('jar-label-' + name, 64, 128, (c, r) => {
    c.fillStyle = '#a5382a'; c.fillRect(0, 0, 64, 128)
    c.fillStyle = '#1d140c'; c.font = 'bold 44px serif'; c.textAlign = 'center'
    ;[...name].forEach((ch, i) => c.fillText(ch, 32, 52 + i * 52))
    grime(c, r, 64, 128, .5)
  }, .9)
  slab(g, [size * .34, size * .44, .006], [at[0], at[1] + size * .42, at[2] + size * .5], label)
}

// The herb cabinet: a tall case of small labelled drawers with brass ring pulls, jars along the top.
function herbCabinet() {
  const g = new T.Group(), wood = flat('herb-wood', '#4a2a17', .55), brass = flat('brass', '#9c7a35', .35, .8)
  slab(g, [.48, 1.42, .34], [0, .79, -.03], wood, .006)
  slab(g, [.54, .05, .4], [0, 1.52, -.02], wood, .01)
  slab(g, [.5, .08, .36], [0, .04, -.03], flat('herb-plinth', '#2f1a0e', .7))
  for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) {
    const x = -.15 + i * .15, y = .19 + j * .187, k = (i * 7 + j * 3) % herbs.length
    const front = printed('drawer-' + k, 128, 160, (c, r) => {
      c.fillStyle = '#6a3e20'; c.fillRect(0, 0, 128, 160)
      for (let n = 0; n < 40; n++) { c.fillStyle = n % 2 ? 'rgba(40,18,6,.35)' : 'rgba(150,100,55,.25)'; c.fillRect(0, r() * 160, 128, 1 + r() * 2) }
      c.fillStyle = '#c9b68a'; c.fillRect(42, 14, 44, 84)
      c.fillStyle = '#21170d'; c.font = 'bold 32px serif'; c.textAlign = 'center'
      ;[...herbs[k]].forEach((ch, n) => c.fillText(ch, 64, 48 + n * 38))
      grime(c, r, 128, 160, .8)
    }, .5)
    // One drawer in a while stands a finger open.
    const out = (i * 5 + j) % 17 === 4 ? .045 : 0
    slab(g, [.138, .172, .02], [x, y, .145 + out], front, .003)
    add(g, new T.TorusGeometry(.015, .0032, 5, 12), brass, [x, y - .048, .159 + out])
  }
  for (let i = 0; i < 3; i++) jar(g, [-.17 + i * .17, 1.545, -.02], .17 - (i % 2) * .03, i * 5 + 1)
  return g
}

// The wall chart of channels and points, a paper sheet on two wooden rods.
function pointChart() {
  const g = new T.Group()
  const sheet = printed('point-chart', 512, 736, (c, r) => {
    c.fillStyle = '#d9cba6'; c.fillRect(0, 0, 512, 736)
    c.strokeStyle = '#4a3522'; c.lineWidth = 6; c.strokeRect(16, 16, 480, 704)
    c.fillStyle = '#8a2418'; c.font = 'bold 52px serif'; c.textAlign = 'center'
    c.fillText('人體經絡穴位圖', 256, 82)
    // The figure, front view, arms held a little out.
    c.strokeStyle = '#3a2a1c'; c.lineWidth = 3; c.fillStyle = '#e8d3b0'
    c.beginPath(); c.ellipse(256, 160, 36, 46, 0, 0, Math.PI * 2); c.fill(); c.stroke()
    const half: [number, number][] = [[18, 204], [20, 222], [70, 236], [96, 262], [128, 380], [156, 444], [142, 458], [118, 440],
      [84, 340], [66, 300], [58, 380], [68, 440], [62, 540], [56, 640], [76, 674], [30, 676], [24, 560], [8, 468]]
    c.beginPath()
    c.moveTo(238, 204)
    half.forEach(([x, y]) => c.lineTo(256 - x, y))
    half.slice().reverse().forEach(([x, y]) => c.lineTo(256 + x, y))
    c.closePath(); c.fill(); c.stroke()
    const channels: [string, [number, number][]][] = [
      ['#b02a1c', [[0, 210], [-4, 300], [0, 400], [0, 460]]], ['#2b5d86', [[-30, 250], [-44, 360], [-38, 470], [-40, 660]]],
      ['#3f6b35', [[24, 250], [34, 340], [30, 480], [34, 660]]], ['#8a5a12', [[-80, 260], [-104, 350], [-140, 440]]],
      ['#5a3068', [[80, 260], [110, 362], [138, 442]]],
    ]
    channels.forEach(([color, line], n) => {
      c.strokeStyle = c.fillStyle = color; c.lineWidth = 3
      c.beginPath(); line.forEach(([x, y], i) => i ? c.lineTo(256 + x, y) : c.moveTo(256 + x, y)); c.stroke()
      line.slice(0, -1).forEach(([x, y], i) => {
        for (const t of [0, .33, .66]) {
          const px = 256 + x + (line[i + 1][0] - x) * t, py = y + (line[i + 1][1] - y) * t
          c.beginPath(); c.arc(px, py, 4.5, 0, Math.PI * 2); c.fill()
          if (t === .33) {
            const side = px < 256 ? -1 : 1, end = 256 + side * (176 + n * 6)
            c.lineWidth = 1; c.beginPath(); c.moveTo(px, py); c.lineTo(end, py - 8); c.stroke(); c.lineWidth = 3
            c.font = '20px serif'; c.textAlign = 'center'
            c.fillText(['中府', '合谷', '足三里', '曲池', '內關', '太衝', '百會'][(n * 2 + i) % 7], end + side * 20, py - 6)
          }
        }
      })
    })
    grime(c, r, 512, 736, 1.6)
  }, .9)
  // Proud of the wall face it is placed on.
  slab(g, [.56, .805, .006], [0, 1.55, .014], sheet)
  const rod = flat('chart-rod', '#3b2214', .5)
  for (const y of [1.965, 1.14]) add(g, new T.CylinderGeometry(.014, .014, .62, 10).rotateZ(Math.PI / 2), rod, [0, y, .02])
  const cord = flat('chart-cord', '#2a2118', .9)
  for (const x of [-.24, .24]) slab(g, [.004, .1, .004], [x, 2.01, .012], cord)
  return g
}

// A round-shouldered single door refrigerator, the enamel yellowed and rusting at the feet, with a lever handle,
// and what a family keeps on top of one.
function oldFridge() {
  const g = new T.Group()
  const enamel = (key: string, marks: boolean) => printed(key, 256, 512, (c, r) => {
    c.fillStyle = '#c9c2a4'; c.fillRect(0, 0, 256, 512)
    grime(c, r, 256, 512, 1.2)
    for (let i = 0; i < 170; i++) {
      const x = r() * 256, y = 512 - r() ** 3 * 120
      c.fillStyle = i % 3 ? 'rgba(122,62,24,.55)' : 'rgba(70,34,14,.6)'
      c.beginPath(); c.arc(x, y, 1 + r() * 4, 0, Math.PI * 2); c.fill()
      if (i % 9 === 0) { c.fillStyle = 'rgba(140,80,36,.22)'; c.fillRect(x, y, 2, 20 + r() * 60) }
    }
    if (marks) {
      const hand = c.createRadialGradient(222, 190, 2, 222, 190, 60)
      hand.addColorStop(0, 'rgba(96,72,42,.45)'); hand.addColorStop(1, 'rgba(96,72,42,0)')
      c.fillStyle = hand; c.fillRect(150, 120, 106, 140)
      // A red paper for good fortune and a torn calendar slip.
      c.save(); c.translate(80, 100); c.rotate(Math.PI / 4); c.fillStyle = '#9e2a1e'; c.fillRect(-30, -30, 60, 60); c.restore()
      c.fillStyle = '#d8b45a'; c.font = 'bold 38px serif'; c.textAlign = 'center'; c.fillText('福', 80, 114)
      c.fillStyle = '#ded8c2'; c.fillRect(132, 62, 56, 72); c.fillStyle = '#7a2a20'; c.fillRect(132, 62, 56, 14)
    }
  }, .38, .1)
  const body = enamel('fridge-body', false), steel = flat('fridge-steel', '#8d8e86', .3, .8), seal = flat('fridge-seal', '#4a4438', .9)
  slab(g, [.56, 1.34, .5], [0, .74, -.04], body, .045)
  slab(g, [.53, 1.3, .012], [0, .74, .213], seal)
  slab(g, [.55, 1.31, .065], [0, .745, .25], enamel('fridge-door', true), .026)
  slab(g, [.035, .2, .022], [.215, .92, .312], steel, .008)
  for (const y of [.84, 1.0]) slab(g, [.03, .025, .03], [.215, y, .29], steel)
  slab(g, [.12, .03, .006], [-.1, 1.3, .284], steel, .002)
  for (const x of [-.22, .22]) for (const z of [-.24, .2]) add(g, new T.CylinderGeometry(.022, .03, .08, 8), seal, [x, .04, z])
  // A cloth over the top, a biscuit tin, a jar and a flask.
  slab(g, [.5, .008, .44], [0, 1.416, -.04], flat('fridge-cloth', '#8f7a62', .95, 0, 2), .003)
  slab(g, [.24, .14, .2], [-.11, 1.49, -.08], flat('biscuit-tin', '#7d2a20', .4, .4), .014)
  slab(g, [.25, .02, .21], [-.11, 1.57, -.08], flat('biscuit-lid', '#9c7a35', .35, .7), .006)
  jar(g, [.14, 1.42, -.02], .15, 7)
  turned(g, [[0, 0], [.055, 0], [.055, .22], [.03, .25], [.03, .28], [0, .28]], [.1, 1.42, -.16], flat('flask', '#4f7a66', .3, .3))
  return g
}

// A sheet of cloth cut to a garment's outline: 'half' gives its half width from the top (0) to the hem (1). It hangs
// in soft folds, so it never reads as a flat card.
function cloth(long: number, half: (t: number) => number, finish: T.Material, seed: number) {
  const shape = new T.PlaneGeometry(1, 1, 24, 30), p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, t = .5 - p.getY(i)
    const fold = .012 * Math.sin(u * 7 + seed + t * 2) + .007 * Math.sin(u * 15 - t * 9 + seed * 3)
    p.setXYZ(i, u * half(t) * (1 + .04 * Math.sin(t * 11 + seed)), -t * long + .012 * Math.sin(u * 4 + seed) * t, fold * (.3 + t))
  }
  shape.computeVertexNormals()
  return new T.Mesh(shape, finish)
}
const fabric = (key: string, color: string, stripes = false) => {
  const finish = printed('acu-cloth-' + key, 128, 128, (c, r) => {
    c.fillStyle = color
    c.fillRect(0, 0, 128, 128)
    if (stripes) { c.fillStyle = 'rgba(48,64,86,.4)'; for (let x = 4; x < 128; x += 16) c.fillRect(x, 0, 5, 128) }
    for (let y = 0; y < 128; y += 2) { c.fillStyle = y % 4 ? 'rgba(255,245,220,.09)' : 'rgba(30,20,10,.11)'; c.fillRect(0, y, 128, 1) }
    grime(c, r, 128, 128, .8)
  }, .98)
  finish.side = T.DoubleSide
  return asCloth(finish)
}
// The family's washing on a bamboo pole under the ceiling: shirts, trousers, vests and a towel, faded from use.
function clothesPole() {
  const g = new T.Group(), bamboo = flat('acu-bamboo', '#9c7c42', .55, 0, 2), wire = flat('acu-hanger', '#66675f', .4, .7)
  const pole = add(g, new T.CylinderGeometry(.018, .02, 1.6, 10).rotateZ(Math.PI / 2), bamboo, [0, 2.3, 0])
  pole.userData.sharp = true
  for (const x of [-.55, -.1, .45]) add(g, new T.TorusGeometry(.02, .004, 6, 12).rotateY(Math.PI / 2), wire, [x, 2.3, 0])
  const hang = (x: number, y: number, turn: number) => {
    const piece = new T.Group()
    piece.position.set(x, y + .2, 0)
    piece.scale.setScalar(.86)
    piece.rotation.y = turn
    g.add(piece)
    return piece
  }
  const shirt = (x: number, finish: T.Material, long: number, turn: number, seed: number, sleeve: number) => {
    const piece = hang(x, 2.0, turn)
    piece.add(cloth(long, t => t < .12 ? .06 + t * 1.1 : .165 + .012 * t, finish, seed))
    for (const s of [-1, 1]) {
      const arm = cloth(sleeve, t => .052 - .016 * t, finish, seed + s)
      arm.position.set(s * .165, -.09, .004)
      arm.rotation.z = s * .22
      piece.add(arm)
    }
    for (const s of [-1, 1]) add(piece, new T.CylinderGeometry(.0035, .0035, .17, 6), wire, [s * .072, .025, 0]).rotation.z = s * 1.0
    add(piece, new T.CylinderGeometry(.0035, .0035, .05, 6), wire, [0, .085, 0])
  }
  shirt(-.56, fabric('white', '#b7b2a0'), .56, .35, 2, .2)
  shirt(-.14, fabric('blue', '#46566e'), .62, -.25, 5, .46)
  const trousers = hang(.19, 2.07, .2), drab = fabric('drab', '#4e4a3c')
  trousers.add(cloth(.24, () => .11, drab, 4))
  for (const s of [-1, 1]) {
    const leg = cloth(.56, t => .056 - .016 * t, drab, 7 + s)
    leg.position.set(s * .056, -.23, 0)
    leg.rotation.z = s * .03
    trousers.add(leg)
  }
  const vest = hang(.46, 2.02, -.3)
  vest.add(cloth(.45, t => t < .25 ? .07 + t * .24 : .13, fabric('vest', '#c4bda8'), 9))
  for (const s of [-1, 1]) slab(vest, [.028, .09, .004], [s * .055, .04, 0], fabric('vest', '#c4bda8'))
  const towel = hang(.68, 2.11, .12)
  towel.add(cloth(.6, () => .1, fabric('towel', '#a58572', true), 12))
  return g
}

// A faded flowered cotton sheet drawn on a wire across the bed, gathered in deep folds and pulled a little aside.
function bedCurtain() {
  const g = new T.Group(), steel = flat('acu-hanger', '#66675f', .4, .7)
  const print = printed('acu-flowers', 256, 384, (c, r) => {
    c.fillStyle = '#a99e86'; c.fillRect(0, 0, 256, 384)
    for (let i = 0; i < 90; i++) {
      const x = r() * 256, y = r() * 384, s = 4 + r() * 4
      c.fillStyle = i % 3 ? 'rgba(128,66,52,.6)' : 'rgba(76,100,78,.6)'
      for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * s, y + Math.sin(k * 1.26) * s, s * .7, 0, Math.PI * 2); c.fill() }
    }
    grime(c, r, 256, 384, 1.6)
  }, .97)
  print.side = T.DoubleSide
  const shape = new T.PlaneGeometry(1.06, 1.72, 90, 16), p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / 1.06, t = .5 - p.getY(i) / 1.72
    const fold = Math.sin(u * 48 + 1.6 * Math.sin(u * 11)) * (.024 + .03 * t) + .014 * Math.sin(u * 19 + t * 5)
    p.setXYZ(i, p.getX(i) * (1 - .08 * Math.sin(t * 2.3)) - .05 * t * t, p.getY(i) + .012 * Math.sin(u * 27) * t, fold)
  }
  shape.computeVertexNormals()
  add(g, shape, print, [0, 1.08, 0])
  add(g, new T.CylinderGeometry(.006, .006, 1.14, 6).rotateZ(Math.PI / 2), steel, [0, 1.95, 0])
  for (let i = 0; i < 9; i++) add(g, new T.TorusGeometry(.016, .0034, 5, 12).rotateY(Math.PI / 2), steel, [-.49 + i * .12, 1.945, 0])
  return g
}

// A chipped green enamel shade on its flex, a bare bulb under it.
function tableLamp() {
  const g = new T.Group(), cord = flat('acu-flex', '#2b251d', .7)
  const green = flat('acu-shade', '#2f5446', .28, .35, 2), white = flat('acu-shade-in', '#cfcab4', .35)
  green.side = T.DoubleSide
  add(g, new T.CylinderGeometry(.006, .006, .62, 6), cord, [0, 2.2, 0])
  turned(g, [[.035, .15], [.055, .12], [.09, .09], [.17, .04], [.22, .005], [.228, 0]], [0, 1.76, 0], green, 28)
  turned(g, [[.03, .135], [.085, .08], [.165, .03], [.216, .002]], [0, 1.757, 0], white, 28)
  add(g, new T.CylinderGeometry(.03, .035, .07, 14), cord, [0, 1.93, 0])
  add(g, new T.SphereGeometry(.035, 14, 10), flat('acu-bulb', '#f2e6c4', .15), [0, 1.78, 0])
  return g
}

// The furniture modelled in Blender (tools-project/blender/b1/acu.py). The fallback stands in before it has loaded.
// 'worn' adds what the model leaves out, in the piece's own frame.
const modelled = (name: string, fallback?: () => T.Object3D, worn?: (g: T.Group) => void) => () => {
  const g = new T.Group()
  if (b1Part(g, name)) worn?.(g)
  else if (fallback) g.add(fallback())
  return g
}

// Both beds stand with their middle .43 m off the west wall (rooms/acupuncturists-home), so the wall is here.
const wall = -.43
// Places from acu.py. The ladder's rungs are trodden bare in the middle, its stiles and the guard rail gripped, and
// the front rails rubbed by whoever sits on the bed's edge or climbs past.
const bunkRubs: Rub[] = [
  ...[0, 1, 2, 3, 4].map((i): Rub => { const y = .26 + i * .27, z = .5 - y * .062; return [[.6, y, z], [.78, y, z], .05, .9] }),
  [[.56, 1, .44], [.56, 1.6, .4], .035, .55], [[.82, 1, .44], [.82, 1.6, .4], .035, .55],
  [[.3, 1.66, .38], [.9, 1.66, .38], .035, .6], [[-.5, .3, .38], [.45, .3, .38], .045, .75], [[.45, 1.26, .38], [.9, 1.26, .38], .04, .5],
]
function wornBunk(g: T.Group) {
  paintTubes(g, /^frame/, 'bunk', bunkRubs)
  footRust(g, [[-.9, -.38], [-.9, .38], [.9, -.38], [.9, .38], [.56, .5], [.82, .5]])
  bedLint(g, 1.7, wall + .01)
  wallRub(g, -.88, .35, .42, .42, wall)
  wallRub(g, -.88, .3, 1.38, .36, wall)
}
// The hung bed's front rail is sat on, and its end hoops take hands and thrown clothes.
function wornHungBed(g: T.Group) {
  paintTubes(g, /^frame/, 'hungbed', [[[-.6, .42, .37], [.65, .42, .37], .05, .75], [[-.88, .84, -.2], [-.88, .84, .2], .05, .5],
    [[.88, .68, -.2], [.88, .68, .2], .05, .55]])
  footRust(g, [[-.88, -.37], [-.88, .37], [.88, -.37], [.88, .37]])
  bedLint(g, 1.7, wall + .01)
  wallRub(g, -.86, .3, .56, .4, wall)
}
// Feet rest on the folding table's low bar, the legs rub at the pivot, and its rubber feet mark the tiles.
function wornTable(g: T.Group) {
  paintTubes(g, /^legenamel/, 'table', [[[-.16, .075, -.171], [.16, .075, -.171], .04, .85], [[-.2, .338, 0], [.2, .338, 0], .03, .5]])
  footDrag(g, [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]])
}

export const acupuncturistThings: Record<string, () => T.Object3D> = {
  'acu-herbs': modelled('acu-herbs', herbCabinet), 'acu-fridge': modelled('acu-fridge', oldFridge),
  'acu-chart': modelled('acu-chart', pointChart), 'acu-washing': modelled('acu-pole', clothesPole),
  'acu-curtain': modelled('acu-curtain', bedCurtain), 'acu-lamp': modelled('acu-lamp', tableLamp),
  ...Object.fromEntries(['stove', 'tv', 'chest', 'bags', 'desk', 'clock', 'line', 'highshelf',
    'crowd26', 'crowd22', 'crowd18', 'crowd8'].map(name => ['acu-' + name, modelled('acu-' + name)])),
  'acu-tubebunk': modelled('acu-tubebunk', undefined, wornBunk), 'acu-hungbed': modelled('acu-hungbed', undefined, wornHungBed),
  'acu-table': modelled('acu-table', undefined, wornTable),
}
