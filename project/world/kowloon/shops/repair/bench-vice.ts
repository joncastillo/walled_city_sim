import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'

// A small engineer's vice clamped to the front of the bench. y is the top it sits on.
export function vice(g: T.Group, x: number, y: number, z: number) {
  const paint = aged('#41564e'), bright = new T.MeshStandardMaterial({ color: '#a4a59c', roughness: .34, metalness: .85 })
  box(g, [x, y + .008, z], [.1, .016, .09], paint)
  rod(g, [x, y + .016, z - .008], [x, y + .044, z - .008], .03, paint, 18)
  // Fixed jaw behind, sliding jaw toward the front, each with a serrated steel face.
  for (const [dz, deep] of [[-.02, .026], [.04, .022]]) {
    box(g, [x, y + .056, z + dz], [.072, .032, deep], paint)
    box(g, [x, y + .082, z + dz], [.104, .022, deep], paint)
  }
  for (const dz of [-.0045, .0265]) box(g, [x, y + .084, z + dz], [.1, .016, .005], bright)
  rod(g, [x, y + .056, z - .01], [x, y + .056, z + .1], .0075, bright, 12)
  rod(g, [x, y + .056, z + .05], [x, y + .056, z + .072], .0135, paint, 14)
  // Sliding tommy bar with its stops.
  rod(g, [x - .055, y + .056, z + .086], [x + .048, y + .056, z + .086], .0042, bright, 8)
  for (const at of [-.057, .05]) rod(g, [x + at - .003, y + .056, z + .086], [x + at + .003, y + .056, z + .086], .0068, bright, 10)
  // Clamp screw under the top.
  box(g, [x, y - .03, z + .072], [.046, .08, .016], paint)
  rod(g, [x, y - .1, z + .04], [x, y - .05, z + .04], .0065, bright, 10)
  rod(g, [x - .03, y - .1, z + .04], [x + .03, y - .1, z + .04], .0035, bright, 8)
}
