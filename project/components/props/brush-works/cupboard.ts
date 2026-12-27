// A painted wall cupboard with two glazed doors on iron brackets, the everyday stock showing behind the glass and
// tied bundles stored on top, shut by butt hinges, a hasp and a padlock. .71 wide, .31 deep, from 1.31 to 2.16 m up
// the wall; back at z = 0. Inferred.
import * as T from 'three'
import { parts, type Finish, type Parts, type XYZ } from './kit'

const low = 1.5, high = 1.95, half = .34, deep = .27, board = .018
// The doors' front face, their thickness, the top of the cornice and the height of the hasp about the middle.
const front = deep + .0265, thick = .022, crown = high + .038, latch = -.062

// A thin irregular flake facing +z: paint knocked off to the wood, or a run of rust.
function flake({ add, rng }: Parts, name: Finish, wide: number, tall: number, at: (x: number, y: number) => XYZ, turn: XYZ = [0, 0, 0]) {
  const points = Array.from({ length: 9 }, (_, i) => {
    const a = i / 9 * Math.PI * 2, r = .55 + rng() * .45
    return new T.Vector2(Math.cos(a) * wide / 2 * r, Math.sin(a) * tall / 2 * r)
  })
  add(name, new T.ShapeGeometry(new T.Shape(points)).rotateY(turn[1]).translate(...at(0, 0)))
}

// The board under the carcass, cut in shallow scallops.
function apron({ add }: Parts) {
  const shape = new T.Shape(), wide = half - board, step = wide * 2 / 7
  shape.moveTo(-wide, 0)
  shape.lineTo(-wide, -.016)
  for (let i = 0; i < 7; i++) shape.quadraticCurveTo(-wide + step * (i + .5), -.05, -wide + step * (i + 1), -.016)
  shape.lineTo(wide, 0)
  add('paint', new T.ExtrudeGeometry(shape, { depth: .012, bevelEnabled: false, curveSegments: 8 }).translate(0, low, deep - .012))
}

function carcass(p: Parts) {
  const { box, rod, shade, rng } = p
  const mid = (low + high) / 2, tall = high - low
  // The wall's face stands .004 in front of z = 0. Narrow enough to stop at the window beside the brush works' one.
  shade(.8, .9, [0, mid - .1, .0055])
  for (const s of [-1, 1]) box('paint', [board, tall, deep], [s * (half - board / 2), mid, deep / 2 + .004])
  const span = half * 2 - board * 2 - .001
  box('wood', [span, board, deep - .012], [0, low + board / 2 + .001, deep / 2])
  box('wood', [span, board, deep - .012], [0, high - board / 2 - .001, deep / 2])
  box('darkwood', [span, tall - board * 2 - .004, .008], [0, mid, .012], undefined, 0)
  box('wood', [span - .004, .012, deep - .06], [0, mid - .02, deep / 2 - .01], undefined, 0)
  // Newspaper laid on the shelf, one corner curled over its edge.
  box('paper', [.56, .001, deep - .048], [.01, mid - .0133, deep / 2 - .015], [0, .012, 0], 0)
  box('paper', [.13, .022, .001], [-.17, mid - .024, deep - .039], [-.12, 0, .05], 0)
  // A stepped cornice, its back against the wall, and the scalloped apron.
  box('paint', [half * 2 + .024, .016, deep + .034], [0, high + .008, (deep + .034) / 2 + .002], undefined, .006)
  box('paint', [half * 2 + .044, .022, deep + .048], [0, crown - .011, (deep + .048) / 2 + .002], undefined, .008)
  apron(p)
  for (const s of [-1, 1]) {
    const x = s * .28
    box('iron', [.022, .2, .006], [x, low - .1, .006], undefined, 0)
    box('iron', [.022, .006, .2], [x, low - .002, .11], undefined, 0)
    rod('iron', [x, low - .19, .012], [x, low - .006, .2], .006, 6)
    for (const y of [.04, .17]) rod('rust', [x, low - y, .009], [x, low - y, .014], .006, 8)
    // Rust washed down the limewash from the lower screw.
    flake(p, 'rust', .009, .07 + rng() * .03, () => [x + .002, low - .225, .0058])
  }
}

// Where a point on a door lands: x from the hinge towards the middle, y about the middle, z out from the front face.
function swing(side: -1 | 1, open: number) {
  const turn = side * open, cos = Math.cos(turn), sin = Math.sin(turn), hx = side * half, hy = (low + high) / 2
  const at = (x: number, y: number, z = 0): XYZ => [hx - side * x * cos + z * sin, hy + y, front + side * x * sin + z * cos]
  return { at, rot: [0, turn, 0] as XYZ }
}

// A slotted screw head standing out from the face at 'a' towards 'b'.
function screw({ rod, box }: Parts, a: XYZ, b: XYZ, rot: XYZ, slant: number) {
  rod('iron', a, b, .0036, 8)
  box('black', [.0056, .0011, .0005], b, [0, rot[1], slant], 0)
}

// A door hung on its outer edge, swung out by 'open' radians.
function door(p: Parts, side: -1 | 1, open: number) {
  const { add, box, glass, rod, place, rng } = p
  const wide = half - .0015, tall = high - low - .008, rail = .042, { at, rot } = swing(side, open)
  const inner = wide - rail * 2
  for (const x of [rail / 2, wide - rail / 2]) box('paint', [rail, tall, thick], at(x, 0, -thick / 2), rot)
  for (const y of [-1, 1]) box('paint', [inner - .001, rail, thick - .002], at(wide / 2, y * (tall - rail) / 2, -thick / 2), rot)
  box('paint', [inner, .014, .014], at(wide / 2, .03, -.008), rot, 0)
  glass([inner + .008, tall - rail * 2 + .008, .003], at(wide / 2, 0, -.016), rot)
  // The bead that holds each pane, set back from the frame.
  for (const [from, to] of [[-tall / 2 + rail, .023], [.037, tall / 2 - rail]]) {
    for (const x of [rail + .004, wide - rail - .004]) box('paint', [.008, to - from, .007], at(x, (from + to) / 2, -.008), rot, .002)
    for (const y of [from + .004, to - .004]) box('paint', [inner - .016, .008, .007], at(wide / 2, y, -.008), rot, .002)
  }
  // Two butt hinges: a leaf turned down the carcass side, one on the stile and a knuckle of three at the corner.
  for (const y of [-.145, .145]) {
    box('iron', [.002, .05, .046], [side * (half + .001), (low + high) / 2 + y, front - .024], undefined, 0)
    box('iron', [.02, .05, .002], at(.0115, y, .001), rot, 0)
    for (const k of [-1, 0, 1]) rod('iron', at(0, y + k * .0172 - .008, .003), at(0, y + k * .0172 + .008, .003), .0048, 10)
    for (const end of [-1, 1]) rod('iron', at(0, y + end * .0252, .003), at(0, y + end * .031, .003), .0032, 8, .001)
    for (const [dx, dy] of [[.012, -.016], [.016, 0], [.012, .016]]) screw(p, at(dx, y + dy, .002), at(dx, y + dy, .0032), rot, rng() * 3)
    for (const dy of [-.015, .015]) {
      const z = front - .034
      rod('iron', [side * (half + .002), (low + high) / 2 + y + dy, z], [side * (half + .0034), (low + high) / 2 + y + dy, z], .0036, 8)
    }
    // Rust bled into the paint under the leaf.
    flake(p, 'rust', .008, .038, () => at(.01, y - .042, .0004), rot)
  }
  // A turned brass knob on its rose.
  const knob = wide - rail / 2
  rod('brass', at(knob, -.15, 0), at(knob, -.15, .003), .011, 14)
  rod('brass', at(knob, -.15, .003), at(knob, -.15, .016), .0045, 10)
  add('brass', place(new T.SphereGeometry(.012, 14, 10).scale(1, 1, .75), at(knob, -.15, .021), rot))
  // Paint worn to the wood where fingers catch, and knocks along the foot and the meeting edge.
  flake(p, 'wood', .017, .026, () => at(knob - .002, -.124, .0003), rot)
  for (let i = 0; i < 4; i++) flake(p, 'wood', .008 + rng() * .018, .004 + rng() * .007, () => at(.03 + rng() * (wide - .05), -tall / 2 + .006 + rng() * .006, .0004), rot)
  for (let i = 0; i < 3; i++) flake(p, 'wood', .004 + rng() * .004, .012 + rng() * .03, () => at(wide - .005, (rng() - .5) * tall * .8, .0005), rot)
}

// The staple on the left door, the hinged strap on the right and the padlock: locked when the doors are shut, else
// left hooked open on the staple with the strap hanging clear.
function hasp(p: Parts, open: number) {
  const { box, rod, tube } = p
  const wide = half - .0015, left = swing(-1, 0), right = swing(1, open), y = latch, eye = wide - .02
  const z0 = left.at(eye, y)[2], x0 = left.at(eye, y)[0]
  // Staple: its plate, two screws and the bent loop.
  box('iron', [.02, .04, .002], [x0, (low + high) / 2 + y, z0 + .001], undefined, 0)
  for (const dy of [-.014, .014]) screw(p, left.at(eye, y + dy, .002), left.at(eye, y + dy, .0034), left.rot, dy * 90)
  const loop = (dy: number, dz: number): XYZ => [x0, (low + high) / 2 + y + dy, z0 + dz]
  tube('steel', [loop(.008, .001), loop(.008, .011), loop(.004, .015), loop(-.004, .015), loop(-.008, .011), loop(-.008, .001)], .0022, 6)
  // The strap's fixed leaf and knuckle on the right door.
  const pin = wide - .014
  box('iron', [.024, .03, .002], right.at(pin - .015, y, .001), right.rot, 0)
  rod('iron', right.at(pin, y - .016, .0035), right.at(pin, y + .016, .0035), .0042, 10)
  for (const dy of [-.009, .009]) screw(p, right.at(pin - .019, y + dy, .002), right.at(pin - .019, y + dy, .0034), right.rot, dy * 130)
  // The flap, slotted to pass over the staple. Open, it stands a little off the door.
  const lift = open ? .5 : 0, reach = (d: number, dy: number) => right.at(pin + d * Math.cos(lift), y + dy, .004 + d * Math.sin(lift))
  const flapTurn: XYZ = [0, right.rot[1] + lift, 0]
  for (const dy of [-.0115, .0115]) box('iron', [.048, .007, .0022], reach(.024, dy), flapTurn, 0)
  for (const [d, long] of [[.012, .024], [.046, .005]]) box('iron', [long, .03, .0022], reach(d, 0), flapTurn, .001)

  // Padlock: a steel shackle through the staple and a brass body hanging from it.
  const hang = (dx: number, dy: number, dz = .0095): XYZ => [x0 + dx, (low + high) / 2 + y + dy, z0 + dz]
  const free = open ? .009 : 0
  tube('steel', [hang(-.009, -.024), hang(-.009, -.008), hang(-.0065, -.0015), hang(0, .001), hang(.0065, -.0015),
    hang(.009, -.008), hang(.009, -.024 + free)], .0027, 8)
  box('brass', [.036, .03, .013], hang(0, -.037), undefined, .005)
  box('brass', [.0368, .004, .0138], hang(0, -.047), undefined, .001)
  rod('black', hang(0, -.035, .016), hang(0, -.035, .0164), .0033, 10)
  box('black', [.0018, .008, .0004], hang(0, -.04, .0162), undefined, 0)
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
  lathe('red', [[0, 0], [.044, 0], [.046, .012], [.042, .02], [.042, .132], [.026, .148], [0, .148]], [.12, floor, .11], 18)
  rod('tin', [.12, floor + .146, .11], [.12, floor + .172, .11], .022, 14)
  for (let i = 0; i < 7; i++) box('paper', [.09, .004, .13], [.25, floor + .003 + i * .0045, .12], [0, (rng() - .5) * .2, 0], 0)
}

function onTop({ box, rod, ball, tube }: Parts) {
  const top = crown
  // A biscuit tin, a brown paper parcel tied crosswise and a knotted cloth bundle.
  box('rust', [.2, .14, .19], [-.22, top + .07, .14], [0, .08, 0], .01)
  box('tin', [.208, .022, .198], [-.22, top + .151, .14], [0, .08, 0], .006)
  box('sacking', [.24, .11, .2], [.05, top + .055, .15], [0, -.1, 0], .025)
  box('cord', [.246, .004, .006], [.05, top + .1125, .15], [0, -.1, 0], 0)
  box('cord', [.006, .004, .206], [.05, top + .1145, .15], [0, -.1, 0], 0)
  ball('cloth', .085, [.255, top + .058, .14], [1.05, .68, 1])
  ball('cloth', .022, [.255, top + .12, .14], [1, .8, 1])
  for (const s of [-1, 1]) rod('cloth', [.255, top + .118, .14], [.255 + s * .06, top + .15, .15], .012, 8, .003)
  tube('cord', [[.1, top + .112, .24], [.11, top + .045, .295], [.12, top + .003, .323], [.11, top - .045, .325]], .0018, 4)
}

export function cupboard(seed = 1) {
  const p = parts(seed)
  carcass(p); stock(p); onTop(p)
  // Whether the right door has been left unlocked and ajar differs from room to room.
  const ajar = seed % 3 ? .42 : 0
  door(p, -1, 0); door(p, 1, ajar); hasp(p, ajar)
  return p.build('wall-cupboard')
}
