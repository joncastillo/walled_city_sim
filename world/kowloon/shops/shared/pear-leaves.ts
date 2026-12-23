import type * as T from 'three'
import { fruitLeaves } from '../../../../components/retail/fruit-packing'
import { random } from '../../../../engine/objects'

// A few leaves still on the stalks, as they come down from the north.
export function pearLeaves(g: T.Group, x: number, y: number, z: number) {
  fruitLeaves(g, [x, y + .072, z], [.3, .2], random(5077), 7)
}
