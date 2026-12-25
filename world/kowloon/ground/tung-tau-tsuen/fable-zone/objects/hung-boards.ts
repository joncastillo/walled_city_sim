import * as T from 'three'
import { Parts, rng, type P3 } from './lot-1-kit'
import { atlas, blotches, finishes, letters, runs, speckle, weatherBoard, whiteBoard, type Draw } from './lot-1-paint'
import { pictured } from './lot-2-paint'
import { canvasMap } from '../../../../../../materials/canvas-map'
import bonesetterPicture from '../assets/hung-boards/bonesetter.webp?url'
import dentistPicture from '../assets/hung-boards/dentist.webp?url'
import clinicPicture from '../assets/hung-boards/clinic.webp?url'

// Three white name boards hung out over the pavement from the lot fronts, end on to the wall so they read along
// the road, as on Greg Girard's 1987 photograph of this front (public/references/study-5.jpg). A first version was
// hungBoard in world/kowloon/north-block/road-junction-fittings.ts; these take its sizes and heights.
// Origin: the pavement at the wall. The boards lie along x from -4 to 4 and hang beyond the balconies, from
// z -1.3 outward (the dentist's from -0.97). The lowest board foot is 3.25 m above the pavement.
// Each outrigger is bolted to what the lot behind it really offers at first floor, not to the wall behind. The
// depths below were measured on 2026-12-24 by casting rays at the three lots as built (this object stands at x 26,
// so lot n begins at (n-1)*3.1 - 8.74 here):
// - Bonesetter, on lot 2's glazed bay: the bay's rendered aprons stand 0.70 m out below 4.1 m and above 5.62 m,
//   with a band 0.72 m out at 5.82 to 5.9 m; between them is glass, 6 cm further back. So an upright of angle iron
//   is bolted to both aprons across the window and carries the outrigger, as sign fitters did.
// - Dentist, on the party-wall fin between lots 3 and 4, 0.72 m out and a few centimetres wide.
// - Clinic, on the steel frame of lot 4's cage, 0.82 m out, which ends 2.95 m east of this object's origin.
// If a lot's bay, fin or cage depth changes these numbers must be measured again.
// The board faces are picture files in ../assets/hung-boards/ (sign-written boards are a job for a painted picture,
// docs-project/scene-workflow.md "Choose the surface"): flat guides drawn by guide.mjs there from the drawings
// below until the owner's PC repaints them.
// The names are invented and are spelt only with characters the project's brush files hold:
// Shing Cheong bonesetter (Dr Kam Wing-tai), Tung Shing dentist (upstairs), On Tai clinic (Dr Lam Kwok-wing).
const RED = '#a3221b', BLACK = '#171513'

type Board = { x: number, foot: number, wide: number, high: number, name: string, paint: Draw, lamps?: boolean, rigid?: boolean,
  // face: z of the surface the outrigger is bolted to. spread: how far to each side its struts land (0.75 unless
  // the fixing is narrow). tie: how far above the beam the tie rod is anchored, and tieFace the surface there.
  // post: an upright from one height to another that carries the outrigger across a window. strutY and guyY:
  // the heights at which the side struts and the guy wires meet the wall, when the beam's own height will not do.
  face: number, spread?: number, tie?: number, tieFace?: number, post?: [number, number], strutY?: number, guyY?: number }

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
  { x: -3.0, foot: 4.03, wide: 1.8, high: .62, name: 'bonesetter', lamps: true, face: -.7, tie: 1.1, tieFace: -.72, post: [3.9, 5.78], spread: .28, strutY: 5.7, guyY: 4.02, paint: (c, w, h) => {
    whiteBoard(c, w, h, 501)
    letters(c, '\u{76db}\u{660c}\u{8dcc}\u{6253}\u{91ab}\u{9928}', 24, 8, w - 24, h * .7, RED)
    letters(c, '\u{91d1}\u{6c38}\u{6cf0}\u{91ab}\u{751f}', w * .26, h * .7, w * .74, h - 10, BLACK)
    soil(c, w, h, 503)
  } },
  { x: .51, foot: 3.25, wide: 1.5, high: .46, name: 'dentist', rigid: true, face: -.722, spread: .04, tie: 1.5, paint: (c, w, h) => {
    whiteBoard(c, w, h, 511)
    letters(c, '\u{6771}\u{6210}\u{7259}\u{79d1}', w * .2, 8, w - 20, h - 8, BLACK)
    letters(c, '\u{6a13}\u{4e0a}', 16, 16, w * .17, h - 16, RED, true)
    soil(c, w, h, 513)
  } },
  { x: 2.6, foot: 4.1, wide: 1.6, high: .58, name: 'clinic', face: -.821, spread: .3, paint: (c, w, h) => {
    whiteBoard(c, w, h, 521)
    letters(c, '\u{5b89}\u{6cf0}\u{8a3a}\u{6240}', 30, 8, w - 30, h * .68, RED)
    letters(c, '\u{6797}\u{570b}\u{69ae}\u{91ab}\u{751f}', w * .24, h * .68, w * .76, h - 10, BLACK)
    c.fillStyle = BLACK; c.fillRect(w * .1, h * .675, w * .8, 3)
    soil(c, w, h, 523)
  } },
]

// The size of each face's picture, and the drawings the guide pictures are made from (../assets/hung-boards/guide.mjs).
export const guides: Record<string, [number, number, Draw?]> = { bonesetter: [1000, 344], dentist: [1000, 306], clinic: [1000, 362] }
for (const b of boards) guides[b.name][2] = b.paint

let sheet: { material: T.Material, rect: ReturnType<typeof atlas>['rect'] } | undefined
function signSheet() {
  if (sheet) return sheet
  // Each face is its picture file once that has come, and the drawing in code until then.
  const cells: Record<string, [number, number, number, number, Draw]> = {}
  const again = () => {
    const c = (made.map.image as HTMLCanvasElement).getContext('2d')
    if (!c) return
    for (const [x, y, w, h, paint] of Object.values(cells)) { c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); paint(c, w, h); c.restore() }
    made.map.needsUpdate = true
  }
  const files = [bonesetterPicture, dentistPicture, clinicPicture]
  boards.forEach((b, i) => { const [w, h] = guides[b.name]; cells[b.name] = [0, [0, 348, 658][i], w, h, pictured(files[i], b.paint, again)] })
  const made = atlas(1024, cells, true)
  // Brushed enamel over tin: a fine grain in the bump, laid many times across the sheet of pictures.
  const grain = canvasMap(128, 128, c => { c.fillStyle = '#808080'; c.fillRect(0, 0, 128, 128); speckle(c, 128, 128, 2600, 531, .45, 2.4); for (let y = 0; y < 128; y += 3) { c.fillStyle = 'rgba(255,255,255,' + (.04 + (y * 7 % 5) * .02) + ')'; c.fillRect(0, y, 128, 1) } })
  grain.repeat.set(14, 14)
  return sheet = { material: new T.MeshStandardMaterial({ map: made.map, bumpMap: grain, bumpScale: .5, roughness: .55, vertexColors: true }), rect: made.rect }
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
  // Each face is two tin sheets, not a flat picture: the sheet bellies a millimetre or two between its rows of
  // nails, the east sheet laps over the west one at the middle seam, and the nail heads stand proud where the
  // picture shows them weeping rust.
  const fw = b.wide - .02, fh = b.high - .02
  for (const side of [-1, 1]) {
    const tin = new T.PlaneGeometry(fw, fh, 26, 6), at = tin.getAttribute('position')
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) / fw + .5, v = at.getY(i) / fh + .5, bay = (u - .04) / .115
      const belly = Math.abs(Math.sin(bay * Math.PI)) * Math.max(0, Math.sin(v * Math.PI)) ** .6, dent = Math.sin(u * 9.1 + b.x * 3 + side) * Math.sin(v * 5.3 + b.x)
      at.setZ(i, .0006 + belly * .0016 + dent * .0006 + (u > .5 ? .0008 : 0))
    }
    tin.computeVertexNormals()
    signs.add(tin.rotateY(Math.PI + side * -Math.PI / 2).translate(b.x + side * .0182, b.foot + b.high / 2, zc), '#ffffff', { rect: rect(b.name) })
    for (let u = .04; u < 1; u += .115) for (const v of [9 / guides[b.name][1], 1 - 9 / guides[b.name][1]])
      iron.add(new T.CylinderGeometry(.0042, .005, .003, 6).rotateZ(Math.PI / 2).translate(b.x + side * .0205, b.foot + .01 + fh * (1 - v), zc + side * (u - .5) * fw), '#4a3324')
  }
  for (const y of [b.foot - .012, top + .012]) iron.box(b.x, y, zc, .048, .024, b.wide + .05, rust)
  for (const z of [z0 - .012, z1 + .012]) iron.box(b.x, b.foot + b.high / 2, z, .048, b.high + .05, .024, rust)
  // The outrigger and its wall plate; where a window is in the way, the upright that carries them across it.
  outrigger(iron, b.x, beam, WALL - (b.post ? .05 : 0), z0 - .06, b.rigid ? .1 : .16, rust)
  iron.box(b.x, beam + .08, WALL - .006 - (b.post ? .05 : 0), .2, .34, .012, dark)
  if (b.post) {
    const [low, high] = b.post, tall = high - low
    // Two angles back to back, stood off the wall on a packed foot plate at each end, two bolts in each.
    for (const side of [-1, 1]) { iron.box(b.x + side * .028, low + tall / 2, WALL - .0475, .005, tall, .045, rust); iron.box(b.x + side * .05, low + tall / 2, WALL - .0275, .045, tall, .005, rust) }
    for (const y of [low + .07, high - .07]) {
      iron.box(b.x, y, WALL - .0125, .2, .14, .025, dark)
      for (const side of [-1, 1]) iron.add(new T.CylinderGeometry(.011, .011, .014, 6).rotateX(Math.PI / 2).translate(b.x + side * .075, y, WALL - .03), '#2c2622')
    }
  }
  // Side struts to the wall, and the tie rod from the wall above down to the tip, drawn tight by a turnbuckle.
  const strutY = b.strutY ?? top2, tieZ = b.tieFace ?? WALL
  for (const side of [-1, 1]) {
    iron.rod([b.x + side * spread, strutY, WALL], [b.x + side * .02, top2, z1 - b.wide * .35], .014, rust, 5)
    iron.box(b.x + side * spread, strutY, WALL - .005, .1, .1, .01, dark)
  }
  const from: P3 = [b.x, beam + tie, tieZ], to: P3 = [b.x, top2 + .02, z0 + .1]
  iron.rod(from, to, .009, dark, 5)
  iron.box(b.x, beam + tie, tieZ - .005, .1, .1, .01, dark)
  const at = (t: number): P3 => [b.x, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t]
  iron.rod(at(.2), at(.2 + .16 / Math.hypot(to[1] - from[1], to[2] - from[2])), .017, rust, 6)
  if (b.rigid) {
    // Bolted hard under the beam, with a short knee from the fixing to the board's inner foot.
    iron.rod([b.x, b.foot + .04, WALL], [b.x, b.foot - .01, z1 - .1], .014, rust, 5)
    iron.box(b.x, b.foot + .04, WALL - .005, .1, .1, .01, dark)
  } else {
    for (const z of [z1 - .15, zc, z0 + .15]) iron.box(b.x, (top + beam) / 2 + .012, z, .006, beam - top + .02, .03, dark)
    // Wire guys from the inner foot of the board to the wall on either side stop it swinging in a typhoon.
    for (const side of [-1, 1]) {
      const end: P3 = [b.x + side * Math.min(.7, spread), b.guyY ?? b.foot + .15, WALL]
      iron.rod([b.x, b.foot, z1], end, .003, '#2c2a26', 3)
      // Each guy ends on an eye bolt in the wall.
      iron.add(new T.TorusGeometry(.012, .004, 4, 8).rotateY(Math.PI / 2).translate(end[0], end[1], end[2] - .012), '#2c2622')
    }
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
