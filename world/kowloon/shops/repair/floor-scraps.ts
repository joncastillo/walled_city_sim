import type * as T from 'three'
import { tier } from '../../../../engine/quality'
import { benchSweepings } from '../../../../components/props/bench-sweepings'

// The sweepings on the stall floor, in the stall's frame: most under the bench where nobody's broom reaches,
// a thinner trail kicked out toward the way in. Inferred from the trade; no source shows this floor.
export function floorScraps(g: T.Group) {
  // Just above the lane's concrete, which lies 3 mm over the stall's own slab.
  const floor = .0033
  for (const [x, z, wide, deep, count, seed, yaw] of [
    [3.35, -4.93, 2.0, .55, 210, 911, 0],
    [2.5, -4.3, 1.0, .8, 130, 377, 0],
    [2.08, -4.05, .45, .8, 40, 613, -.25],
  ]) {
    const patch = benchSweepings(wide, deep, tier === 'low' ? count >> 1 : count, seed)
    patch.position.set(x, floor, z)
    patch.rotation.y = yaw
    g.add(patch)
  }
}
