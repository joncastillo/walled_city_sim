import type * as T from 'three'
import { wire } from '../../../../../engine/objects'
import { shelfTag } from '../../../../components/retail/shelf-tag'

// Price slips on threads under the two strings of balls.
export function ballTag(g: T.Group, tie: number, price: string) {
  const y = tie - .077
  wire(g, [[0, tie - .0001, 0], [.002, tie - .03, -.003], [.003, y + .025, -.005]], .00085, '#c9b990')
  for (const [turn, dz] of [[Math.PI, -.006], [0, -.004]] as const) {
    const slip = shelfTag('\u76ae\u7403', price, .1, '#ecd9a0')
    slip.position.set(.003, y, dz)
    slip.rotation.y = turn
    g.add(slip)
  }
}
