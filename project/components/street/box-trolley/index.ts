import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { carton } from '../../props/carton'
import { contactShadow } from '../../vehicles/contact-shadow'

// A low flat trolley of welded angle iron on four small wheels, with one tall card carton roped on it, after the one
// pushed along the road edge in public/references/study-5.jpg. The make and the rope are inferred. Metres, standing on
// y 0, centred, the pulling handle toward +Z.
export function boxTrolley({ wide = .36, long = .56, seed = 9 } = {}) {
  const g = new T.Group(), r = random(seed)
  const iron = new T.MeshStandardMaterial({ color: '#34322e', roughness: .6, metalness: .6 })
  const rust = new T.MeshStandardMaterial({ color: '#5a3b26', roughness: .85, metalness: .3 })
  const tyre = new T.MeshStandardMaterial({ color: '#151514', roughness: .92 })
  const rope = new T.MeshStandardMaterial({ color: '#9c8a62', roughness: 1 })
  const radius = .048, deck = .135
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (wide / 2 - .045), z = sz * (long / 2 - .065)
    const wheel = new T.Mesh(new T.CylinderGeometry(radius, radius, .03, 20).rotateZ(Math.PI / 2), tyre)
    wheel.position.set(x, radius, z)
    g.add(wheel)
    // Hub, axle pin and the fork down from the deck, one cheek each side of the wheel.
    rod(g, [x - .026, radius, z], [x + .026, radius, z], .009, rust, 8)
    for (const s of [-1, 1]) box(g, [x + s * .021, (radius + deck - .016) / 2, z], [.005, deck - .016 - radius + .012, .028], iron)
    box(g, [x, deck - .016, z], [.052, .006, .044], iron)
  }
  for (const s of [-1, 1]) {
    box(g, [s * (wide / 2 - .012), deck, 0], [.024, .028, long], iron)
    box(g, [0, deck, s * (long / 2 - .012)], [wide - .05, .026, .024], rust)
  }
  for (const z of [-.14, 0, .14]) box(g, [0, deck + .006, z], [wide - .05, .01, .07], rust)
  // The handle, a bent rod hooked up from the front rail.
  wire(g, [[-.1, deck, long / 2], [-.1, .19, long / 2 + .1], [-.08, .36, long / 2 + .15], [.08, .36, long / 2 + .15], [.1, .19, long / 2 + .1], [.1, deck, long / 2]], .011, iron)
  const load = carton(.32, .56, .4, seed, { tone: 0, dirt: 1 })
  const top = deck + .015
  load.position.set(0, top, -.03)
  load.rotation.y = (r() - .5) * .1
  g.add(load)
  // Two turns of rope over the carton, tied off at the side rails.
  for (const z of [-.11, .07]) wire(g, [[-wide / 2, deck, z], [-.174, top + .28, z], [-.163, top + .577, z], [0, top + .583, z], [.163, top + .577, z], [.174, top + .28, z], [wide / 2, deck, z]], .0045, rope)
  g.add(contactShadow(wide * 1.5, long * 1.3))
  return g
}
