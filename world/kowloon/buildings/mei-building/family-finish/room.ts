// Floor, ceiling and the fit-out that is not on a wall: beams, conduit, and the things that meet the floor.
import * as T from 'three'
import { floorCovering } from '../flat-floor'
import { slabCeiling } from '../flat-shell'
import { bar, block as solid, broomAt, carton, cord, finish, grounded, riceBin, sandals, thermos } from '../flat-kit'
import { familyHome } from '../rooms/family-home'
import { area, deep, stairOpening, wide } from './plan'

// Hung above the floor, so they cast no contact patch.
const hung = new Set(['hungbed', 'tubebunk2up'])

export function room(g: T.Group) {
  floorCovering(g, area, {
    kind: 'tiles', seed: 517, colours: ['#80604c', '#9c9378'],
    // In from the stair door to the table, the cooking corner, the wash rooms and the settee.
    path: [[stairOpening[0] + .4, .15], [5.4, 1.2], [4.2, 2.4], [2.6, 2.6], [1.3, 2.2], [2.7, 3.7], [4, 3.7], [5.4, 2.4], [5.8, 1.2]],
    spills: [[4.4, .75, .35, '#3a2206'], [5.0, .6, .3, '#1d2a2a'], [3.3, 1.5, .25, '#3a1c08']],
  })
  slabCeiling(g, area, 518, [[4.1, 4.2, .5], [.4, 1.0, .35], [6.3, 3.6, .3]], [[4.35, .3, 1.1], [1.5, 2.0, .7]])

  // Two cast beams cross under the slab, limewashed with it.
  const lime = finish('#8f8771', .95, 0, 'china'), shade = finish('#5d5646', 1)
  for (const x of [2.28, 4.6]) {
    solid(g, [x, 2.45, deep / 2], [.2, .14, deep], lime)
    for (const s of [-1, 1]) solid(g, [x + s * .101, 2.508, deep / 2], [.004, .024, deep], shade)
  }
  // The mains run in steel conduit from the stair door along the ceiling, saddled every half metre.
  const steel = finish('#6b665a', .5, .6), braid = finish('#2e2720', .8, 0, 'braid')
  bar(g, [5.55, 2.506, .03], [5.55, 2.506, 1.6], .009, steel)
  bar(g, [5.55, 2.506, 1.6], [3.1, 2.506, 1.6], .009, steel)
  for (const z of [.3, .8, 1.3]) solid(g, [5.55, 2.513, z], [.05, .008, .016], steel)
  for (const x of [5.1, 4.1, 3.4]) solid(g, [x, 2.513, 1.6], [.016, .008, .05], steel)
  solid(g, [5.55, 2.49, 1.6], [.09, .05, .09], finish('#3a332a', .5))
  cord(g, [[3.1, 2.505, 1.6], [2.6, 2.47, 1.75], [2.38, 2.37, 1.9], [2.1, 2.49, 2.0], [1.5, 2.508, 2.0]], .004, braid)

  // What stands on the floor: a soft contact patch under each piece, then the odds and ends of a full household.
  for (const [kind, x, z, , w, d] of familyHome.items) if (w && d && !hung.has(kind)) grounded(g, x, z, w, d)
  const spot = (x: number, z: number, w: number, d: number) => grounded(g, x, z, w, d)
  riceBin(g, 3.45, .24); spot(3.45, .24, .34, .34)
  thermos(g, 3.78, 0, .14, '#9a2f26'); spot(3.78, .14, .13, .13)
  thermos(g, 3.93, 0, .16, '#3d6a58'); spot(3.93, .16, .13, .13)
  for (const [x, z, turn, colour] of [[6.5, .28, -1.4, '#3f6f8f'], [6.42, .66, -1.9, '#b6463a'], [6.55, .98, -1.55, '#6b8a52'], [2.55, 3.62, .2, '#b6463a'], [1.5, .72, .5, '#8a5a78']] as const) {
    sandals(g, x, z, turn, colour); spot(x, z, .2, .2)
  }
  carton(g, [6.45, 0, 4.82], [.44, .3, .36], .12); spot(6.45, 4.82, .46, .38)
  carton(g, [6.47, .3, 4.83], [.34, .22, .3], -.2)
  const nook = new T.Group()
  nook.position.set(wide, 0, 0)
  nook.rotation.y = -Math.PI / 2
  g.add(nook)
  broomAt(nook, 4.3)
}
