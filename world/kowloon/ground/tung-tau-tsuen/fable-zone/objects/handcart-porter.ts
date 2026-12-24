import * as T from 'three'
import { parts } from './canvas-lorry-kit'
import { groundShade } from './canvas-lorry-skins'
import { cart, handcart } from './handcart-porter-cart'
import { load } from './handcart-porter-load'
import { porter } from './handcart-porter-man'

// A porter crossing the road toward the city pavement (+z), pushing a two-wheeled steel handcart loaded with four
// cartons and two rice sacks roped down. Brief: ../plan.ts. Cart and man fill about 0.75 m by 2.2 m (z -1.1 to
// 1.1). No photograph shows this man: he, his cart and its load are invented from the trade as it was.
// Preview: ?preview=fable&object=handcart-porter&view=front.
export function build(): T.Object3D {
  const g = new T.Group(), k = parts()
  g.name = 'handcart-porter'
  handcart(k)
  load(g, k)
  g.add(k.finish('handcart'))
  const shade = new T.Mesh(new T.PlaneGeometry(.95, 1.25).rotateX(-Math.PI / 2), groundShade())
  shade.position.set(0, .012, (cart.back + cart.front) / 2)
  shade.name = 'handcart-shade'
  g.add(shade)
  porter(g, -.63, cart)
  return g
}
