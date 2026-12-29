import type * as T from 'three'
import { tier } from '../../../../../engine/quality'
import { benchSweepings, type Foot } from '../../../../components/props/bench-sweepings'

// The sweepings on the stall floor, in the stall's frame: most under the bench where nobody's broom reaches,
// a thinner trail kicked out toward the way in. Inferred from the trade; no source shows this floor.

// The bench's foot plates (bench.ts) and the stool's four legs (repair-stool.ts): [x, z, radius].
const feet: Foot[] = [
  ...[2.24, 3.4, 4.56].flatMap(x => [-5.26, -4.68].map((z): Foot => [x, z, .058])),
  ...[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]): Foot =>
    [3.2 + .132 * (a * Math.cos(.5) + b * Math.sin(.5)), -4.38 + .132 * (b * Math.cos(.5) - a * Math.sin(.5)), .025]),
]

export function floorScraps(g: T.Group) {
  // Just above the face of the wet concrete: workshopFloor lies 2 mm up in a piece the lane sets 3 mm up.
  const scraps: Foot[] = []
  const floor = .0051
  for (const [layer, [x, z, wide, deep, count, seed, yaw]] of [
    [3.35, -4.93, 2.0, .55, 210, 911, 0],
    [2.5, -4.3, 1.0, .8, 130, 377, 0],
    [2.08, -4.05, .45, .8, 40, 613, -.25],
  ].entries()) {
    // Carry the feet into the patch's own turned frame.
    const local = ([fx, fz, radius]: Foot): Foot => [
      (fx - x) * Math.cos(yaw) - (fz - z) * Math.sin(yaw), (fx - x) * Math.sin(yaw) + (fz - z) * Math.cos(yaw), radius]
    const occupied = scraps.map(local)
    const patch = benchSweepings(wide, deep, tier === 'low' ? count >> 1 : count, seed, feet.map(local), layer, occupied)
    for (const [u, v, radius] of occupied.slice(scraps.length)) {
      scraps.push([x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw), radius])
    }
    patch.position.set(x, floor, z)
    patch.rotation.y = yaw
    g.add(patch)
  }
}
