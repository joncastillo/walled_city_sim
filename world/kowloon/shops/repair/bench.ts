import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { benchWear } from './bench-top'
import { plank, split } from './bench-timber'
import { benchFrame } from './bench-frame'
import { benchDrawers } from './bench-drawers'
import { vice } from './bench-vice'
import { benchExtras } from './bench-extras'

// The workbench under the clocks, in the stall's frame: three boards on a welded angle frame with a lower
// shelf, two drawers, a vice at the far end and the odds and ends that live on it. The top is at y .845.
export function repairBench(g: T.Group) {
  const r = random(1187), rusty = aged('#4a3324')
  benchFrame(g)
  // Boards of unequal width with dark seams between them. The front one is rubbed low where the stool stands.
  let z = -5.31
  for (const [i, share] of [.34, .31, .35].entries()) {
    const wide = .68 * share, end = () => (r() - .5) * .014
    plank(g, { x: [2.2 + end(), 4.6 + end()], z: [z + .0015, z + wide - .0015], y: [.82, .845], seed: 41 + i * 13,
      seat: i === 2 ? 3.21 : undefined })
    // Two coach screws a board into each cross of the frame, rusted and none quite in line.
    for (const x of [2.256, 3.4, 4.544]) for (const across of [.27, .73]) {
      const at: [number, number] = [x + (r() - .5) * .014, z + wide * across + (r() - .5) * .012]
      rod(g, [at[0], .8445, at[1]], [at[0], .8454, at[1]], .0064, rusty, 12)
      rod(g, [at[0], .8452, at[1]], [at[0], .8461, at[1]], .0032, '#1c150e', 6)
    }
    z += wide
    // Grime packed down each seam.
    if (i < 2) box(g, [3.4, .8175, z], [2.36, .004, .012], '#1d140c')
  }
  split(g, 2.202, .8459, -5.2, .17)
  split(g, 4.598, .8459, -4.79, -.12)
  const film = benchWear(2.38, .66)
  film.position.set(3.4, .8456, -4.976)
  g.add(film)

  // The lower shelf: two boards lying on the cross rails.
  for (const [i, from] of [-5.3, -5.02].entries())
    plank(g, { x: [2.22 + r() * .008, 4.572 + r() * .008], z: [from + .002, from + .278], y: [.225, .255], seed: 73 + i * 9 })

  benchDrawers(g)
  vice(g, 4.47, .845, -4.7)
  benchExtras(g)
  // Where the shelf shades the floor; the frame seats each foot.
  const shade = contactShadow(2.55, .82, .004)
  shade.position.x = 3.4
  shade.position.z = -4.97
  g.add(shade)
  // A flex stapled along the back edge down to the floor.
  wire(g, [[4.62, 1.03, -5.3], [4.6, .9, -5.318], [4.4, .854, -5.3], [3.6, .852, -5.302], [2.5, .852, -5.3], [2.22, .83, -5.315],
    [2.2, .3, -5.31], [2.3, .01, -5.28]], .004, '#1b1815')
  for (const x of [2.9, 3.6, 4.15]) box(g, [x, .8535, -5.301], [.006, .012, .012], '#8a857a')
}
