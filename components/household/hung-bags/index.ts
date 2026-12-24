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

// The household rack of the room modules: a batten of four bags at head height and two more on nails below. Back on
// z 0, feet of the wall at y 0.
export function wallBags(seed = 1) {
  const g = new T.Group(), rack = hungBags(4, seed)
  rack.position.y = 1.86
  g.add(rack)
  for (const [x, y, bag, width] of [
    [-.2, 1.34, filmBag('white', .066, .2, -.08, 2.2), .066], [.19, 1.31, filmBag('pink', .08, .24, -.07, seed + 4.1), .08],
  ] as const) {
    bag.position.set(x, y, 0)
    g.add(bag)
    rod(g, [x, y, 0], [x, y + .006, .042], .004, '#55524a', 6)
    const shade = contactShadow(width * 3.2, .33)
    shade.rotation.x = 0
    shade.position.set(x + .012, y - .2, .003)
    g.add(shade)
  }
  return g
}
