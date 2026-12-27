import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'

// A water riser climbing the wall: a socket and a bolted saddle at every floor, and here and there a
// thin branch teed off along the render to a household above its sill. `x` is the wall face, `s` its side.
export function passageRiser(g: T.Group, x: number, s: number, z: number, top: number, iron: T.Material, seed: number) {
  const r = random(5101 + seed), at = x - s * .06, rust = aged('#6e442c'), galvanised = aged('#7d8084')
  rod(g, [at, 2.78, z], [at, top, z], .043, iron, 12)
  for (let y = 3.2; y < top - .4; y += 2.7) {
    rod(g, [at, y - .07, z], [at, y + .07, z], .055, rust, 12)
    box(g, [at - s * .002, y + .62, z], [.1, .035, .1], rust)
    for (const dz of [-.085, .085]) {
      box(g, [x - s * .008, y + .62, z + dz], [.016, .045, .07], rust)
      rod(g, [x - s * .016, y + .62, z + dz], [x - s * .028, y + .62, z + dz], .008, iron, 6)
    }
    if (y < 14 && r() < .65) {
      // The branch drops a little and runs to under the window.
      const h = y + .24 + r() * .14, end = z + .6 + r() * .9
      rod(g, [at, h - .05, z], [at, h + .05, z], .057, galvanised, 10)
      wire(g, [[at - s * .03, h, z], [x - s * .05, h, z + .12], [x - s * .035, h - .09, z + .3], [x - s * .035, h - .1 - r() * .12, end]], .016, galvanised)
      for (const dz of [.35, .62]) box(g, [x - s * .022, h - .11, z + dz], [.044, .03, .025], rust)
    }
  }
}
