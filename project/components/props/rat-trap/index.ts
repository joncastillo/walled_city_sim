import * as T from 'three'
import { box, rod, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// A rusted wire cage trap with its drop door raised and a crust of bait on the hook. Metres, long axis X,
// standing on the floor, about 0.34 by 0.13 by 0.14.
export function ratTrap() {
  const g = new T.Group(), iron = aged('#5a4636'), w = .34, h = .13, d = .13
  box(g, [0, .006, 0], [w, .008, d], iron)
  const bar = (a: XYZ, b: XYZ, r = .0022) => rod(g, a, b, r, iron, 5)
  for (let x = -w / 2; x <= w / 2 + .001; x += w / 12) {
    for (const s of [-1, 1]) bar([x, .01, s * d / 2], [x, h, s * d / 2])
    bar([x, h, -d / 2], [x, h, d / 2])
  }
  for (const y of [.01, h * .55, h]) for (const s of [-1, 1]) bar([-w / 2, y, s * d / 2], [w / 2, y, s * d / 2], .0035)
  for (let z = -d / 2; z <= d / 2 + .001; z += d / 5) bar([-w / 2, .01, z], [-w / 2, h, z])
  // The door, held up on its latch rod.
  for (let z = -d / 2; z <= d / 2 + .001; z += d / 5) bar([w / 2 + .004, h, z], [w / 2 + .045, h + .085, z])
  for (const t of [0, 1]) bar([w / 2 + .004 + .041 * t, h + .085 * t, -d / 2], [w / 2 + .004 + .041 * t, h + .085 * t, d / 2], .0035)
  bar([-w * .2, h + .012, 0], [w / 2 + .045, h + .088, 0], .0028)
  bar([-w * .2, h + .012, 0], [-w * .2, h * .45, 0], .0028)
  box(g, [-w * .2, h * .4, 0], [.028, .02, .022], '#b08a4a')
  return g
}
