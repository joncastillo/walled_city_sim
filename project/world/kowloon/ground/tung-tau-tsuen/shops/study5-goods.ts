import * as T from 'three'
import { box } from '../../../../../../engine/objects'
import { reclaimed } from '../../../../../materials/reclaimed'
import { bagHeap } from '../../../../../components/props/rubbish/bag-heap'
import { foodCover } from '../../../../../components/props/food-cover'
import { slatCrate } from '../../../../../components/props/slat-crate'
import { boxTrolley } from '../../../../../components/street/box-trolley'
import { contactShadow } from '../../../../../components/vehicles/contact-shadow'

// What public/references/study-5.jpg shows on the road edge of its right half, beside the people of road-front-life:
// the trolley with its carton, the white rubbish by the girl in the pale skirt, and at the right edge a striped dome on
// a low box with a heap of bags. Places are in the standing list of the plan; returns the ids it set down.
export function study5Goods(stand: (model: T.Object3D, id: string, yaw?: number) => T.Object3D) {
  const covered = new T.Group(), crate = slatCrate(.42, .17, .36, 6)
  const dome = foodCover(.2, .17)
  // Inferred loose lid. The tallest slat on crate 6 reaches .1726 m.
  const underside = .173, thickness = .011
  box(covered, [0, underside + thickness / 2, 0], [.42, thickness, .36], reclaimed(6))
  dome.position.y = underside + thickness + .0004
  covered.add(crate, dome, contactShadow(.58, .52))
  const things: [string, T.Object3D, number][] = [
    ['front-trolley', boxTrolley(), .08],
    ['front-heap-mid', bagHeap({ wide: .85, deep: .36, tints: ['#efeee6', '#d8c47c', '#cfccc0'], seed: 3 }), .08],
    ['front-cover', covered, -.15],
    ['front-heap-west', bagHeap({ wide: 1.05, deep: .4, tints: ['#efeee8', '#d6bcbb', '#c8c6bd'], seed: 8 }), -.05],
  ]
  for (const [id, model, yaw] of things) stand(model, id, yaw)
  return things.map(([id]) => id)
}
