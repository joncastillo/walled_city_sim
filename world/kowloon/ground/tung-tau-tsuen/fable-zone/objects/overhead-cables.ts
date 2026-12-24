import * as T from 'three'
import { Kit, type XYZ } from './lot-7-kit'
import { iron } from './lot-7-paint'
import { bundle, bundleShade, clip, coil, conduit, fittingShade, hook, junctionBox, meterBoard, namePlate, SHEATHS, slung, strand, tap, tubeOnArms, tubeOnPipe } from './overhead-cables-parts'

// The cables and small fittings of the street front of the Fable zone, lots 1 to 9.
// Origin: the west front corner of lot 1 on the pavement; x runs east for 27.9 m, fronts face -z.
// Three bundles run the fronts between the first and third floors: the mains just over the shop boards, and two
// bundles of aerial and telephone leads a floor higher. They hang from hooks on whatever stands furthest out at
// each lot (a balcony front, a party wall fin, the wall itself), so they swing in and out as the fronts do. The
// hook positions were set against a depth map of the nine lots as built, to pass 3 cm or more clear of every
// cage, board and awning. Single leads cross higher up. Nothing here hangs lower than 2.4 m.
// The lots have changed since: every hook and box was measured again against the built lots on 2026-12-24 (a ray
// from each to the surface behind it). Cast iron downpipes now stand at x 21.57 and x 24.7, so the bundles are
// tied to them there, and lot 8's verandah is open where the eastern leads used to end in a box.
// Not recorded for this road: every run, box and light here is invented in the manner of the 1987 facade
// photograph (public/references/study-5.jpg). Copied from the brief: the name plate and its wording.
// Preview: ?preview=fable&object=overhead-cables&view=front (or side, close, top).

// A hook: [x, y, z] and how far behind it the surface is that it is fixed to. If not given: 0.08 m for a hook
// that stands out, and for a bundle lying along a front, the wall itself (z 0, or lot 9's wall).
type Node = [number, number, number, number?]
// The mains, west to east.
const MAINS: Node[] = [[.12, 4.05, -.78], [2.0, 4.03, -.78, .05], [3.25, 4.0, -.88, .18], [6.05, 4.0, -.88, .18], [6.3, 4.15, -1.0, .1], [9.2, 4.15, -.84, .14], [9.45, 4.1, -.88], [11.68, 4.1, -.88], [12.6, 3.97, -.14], [13.3, 3.98, -.14], [14.3, 3.96, -.14], [15.64, 4.12, -.96, .16], [18.38, 4.12, -.96, .16], [19.3, 3.8, -.16], [21.57, 3.86, -.17, .03], [21.8, 3.86, -.16], [24.7, 3.9, -.17, .03], [24.92, 4.1, -.1], [27.3, 4.1, -.1, .085]]
// Aerial and telephone leads over lots 1 to 4, tied under the second floor slabs and to lot 4's cages.
const LEADS_WEST: Node[] = [[.15, 5.74, -.9, .2], [2.0, 5.74, -.9, .2], [3.3, 5.7, -.88, .18], [6.0, 5.7, -.88, .18], [6.3, 5.7, -1.0, .1], [9.2, 5.7, -.92, .12], [9.5, 5.95, -.9, .1], [11.68, 5.95, -.9, .1]]
// The same over lots 5 to 8.
const LEADS_EAST: Node[] = [[12.6, 5.22, -.14], [15.2, 5.22, -.14], [15.7, 5.72, -.9, .1], [18.44, 5.72, -.9, .1], [18.82, 5.72, -.16], [21.57, 5.72, -.17, .03], [21.8, 5.6, -.14], [24.7, 5.42, -.17, .03]]
// Single leads slung from one front to the next, higher up: the two ends and the sag.
const SINGLES: [XYZ[], number][] = [
  [[[1.6, 8.45, -.76], [3.6, 8.3, -.86]], .3], [[[4.2, 6.1, -.86], [6.28, 6.2, -1.0]], .25], [[[6.4, 8.9, -1.0], [3.5, 8.75, -.92]], .3],
  [[[12.56, 6.6, -.16], [15.3, 7.4, -.16]], .3], [[[13.2, 8.6, -.06], [15.7, 8.3, -.9]], .25], [[[18.45, 8.4, -.9], [21.6, 7.9, -.5]], .3],
  [[[21.9, 6.4, -.1], [24.9, 6.2, -.62]], .35], [[[22.2, 8.4, -.4], [25.2, 8.35, -.66]], .3], [[[14.9, 6.3, -.16], [12.7, 5.9, -.16]], .25],
]

// Where single cables leave a bundle: from a hook, to a point on the front behind and above it.
const TAPS: [XYZ, XYZ][] = [
  [[2.0, 4.03, -.78], [1.7, 4.62, -.7]], [[3.25, 4.0, -.88], [3.6, 4.5, -.8]], [[6.05, 4.0, -.88], [5.6, 4.6, -.8]], [[9.45, 4.1, -.88], [9.9, 4.75, -.82]],
  [[14.3, 3.96, -.14], [14.45, 4.5, -.02]], [[19.3, 3.8, -.16], [19.6, 4.15, -.04]], [[24.92, 4.1, -.1], [25.3, 4.4, .05]],
  [[2.0, 5.74, -.9], [1.5, 6.3, -.74]], [[6.0, 5.7, -.88], [5.5, 6.3, -.8]], [[9.5, 5.95, -.9], [10.2, 6.5, -.84]], [[15.7, 5.72, -.9], [16.1, 6.0, -.82]],
  [[21.57, 5.72, -.17], [21.2, 6.3, -.04]], [[21.8, 5.6, -.14], [22.4, 5.9, -.06]],
]

// Lot 9's parapet stands 2 cm behind the line of the other fronts, so shade laid on it is set back to match.
const LOT_9 = 24.8, LOT_9_WALL = .02
// Spans whose first hook is in one of these boxes [x from, x to, y from, y to] have an open balcony or a window behind them.
const OPEN_BEHIND = [[21.7, 24.7, 5.3, 5.9], [12.5, 15.3, 5.1, 5.4]]

// A bundle on its hooks. Where it lies on the wall it is held by clips instead of standing hooks.
function run(k: Kit, nodes: Node[], sag: number, count: number, seed: number, mains: boolean) {
  bundle(k, slung(nodes.map(n => [n[0], n[1], n[2]] as XYZ), sag), count, seed, mains ? 1.15 : .9)
  // Shade on the wall behind each span that lies along one, but not where a balcony opens behind it.
  nodes.forEach((n, i) => {
    const next = nodes[i + 1]
    if (!next || n[2] < -.3 || next[2] < -.3 || OPEN_BEHIND.some(([a, b, low, high]) => n[0] > a && n[0] < b && n[1] > low && n[1] < high)) return
    bundleShade(k, slung([[n[0], n[1], n[2]], [next[0], next[1], next[2]]], sag, 8), n[0] > LOT_9 ? LOT_9_WALL : 0, mains ? .08 : .07, mains ? .3 : .24)
  })
  for (const n of nodes) {
    if (n[2] > -.3) {
      // A flat iron bracket from a plate on the surface behind (the wall, a downpipe, a riser) out to the bundle.
      const back = n[3] ?? -n[2] + (n[0] > LOT_9 ? LOT_9_WALL : 0)
      clip(k, n[0], n[1] + .02, n[2] + back - .006, .09, true)
      k.strut(iron(), [n[0], n[1] + .02, n[2] + back], [n[0], n[1] + .03, n[2] - .02], .02, .006, '#5c5a54')
    } else hook(k, [n[0], n[1], n[2]], n[3] ?? .08, mains)
  }
}

export function build(): T.Object3D {
  const k = new Kit(), I = iron()
  run(k, MAINS, .14, 8, 11, true)
  run(k, LEADS_WEST, .12, 7, 12, false)
  run(k, LEADS_EAST, .12, 6, 13, false)
  // Flats take their supply and their leads off the bundles at the hooks: up over a balcony front or in at a window.
  TAPS.forEach(([from, to], i) => tap(k, from, to, i))
  SINGLES.forEach(([ends, sag], i) => {
    const line = slung(ends, sag, 9)
    strand(k, line, .0045, SHEATHS[i % SHEATHS.length], 3)
    if (i % 2) strand(k, line.map((p, j) => [p[0], p[1] - .012 - Math.sin(j / (line.length - 1) * Math.PI) * .05, p[2] + .01] as XYZ), .004, SHEATHS[(i + 3) % SHEATHS.length], 3)
  })

  // West end: the mains and the leads above are one supply, joined by a riser tied to the corner of lot 1's balcony.
  bundle(k, [[.12, 4.05, -.79], [.11, 4.5, -.8], [.12, 5.1, -.8], [.14, 5.5, -.82], [.15, 5.74, -.9]], 3, 21)
  // The western leads end at the corner of lot 4's cages and climb it toward the roof, where the aerials are.
  bundle(k, [[11.68, 5.95, -.9], [11.73, 6.2, -.9], [11.74, 6.9, -.895], [11.73, 7.6, -.9], [11.74, 8.1, -.895], [11.7, 8.26, -.84]], 4, 22, .9)
  for (const y of [6.5, 7.7]) k.bar(I, 11.74, y, -.885, .05, .02, .04, '#4a4640')
  coil(k, [9.45, 4.1, -.89], 3); coil(k, [18.44, 5.72, -.92], 5)

  // Lot 1: a junction box beside the dentist's window, fed from the mains, and a conduit down to the shop.
  junctionBox(k, 2.62, 3.7, 0, .2, .26, 1); fittingShade(k, 2.62, 3.7, .2, .26)
  strand(k, [[2.0, 4.03, -.78], [2.2, 4.0, -.5], [2.45, 3.92, -.16], [2.56, 3.86, -.06]], .007, SHEATHS[0])
  conduit(k, [[2.68, 3.57, -.05], [2.68, 3.42, -.05], [2.93, 3.36, -.118], [2.93, 2.47, -.118], [2.93, 2.44, -.02]], 31)

  // Lot 5: the meter board over the stair gate, its supply box, conduits down to the stair and the kiosk, and the
  // first tube light on two flat iron arms over the stair door.
  meterBoard(k, 13.01, 3.61, 0, 3, 5); fittingShade(k, 13.01, 3.61, .656, .5)
  conduit(k, [[13.29, 3.36, -.02], [13.29, 3.27, -.02], [13.62, 3.27, -.02], [13.62, 2.47, -.02], [13.62, 2.44, .02]], 51)
  conduit(k, [[12.74, 3.36, -.02], [12.74, 3.2, -.02]], 52)
  junctionBox(k, 12.64, 5.02, 0, .2, .26, 5, true); fittingShade(k, 12.64, 5.02, .2, .26)
  strand(k, [[12.6, 5.22, -.14], [12.62, 5.19, -.1], [12.64, 5.16, -.05]], .008, SHEATHS[1])
  conduit(k, [[12.56, 4.89, -.02], [12.56, 4.02, -.02]], 53, .014)
  tubeOnArms(k, 13.0, 3.1, -.52)
  strand(k, [[12.74, 3.2, -.03], [12.74, 3.19, -.2], [12.76, 3.165, -.5], [12.9, 3.16, -.52]], .0045, '#c9c2a4', 3)

  // Lots 7 and 8 share a box on their pier, a conduit down each side to the two shops, and a telephone box above
  // it with the drop wires fanned out to the flats. Both boxes are narrow: the strip of wall between lot 7's
  // downpipe and lot 8's own risers is 14 cm wide.
  const PIER = 21.685
  junctionBox(k, PIER, 3.6, 0, .13, .26, 7); fittingShade(k, PIER, 3.6, .13, .26); fittingShade(k, PIER, 4.68, .13, .24)
  for (const x of [21.57, 21.8]) strand(k, [[x, 3.86, -.16], [x + (PIER - x) * .5, 3.8, -.1], [PIER + (x - PIER) * .3, 3.745, -.05]], .007, SHEATHS[2])
  conduit(k, [[PIER - .03, 3.47, -.02], [PIER - .03, 2.47, -.02], [PIER - .03, 2.44, .02]], 71)
  conduit(k, [[PIER + .03, 3.47, -.02], [PIER + .03, 2.47, -.02], [PIER + .03, 2.44, .02]], 72)
  k.solid(I, new T.BoxGeometry(.13, .24, .085).translate(PIER, 4.68, -.0425), ['#161514', '#262422'])
  k.solid(I, new T.BoxGeometry(.15, .02, .1).translate(PIER, 4.81, -.045), '#1c1b1a')
  ;[[22.5, 5.84], [23.3, 5.84], [24.2, 5.84], [21.95, 5.84], [22.9, 5.2]].forEach(([x, y], i) =>
    strand(k, slung([[PIER + (i - 2) * .015, 4.56, -.05], [x, y, -.07]], .1 + i * .03, 8), .0035, '#1a1918', 3))

  // Lot 8: the second tube light, hung by two chains from a pipe arm with a stay, over the provisions shop.
  tubeOnPipe(k, 23.25, 3.18, -.98, [22.95, 3.87, -.16])
  // Lot 9's west pier: a box fed from the mains above it, its conduit going down behind the corner store's board.
  junctionBox(k, 24.97, 3.56, 0, .18, .24, 8); fittingShade(k, 24.97, 3.56, .18, .24)
  strand(k, [[24.92, 4.1, -.1], [24.94, 3.95, -.07], [24.97, 3.8, -.05], [24.97, 3.7, -.05]], .007, SHEATHS[3])
  conduit(k, [[24.97, 3.44, -.02], [24.97, 3.3, -.02]], 81)
  // The eastern leads end at the downpipe between lots 8 and 9 and climb it toward the roofs, strapped to it,
  // then leave it for the wall beside it.
  bundle(k, [[24.7, 5.42, -.17], [24.71, 5.8, -.165], [24.7, 6.5, -.17], [24.71, 7.2, -.165], [24.7, 7.8, -.17], [24.71, 8.2, -.165], [24.76, 8.4, -.06]], 4, 23, .9)
  for (const y of [6.1, 7.5]) k.bar(I, 24.7, y, -.186, .11, .02, .012, '#4a4640')
  // Lot 9: the mains end in a box on the first floor parapet, and the street name plate.
  // The brief asks for the plate 2.6 m up, but the corner store's canopy and Coca-Cola board fill the front there,
  // so it is on the parapet over the board, 3.5 to 3.86 m up, where such plates were often fixed.
  junctionBox(k, 27.36, 3.96, .025, .2, .26, 10)
  namePlate(k, 26.35, 3.68, .021)
  fittingShade(k, 27.36, 3.96, .2, .26, LOT_9_WALL); fittingShade(k, 26.35, 3.68, .96, .36, LOT_9_WALL)
  const g = k.build()
  g.name = 'overhead-cables'
  return g
}
