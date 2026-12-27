import type * as T from 'three'
import { wire } from '../../../../../engine/objects'
import { shelfTag } from '../../../../components/retail/shelf-tag'

// Price slips on threads under the two strings of balls.
export function ballTags(g: T.Group) {
  for (const [x, y, z, price] of [[2.66, 1.76, 1.5, '$1.5'], [3.98, 1.92, 1.52, '$2']] as const) {
    wire(g, [[x, y + .1, z], [x + .006, y + .02, z - .004]], .0012, '#c9b990')
    for (const [turn, dz] of [[Math.PI, -.006], [0, -.004]] as const) {
      const slip = shelfTag('\u76ae\u7403', price, .1, '#ecd9a0')
      slip.position.set(x + .006, y - .005, z + dz)
      slip.rotation.y = turn
      g.add(slip)
    }
  }
}
