import * as T from 'three'
import { Parts, rng, type P3 } from './lot-1-kit'
import { atlas, blotches, finishes, letters, runs, speckle, weatherBoard, whiteBoard, type Draw } from './lot-1-paint'

// Three white name boards hung out over the pavement from the lot fronts, end on to the wall so they read along
// the road, as on Greg Girard's 1987 photograph of this front (public/references/study-5.jpg). A first version was
// hungBoard in world/kowloon/north-block/road-junction-fittings.ts; these take its sizes and heights.
// Origin: the pavement at the wall. The boards lie along x from -4 to 4 and hang beyond the balconies, from
// z -1.3 outward (the dentist's from -1.02). The lowest board foot is 3.25 m above the pavement.
// Each outrigger is bolted to what the lot behind it really offers at first floor, not to the wall behind:
// lot 2's glazed bay (its face 0.7 m out, a transom at 4.84 m, clear above the window cooler), the party-wall fin
// between lots 3 and 4 (0.76 m out), and the steel frame of lot 4's cage (0.8 m out). These are read from
// lot-2-upper.ts, lot-3.ts and lot-4.ts; this object stands at x 26, so lot n begins at (n-1)*3.1 - 8.74 here.
// The names are invented and are spelt only with characters the project's brush files hold:
// Shing Cheong bonesetter (Dr Kam Wing-tai), Tung Shing dentist (upstairs), On Tai clinic (Dr Lam Kwok-wing).
const RED = '#a3221b', BLACK = '#171513'

type Board = { x: number, foot: number, wide: number, high: number, name: string, paint: Draw, lamps?: boolean, rigid?: boolean,
  // face: z of the surface the outrigger is bolted to. spread: how far to each side its struts land (0.75 unless
  // the fixing is narrow). tie: how far above the beam the tie rod is anchored.
  face: number, spread?: number, tie?: number }

// Rust weeping from the bolts along the top edge, and bird lime.
function soil(c: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  weatherBoard(c, w, h, seed)
  runs(c, w, 0, Math.round(w / 14), seed + 7, h * 1.3, '70,60,46', .42)
  const r = rng(seed)
  // The board is two tin sheets nailed to its core: a seam down the middle, nail heads along the edges.
  c.fillStyle = 'rgba(50,44,36,.4)'; c.fillRect(w / 2 - 1, 0, 2, h); c.fillStyle = 'rgba(255,255,250,.3)'; c.fillRect(w / 2 + 1, 0, 1, h)
  for (let x = w * .04; x < w; x += w * .115) for (const y of [9, h - 9]) {
    c.fillStyle = '#4a2c1a'; c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill()
    const long = h * (.15 + r() * .5), weep = c.createLinearGradient(0, y, 0, y + long)
    weep.addColorStop(0, 'rgba(120,60,24,.55)'); weep.addColorStop(1, 'rgba(120,60,24,0)')
    c.fillStyle = weep; c.fillRect(x - 1.5 - r() * 2, y, 3 + r() * 4, long)
  }
  for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(244,242,232,.8)'; c.beginPath(); c.ellipse(r() * w, r() * h * .5, 3 + r() * 4, 6 + r() * 12, 0, 0, 7); c.fill() }
  blotches(c, w, h, 8, seed + 9, ['rgba(60,66,48,.16)'], .2)
  speckle(c, w, h, w * h / 90, seed + 11, .12, 2)
}

const boards: Board[] = [
  { x: -3.0, foot: 4.03, wide: 1.8, high: .62, name: 'bonesetter', lamps: true, face: -.72, tie: 1.1, paint: (c, w, h) => {
    whiteBoard(c, w, h, 501)
    letters(c, '\u{76db}\u{660c}\u{8dcc}\u{6253}\u{91ab}\u{9928}', 24, 8, w - 24, h * .7, RED)
    letters(c, '\u{91d1}\u{6c38}\u{6cf0}\u{91ab}\u{751f}', w * .26, h * .7, w * .74, h - 10, BLACK)
    soil(c, w, h, 503)
  } },
  { x: .51, foot: 3.25, wide: 1.5, high: .46, name: 'dentist', rigid: true, face: -.77, spread: .04, tie: 1.5, paint: (c, w, h) => {
    whiteBoard(c, w, h, 511)
    letters(c, '\u{6771}\u{6210}\u{7259}\u{79d1}', w * .2, 8, w - 20, h - 8, BLACK)
    letters(c, '\u{6a13}\u{4e0a}', 16, 16, w * .17, h - 16, RED, true)
    soil(c, w, h, 513)
  } },
  { x: 3.1, foot: 4.1, wide: 1.6, high: .58, name: 'clinic', face: -.82, spread: .5, paint: (c, w, h) => {
    whiteBoard(c, w, h, 521)
    letters(c, '\u{5b89}\u{6cf0}\u{8a3a}\u{6240}', 30, 8, w - 30, h * .68, RED)
    letters(c, '\u{6797}\u{570b}\u{69ae}\u{91ab}\u{751f}', w * .24, h * .68, w * .76, h - 10, BLACK)
    c.fillStyle = BLACK; c.fillRect(w * .1, h * .675, w * .8, 3)
    soil(c, w, h, 523)
  } },
]

let sheet: { material: T.Material, rect: ReturnType<typeof atlas>['rect'] } | undefined
function signSheet() {
  if (sheet) return sheet
  const made = atlas(1024, { bonesetter: [0, 0, 1000, 344, boards[0].paint], dentist: [0, 348, 1000, 306, boards[1].paint], clinic: [0, 658, 1000, 362, boards[2].paint] }, true)
  return sheet = { material: new T.MeshStandardMaterial({ map: made.map, roughness: .6, vertexColors: true }), rect: made.rect }
}

// The outrigger: two chords of angle iron, one over the other, laced together with flat bar in a zigzag and
// bolted at each crossing. y is the underside of the lower chord; it runs from the wall at za out to zb.
function outrigger(iron: Parts, x: number, y: number, za: number, zb: number, deep: number, tint: string) {
  const long = za - zb, zc = (za + zb) / 2, bays = Math.round(long / (deep * 1.5)), step = long / bays
  for (const cy of [y, y + deep]) {
    // Each angle: a flat flange and an upright one.
    iron.box(x, cy + .0025, zc, .042, .005, long, tint)
    iron.box(x - .0185, cy + .021, zc, .005, .042, long, tint)
  }
  for (let i = 0; i < bays; i++) {
    const rise = i % 2 ? -1 : 1, lace = Math.hypot(step, deep)
    iron.add(new T.BoxGeometry(.004, .026, lace).rotateX(rise * Math.atan2(deep, step)).translate(x - .023, y + deep / 2 + .02, za - (i + .5) * step), tint)
    iron.add(new T.CylinderGeometry(.008, .008, .012, 6).rotateZ(Math.PI / 2).translate(x - .028, y + (i % 2 ? deep : 0) + .021, za - i * step - .02), '#3a2a20')
  }
  // A flat upright closes the tip.
  iron.box(x - .0185, y + deep / 2 + .021, zb + .003, .005, deep + .042, .03, tint)
}

// One board on its outrigger. The outrigger runs out from a wall plate; two struts brace it sideways and a
// rod ties its tip up to the wall. The board hangs under the beam on straps (or is bolted in a frame when rigid).
function hang(iron: Parts, plain: Parts, signs: Parts, rect: ReturnType<typeof atlas>['rect'], b: Board) {
  const rust = '#5a4030', dark = '#3f3a33', WALL = b.face, spread = b.spread ?? .75, tie = b.tie ?? 1.25, z1 = Math.min(-1.3, WALL - .25), z0 = z1 - b.wide, zc = (z0 + z1) / 2, top = b.foot + b.high, beam = top + (b.rigid ? .03 : .11), top2 = beam + (b.rigid ? .1 : .16) + .02
  // The board: sheet on a timber core, an angle-iron rim, lettered on both faces.
  plain.box(b.x, b.foot + b.high / 2, zc, .034, b.high, b.wide, '#d6d2c4')
  for (const side of [-1, 1]) signs.face(b.x + side * .019, b.foot + b.high / 2, zc, b.wide - .02, b.high - .02, rect(b.name), side * -Math.PI / 2)
  for (const y of [b.foot - .012, top + .012]) iron.box(b.x, y, zc, .048, .024, b.wide + .05, rust)
  for (const z of [z0 - .012, z1 + .012]) iron.box(b.x, b.foot + b.high / 2, z, .048, b.high + .05, .024, rust)
  // The outrigger, its wall plate, the side struts and the tie.
  outrigger(iron, b.x, beam, WALL, z0 - .06, b.rigid ? .1 : .16, rust)
  iron.box(b.x, beam + .08, WALL - .006, .2, .34, .012, dark)
  for (const side of [-1, 1]) {
    iron.rod([b.x + side * spread, top2, WALL], [b.x + side * .02, top2, z1 - b.wide * .35], .014, rust, 5)
    iron.box(b.x + side * spread, top2, WALL - .005, .1, .1, .01, dark)
  }
  iron.rod([b.x, beam + tie, WALL], [b.x, top2 + .02, z0 + .1], .009, dark, 5)
  iron.box(b.x, beam + tie, WALL - .005, .1, .1, .01, dark)
  if (b.rigid) {
    // Bolted hard under the beam, with a short knee from the fixing to the board's inner foot.
    iron.rod([b.x, b.foot + .04, WALL], [b.x, b.foot - .01, z1 - .1], .014, rust, 5)
    iron.box(b.x, b.foot + .04, WALL - .005, .1, .1, .01, dark)
  } else {
    for (const z of [z1 - .15, zc, z0 + .15]) iron.box(b.x, (top + beam) / 2 + .012, z, .006, beam - top + .02, .03, dark)
    // Wire guys from the inner foot of the board to the wall on either side stop it swinging in a typhoon.
    for (const side of [-1, 1]) iron.rod([b.x, b.foot, z1], [b.x + side * Math.min(.7, spread), b.foot + .15, WALL], .003, '#2c2a26', 3)
  }
  // The lamp flex, taped along the beam from the wall.
  if (b.lamps) iron.rod([b.x + .012, top2 + .012, WALL], [b.x + .012, top2 + .012, zc - b.wide * .26], .005, '#1c1a18', 4)
  if (b.lamps) for (const z of [zc - b.wide * .26, zc + b.wide * .26]) for (const side of [-1, 1]) {
    // A tin shade on a bent conduit arm over each face, for the evening trade.
    const arm: P3[] = [[b.x, top2, z], [b.x + side * .2, top2 + .16, z], [b.x + side * .3, top2 + .06, z]]
    iron.rod(arm[0], arm[1], .007, dark, 5); iron.rod(arm[1], arm[2], .007, dark, 5)
    iron.add(new T.ConeGeometry(.075, .07, 10).translate(arm[2][0], arm[2][1] - .03, z), '#8f8d86')
    plain.add(new T.SphereGeometry(.025, 8, 6).translate(arm[2][0], arm[2][1] - .055, z), '#f1ead0')
  }
}

// Preview: ?preview=fable&object=hung-boards&view=side
export function build(): T.Object3D {
  const g = new T.Group(), f = finishes(), sign = signSheet()
  const iron = new Parts(f.iron, .5), plain = new Parts(f.plain, .6), signs = new Parts(sign.material)
  boards.forEach((b, i) => {
    // No outrigger stays true for long: each has drooped a little at the tip and swung a little off square.
    const lean = new T.Matrix4().makeTranslation(b.x, b.foot + b.high, b.face)
      .multiply(new T.Matrix4().makeRotationX([.022, .008, .03][i])).multiply(new T.Matrix4().makeRotationY([.02, -.03, .012][i]))
      .multiply(new T.Matrix4().makeTranslation(-b.x, -b.foot - b.high, -b.face))
    iron.place = plain.place = signs.place = lean
    hang(iron, plain, signs, sign.rect, b)
  })
  g.add(iron.mesh('hung-boards-iron'), plain.mesh('hung-boards-core'), signs.mesh('hung-boards-faces'))
  return g
}
