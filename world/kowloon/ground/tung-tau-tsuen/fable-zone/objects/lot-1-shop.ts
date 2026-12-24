import * as T from 'three'
import { zone } from '../plan'
import { Parts, footGrime, rng } from './lot-1-kit'
import { atlas, blotches, BRUSH, runs, speckle, type Draw } from './lot-1-paint'
import { cooler, plant, type Set } from './lot-1-fittings'
import { dentalGoods } from './lot-1-teeth'
import { GROUND } from './lot-1-upper'

// Lot 1 at pavement level: a dentist's. A glazed showcase of false teeth and plaster casts on a mosaic riser,
// a glazed door with a folding gate, and a white board with black brush characters over both.
// Unlicensed dentists lined this road (study-5.jpg shows their boards); this shop and its name are invented.
const W = zone.lotWidth
type C2 = CanvasRenderingContext2D

// Invented names: Lam Tak-ming, dentist; Man Kwok-wah, doctor, fifth floor. They are spelt only with characters
// the project's two matching brush files hold, so no stroke falls back to another face.
const NAME = '\u{6797}\u{5fb7}\u{660e}\u{7259}\u{79d1}', DENTAL = '\u{7259}\u{79d1}', DOCTOR = '\u{91ab}\u{751f}'
const UPSTAIRS = ['\u{91ab}\u{751f}', '\u{6587}\u{570b}\u{83ef}', '\u{4e94}\u{6a13}']

// A white painted board that has hung in the rain for years.
function whiteBoard(c: C2, w: number, h: number, seed: number) {
  c.fillStyle = '#e9e5d8'; c.fillRect(0, 0, w, h)
  blotches(c, w, h, 14, seed, ['rgba(120,110,90,.12)', 'rgba(255,255,250,.2)'], .2)
}
function weatherBoard(c: C2, w: number, h: number, seed: number) {
  runs(c, w, 0, Math.round(w / 9), seed + 1, h * 1.1, '84,74,58', .3)
  runs(c, w, 0, Math.round(w / 40), seed + 2, h * .8, '128,66,28', .4)
  speckle(c, w, h, w * h / 60, seed + 3, .14, 2)
  c.strokeStyle = 'rgba(60,52,40,.5)'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3)
}
// Characters set out across (right to left, as boards of the time read) or down a board.
function letters(c: C2, text: string, x0: number, y0: number, x1: number, y1: number, ink: string, down = false, size = .82) {
  const all = [...text], n = all.length, cell = down ? (y1 - y0) / n : (x1 - x0) / n, px = Math.min(cell, down ? x1 - x0 : y1 - y0) * size
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + px + 'px ' + BRUSH
  all.forEach((sign, i) => down ? c.fillText(sign, (x0 + x1) / 2, y0 + cell * (i + .5) + px * .04) : c.fillText(sign, x1 - cell * (i + .5), (y0 + y1) / 2 + px * .04))
}

const board: Draw = (c, w, h) => { whiteBoard(c, w, h, 301); letters(c, NAME, 30, 8, w - 30, h - 8, '#161412'); weatherBoard(c, w, h, 302) }
const vertical: Draw = (c, w, h) => {
  whiteBoard(c, w, h, 311)
  letters(c, UPSTAIRS[0], 10, 16, w - 10, h * .34, '#a3221b', true)
  letters(c, UPSTAIRS[1], 10, h * .35, w - 10, h * .86, '#161412', true)
  c.fillStyle = '#a3221b'; c.fillRect(24, h * .868, w - 48, 4)
  letters(c, UPSTAIRS[2], 14, h * .88, w - 14, h - 14, '#a3221b', false, .8)
  weatherBoard(c, w, h, 312)
}
// The back of the showcase: a painted panel, the trade in red, two drawn teeth.
const backPanel: Draw = (c, w, h) => {
  c.fillStyle = '#c4d3cb'; c.fillRect(0, 0, w, h)
  blotches(c, w, h, 12, 321, ['rgba(90,100,90,.14)', 'rgba(255,255,255,.14)'], .2)
  // Set out clear of the middle post of the window and of the goods on the shelves.
  letters(c, DENTAL, w * .28, h * .03, w * .72, h * .3, '#a3221b')
  letters(c, NAME.slice(0, 3), w * .54, h * .4, w * .8, h * .54, '#1c1a18')
  letters(c, DOCTOR, w * .24, h * .4, w * .42, h * .54, '#1c1a18')
  for (const x of [w * .13, w * .87]) {
    c.fillStyle = '#f4f1e6'; c.strokeStyle = '#3a3630'; c.lineWidth = 3
    c.beginPath(); c.moveTo(x - 30, h * .2); c.bezierCurveTo(x - 46, h * .5, x - 30, h * .62, x - 20, h * .78); c.lineTo(x - 6, h * .5); c.lineTo(x + 6, h * .5); c.lineTo(x + 20, h * .78)
    c.bezierCurveTo(x + 30, h * .62, x + 46, h * .5, x + 30, h * .2); c.bezierCurveTo(x + 10, h * .12, x - 10, h * .26, x - 30, h * .2); c.fill(); c.stroke()
  }
  speckle(c, w, h, 2500, 323, .1, 2)
}
const plate: Draw = (c, w, h) => {
  c.fillStyle = '#ece8da'; c.fillRect(0, 0, w, h)
  letters(c, DENTAL, 10, 8, w - 10, h * .5, '#a3221b'); letters(c, DOCTOR, 10, h * .5, w - 10, h - 8, '#1c1a18')
  runs(c, w, 0, 10, 331, h, '120,62,26', .3); speckle(c, w, h, 500, 333, .12, 2)
}
// The street number, white on blue enamel, chipped at the screws.
const number: Draw = (c, w, h) => {
  c.fillStyle = '#254a86'; c.fillRect(0, 0, w, h)
  letters(c, '\u{4e5d}\u{865f}', 6, 4, w - 6, h - 4, '#f0ede2')
  for (const x of [8, w - 8]) { c.fillStyle = '#3a2418'; c.beginPath(); c.arc(x, h / 2, 5, 0, 7); c.fill() }
  speckle(c, w, h, 300, 341, .2, 2)
}
// Handbills pasted on the pier: a repairer of electrical goods, in red on white and black on pink. Invented.
const bills: Draw = (c, w, h) => {
  c.fillStyle = '#e4dfcf'; c.fillRect(0, 0, w / 2, h); c.fillStyle = '#e0a9a4'; c.fillRect(w / 2, 0, w / 2, h)
  letters(c, '\u{4fee}\u{7406}\u{96fb}\u{5668}', 8, 8, w / 2 - 8, h - 8, '#a3221b', true)
  letters(c, '\u{9806}\u{5229}\u{904b}\u{8f38}', w / 2 + 8, 8, w - 8, h - 8, '#1c1a18', true)
  blotches(c, w, h, 10, 351, ['rgba(90,80,60,.2)'], .3); runs(c, w, 0, 20, 353, h, '90,80,60', .3)
}

let signs: { material: T.Material, rect: ReturnType<typeof atlas>['rect'] } | undefined
function signSheet() {
  if (signs) return signs
  const sheet = atlas(1024, {
    board: [0, 0, 1024, 208, board], vertical: [0, 212, 208, 812, vertical], back: [212, 212, 640, 260, backPanel],
    plate: [856, 212, 128, 192, plate], number: [856, 408, 128, 72, number], bills: [212, 476, 256, 300, bills],
  }, true)
  return signs = { material: new T.MeshStandardMaterial({ map: sheet.map, roughness: .62, vertexColors: true }), rect: sheet.rect }
}
let glow: T.Material | undefined

export function dentist(g: T.Group, s: Set) {
  const sign = signSheet(), boards = new Parts(sign.material), r = rng(77)
  const lamp = new Parts(glow ??= new T.MeshStandardMaterial({ color: '#f4f8f2', emissive: '#e8f4ec', emissiveIntensity: 1.6, roughness: .4, vertexColors: true }))
  const pier = footGrime('#b3ad9d', .9, .55), cream = '#cfc8b4', beam = 2.62

  // The frame of the building at street level: two piers and the beam the upper floors stand on.
  s.render.span(0, .2, 0, GROUND, -.05, .3, pier, { drip: .13 }, [1, 10, 1])
  s.render.span(W - .2, W, 0, GROUND, -.05, .3, pier, { drip: .61 }, [1, 10, 1])
  s.render.span(.2, W - .2, beam, GROUND, -.03, .3, '#aaa494', { drip: .3 })
  // The room: tiled dado, green distemper above, terrazzo floor a step up from the pavement.
  s.render.span(.2, W - .2, 0, GROUND, 3.0, 8, '#8f8a7e', { drip: .2 })
  for (const x of [0, W - .2]) s.render.span(x, x + .2, 0, GROUND, .3, 8, footGrime('#99958a', .9, .5), { drip: .37 }, [1, 8, 1])
  for (const x of [.2, W - .21]) s.plain.span(x, x + .01, .12, beam, .3, 3.0, '#b9c7b4')
  s.plain.span(.2, W - .2, beam, beam + .1, .3, 3.0, '#d8d6c8')
  s.sheet.span(.2, W - .2, 0, .12, .06, 3.0, '#ffffff', { rect: s.rect('terrazzo') })
  for (let x = .2; x < W - .3; x += .9) s.sheet.face(x + .45, .12 + .6, 2.995, .9, 1.2, s.rect('tiles'))
  s.plain.span(.2, W - .2, 1.32, beam, 2.99, 3.0, '#b9c7b4')
  // A dental chair, a cabinet and a lamp on an arm, seen dimly through the door.
  s.plain.box(2.3, .35, 1.9, .5, .46, .6, '#5c5a54'); s.plain.box(2.3, .64, 1.85, .52, .12, .7, '#7a2f2a')
  s.plain.add(new T.BoxGeometry(.5, .8, .1).rotateX(-.3).translate(2.3, 1.05, 2.26), '#7a2f2a')
  s.plain.box(.9, .8, 2.7, 1.1, 1.36, .45, '#e2dfd2'); s.iron.rod([2.75, .12, 2.3], [2.75, 1.9, 2.3], .02, '#c9c7be'); s.iron.rod([2.75, 1.9, 2.3], [2.4, 1.75, 1.9], .012, '#c9c7be')
  lamp.add(new T.SphereGeometry(.09, 10, 6).translate(2.4, 1.72, 1.9), '#fff6dc')
  lamp.box(1.55, beam - .05, 1.6, 1.2, .03, .04, '#ffffff')

  // Showcase bay: terrazzo plinth, mosaic riser, a painted timber frame with two big panes and a top light.
  const X0 = .2, X1 = 1.98, zf = .04, sill = .78, head = 2.2
  s.sheet.span(X0, X1, 0, .14, zf - .03, zf + .5, footGrime('#d0d0c8', .14, .4), { rect: s.rect('terrazzo') })
  for (let i = 0; i < 3; i++) s.sheet.face(X0 + (i + .5) * (X1 - X0) / 3, .46, zf, (X1 - X0) / 3, .64, s.rect('mosaic'), 0, footGrime('#ffffff', .75, .45))
  s.plain.span(X0, X1, .14, sill, zf + .002, zf + .5, '#8f8a7e')
  for (const x of [X0, (X0 + X1) / 2 - .025, X1 - .05]) s.plain.span(x, x + .05, sill, beam, zf - .01, zf + .06, cream)
  for (const y of [sill, head, beam - .05]) s.plain.span(X0, X1, y, y + .05, zf - .012, zf + .062, cream)
  s.plain.span(X0 - .0, X1, sill - .03, sill, zf - .05, zf + .07, '#b9b29c')
  s.glass.span(X0 + .05, X1 - .05, sill + .05, head, zf + .02, zf + .026)
  s.sheet.face((X0 + X1) / 2, (head + beam) / 2, zf + .03, X1 - X0 - .1, beam - head - .08, s.rect('paneGlow'))
  // The case behind the glass: lined floor, painted back, two glass shelves on brackets, a tube at the top.
  const back = zf + .44, shelves = [sill + .055, 1.26, 1.72]
  s.plain.span(X0 + .05, X1 - .05, sill + .03, sill + .05, zf + .03, back, '#3f5a48')
  boards.face((X0 + X1) / 2, (sill + head) / 2 + .02, back, X1 - X0 - .1, head - sill - .04, sign.rect('back'))
  s.plain.span(X0 + .05, X1 - .05, head, head + .04, zf + .06, back, '#d8d6c8')
  for (const y of shelves.slice(1)) {
    s.glass.span(X0 + .06, X1 - .06, y - .008, y, zf + .08, back - .02, '#9fd0bc')
    for (const x of [X0 + .07, (X0 + X1) / 2, X1 - .07]) s.iron.box(x, y - .02, back - .1, .012, .022, .2, '#c9c7be')
  }
  lamp.add(new T.CylinderGeometry(.014, .014, 1.2, 8).rotateZ(Math.PI / 2).translate((X0 + X1) / 2, head - .03, zf + .14), '#ffffff')
  dentalGoods(s, g, X0 + .12, X1 - .12, shelves, zf + .26)

  // Door bay: terrazzo step, frame, a glazed leaf with a kick panel and a brass pull, a top light over it.
  const D0 = X1, D1 = W - .2, leaf = 2.12
  s.sheet.span(D0, D1, 0, .12, -.22, .06, footGrime('#d6d6ce', .12, .35), { rect: s.rect('terrazzo') })
  for (const x of [D0, D1 - .05]) s.plain.span(x, x + .05, .12, beam, zf - .01, zf + .07, cream)
  s.plain.span(D0, D1, leaf, leaf + .05, zf - .012, zf + .072, cream)
  const L0 = D0 + .05, L1 = D1 - .05, paint = '#75866f'
  for (const x of [L0, L1 - .09]) s.plain.span(x, x + .09, .13, leaf, zf + .01, zf + .05, paint)
  for (const [y, h] of [[.13, .5], [1.05, .08], [leaf - .1, .1]]) s.plain.span(L0 + .09, L1 - .09, y, y + h, zf + .012, zf + .048, footGrime(paint, .5, .35))
  s.glass.span(L0 + .09, L1 - .09, .63, leaf - .1, zf + .027, zf + .033)
  boards.face((L0 + L1) / 2, 1.55, zf + .036, .2, .3, sign.rect('plate'))
  s.iron.rod([L0 + .12, 1.0, zf - .03], [L0 + .12, 1.3, zf - .03], .011, '#b39a4e', 6)
  for (const y of [1.02, 1.28]) s.iron.rod([L0 + .12, y, zf - .03], [L0 + .12, y, zf + .012], .008, '#b39a4e', 5)
  s.sheet.face((D0 + D1) / 2, (leaf + .05 + beam) / 2, zf + .03, D1 - D0 - .1, beam - leaf - .1, s.rect('panePaper'))
  // A window cooler set in the top light, as most of these surgeries had by the late 1980s.
  cooler(s, (D0 + D1) / 2 + .05, leaf + .07, zf + .26, '#b3ab94')
  // A net curtain on a wire across the lower glass keeps the chair private.
  const net = new T.PlaneGeometry(L1 - L0 - .2, .86, 14, 1), fold = net.getAttribute('position')
  for (let i = 0; i < fold.count; i++) fold.setZ(i, Math.sin(fold.getX(i) * 46) * .012)
  net.computeVertexNormals()
  s.plain.add(net.rotateY(Math.PI).translate((L0 + L1) / 2, 1.08, zf + .07), '#d9d5c6', { tile: .2 })
  s.iron.rod([L0 + .09, 1.5, zf + .07], [L1 - .09, 1.5, zf + .07], .003, '#8a8a84', 4)
  // The folding gate, pushed back against the middle post: flat uprights, their lattice folded between them.
  s.iron.span(D0 - .02, D1, leaf + .06, leaf + .1, zf - .07, zf - .03, '#57534a')
  for (let i = 0; i < 7; i++) {
    const x = D0 + .012 + i * .017
    s.iron.box(x, 1.13, zf - .05, .006, 1.98, .03, '#6a655a')
    if (i < 6) for (let y = .3; y < 2.0; y += .42) s.iron.rod([x, y, zf - .066], [x + .017, y + .34, zf - .066], .004, '#5a4a3c', 4)
  }

  // The name board on the beam: boarded, framed in dark timber, hung from two straps, a tube lamp under it.
  const by = 2.93, bw = 2.56, bh = .5, bz = -.085
  s.plain.box(W / 2, by, bz + .025, bw + .06, bh + .06, .04, '#4a3226')
  boards.face(W / 2, by, bz, bw, bh, sign.rect('board'))
  for (const x of [W / 2 - .9, W / 2 + .9]) s.iron.box(x, by + bh / 2 + .05, bz + .03, .03, .1, .006, '#4a3a2c')
  s.plain.box(W / 2, beam - .03, -.06, 1.3, .05, .07, '#d8d6c8'); lamp.add(new T.CylinderGeometry(.015, .015, 1.2, 8).rotateZ(Math.PI / 2).translate(W / 2, beam - .07, -.06), '#ffffff')

  // The doctor's vertical board upstairs, flat on to the road's length: an iron frame on two arms, wire stays.
  const vx = 2.12, vy = 6.55, vh = 2.5, vw = .58, vz = -.89
  s.plain.box(vx, vy, vz, .05, vh, vw, '#e4e0d2')
  for (const side of [-1, 1]) boards.face(vx + side * .027, vy, vz, vw - .02, vh - .02, sign.rect('vertical'), side * -Math.PI / 2)
  for (const dz of [-vw / 2, vw / 2]) s.iron.box(vx, vy, vz + dz, .056, vh + .03, .012, '#5a4030')
  for (const y of [vy + vh / 2 + .012, vy - vh / 2 - .012]) {
    s.iron.box(vx, y, (vz - vw / 2) / 2, .04, .012, Math.abs(vz - vw / 2), '#5a4030')
    s.iron.box(vx, y, -.03, .16, .1, .008, '#4a3a2c')
  }
  s.iron.rod([vx, vy + vh / 2, vz - vw / 2], [vx, vy + vh / 2 + .7, -.04], .005, '#3c3a36', 4)

  // On the piers: the street number, pasted bills, a meter box with its conduit, the stack's foot.
  boards.face(.1, 2.05, -.053, .16, .09, sign.rect('number'))
  boards.face(W - .1, 1.45, -.052, .17, .2, sign.rect('bills'), 0, '#d8d2c2')
  s.plain.box(.1, 1.5, -.085, .15, .22, .07, '#77756c'); s.iron.rod([.1, 1.61, -.075], [.1, GROUND, -.075], .012, '#6a685f', 6)
  // A letter box on the west pier, and a stool and a plant in a tin by the window: all within a metre of the wall.
  s.plain.box(.1, 1.15, -.09, .16, .24, .08, '#4f6b52'); s.plain.box(.1, 1.22, -.131, .11, .012, .004, '#1c1a18')
  for (const [dx, dz] of [[-.11, -.11], [.11, -.11], [-.11, .11], [.11, .11]]) s.plain.box(.95 + dx, .2, -.4 + dz, .03, .4, .03, '#7a5a3c')
  s.plain.box(.95, .41, -.4, .3, .03, .3, '#8a6a48')
  plant(s, .36, 0, -.28, .42, r)
  g.add(boards.mesh('lot-1-signs'), lamp.mesh('lot-1-lamps'))
}
