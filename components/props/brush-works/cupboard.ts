// A painted wall cupboard with two glazed doors on iron brackets, the everyday stock showing behind the glass and
// tied bundles stored on top. .71 wide, .3 deep, from 1.36 to 2.16 m up the wall; back at z = 0. Inferred.
import * as T from 'three'
import { parts, type Finish, type Parts, type XYZ } from './kit'

const low = 1.5, high = 1.95, half = .34, deep = .27, board = .018

function carcass({ box, rod, shade }: Parts) {
  const mid = (low + high) / 2, tall = high - low
  shade(1.02, .9, [.05, mid - .1, .002])
  for (const s of [-1, 1]) box('paint', [board, tall, deep], [s * (half - board / 2), mid, deep / 2 + .004])
  const span = half * 2 - board * 2 - .001
  box('wood', [span, board, deep - .012], [0, low + board / 2 + .001, deep / 2])
  box('wood', [span, board, deep - .012], [0, high - board / 2 - .001, deep / 2])
  box('darkwood', [span, tall - board * 2 - .004, .008], [0, mid, .012], undefined, 0)
  box('wood', [span - .004, .012, deep - .06], [0, mid - .02, deep / 2 - .01], undefined, 0)
  // Cornice and a scalloped valance under the bottom board.
  box('paint', [half * 2 + .03, .028, deep + .035], [0, high + .016, deep / 2 + .012], undefined, .008)
  box('paint', [half * 2 + .012, .014, deep + .012], [0, high - .006 + .037, deep / 2 + .008])
  for (let i = 0; i < 9; i++) rod('paint', [-.32 + i * .08, low - .004, deep - .016], [-.32 + i * .08, low - .004, deep + .002], .022, 10)
  for (const s of [-1, 1]) {
    const x = s * .28
    box('iron', [.022, .2, .006], [x, low - .11, .006], undefined, 0)
    box('iron', [.022, .006, .2], [x, low - .007, .11], undefined, 0)
    rod('iron', [x, low - .19, .012], [x, low - .012, .2], .006, 6)
    for (const y of [.04, .17]) rod('rust', [x, low - y, .009], [x, low - y, .014], .006, 8)
  }
}

// A door hung on its outer edge, swung out by 'open' radians.
function door({ add, box, glass, rod, place }: Parts, side: -1 | 1, open: number) {
  const wide = half - .006, tall = high - low - .008, rail = .042, hinge: XYZ = [side * (half - .002), (low + high) / 2, deep + .014]
  const turn = side * open, cos = Math.cos(turn), sin = Math.sin(turn)
  // x is measured from the hinge towards the middle.
  const at = (x: number, y: number, z = 0): XYZ => [hinge[0] - side * x * cos + z * sin, hinge[1] + y, hinge[2] + side * x * sin + z * cos]
  const rot: XYZ = [0, turn, 0]
  for (const x of [rail / 2, wide - rail / 2]) box('paint', [rail, tall, .022], at(x, 0), rot)
  for (const y of [-1, 1]) box('paint', [wide - rail * 2 - .001, rail, .02], at(wide / 2, y * (tall - rail) / 2), rot)
  box('paint', [wide - rail * 2, .014, .014], at(wide / 2, .03), rot, 0)
  glass([wide - rail * 2 + .008, tall - rail * 2 + .008, .003], at(wide / 2, 0, -.004), rot)
  for (const y of [-.14, .14]) {
    box('iron', [.03, .05, .004], at(.02, y, .013), rot, 0)
    rod('iron', at(.002, y - .03, .014), at(.002, y + .03, .014), .006, 8)
  }
  add('brass', place(new T.SphereGeometry(.013, 12, 8), at(wide - rail / 2, -.035, .022)))
  rod('brass', at(wide - rail / 2, -.035, .01), at(wide - rail / 2, -.035, .022), .005, 8)
}

function jar({ lathe, rod }: Parts, x: number, y: number, z: number, r: number, tall: number, fill: Finish, lid: Finish) {
  lathe(fill, [[0, 0], [r * .92, 0], [r, .008], [r, tall * .7], [r * .9, tall * .74], [0, tall * .76]], [x, y, z], 14)
  lathe('white', [[r * .9, tall * .73], [r * .62, tall * .86], [r * .62, tall * .92], [0, tall * .92]], [x, y, z], 14)
  rod(lid, [x, y + tall * .9, z], [x, y + tall, z], r * .7, 14)
}

function stock(p: Parts) {
  const { box, rod, lathe, tube, rng } = p
  const floor = low + board + .001, shelf = (low + high) / 2 - .013
  const fills: Finish[] = ['bristle', 'fibre', 'rust', 'dust', 'red']
  for (let i = 0; i < 4; i++) jar(p, -.29 + i * .085, shelf, .09 + (i % 2) * .06, .032 + rng() * .006, .12 + rng() * .06,
    fills[Math.floor(rng() * fills.length)], i % 2 ? 'rust' : 'tin')
  // Tins with paper bands.
  for (const [x, z, r, h, label] of [[.09, .11, .045, .1, 'red'], [.19, .1, .045, .1, 'paint'], [.14, .12, .04, .075, 'blue']] as const) {
    const y = h < .09 ? shelf + .101 : shelf
    rod('tin', [x, y, z], [x, y + h, z], r, 16)
    rod(label, [x, y + h * .2, z], [x, y + h * .75, z], r + .0012, 16)
  }
  // A stack of rice bowls and two enamel mugs.
  for (let i = 0; i < 4; i++) {
    lathe('white', [[0, 0], [.025, 0], [.05, .03], [.047, .031], [.022, .006], [0, .006]], [-.22, floor + i * .013, .13], 20)
  }
  for (const x of [-.09, -.01]) {
    lathe('white', [[0, 0], [.032, 0], [.035, .07], [.032, .07], [.029, .006], [0, .006]], [x, floor, .15], 18)
    rod('blue', [x, floor + .068, .15], [x, floor + .0715, .15], .0355, 18)
    tube('white', [[x + .033, floor + .058, .15], [x + .058, floor + .047, .15], [x + .033, floor + .016, .15]], .004)
  }
  // A thermos and a bundle of order slips.
  lathe('red', [[0, 0], [.048, 0], [.05, .012], [.046, .02], [.046, .15], [.028, .17], [0, .17]], [.12, floor, .11], 18)
  rod('tin', [.12, floor + .168, .11], [.12, floor + .196, .11], .024, 14)
  for (let i = 0; i < 7; i++) box('paper', [.09, .004, .13], [.25, floor + .003 + i * .0045, .12], [0, (rng() - .5) * .2, 0], 0)
}

function onTop({ box, rod, ball, tube }: Parts) {
  const top = high + .045
  // A biscuit tin, a brown paper parcel tied crosswise and a knotted cloth bundle.
  box('rust', [.2, .14, .19], [-.22, top + .07, .14], [0, .08, 0], .01)
  box('tin', [.208, .022, .198], [-.22, top + .151, .14], [0, .08, 0], .006)
  box('sacking', [.24, .11, .2], [.05, top + .055, .15], [0, -.1, 0], .025)
  box('cord', [.246, .004, .006], [.05, top + .1125, .15], [0, -.1, 0], 0)
  box('cord', [.006, .004, .206], [.05, top + .1145, .15], [0, -.1, 0], 0)
  ball('cloth', .085, [.255, top + .058, .14], [1.05, .68, 1])
  ball('cloth', .022, [.255, top + .12, .14], [1, .8, 1])
  for (const s of [-1, 1]) rod('cloth', [.255, top + .118, .14], [.255 + s * .06, top + .15, .15], .012, 8, .003)
  tube('cord', [[.1, top + .112, .24], [.12, top + .03, .275], [.11, top - .03, .29]], .0018, 4)
}

export function cupboard(seed = 1) {
  const p = parts(seed)
  carcass(p); stock(p); onTop(p)
  door(p, -1, 0)
  // Which door has been left ajar differs from room to room.
  door(p, 1, seed % 3 ? .42 : 0)
  return p.build('wall-cupboard')
}
