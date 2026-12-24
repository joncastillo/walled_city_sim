import * as T from 'three'
import { rod, random } from '../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { filmBag, netBag, paperBag } from './bags'

export { bagShape } from './shape'
export { hungHanks } from './hanks'

// Bags of things hung on nails along a batten, against a wall facing +Z. Origin at the middle of the batten.
export function hungBags(count = 3, seed = 3) {
  const g = new T.Group(), r = random(seed), span = count * .2
  rod(g, [-span / 2, 0, .012], [span / 2, 0, .012], .012, '#6a4a2a', 8)
  for (let i = 0; i < count; i++) {
    const x = -span / 2 + .1 + i * .2 + (r() - .5) * .03, width = .06 + r() * .03, drop = .2 + r() * .16
    const neck = -.07 - r() * .07, turn = r() * 6, kind = (i + seed) % 4
    const bag = kind === 0 ? filmBag(r() < .5 ? 'white' : 'pink', width, drop, neck, turn)
      : kind === 1 ? filmBag(r() < .5 ? 'striped' : 'blue', width, drop, neck, turn)
        : kind === 2 ? paperBag(Math.min(width, .075), drop * .95, neck, turn)
          : netBag(neck - .02, turn)
    bag.position.x = x
    g.add(bag)
    // The nail, and the shade the bag throws on the wall under it.
    rod(g, [x, 0, 0], [x, .006, .042], .004, '#55524a', 6)
    const shade = contactShadow(width * 3.2, drop * 1.5)
    shade.rotation.x = 0
    shade.position.set(x + .012, neck - drop * .6, .003)
    g.add(shade)
  }
  return g
}
