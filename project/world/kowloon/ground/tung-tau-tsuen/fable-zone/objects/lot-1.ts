import * as T from 'three'
import { finish, partSet } from './lot-1-fittings'
import { dentist } from './lot-1-shop'
import { upperFloors } from './lot-1-upper'

// Lot 1: a rendered tenement, a dentist at the pavement and eleven floors of caged balconies over it.
// Origin: west front corner on the pavement. Front wall on z 0, the block going back 8 m to +z, 3.1 m wide.
// The shared builder is in lot-1-kit.ts, the painted maps in lot-1-paint.ts and lot-1-bits.ts.
// Preview: ?preview=fable&object=lot-1&view=front (or side, close, top).
export function build(): T.Object3D {
  const g = new T.Group(), s = partSet()
  dentist(g, s)
  upperFloors(s, 11)
  finish(g, s, 'lot-1')
  return g
}
