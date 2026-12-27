import * as T from 'three'
import { box, rod, paint, random, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Benches and machines of the upper floor trades drawn in the section (P65). Each is a group in metres with its
// origin on the floor at the middle of its footprint and its front to +Z. They use the shared plain paints.
const wood = '#6e4a30', dark = '#3f2d20', steel = '#8b8c84', iron = '#35342f', zinc = '#b4b7b0', paper = '#e2dcc6'
const yarn = ['#8c4a3c', '#d2cbb4', '#54707c', '#b08d57', '#6d7a52', '#8a6f8a']

function mesh(g: T.Group, shape: T.BufferGeometry, color: string, at: XYZ) {
  const m = new T.Mesh(shape, paint(color))
  m.position.set(...at)
  g.add(m)
  return m
}
const lathe = (points: number[][], sides = 14) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), sides)
const cone = lathe([[0, 0], [.038, 0], [.036, .012], [.018, .11], [0, .115]], 9)
const pail = lathe([[0, 0], [.11, 0], [.14, .22], [.15, .225], [.132, .22], [.104, .012], [0, .012]])
const bowl = lathe([[0, .085], [.05, .08], [.085, .056], [.1, 0], [.11, 0]])

function legs(g: T.Group, w: number, d: number, top: number, color = iron) {
  for (const x of [-w / 2 + .04, w / 2 - .04]) for (const z of [-d / 2 + .04, d / 2 - .04]) rod(g, [x, 0, z], [x, top, z], .018, color, 6)
}

// A spinning frame: a row of spindles with their cops, supply cheeses on a creel above and a drive wheel.
export function spinningFrame(w = 1.3, seed = 1) {
  const g = new T.Group(), r = random(seed), d = .5
  for (const x of [-w / 2 + .03, w / 2 - .03]) for (const z of [-d / 2 + .04, d / 2 - .04]) box(g, [x, .66, z], [.04, 1.32, .04], iron)
  for (const [y, z] of [[.3, .2], [.62, .14], [.96, .08], [1.3, -.12]]) box(g, [0, y, z], [w - .04, .035, .035], iron)
  box(g, [0, .66, .1], [w - .06, .03, .22], wood)
  for (let x = -w / 2 + .12; x < w / 2 - .1; x += .11) {
    rod(g, [x, .675, .12], [x, .87, .12], .005, steel, 4)
    const cop = mesh(g, cone, yarn[Math.floor(r() * yarn.length)], [x, .69, .12])
    cop.scale.set(.85, .7 + r() * .7, .85)
    rod(g, [x, .84, .12], [x, 1.3, -.1], .0018, paper, 3)
  }
  for (let x = -w / 2 + .17; x < w / 2 - .1; x += .2) {
    rod(g, [x, 1.32, -.12], [x, 1.45, -.12], .062, yarn[Math.floor(r() * yarn.length)], 12)
    rod(g, [x, 1.45, -.12], [x, 1.49, -.12], .016, wood, 6)
  }
  const wheel = mesh(g, new T.TorusGeometry(.2, .018, 6, 22), iron, [w / 2 + .012, .46, 0])
  wheel.rotation.y = Math.PI / 2
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI / 3
    rod(g, [w / 2 + .012, .46 - Math.sin(a) * .2, -Math.cos(a) * .2], [w / 2 + .012, .46 + Math.sin(a) * .2, Math.cos(a) * .2], .009, iron, 5)
  }
  rod(g, [w / 2 + .012, .66, 0], [w / 2 + .012, .46, .2], .006, dark, 4)
  return g
}

// Hanks of dyed yarn over a rail from -w/2 to w/2, at the rail's height.
const hank = new T.TorusGeometry(.085, .028, 6, 16)
export function skeinRail(w = 2, seed = 1) {
  const g = new T.Group(), r = random(seed)
  rod(g, [-w / 2, 0, 0], [w / 2, 0, 0], .016, wood, 6)
  for (let x = -w / 2 + .12; x < w / 2 - .08; x += .15 + r() * .05) {
    const long = 2 + r() * 1.6
    const loop = mesh(g, hank, yarn[Math.floor(r() * yarn.length)], [x, -.085 * long + .01, 0])
    loop.scale.set(.75, long, 1)
    loop.rotation.y = Math.PI / 2 + (r() - .5) * .7
  }
  return g
}

// A writing desk with a drawer pedestal, papers, a lamp, ink and a cup.
export function desk(w = .8, d = .5, seed = 1) {
  const g = new T.Group(), top = .74, r = random(seed)
  box(g, [0, top, 0], [w, .035, d], wood)
  box(g, [w / 2 - .14, .4, 0], [.25, .64, d - .04], wood)
  for (let i = 0; i < 3; i++) {
    box(g, [w / 2 - .14, .18 + i * .21, d / 2 - .012], [.22, .19, .014], '#7c5638')
    box(g, [w / 2 - .14, .18 + i * .21, d / 2], [.07, .016, .016], '#b59a5c')
  }
  for (const z of [-d / 2 + .035, d / 2 - .035]) rod(g, [-w / 2 + .04, 0, z], [-w / 2 + .04, top, z], .018, iron, 6)
  for (let i = 0; i < 4; i++) box(g, [-.14 + r() * .2, top + .02 + i * .003, (r() - .5) * .2], [.2, .002, .15], paper).rotation.y = (r() - .5) * .8
  box(g, [-w / 2 + .17, top + .06, -d / 2 + .1], [.14, .09, .11], ['#8c2f2a', '#35604c', '#3f5a78'][seed % 3])
  rod(g, [.02, top + .018, -d / 2 + .09], [.02, top + .03, -d / 2 + .09], .06, iron, 12)
  rod(g, [.02, top + .03, -d / 2 + .09], [.06, top + .33, -d / 2 + .12], .008, iron, 5)
  mesh(g, new T.ConeGeometry(.08, .08, 14, 1, true), '#35604c', [.08, top + .33, -d / 2 + .17]).rotation.x = -.5
  rod(g, [w / 2 - .12, top + .018, .06], [w / 2 - .12, top + .1, .06], .032, '#d9d6ca', 10)
  return g
}

export function chair(colour = wood) {
  const g = new T.Group()
  box(g, [0, .43, 0], [.34, .035, .34], colour)
  legs(g, .34, .34, .42, colour)
  for (const x of [-.14, .14]) rod(g, [x, .43, -.15], [x, .84, -.18], .016, colour, 6)
  for (const y of [.66, .79]) box(g, [0, y, -.17], [.3, .06, .02], colour)
  return g
}

// A barber's chair on a chromed pedestal, facing +Z.
export function salonChair(colour = '#8c2f2a') {
  const g = new T.Group(), chrome = '#c9ccc6'
  rod(g, [0, 0, 0], [0, .04, 0], .22, chrome, 20)
  rod(g, [0, .04, 0], [0, .46, 0], .045, chrome, 10)
  box(g, [0, .51, 0], [.44, .11, .42], colour)
  box(g, [0, .8, -.2], [.4, .46, .09], colour).rotation.x = -.14
  box(g, [0, 1.1, -.25], [.2, .13, .08], colour)
  rod(g, [0, 1.0, -.22], [0, 1.08, -.245], .012, chrome, 6)
  for (const s of [-1, 1]) {
    box(g, [s * .26, .69, -.02], [.07, .04, .36], colour)
    rod(g, [s * .26, .5, .12], [s * .26, .68, .12], .016, chrome, 6)
    rod(g, [s * .26, .5, -.14], [s * .26, .68, -.14], .016, chrome, 6)
    rod(g, [s * .09, .46, .2], [s * .09, .2, .34], .014, chrome, 6)
  }
  box(g, [0, .19, .36], [.26, .025, .12], chrome)
  return g
}

// A hood dryer on a wheeled stand. The hood opens downward and its face is towards +Z.
export function hairDryer(colour = '#9fbdb4') {
  const g = new T.Group(), chrome = '#c9ccc6'
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .6
    rod(g, [0, .07, 0], [Math.cos(a) * .2, .03, Math.sin(a) * .2], .014, chrome, 6)
    rod(g, [Math.cos(a) * .2, 0, Math.sin(a) * .2], [Math.cos(a) * .2, .03, Math.sin(a) * .2], .025, iron, 8)
  }
  rod(g, [0, .07, 0], [0, 1.3, 0], .02, chrome, 8)
  rod(g, [0, 1.3, 0], [0, 1.52, .16], .024, chrome, 8)
  const shell = mesh(g, new T.SphereGeometry(.19, 18, 9, 0, Math.PI * 2, 0, Math.PI * .58), colour, [0, 1.45, .24])
  shell.scale.set(1, 1.12, 1.08)
  shell.rotation.x = -.22
  mesh(g, new T.TorusGeometry(.184, .016, 6, 28), chrome, [0, 1.405, .25]).rotation.x = Math.PI / 2 - .22
  rod(g, [0, 1.63, .2], [0, 1.72, .18], .07, colour, 12)
  rod(g, [-.21, 1.44, .2], [-.25, 1.44, .2], .03, iron, 8)
  return g
}

// A wall mirror with its shelf of bottles and a basin, hung so that its shelf is .86 m up.
export function mirrorStation(seed = 1) {
  const g = new T.Group(), r = random(seed)
  box(g, [0, 1.42, 0], [.66, .9, .025], wood)
  box(g, [0, 1.42, .015], [.58, .82, .006], '#9fb4ba')
  box(g, [-.14, 1.55, .019], [.05, .5, .002], '#c4d4d6').rotation.z = -.35
  box(g, [0, .86, .09], [.72, .03, .18], wood)
  for (let x = -.3; x < .31; x += .09) {
    const h = .06 + r() * .13
    rod(g, [x, .875, .09], [x, .875 + h, .09], .022 + r() * .01, ['#8c5a3a', '#5f7d70', '#d9d6ca', '#a5402f', '#3f5a78'][Math.floor(r() * 5)], 8)
    rod(g, [x, .875 + h, .09], [x, .9 + h, .09], .01, iron, 5)
  }
  return g
}

// Used corrugated board and coarse sacking, painted once a tone.
const boards: T.Material[] = [], weaves: T.Material[] = []
function board(i: number) {
  return boards[i] ??= new T.MeshStandardMaterial({ roughness: .92, map: canvasMap(128, 128, c => {
    const r = random(40 + i)
    c.fillStyle = ['#a88a5e', '#9a7c52', '#b89c70'][i]; c.fillRect(0, 0, 128, 128)
    for (let x = 0; x < 128; x += 4) { c.fillStyle = 'rgba(60,40,18,.07)'; c.fillRect(x, 0, 2, 128) }
    for (let k = 0; k < 260; k++) { c.fillStyle = r() < .5 ? 'rgba(48,32,14,.14)' : 'rgba(255,234,196,.1)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 4, 1) }
    c.strokeStyle = 'rgba(52,34,14,.55)'; c.lineWidth = 4; c.strokeRect(0, 0, 128, 128)
    const tide = c.createLinearGradient(0, 92, 0, 128)
    tide.addColorStop(0, 'rgba(50,32,12,0)'); tide.addColorStop(1, 'rgba(50,32,12,.45)')
    c.fillStyle = tide; c.fillRect(0, 92, 128, 36)
    c.fillStyle = 'rgba(56,30,18,.6)'
    for (let row = 0; row < 3; row++) c.fillRect(12, 16 + row * 9, 26 + r() * 22, 4)
  }) })
}
function weave(i: number) {
  return weaves[i] ??= new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(128, 128, c => {
    const r = random(50 + i)
    c.fillStyle = ['#a79a7c', '#8f8266', '#b5a988'][i]; c.fillRect(0, 0, 128, 128)
    for (let v = 0; v < 128; v += 3) { c.fillStyle = 'rgba(44,34,18,.2)'; c.fillRect(v, 0, 1, 128); c.fillRect(0, v, 128, 1) }
    for (let k = 0; k < 12; k++) { c.fillStyle = 'rgba(52,38,20,.16)'; c.beginPath(); c.ellipse(r() * 128, r() * 128, 4 + r() * 18, 3 + r() * 12, r() * 3, 0, Math.PI * 2); c.fill() }
    c.fillStyle = 'rgba(122,40,28,.6)'; c.fillRect(0, 50, 128, 5); c.fillRect(0, 60, 128, 3)
  }) })
}

// Taped cartons, stacked unevenly on a .8 by .6 pallet.
export function cartons(seed = 1) {
  const g = new T.Group(), r = random(seed)
  for (const x of [-.34, 0, .34]) box(g, [x, .02, 0], [.09, .04, .6], dark)
  let y = .045
  for (let k = 0, high = 1 + Math.floor(r() * 3); k <= high; k++) {
    const across = k === high ? 1 : 2, h = .24 + r() * .12
    for (let i = 0; i < across; i++) {
      const w = .34 + r() * .06, d = .42 + r() * .14, x = across === 2 ? -.2 + i * .4 : (r() - .5) * .3, turn = (r() - .5) * .14
      const colour = board(Math.floor(r() * 3))
      box(g, [x, y + h / 2, 0], [w, h - .006, d], colour).rotation.y = turn
      box(g, [x, y + h, 0], [.06, .004, d + .006], '#c9b27e').rotation.y = turn
      box(g, [x, y + h / 2, 0], [w * .4, .09, d + .008], paper).rotation.y = turn
    }
    y += h + .004
  }
  return g
}

// Full sacks tied at the neck.
const bag = lathe([[0, 0], [.16, 0], [.21, .09], [.2, .26], [.13, .4], [.045, .46], [.07, .52], [.02, .53]], 14)
export function sacks(count = 2, seed = 1) {
  const g = new T.Group(), r = random(seed)
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * .34 + (r() - .5) * .05, s = .8 + r() * .35
    const full = mesh(g, bag, '#a79a7c', [x, 0, (r() - .5) * .08])
    full.material = weave(Math.floor(r() * 3))
    full.scale.set(s, s, s * .82)
    full.rotation.y = r() * 6
    rod(g, [x, .45 * s, full.position.z], [x, .47 * s, full.position.z], .05 * s, dark, 8)
  }
  return g
}

export function ladder(h = 2) {
  const g = new T.Group(), lean = h * .3
  for (const x of [-.2, .2]) rod(g, [x, 0, lean / 2], [x, h, -lean / 2], .022, wood, 6)
  for (let y = .28; y < h - .1; y += .28) rod(g, [-.2, y, lean / 2 - y * .3], [.2, y, lean / 2 - y * .3], .016, wood, 6)
  return g
}

// The sheet metal shop: a bench with its anvil, stake and part made goods.
export function metalBench(w = 1.3, seed = 1) {
  const g = new T.Group(), r = random(seed), d = .6
  box(g, [0, .62, 0], [w, .08, d], wood)
  for (const x of [-w / 2 + .08, w / 2 - .08]) box(g, [x, .29, 0], [.08, .58, d - .1], wood)
  box(g, [-w * .24, .72, 0], [.22, .12, .13], iron)
  rod(g, [-w * .4, .76, 0], [-w * .14, .76, 0], .036, iron, 10)
  mesh(g, pail, zinc, [w * .26, .66, -.08])
  mesh(g, bowl, zinc, [w * .06, .66, .1])
  rod(g, [-.02, .67, .22], [.2, .67, .2], .012, wood, 5)
  box(g, [.2, .675, .2], [.04, .04, .09], iron)
  for (let i = 0; i < 16; i++) box(g, [(r() - .5) * (w - .12), .664 + r() * .004, (r() - .5) * (d - .1)], [.02 + r() * .09, .003, .008 + r() * .04], i % 3 ? zinc : iron).rotation.y = r() * 3
  return g
}

// A belt driven wheel on the wall, centred on the origin, its face to +Z.
export function driveWheel(radius = .34) {
  const g = new T.Group()
  mesh(g, new T.TorusGeometry(radius, radius * .09, 8, 32), iron, [0, 0, .06])
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 4 + .3
    rod(g, [-Math.cos(a) * radius, -Math.sin(a) * radius, .06], [Math.cos(a) * radius, Math.sin(a) * radius, .06], radius * .05, iron, 6)
  }
  rod(g, [0, 0, 0], [0, 0, .13], radius * .15, steel, 12)
  for (const s of [-1, 1]) rod(g, [s * radius, 0, .08], [s * radius * .3, -radius * 2.2, .1], .006, dark, 4)
  return g
}

// Corrugated and flat sheet leaning on the wall behind, with rolled stock beside it.
export function sheetStack(seed = 1) {
  const g = new T.Group(), r = random(seed)
  for (let i = 0; i < 6; i++) {
    const sheet = new T.BoxGeometry(.5, 1.3, .006, 40, 1, 1), p = sheet.attributes.position
    for (let k = 0; k < p.count; k++) if (i % 3) p.setZ(k, p.getZ(k) + .012 * Math.sin(p.getX(k) * 100))
    sheet.computeVertexNormals()
    const leaf = mesh(g, sheet, i % 2 ? zinc : '#83857c', [-.3 + i * .08 + r() * .04, .64, -.06 + i * .022])
    leaf.rotation.x = -.14
  }
  for (let i = 0; i < 5; i++) rod(g, [.34 + i * .06, 0, -.02 + r() * .1], [.34 + i * .06, .9 + r() * .5, -.14], .018 + r() * .018, i % 2 ? zinc : steel, 8)
  return g
}

// A tub of offcuts and a stack of spun pails.
export function scrapTubs(seed = 1) {
  const g = new T.Group(), r = random(seed)
  const tub = mesh(g, pail, '#6c6a62', [-.2, 0, 0])
  tub.scale.set(1.4, 1.3, 1.4)
  for (let i = 0; i < 20; i++) {
    const bit = box(g, [-.2 + (r() - .5) * .26, .24 + r() * .09, (r() - .5) * .26], [.03 + r() * .12, .004, .02 + r() * .06], i % 3 ? zinc : steel)
    bit.rotation.set(r() - .5, r() * 3, r() - .5)
  }
  for (let i = 0; i < 4; i++) mesh(g, pail, zinc, [.2, i * .06, 0])
  return g
}
