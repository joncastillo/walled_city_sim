import { about } from '../../../../../engine/tag'
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { loose, slump, thicket, trailing } from '../../../../components/electrical/tangle'
import { laneHeight } from './grade'
import { laneExtras } from './lane-extras'
import { inAlley, wallFoot } from './plan'
import { openSpans } from './photo-pipes'

// Photographs show wires sagging in heaps and reaching the ground. Exact runs are inferred.
export function tangles(g: T.Group) {
  const r = random(1989)
  // Keep headroom over the path and let wires hang lower beside the walls.
  const lowest = (x: number) => 2.34 - Math.max(0, Math.abs(x) - .62) * .9
  // Loose wires keep to the left wall where a traced tangle hangs.
  about(g, 'wires', () => loose(g, (r, i) => {
    const x = (r() - .5) * 2.2, y = 2.66 + r() ** 2 * .55, z = 8 - i * 1.25
    return openSpans.some(([from, to]) => z < from + .5 && z > to - .5) ? [-1.15 + x * .12, y + .2, z] : [x, y, z]
  }, 16, { count: 46, sag: .085, lowest }, r))
  about(g, 'wires', () => loose(g, (r, i) => [i % 2 ? .95 + r() * .15 : -.95 - r() * .15, 2.62 + r() * .5, 7.4 - i * 1.1 + r() * .5], 17,
    { count: 15, sag: .1, lowest, radius: .009 }, r))
  // Girard and Lambot show the worst knots at corners and calmer runs between them.
  const iron = ['#5a3a29', '#463026', '#6f4a33', '#3b342d'].map(aged)
  for (const [z, reach, count] of [[7.1, 1.5, 26], [-10.2, 1.3, 24], [-8, 1.3, 26], [-11.2, 1.1, 14]]) about(g, 'lane-wire-knots', () => thicket(g, z, reach, 1.48, iron, count, r))
  laneExtras(g)
  // Bundles come down beside the meters and drains.
  for (const [side, x, z, count] of [[-1, 1.31, -11.9, 11], [1, 1.31, 4.2, 10], [1, .72, -4.4, 7], [-1, 1.31, -9.72, 8], [-1, .78, .36, 6], [1, 1.31, -7.64, 7]])
    // Three are left out but still drawn from the same stream: the west door at -9.72 stands open, the recess wall
    // covers the east one at -7.64, and Mei's lot took the wall behind the west one at .36.
    about(g, 'lane-wire-drops', () => slump([-9.72, -7.64, .36].includes(z) ? new T.Group() : g, [side * x, 2.6, z], laneHeight(side * x, z), [-side, 0], count, r))
  for (const [side, from, to, color, radius] of [[-1, -.4, -9.4, '#384840', .017], [1, 3.9, -2.2, '#6b3c2f', .014], [1, -4.9, -9.9, '#2c3538', .02]] as const)
    about(g, 'lane-wires-ground', () => trailing(g, from, to, z => {
      let x = wallFoot(side, z)
      while (x > .6 && !inAlley(side * x, z, .03)) x -= .04
      return [side * x, laneHeight(side * x, z)]
    }, color, radius, r))
}
