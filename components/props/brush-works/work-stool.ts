// The low stool of a workshop bench: a thick seat, square or turned, on four splayed legs with stretchers, its
// tenons wedged, the seat polished pale by years of sitting. Some are painted and rubbed bare, some have a sacking
// pad tied on. About .3 across, seat top .445 up; floor at y = 0. Inferred.
import { parts, type Finish, type Parts } from './kit'

const top = .445, thick = .034

function legs({ box, rod, rng }: Parts, frame: Finish) {
  const under = top - thick - .001, foot = .122, head = .092, lean = Math.atan((foot - head) / under)
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const mid = (foot + head) / 2
    box(frame, [.032, under / Math.cos(lean) - .002, .032], [x * mid, under / 2 + .001, z * mid * .86], [-z * lean * .86, 0, x * lean], .007)
    // Feet darkened by wet floors.
    box('black', [.0335, .014, .0335], [x * (foot - .002), .0085, z * (foot - .002) * .86], [0, 0, 0], .004)
  }
  // One pair of stretchers low and the other higher, so the mortises do not meet.
  for (const [along, y] of [[true, .12], [false, .17]] as const) for (const side of [-1, 1]) {
    const k = foot - (foot - head) * y / under, wear = (rng() - .5) * .003
    if (along) rod(frame, [-k + .012, y + wear, side * k * .86], [k - .012, y, side * k * .86], .0105, 8)
    else rod(frame, [side * k, y + wear, -k * .86 + .012], [side * k, y, k * .86 - .012], .0105, 8)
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
  if (seed % 3 === 0) {
    // A folded sacking pad, tied down to two legs.
    box('sacking', [.21, .014, .19], [0, top + .012, 0], [0, (rng() - .5) * .2, 0], .007)
    for (const s of [-1, 1]) {
      tube('cord', [[s * .095, top + .02, .07], [s * .158, top + .006, .09], [s * .11, top - .06, .097], [s * .105, top - .1, .09]], .0028, 4)
    }
  }
  // A rag or a wad of fibre left on the stretcher.
  if (seed % 4 === 1) for (let i = 0; i < 60; i++) {
    const a = rng() * 6.3
    rod('bristle', [(rng() - .5) * .1, .133, .09 + (rng() - .5) * .02], [Math.cos(a) * .07, .122 + rng() * .02, .09 + Math.sin(a) * .03], .0012, 3)
  }
  return p.build('work-stool')
}
