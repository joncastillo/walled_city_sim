import type * as T from 'three'
import type { XYZ } from '../../../../../engine/objects'
import { heavyBundle } from '../../../../components/electrical/bundle'
import { laneHeight } from './grade'

// The mass of wiring over Kwong Ming Street, as the Walled City photographs show it. Runs stay inboard of
// both walls and above head height. Exact routes are inferred.
export function heavyWiring(g: T.Group) {
  const runs: [XYZ, XYZ, number, number, number, boolean][] = [
    // from, to, cables, spread, sag, junction box
    [[-.55, 2.78, 7.5], [-.45, 2.84, 5.1], 38, .1, .2, true],
    [[-.45, 2.84, 5.1], [.5, 2.8, 2.7], 34, .095, .22, false],
    [[.5, 2.8, 2.7], [.55, 2.82, .3], 40, .11, .24, true],
    [[.55, 2.82, .3], [-.5, 2.8, -2.2], 30, .09, .2, false],
    [[-.5, 2.8, -2.2], [-.55, 2.86, -4.7], 40, .11, .24, true],
    [[-.55, 2.86, -4.7], [.45, 2.9, -7], 28, .09, .18, false],
    [[.45, 2.9, -7], [.5, 2.98, -9.4], 30, .09, .1, true],
    [[.5, 2.98, -9.4], [-.45, 2.86, -11.7], 30, .09, .14, false],
    // Runs thrown across from wall to wall.
    [[-.78, 2.86, 3.9], [.78, 2.74, 3.5], 18, .065, .14, false],
    [[-.78, 2.72, -1.2], [.78, 2.9, -.7], 22, .07, .16, false],
    [[-.78, 2.9, -5.6], [.78, 2.76, -6.1], 18, .065, .14, false],
    // A second, lighter run shadowing the first along the other side.
    [[.62, 2.72, 7.2], [.66, 2.74, 4.4], 16, .06, .16, false],
    [[-.66, 2.7, 1.6], [-.62, 2.72, -1.4], 18, .065, .18, false],
  ]
  runs.forEach(([from, to, count, spread, sag, box], i) =>
    heavyBundle(g, from, to, { seed: 4100 + i * 31, count, spread, sag, box, floor: laneHeight, clear: 2.28 }))
}
