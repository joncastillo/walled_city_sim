import * as T from 'three'
import { cellUV, sheet, type Parts, type V3 } from './canvas-lorry-kit'
import { skins } from './canvas-lorry-skins'
import { gasCylinder, GAS } from './cyclist-gas-cylinder'
import { cord, wire } from './kerb-bikes-parts'
import { bikeSkins, cell } from './kerb-bikes-skins'

// What the gas man's bicycle carries, in the roadster's own space (front toward +x, wheels on y 0, the chain on
// +z): a tray welded from angle iron and bar, clamped on the rear carrier and stayed to the axle, with a rail
// round two cylinders standing side by side; and a third cylinder hung by its collar from two hooks on the side
// away from the chain. Such home-made frames were the trade's habit; this one is invented, not copied.
const TOP = .722, AXLE: V3 = [-.52, .335, 0]
// The tray: back and front edges, half width, the height of its floor and of the rail.
const tray = { x0: -.835, x1: -.495, half: .322, floor: .735, rail: 1.04 }
const MID = (tray.x0 + tray.x1) / 2
// The hung cylinder: its middle, and the height of its foot.
const hung = { x: -.635, z: -.247, foot: .076 }

// A strip cut from an inner tube and pulled tight: a flat band `wide` across and `thick` through, its width lying
// along `across` all the way, its edges a little rounded and its surface slightly cupped as stretched rubber is.
function rubberBand(k: Parts, m: T.Material, cellOf: number[], points: V3[], across: V3, wide: number, thick: number, closed = false) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), closed, 'centripetal', .5)
  const long = path.getLength(), rows = Math.max(12, Math.ceil(long / .012)), flat = new T.Vector3(...across).normalize()
  // The section, as [share of half width, share of half thickness]: flat faces, rounded edges.
  const section: [number, number][] = [[-1, 0], [-.88, 1], [0, .7], [.88, 1], [1, 0], [.88, -1], [0, -1], [-.88, -1], [-1, 0]]
  const strip = sheet(rows + 1, section.length, (i, j) => {
    const u = i / rows, p = path.getPointAt(closed ? u % 1 : u), t = path.getTangentAt(closed ? u % 1 : u)
    const side = flat.clone().projectOnPlane(t).normalize(), out = new T.Vector3().crossVectors(t, side)
    // The band narrows a little where it is stretched hardest, between its holds.
    const w = wide / 2 * (1 - .08 * Math.sin(u * Math.PI * 7) ** 2), [a, b] = section[j]
    const q = p.addScaledVector(side, a * w).addScaledVector(out, b * thick / 2)
    const along = u * long / .09 % 2
    return [q.toArray() as V3, [j / (section.length - 1), along > 1 ? 2 - along : along], null]
  })
  k.put(m, cellUV(strip, cellOf), [0, 0, 0])
}

export function gasLoad(k: Parts) {
  const F = skins().chassis, W = bikeSkins().alloy, P = bikeSkins().pictures
  const { x0, x1, half, floor, rail } = tray, long = x1 - x0
  // Angle iron round the edge: a flat flange under the load and an upstand outside it.
  for (const z of [-1, 1]) {
    k.box(F, MID, floor - .0015, z * (half - .0125), long, .003, .025, [0, 0, 0], .5)
    k.box(F, MID, floor + .011, z * (half - .0015), long, .025, .003, [0, 0, 0], .5)
  }
  for (const x of [x0, x1]) {
    const inside = x === x0 ? 1 : -1
    k.box(F, x + inside * .0125, floor - .0015, 0, .025, .003, half * 2, [0, 0, 0], .5)
    k.box(F, x + inside * .0015, floor + .011, 0, .003, .025, half * 2, [0, 0, 0], .5)
  }
  // Flat bars across for the foot rings to stand on, and two along, over the carrier's own rails.
  for (const x of [x0 + .075, MID, x1 - .075]) k.box(F, x, floor - .005, 0, .032, .004, half * 2 - .004, [0, 0, 0], .5)
  for (const z of [-.07, .07]) k.box(F, MID, floor - .009, z, long - .004, .004, .03, [0, 0, 0], .5)
  // A bar under the floor runs out past the tray on the near side: the arm the third cylinder hangs from.
  k.box(F, hung.x, floor - .0055, -.216, .032, .005, .312, [0, 0, 0], .5)
  // U-bolts round the carrier's side rails hold the tray down: the legs come up through the floor bars to nuts.
  for (const x of [x0 + .075, x1 - .075]) for (const z of [-.07, .07]) {
    k.pipe(W, [[x - .012, floor, z], [x - .012, TOP - .012, z], [x, TOP - .018, z], [x + .012, TOP - .012, z], [x + .012, floor, z]], .0028, 5, .3, .25)
    for (const dx of [-.012, .012]) k.rod(W, [x + dx, floor - .003, z], [x + dx, floor + .004, z], .0062, 6, .25)
  }
  // Corner posts and a rail of round bar at the cylinders' waist, with a bar between the two.
  const post = (x: number, z: number) => k.rod(F, [x, floor, z], [x, rail, z], .006, 6, .5)
  for (const x of [x0 + .004, x1 - .004]) { for (const z of [-1, 1]) post(x, z * (half - .004)); post(x, 0) }
  const c = .05
  k.pipe(F, [[x0 + c, rail, -half + .004], [x1 - c, rail, -half + .004], [x1 - .004, rail, -half + c], [x1 - .004, rail, half - c], [x1 - c, rail, half - .004], [x0 + c, rail, half - .004], [x0 + .004, rail, half - c], [x0 + .004, rail, -half + c]], .006, 6, .1, .5, true)
  k.rod(F, [x0 + .004, rail, 0], [x1 - .004, rail, 0], .006, 6, .5)
  // Stays of flat bar from the tray down to the axle on each side, close in to the wheel; and on the chain side
  // one more from the tray's outer corner, which the hung cylinder leaves no room for on the other.
  for (const z of [-1, 1]) for (const x of [x0 + .03, x1 - .03]) k.rod(F, [x, floor - .006, z * .09], [AXLE[0] + (x < MID ? -.012 : .012), AXLE[1], z * .09], .0055, 6, .5)
  k.rod(F, [x0 + .05, floor - .004, half - .02], [AXLE[0] - .02, AXLE[1] + .012, .094], .0055, 6, .5)
  for (const z of [-1, 1]) k.rod(W, [AXLE[0], AXLE[1], z * .082], [AXLE[0], AXLE[1], z * .1], .011, 6, .25)

  // Two cylinders on the tray, full and sealed, their outlets turned different ways.
  const stand = floor - .0025
  gasCylinder(k, [MID, stand, .158], [0, 2.2, 0], 0, true)
  gasCylinder(k, [MID + .004, stand, -.158], [0, -.7, 0], 1, true)
  // A strip of inner tube stretched round both above the rail, and one pulled tight over the collars from
  // rail to rail.
  const band = (y: number, r: number): V3[] => {
    const pts: V3[] = []
    for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * Math.PI * 2; pts.push([MID + r * Math.cos(a), y + .006 * Math.sin(i * 1.3), (a < Math.PI ? .158 : -.158) + r * Math.sin(a)]) }
    return pts
  }
  rubberBand(k, P, cell('strap'), band(rail + .085, GAS.radius + .0025), [0, 1, 0], .034, .003, true)
  const over = stand + GAS.height
  const side = (z: number): V3[] => [[MID - .03, rail - .012, z * (half - .002)], [MID - .03, rail + .05, z * .318], [MID - .03, stand + .43, z * .316], [MID - .029, stand + .485, z * .298], [MID - .028, stand + .53, z * .27], [MID - .027, over - .03, z * .266], [MID - .026, over + .006, z * .25], [MID - .024, over + .008, z * .16], [MID - .022, over + .006, z * .062]]
  rubberBand(k, P, cell('strap'), [...side(-1), [MID - .02, over - .004, 0], ...side(1).reverse()], [1, 0, 0], .03, .003)

  // The third hangs outside the wheel on the near side: two hooks of round bar drop from the arm into the
  // collar's hand holes and take the rolled rim. An empty going back, in the older blue.
  const rim = hung.foot + GAS.height, armY = floor - .005
  gasCylinder(k, [hung.x, hung.foot, hung.z], [0, 0, 0], 1, false)
  for (const side of [-1, 1]) {
    const z = hung.z + side * .1
    k.pipe(F, [[hung.x, armY, z + side * .012], [hung.x, armY - .02, z + side * .014], [hung.x, rim - .03, z + side * .012], [hung.x, rim - .041, z], [hung.x, rim - .03, z - side * .012], [hung.x, rim - .016, z - side * .013]], .0045, 6, .3, .5)
  }
  // A strap round its belly to the wheel stays stops it swinging into the spokes.
  const belly: V3[] = []
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; belly.push([hung.x + Math.cos(a) * (GAS.radius + .004), .44 + .01 * Math.sin(a * 2), hung.z + Math.sin(a) * (GAS.radius + .004)]) }
  rubberBand(k, P, cell('strap'), belly.map(([x, y, z]): V3 => [hung.x + (x - hung.x) * (GAS.radius + .0025) / (GAS.radius + .004), y, hung.z + (z - hung.z) * (GAS.radius + .0025) / (GAS.radius + .004)]), [0, 1, 0], .03, .003, true)
  cord(k, P, cell('rope'), [[hung.x + .03, .44, hung.z + GAS.radius + .004], [hung.x + .04, .45, -.092], [hung.x + .06, .47, -.078], [hung.x + .045, .49, -.092], [hung.x + .02, .445, hung.z + GAS.radius + .006]], .003, 5, .4, .03)
  wire(k, W, [hung.x - .02, armY + .004, hung.z - .11], [hung.x + .02, armY + .004, hung.z - .11], .004, 5)
}
