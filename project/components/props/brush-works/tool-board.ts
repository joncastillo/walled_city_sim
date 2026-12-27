// A brush maker's hand tools on a painted plank board: bristle shears, a breast drill and awls for boring the blocks,
// a hackle comb for the fibre, a mallet, a small back saw, pliers and a trimming knife. Back at z = 0; the board hangs
// from about 1.1 to 1.75 m, so it has no floor contact. Inferred from the trade, not from a photograph.
import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'
import { parts, type Parts, type XYZ } from './kit'

// The parts collector, with a note of where each nail went in so that its rust can be painted below it.
type Board = Parts & { nails: [number, number][] }
type Point = [number, number]

// Everything hangs just proud of the board's face, on a nail driven into it.
const face = .024, out = .038
const nail = ({ rod, ball, nails }: Board, x: number, y: number) => {
  nails.push([x, y])
  rod('rust', [x, y, face], [x, y + .006, out + .016], .0032, 6)
  ball('rust', .0048, [x, y + .006, out + .017])
}
const ring = ({ tube }: Parts, x: number, y: number, wide: number, tall: number) => {
  const points: XYZ[] = []
  for (let i = 0; i < 12; i++) points.push([x + Math.cos(i / 12 * Math.PI * 2) * wide, y + Math.sin(i / 12 * Math.PI * 2) * tall, out])
  tube('iron', points, .0058, 6, true)
}

// Flat stock cut to an outline in the plane of the board, centred on 'z', with a hole through it if given.
function plate(p: Parts, name: 'tin' | 'darkwood', outline: Point[], z: number, thick: number, hole?: Point[]) {
  const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
  if (hole) shape.holes.push(new T.Path(hole.map(([x, y]) => new T.Vector2(x, y))))
  p.add(name, new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, z - thick / 2))
}

// Long shears, point down: two tapered blades crossed at a rivet and two finger loops, one hung over the nail.
function shears(p: Board, x: number, top: number) {
  // The nail is inside the loop, bearing on its upper side.
  nail(p, x - .024, top + .004)
  for (const s of [-1, 1]) {
    ring(p, x + s * .024, top - .012, .019, .028)
    p.rod('iron', [x + s * .016, top - .037, out], [x - s * .004, top - .105, out + s * .003], .0055, 8)
    const blade: Point[] = [[-.004, -.09], [.012, -.112], [.022, -.19], [.017, -.285], [.007, -.19], [-.004, -.112]]
    plate(p, 'tin', blade.map(([dx, dy]) => [x - s * dx, top + dy]), out + s * .0022, .0032)
  }
  p.rod('brass', [x, top - .097, out - .006], [x, top - .097, out + .012], .0065, 10)
}

// A turned handle above a steel spike.
function awl(p: Board, x: number, top: number, long: number) {
  // Two nails in the waist of the handle, which rests its upper swell on them.
  for (const s of [-1, 1]) nail(p, x + s * .0155, top - .036)
  p.lathe('bristle', [[.001, 0], [.008, 0], [.017, .018], [.012, .04], [.017, .066], [.001, .074]], [x, top - .072, out], 12)
  p.rod('brass', [x, top - .086, out], [x, top - .072, out], .0075, 10)
  p.rod('steel', [x, top - .086, out], [x, top - .086 - long, out], .0042, 6, .0006)
}

// The drill for the tuft holes: breast plate, frame, the crank wheel with its knob and the chuck.
function drill(p: Board, x: number, top: number) {
  nail(p, x + .026, top - .018)
  p.box('darkwood', [.11, .022, .03], [x, top, out + .004])
  p.rod('iron', [x, top - .01, out], [x, top - .3, out], .0095, 10)
  const wheel: XYZ[] = []
  for (let i = 0; i < 20; i++) wheel.push([x - .055 + Math.cos(i / 20 * Math.PI * 2) * .052, top - .14 + Math.sin(i / 20 * Math.PI * 2) * .052, out + .008])
  p.tube('green', wheel, .0055, 6, true)
  // Gear teeth round the wheel and the pinion they turn on the spindle.
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    p.rod('iron', [x - .055 + c * .054, top - .14 + s * .054, out + .004], [x - .055 + c * .062, top - .14 + s * .062, out + .004], .0026, 4, .0016)
  }
  p.lathe('iron', [[.009, 0], [.016, .004], [.012, .016], [.009, .018]], [x, top - .15, out + .002], 12)
  for (const y of [.308, .342]) p.lathe('iron', [[.012, 0], [.0185, .002], [.0185, .007], [.012, .009]], [x, top - y, out], 14)
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + .5
    p.rod('green', [x - .055, top - .14, out + .008], [x - .055 + Math.cos(a) * .052, top - .14 + Math.sin(a) * .052, out + .008], .0035, 5)
  }
  p.rod('steel', [x - .06, top - .14, out + .008], [x + .012, top - .14, out + .008], .0055, 8)
  p.rod('darkwood', [x - .09, top - .11, out + .01], [x - .09, top - .11, out + .05], .008, 10)
  p.lathe('steel', [[.001, 0], [.008, 0], [.017, .03], [.014, .052], [.001, .052]], [x, top - .352, out], 14)
  p.rod('steel', [x, top - .35, out], [x, top - .41, out], .0034, 6)
}

// A comb of steel pins in a wooden back, with a tangle of fibre still caught in it.
function hackle(p: Board, x: number, y: number) {
  // Its wooden back sits on two nails, outside the pins.
  for (const s of [-1, 1]) nail(p, x + s * .094, y - .03)
  p.box('bristle', [.2, .046, .026], [x, y, out])
  for (let i = 0; i < 17; i++) p.rod('steel', [x - .088 + i * .011, y - .023, out], [x - .088 + i * .011, y - .095, out], .0022, 5, .0005)
  // A second row stands in front, set between the first.
  for (let i = 0; i < 16; i++) p.rod('steel', [x - .0825 + i * .011, y - .023, out + .009], [x - .0825 + i * .011, y - .088, out + .01], .002, 5, .0004)
  for (let i = 0; i < 26; i++) {
    const at = x - .05 + p.rng() * .12, drop = y - .045 - p.rng() * .04
    p.rod(i % 3 ? 'fibre' : 'bristle', [at, drop, out + .004], [at + (p.rng() - .5) * .05, drop - .03 - p.rng() * .07, out + .006], .0009, 3)
  }
}

function mallet(p: Board, x: number, top: number) {
  for (const s of [-1, 1]) nail(p, x + s * .022, top - .042)
  p.box('bristle', [.13, .07, .062], [x, top, out + .022], [0, 0, .03], .012)
  p.rod('bristle', [x, top - .03, out + .012], [x + .006, top - .27, out + .012], .0125, 10, .0165)
  // Its striking faces, bruised darker than the sides.
  for (const s of [-1, 1]) p.box('darkwood', [.004, .056, .048], [x + s * .0655, top + s * .002, out + .022], [0, 0, .03])
  p.rod('black', [x + .004, top - .2, out + .012], [x + .006, top - .27, out + .012], .0172, 10)
}

// A back saw for trimming the wooden blocks, hung by the hole in its grip.
function saw(p: Board, x: number, y: number) {
  nail(p, x - .112, y + .019)
  const at = (points: Point[]): Point[] => points.map(([dx, dy]) => [x + dx, y + dy])
  const teeth: Point[] = []
  for (let i = 0; i < 39; i++) teeth.push([.145 - i * .0056, -.047], [.1415 - i * .0056, -.0535])
  plate(p, 'tin', at([[-.076, .023], [.145, .023], ...teeth, [-.076, -.047]]), out, .0016)
  p.box('brass', [.22, .017, .008], [x + .035, y + .028, out])
  plate(p, 'darkwood', at([[-.07, .038], [-.1, .044], [-.135, .039], [-.15, .02], [-.129, 0], [-.132, -.03], [-.148, -.062],
    [-.135, -.073], [-.1, -.067], [-.068, -.048]]), out + .002, .022,
    at([[-.128, .019], [-.101, .031], [-.091, .02], [-.099, -.04], [-.112, -.046], [-.115, -.022], [-.108, .002]]))
  for (const dy of [.012, -.028]) p.rod('brass', [x - .082, y + dy, out + .01], [x - .082, y + dy, out + .015], .0058, 10)
}

// A trimming knife lying level on two nails, its edge down.
function knife(p: Board, x: number, y: number) {
  for (const dx of [-.06, -.012]) nail(p, x + dx, y - .018)
  p.rod('darkwood', [x - .078, y, out], [x, y, out], .0105, 10, .012)
  p.rod('brass', [x, y, out], [x + .014, y, out], .0122, 10)
  plate(p, 'tin', [[x + .014, y + .009], [x + .075, y + .007], [x + .108, y - .009], [x + .014, y - .01]], out, .0022)
}

function pliers(p: Board, x: number, top: number) {
  nail(p, x, top - .058)
  for (const s of [-1, 1]) {
    p.rod('iron', [x + s * .006, top, out], [x - s * .006, top - .05, out + s * .002], .0055, 8, .007)
    p.tube('red', [[x - s * .006, top - .05, out], [x - s * .024, top - .095, out], [x - s * .026, top - .16, out]], .0062)
  }
  p.rod('steel', [x, top - .044, out - .006], [x, top - .044, out + .01], .006, 8)
}

// Years of use on the paint: rust run from each nail, grease where hands reach for the grips, grime along the lower
// edge and in the joints, old nail holes and fly specks. All of it only darkens, so it holds in any light.
const wide = .9, low = 1.1225, high = 1.741
let worn: T.Material | undefined
const wear = (nails: Point[]) => worn ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false,
  polygonOffset: true, polygonOffsetFactor: -1, map: canvasMap(512, 352, c => {
    const r = random(1989), px = (x: number) => (x / wide + .5) * 512, py = (y: number) => (high - y) / (high - low) * 352
    const smudge = (x: number, y: number, size: number, ink: string, strength: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, 'rgba(' + ink + ',' + strength + ')'); g.addColorStop(1, 'rgba(' + ink + ',0)')
      c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    // Hands: the drill knob, mallet grip, saw grip, pliers and knife.
    for (const [x, y] of [[-.11, 1.58], [.335, 1.4], [.07, 1.28], [.39, 1.21], [-.1, 1.19]])
      for (let i = 0; i < 9; i++) smudge(px(x + (r() - .5) * .08), py(y + (r() - .5) * .08), 9 + r() * 20, '52,38,22', .07 + r() * .09)
    for (let i = 0; i < 150; i++) smudge(r() * 512, 352 - r() * r() * 70, 4 + r() * 18, '48,36,22', .05 + r() * .1)
    for (const y of [1.3275, 1.5335]) for (let i = 0; i < 90; i++) smudge(r() * 512, py(y) + (r() - .5) * 3, 1.5 + r() * 5, '40,28,16', .12 + r() * .2)
    for (const [x, y] of nails) {
      smudge(px(x), py(y), 7, '92,42,14', .6)
      const long = 12 + r() * 36, drift = (r() - .5) * 4, g = c.createLinearGradient(0, py(y), 0, py(y) + long)
      g.addColorStop(0, 'rgba(104,50,16,.55)'); g.addColorStop(1, 'rgba(104,50,16,0)')
      c.strokeStyle = g; c.lineWidth = 1.2 + r() * 2
      c.beginPath(); c.moveTo(px(x), py(y)); c.lineTo(px(x) + drift, py(y) + long); c.stroke()
    }
    for (let i = 0; i < 420; i++) {
      c.fillStyle = 'rgba(36,26,14,' + (.15 + r() * .4) + ')'
      const size = i < 14 ? 3 : 1 + r()
      c.fillRect(r() * 512, r() * 352, size, size)
    }
  }) })

export function toolBoard(seed = 1) {
  const p: Board = { ...parts(seed), nails: [] }, { box, rod, shade, rng } = p
  shade(1.08, .86, [0, 1.41, .004])
  // Three boards, their sawn ends not quite level, held by a batten across each end and screwed to the wall.
  for (let i = 0; i < 3; i++) box('cream', [.894 + rng() * .012, .203, .018], [(rng() - .5) * .006, 1.226 + i * .206, .013], [0, 0, 0], .004)
  for (const x of [-.437, .437]) {
    box('plank', [.03, .59, .009], [x, 1.432, .0265], undefined, .002)
    for (const y of [1.17, 1.43, 1.69]) {
      const turn = rng() * Math.PI, dx = Math.cos(turn) * .0055, dy = Math.sin(turn) * .0055
      rod('rust', [x, y, .03], [x, y, .034], .0075, 10, .005)
      rod('black', [x - dx, y - dy, .0342], [x + dx, y + dy, .0342], .001, 4)
    }
  }
  shears(p, -.33, 1.69)
  shears(p, -.22, 1.66)
  drill(p, -.02, 1.69)
  for (const [i, long] of [.11, .075, .135].entries()) awl(p, .09 + i * .055, 1.71, long)
  mallet(p, .33, 1.65)
  hackle(p, -.28, 1.29)
  saw(p, .19, 1.3)
  pliers(p, .39, 1.33)
  knife(p, -.065, 1.19)
  // Their shade on the boards.
  for (const [x, y, w, h] of [[-.33, 1.55, .1, .33], [-.22, 1.52, .1, .33], [-.04, 1.49, .18, .46], [.145, 1.6, .18, .24],
    [.33, 1.52, .16, .34], [-.28, 1.24, .25, .17], [.19, 1.27, .34, .13], [-.04, 1.185, .23, .06]]) shade(w, h, [x + .012, y - .018, .0232])
  const board = p.build('tool-board')
  const paint = new T.Mesh(new T.PlaneGeometry(wide, high - low).translate(0, (low + high) / 2, .0226), wear(p.nails))
  paint.userData.excludeFromBake = true
  board.add(paint)
  return board
}
