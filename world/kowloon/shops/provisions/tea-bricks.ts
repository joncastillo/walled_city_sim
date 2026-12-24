import * as T from 'three'
import { box, random, wire } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { reclaimed } from '../../../../materials/reclaimed'
import { openTeaBrick, teaBrick, teaParcel } from '../../../../components/retail/tea-brick'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'

// Pressed tea tied by fours, on a slatted board off the wet floor under the lowest shelf edge.
export function teaBricks() {
  const g = new T.Group(), r = random(1221), wood = reclaimed(4)
  const shade = contactShadow(.52, .22, .002)
  shade.position.set(2.66, shade.position.y, .5)
  g.add(shade)
  for (const x of [2.46, 2.66, 2.86]) box(g, [x, .011, .5], [.025, .022, .15], wood)
  for (const z of [-.052, 0, .052]) box(g, [2.66, .028, .5 + z], [.45, .012, .044], wood)
  const deck = .034
  for (let stack = 0; stack < 2; stack++) {
    const x = 2.54 + stack * .17, count = 4 - stack
    for (let i = 0; i < count; i++) {
      const brick = teaBrick()
      brick.position.set(x + (r() - .5) * .012, deck + i * .041, .5)
      brick.rotation.y = (r() - .5) * .14
      g.add(brick)
    }
    // Tied both ways with split bamboo string, knotted on top.
    const top = deck + count * .041 + .001
    wire(g, [[x, deck, .553], [x, top - .004, .553], [x, top, .5], [x, top - .004, .447], [x, deck, .447]], .0022, '#b08a4a')
    wire(g, [[x - .079, deck, .5], [x - .079, top - .004, .5], [x, top + .001, .5], [x + .079, top - .004, .5], [x + .079, deck, .5]], .0022, '#b08a4a')
    wire(g, [[x, top + .001, .5], [x + .012, top + .012, .506], [x - .006, top + .006, .514]], .0018, '#b08a4a')
  }
  // Parcels on the shorter stack, and the opened brick the keeper breaks samples from.
  for (let i = 0; i < 3; i++) {
    const parcel = teaParcel()
    parcel.position.set(2.66 + i * .056, deck + 3 * .041 + .004, .488 + (i % 2) * .014)
    parcel.rotation.set(0, (r() - .5) * .4, (r() - .5) * .08)
    g.add(parcel)
  }
  const open = openTeaBrick()
  open.position.set(2.85, deck, .5)
  open.scale.setScalar(.82)
  g.add(open)
  return tag(g, 'shop-tea')
}
