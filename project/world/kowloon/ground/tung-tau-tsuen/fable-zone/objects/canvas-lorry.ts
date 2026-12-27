import * as T from 'three'
import { body, deck } from './canvas-lorry-body'
import { cab } from './canvas-lorry-cab'
import { chassis } from './canvas-lorry-chassis'
import { parts } from './canvas-lorry-kit'
import { load } from './canvas-lorry-load'
import { groundShade } from './canvas-lorry-skins'

// A light goods lorry of the 1980s with a dark green canvas tilt: forward-control cab, drop-side body, five hoops,
// rice sacks and cartons at the open back. Brief: ../plan.ts. Origin: middle of the lorry on the ground, nose
// toward -x; 5.7 m long over the bumper, 2.08 m wide over the tilt (2.2 m over the mirrors).
// Source: the junction photograph (P06) shows a lorry of this kind only small and from behind. The make, colours,
// owner's name, plate and load are invented; see the comments beside each.
// Preview: ?preview=fable&object=canvas-lorry&view=front
export function build(): T.Object3D {
  const k = parts()
  chassis(k)
  cab(k)
  body(k)
  const g = k.finish('canvas-lorry')
  g.add(load(deck.top, deck.rear))
  // The soft shade a parked lorry keeps under itself, darkest between the wheels.
  const shade = new T.Mesh(new T.PlaneGeometry(6.3, 2.7).rotateX(-Math.PI / 2), groundShade())
  shade.position.y = .012
  shade.name = 'canvas-lorry-shade'
  g.add(shade)
  return g
}
