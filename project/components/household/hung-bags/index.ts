import * as T from 'three'
import { grime, rod, random } from '../../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { filmBag, netBag, paperBag } from './bags'
import { clothPouch } from './pouch'

export { bagShape } from './shape'
export { filmBag, netBag, paperBag } from './bags'
export { clothPouch } from './pouch'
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
    hangUp(g, bag, x, 0, width, drop, neck)
  }
  return g
}

// One bag on its nail, `x` along the wall and `y` up it, with the shade it throws on the wall behind.
export function hangUp(to: T.Object3D, bag: T.Object3D, x: number, y: number, width: number, drop: number, neck: number) {
  bag.position.set(x, y, 0)
  to.add(bag)
  rod(to, [x, y, 0], [x, y + .006, .042], .004, '#55524a', 6)
  const shade = contactShadow(width * 3.2, drop * 1.5)
  shade.rotation.x = 0
  // Forward of a painted wall face, which stands 4 mm off the wall.
  shade.position.set(x + .012, y + neck - drop * .6, .0065)
  to.add(shade)
}

// The household rack of the room modules, where a home keeps what the mice must not reach: market bags, fruit and
// cloth bags, a batten of them above and a few on nails under it. The floor is y 0 and the wall z = 0; the bags keep within .42 either side.
export function wallBags() {
  const g = new T.Group(), top = 1.93, low = 1.45
  // The batten stands just clear of the plaster, its face at z .024 where the bags rest.
  const batten = new T.Mesh(new T.BoxGeometry(.84, .045, .022), new T.MeshStandardMaterial({ color: '#6a4a2a', roughness: .8, map: grime }))
  batten.position.set(0, top, .013)
  g.add(batten)
  hangUp(g, netBag(-.08, 1.7), -.31, top, .07, .26, -.08)
  hangUp(g, filmBag('red', .09, .31, -.08, 2.2), -.11, top, .09, .31, -.08)
  hangUp(g, paperBag(.068, .25, -.1, 4.1), .11, top, .07, .25, -.1)
  hangUp(g, filmBag('striped', .075, .27, -.09, .6), .31, top, .075, .27, -.09)
  hangUp(g, filmBag('white', .085, .25, -.07, 5.1), -.2, low, .085, .25, -.07)
  hangUp(g, clothPouch('#5d6f82', .068, .21, -.08, 1.2), .03, low + .04, .07, .21, -.08)
  hangUp(g, filmBag('pink', .058, .18, -.06, 3.3), .24, low - .02, .058, .18, -.06)
  return g
}
