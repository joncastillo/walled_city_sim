// The low stool of a workshop bench: a thick seat, square or turned, on four splayed legs with stretchers, its
// tenons wedged, the low stretchers rubbed pale by feet. Some are painted, some have a stuffed cushion tied on.
// About .3 across, seat top .445 up; floor at y = 0. Inferred.
import { parts, type Finish, type Parts } from './kit'
import { padEdge, stoolPad, type PadShape } from './stool-pad'

const top = .445, thick = .034, under = top - thick - .001, foot = .122, head = .092
// How far out along x a leg's middle stands at height y; along z it is .86 of this.
const legAt = (y: number) => foot - (foot - head) * y / under

function legs({ box, rod, rng }: Parts, frame: Finish) {
  const lean = Math.atan((foot - head) / under)
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const mid = (foot + head) / 2
    box(frame, [.032, under / Math.cos(lean) - .002, .032], [x * mid, under / 2 + .001, z * mid * .86], [-z * lean * .86, 0, x * lean], .007)
    // Feet darkened by wet floors.
    box('black', [.0335, .014, .0335], [x * (foot - .002), .0085, z * (foot - .002) * .86], [0, 0, 0], .004)
  }
  // One pair of stretchers low and the other higher, so the mortises do not meet.
  for (const [along, y] of [[true, .12], [false, .17]] as const) for (const side of [-1, 1]) {
    const k = legAt(y), wear = (rng() - .5) * .003
    if (along) rod(frame, [-k + .012, y + wear, side * k * .86], [k - .012, y, side * k * .86], .0105, 8)
    else rod(frame, [side * k, y + wear, -k * .86 + .012], [side * k, y, k * .86 - .012], .0105, 8)
    // Heels take the finish off the middle of the low pair.
    if (along) rod(frame === 'wood' ? 'worn' : 'wood', [-k * .55, y + wear * .775, side * k * .86], [k * .45, y + wear * .275, side * k * .86], .01065, 8)
  }
}

const padShape = (round: boolean): PadShape => round ? { wide: .139, deep: .139, square: 2 } : { wide: .135, deep: .118, square: 4.5 }

// Two cords from the back corners of the cushion, over the edge of the seat and knotted round the legs.
function ties({ tube, ball, rng }: Parts, round: boolean) {
  const y = .365, k = legAt(y), hug = .0185
  for (const side of [-1, 1]) {
    const from = padEdge(padShape(round), Math.PI / 2 - side * .72)
    // Where the cord crosses the rim of the seat.
    const reach = round ? .1585 / Math.hypot(from.x, from.z) : .1335 / from.z
    const x = from.x * reach, z = from.z * reach, lx = side * k, lz = k * .86
    const knot: [number, number, number] = [lx + side * hug, y, lz + hug]
    tube('cord', [[from.x, top + from.y, from.z], [(from.x + x) / 2, top + .011, (from.z + z) / 2], [x, top + .002, z],
      [x, top - .03, z], [(x + knot[0]) / 2, top - .056, (z + knot[2]) / 2], knot], .0028, 5)
    tube('cord', [knot, [lx, y - .002, lz + hug], [lx - side * hug, y, lz + hug], [lx - side * hug, y + .002, lz], [lx - side * hug, y, lz - hug],
      [lx, y - .002, lz - hug], [lx + side * hug, y, lz - hug], [lx + side * hug, y + .002, lz]], .0028, 5, true)
    ball('cord', .0056, knot, [1, .8, 1])
    // The loose ends.
    for (const way of [-1, 1]) {
      const long = .045 + rng() * .035
      tube('cord', [knot, [knot[0] + way * .007, y - long * .4, knot[2] + .007], [knot[0] + way * (.009 + rng() * .01), y - long, knot[2] + .004]], .0022, 4)
    }
  }
}

export function workStool(seed = 1) {
  const p = parts(seed), { box, rod, lathe, tube, rng } = p
  const round = seed % 5 < 2, frame = (['darkwood', 'wood', 'darkwood', 'paint'] as const)[seed % 4]
  legs(p, frame)
  if (round) {
    lathe(seed % 2 ? 'worn' : 'plank', [[0, top - thick], [.142, top - thick], [.155, top - thick + .008], [.156, top - .008],
      [.147, top - .001], [.08, top], [0, top]], [0, 0, 0], 28)
  } else {
    for (const [z, deep] of [[-.066, .128], [.067, .13]]) box(seed % 2 ? 'worn' : 'plank', [.3, thick, deep - .003], [0, top - thick / 2, z],
      [0, 0, 0], .008)
    for (const z of [-.104, .104]) box(frame, [.18, .032, .014], [0, top - thick - .018, z])
  }
  // Tenons through the seat, each split by its wedge.
  for (const x of [-.088, .088]) for (const z of [-.076, .076]) {
    box('darkwood', [.022, .0016, .022], [x, top + .0012, z], [0, 0, 0], 0)
    box('black', [.022, .0008, .003], [x, top + .0028, z], [0, .5 * Math.sign(x * z), 0], 0)
  }
  // Knife nicks and glue drips on the seat.
  for (let i = 0; i < 9; i++) {
    const x = (rng() - .5) * .2, z = (rng() - .5) * .16
    box(i % 3 ? 'black' : 'dust', [.006 + rng() * .025, .0006, i % 3 ? .0014 : .007], [x, top + .0007 + i * .00004, z], [0, rng() * 3, 0], 0)
  }
  const cushioned = seed % 3 === 0
  if (cushioned) ties(p, round)
  // A rag or a wad of fibre left on the stretcher.
  if (seed % 4 === 1) for (let i = 0; i < 60; i++) {
    const a = rng() * 6.3
    rod('bristle', [(rng() - .5) * .1, .133, .09 + (rng() - .5) * .02], [Math.cos(a) * .07, .122 + rng() * .02, .09 + Math.sin(a) * .03], .0012, 3)
  }
  const stool = p.build('work-stool')
  if (cushioned) {
    const pad = stoolPad(padShape(round), seed)
    // Just over the wedged tenons, which it hides.
    pad.position.y = top + .001
    stool.add(pad)
  }
  return stool
}
