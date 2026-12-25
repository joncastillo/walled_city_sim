// A brush maker's hand tools on a plank board: bristle shears, a breast drill and awls for boring the blocks, a
// hackle comb for the fibre, a mallet, a small back saw, pliers and a knife. Back at z = 0; the board hangs from
// about 1.1 to 1.75 m, so it has no floor contact. Inferred from the trade, not from a photograph.
import { parts, type Parts, type XYZ } from './kit'

// Everything hangs just proud of the board's face, on a nail driven into it.
const face = .024, out = .038
const nail = ({ rod, ball }: Parts, x: number, y: number) => {
  rod('rust', [x, y, face], [x, y + .006, out + .016], .0032, 6)
  ball('rust', .0048, [x, y + .006, out + .017])
}
const ring = ({ tube }: Parts, x: number, y: number, wide: number, tall: number) => {
  const points: XYZ[] = []
  for (let i = 0; i < 12; i++) points.push([x + Math.cos(i / 12 * Math.PI * 2) * wide, y + Math.sin(i / 12 * Math.PI * 2) * tall, out])
  tube('iron', points, .0058, 6, true)
}

// Long shears, point down: two tapered blades crossed at a rivet and two finger loops, one hung over the nail.
function shears(p: Parts, x: number, top: number) {
  nail(p, x - .024, top + .016)
  for (const s of [-1, 1]) {
    ring(p, x + s * .024, top - .012, .019, .028)
    p.rod('iron', [x + s * .016, top - .037, out], [x - s * .004, top - .105, out + s * .003], .0055, 8)
    p.rod('steel', [x - s * .004, top - .105, out + s * .003], [x - s * .017, top - .285, out + s * .003], .0085, 4, .0008)
  }
  p.rod('brass', [x, top - .097, out - .006], [x, top - .097, out + .012], .0065, 10)
}

// A turned handle above a steel spike.
function awl(p: Parts, x: number, top: number, long: number) {
  for (const s of [-1, 1]) nail(p, x + s * .014, top - .06)
  p.lathe('bristle', [[.001, 0], [.008, 0], [.017, .018], [.012, .04], [.017, .066], [.001, .074]], [x, top - .072, out], 12)
  p.rod('brass', [x, top - .086, out], [x, top - .072, out], .0075, 10)
  p.rod('steel', [x, top - .086, out], [x, top - .086 - long, out], .0042, 6, .0006)
}

// The drill for the tuft holes: breast plate, frame, the crank wheel with its knob and the chuck.
function drill(p: Parts, x: number, top: number) {
  nail(p, x + .026, top - .012)
  p.box('darkwood', [.11, .022, .03], [x, top, out + .004])
  p.rod('iron', [x, top - .01, out], [x, top - .3, out], .0095, 10)
  const wheel: XYZ[] = []
  for (let i = 0; i < 20; i++) wheel.push([x - .055 + Math.cos(i / 20 * Math.PI * 2) * .052, top - .14 + Math.sin(i / 20 * Math.PI * 2) * .052, out + .008])
  p.tube('green', wheel, .0055, 6, true)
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
function hackle(p: Parts, x: number, y: number) {
  for (const s of [-1, 1]) nail(p, x + s * .07, y + .024)
  p.box('bristle', [.2, .046, .026], [x, y, out])
  for (let i = 0; i < 17; i++) p.rod('steel', [x - .088 + i * .011, y - .023, out], [x - .088 + i * .011, y - .095, out], .0022, 5, .0005)
  for (let i = 0; i < 26; i++) {
    const at = x - .05 + p.rng() * .12, drop = y - .045 - p.rng() * .04
    p.rod(i % 3 ? 'fibre' : 'bristle', [at, drop, out + .004], [at + (p.rng() - .5) * .05, drop - .03 - p.rng() * .07, out + .006], .0009, 3)
  }
}

function mallet(p: Parts, x: number, top: number) {
  for (const s of [-1, 1]) nail(p, x + s * .022, top - .048)
  p.box('bristle', [.13, .07, .062], [x, top, out + .022], [0, 0, .03], .012)
  p.rod('bristle', [x, top - .03, out + .012], [x + .006, top - .27, out + .012], .0125, 10, .0165)
  p.rod('black', [x + .004, top - .2, out + .012], [x + .006, top - .27, out + .012], .0172, 10)
}

// A back saw for trimming the wooden blocks, hung by the hole in its grip.
function saw(p: Parts, x: number, y: number) {
  nail(p, x - .125, y + .024)
  p.box('steel', [.22, .07, .0016], [x + .035, y - .012, out], undefined, 0)
  p.box('brass', [.22, .017, .008], [x + .035, y + .028, out])
  p.box('darkwood', [.028, .11, .022], [x - .09, y - .014, out + .002], [0, 0, -.22], .009)
  p.box('darkwood', [.07, .024, .022], [x - .112, y + .029, out + .002], [0, 0, .1], .009)
  p.box('darkwood', [.062, .022, .022], [x - .1, y - .058, out + .002], [0, 0, .12], .009)
  for (let i = 0; i < 38; i++) p.rod('steel', [x - .07 + i * .0056, y - .047, out], [x - .067 + i * .0056, y - .053, out], .0018, 3, .0002)
}

function pliers(p: Parts, x: number, top: number) {
  nail(p, x, top - .058)
  for (const s of [-1, 1]) {
    p.rod('iron', [x + s * .006, top, out], [x - s * .006, top - .05, out + s * .002], .0055, 8, .007)
    p.tube('red', [[x - s * .006, top - .05, out], [x - s * .024, top - .095, out], [x - s * .026, top - .16, out]], .0062)
  }
  p.rod('steel', [x, top - .044, out - .006], [x, top - .044, out + .01], .006, 8)
}

export function toolBoard(seed = 1) {
  const p = parts(seed), { box, rod, shade } = p
  shade(1.08, .86, [0, 1.41, .004])
  // Three boards in two battens, screwed to the wall.
  for (let i = 0; i < 3; i++) box('cream', [.9, .203, .018], [0, 1.226 + i * .206, .013], [0, 0, 0], .004)
  for (const x of [-.4, .4]) for (const y of [1.17, 1.69]) rod('rust', [x, y, .02], [x, y, .027], .007, 8)
  shears(p, -.33, 1.69)
  shears(p, -.22, 1.66)
  drill(p, -.02, 1.69)
  for (const [i, long] of [.11, .075, .135].entries()) awl(p, .09 + i * .055, 1.71, long)
  mallet(p, .33, 1.65)
  hackle(p, -.28, 1.29)
  saw(p, .19, 1.3)
  pliers(p, .39, 1.33)
  // Their shade on the boards.
  for (const [x, y, w, h] of [[-.33, 1.55, .1, .33], [-.22, 1.52, .1, .33], [-.04, 1.49, .18, .46], [.145, 1.6, .18, .24],
    [.33, 1.52, .16, .34], [-.28, 1.24, .25, .17], [.19, 1.27, .34, .13]]) shade(w, h, [x + .012, y - .018, .0232])
  return p.build('tool-board')
}
