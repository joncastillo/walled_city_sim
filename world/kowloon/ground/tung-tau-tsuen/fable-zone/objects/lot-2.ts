import * as T from 'three'
import { finish, partSet } from './lot-1-fittings'
import { noodleShop } from './lot-2-shop'
import { upperFloors } from './lot-2-upper'

// Lot 2: a noodle and congee shop open to the pavement under a striped blind, and twelve floors of balconies
// closed in with small-paned windows, the drains and water pipes run down the outside.
// Origin: west front corner on the pavement. Front wall on z 0, the block going back 8 m to +z, 3.1 m wide.
// It shares its builder, painted maps and fittings with lot 1 (lot-1-kit.ts, lot-1-paint.ts, lot-1-fittings.ts).
// Preview: ?preview=fable&object=lot-2&view=front (or side, close, top).
export function build(): T.Object3D {
  const g = new T.Group(), s = partSet()
  noodleShop(g, s)
  upperFloors(s, 12)
  finish(g, s, 'lot-2')
  return g
}
