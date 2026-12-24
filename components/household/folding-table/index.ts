import * as T from 'three'
import { rod, wire } from '../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { chipped, plain, softBox } from '../worn-kit'
import { tabletop } from './top'
import { supper } from './tableware'

// A small round folding table on crossed tube legs, its top at 0.68 m, laid for supper unless told otherwise.
export function foldingTable(color = '#8a3524', laid = true) {
  const g = new T.Group(), steel = chipped('#989890'), rubber = plain('#201f1d', .9), top = .68
  const board = new T.Mesh(new T.CylinderGeometry(.308, .308, .018, 48), tabletop(color))
  board.position.y = top - .009
  g.add(board)
  // The rolled steel band round the board.
  const band = new T.Mesh(new T.TorusGeometry(.31, .0085, 8, 64), steel)
  band.rotation.x = Math.PI / 2
  band.position.y = top - .01
  g.add(band)
  // Two cross frames, one inside the other, pinned through where they cross.
  for (const [i, z] of [-.165, .165].entries()) for (const [j, lean] of [1, -1].entries()) {
    const at = z + (j ? -.026 * Math.sign(z) : 0)
    wire(g, [[-.232 * lean, .016, at], [-.205 * lean, .048, at], [.172 * lean, top - .062, at], [.198 * lean, top - .032, at]], .0105, steel)
    rod(g, [-.232 * lean, 0, at], [-.214 * lean, .034, at], .015, rubber, 12)
    if (!j) rod(g, [0, .327, z + .014 * Math.sign(z)], [0, .327, z - .04 * Math.sign(z)], .0075, chipped('#5a564c'), 10)
    softBox(g, [.19 * lean, top - .027, at], [.05, .018, .032], i ? steel : chipped('#5a564c'))
  }
  for (const [x, y, z] of [[-.214, .034, .165], [.214, .034, .139], [-.194, top - .036, .139], [.194, top - .036, .165]])
    rod(g, [x, y, -z], [x, y, z], .008, steel, 10)
  g.add(contactShadow(.66, .52, .003))
  if (!laid) return g
  const food = supper()
  food.position.y = top
  g.add(food)
  return g
}
