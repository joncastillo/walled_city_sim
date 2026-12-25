import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { shopFinish } from '../../../../materials/shop-finish'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { benchWear } from './bench-top'
import { vice } from './bench-vice'
import { benchExtras } from './bench-extras'

// The workbench under the clocks, in the stall's frame: three boards on a welded angle frame with a lower
// shelf, two drawers, a vice at the far end and the odds and ends that live on it. The top is at y .845.
export function repairBench(g: T.Group) {
  const r = random(1187), wood = reclaimed(2), end = reclaimed(3), iron = aged('#5a564b')
  const metal = new T.MeshStandardMaterial({ color: '#a9aca4', roughness: .3, metalness: .85 })
  const brass = shopFinish('wornbrass', .34, .75)
  // Boards of unequal width with dark seams between them, their ends a little ragged.
  let z = -5.31
  for (const share of [.34, .31, .35]) {
    const wide = .68 * share
    box(g, [3.4 + (r() - .5) * .012, .82, z + wide / 2], [2.4 + r() * .014, .05, wide - .003], wood)
    z += wide
  }
  box(g, [3.4, .806, -4.97], [2.38, .012, .66], '#1d140c')
  // The front arris is rubbed round and pale.
  rod(g, [2.2, .838, -4.631], [4.6, .838, -4.631], .0072, shopFinish('mouldplastic', .5, 0, '#8a6844'), 10)
  for (let x = 2.3; x < 4.55; x += .28) for (const at of [-5.25, -4.69]) rod(g, [x + r() * .02, .8445, at], [x + r() * .02, .8458, at], .0045, '#2a2620', 8)
  const film = benchWear(2.4, .68)
  film.position.set(3.4, .8456, -4.97)
  g.add(film)

  // Angle-iron legs with foot plates, rails under the shelf and a brace across the back.
  for (const x of [2.24, 3.4, 4.56]) {
    for (const at of [-5.26, -4.68]) {
      const front = at > -5 ? 1 : -1
      box(g, [x, .4, at + front * .022], [.05, .8, .006], iron)
      // The second flange ends inside the first and is a hair shorter and further in, so the two share no face.
      box(g, [x - .0215, .4, at - front * .0015], [.006, .798, .047], iron)
      box(g, [x, .005, at], [.078, .01, .078], iron)
      for (const y of [.215, .77]) rod(g, [x, y, at + front * .025], [x, y, at + front * .031], .008, metal, 8)
    }
    box(g, [x, .205, -4.97], [.03, .03, .58], iron)
    box(g, [x, .775, -4.97], [.03, .03, .58], iron)
  }
  for (const at of [-5.245, -4.695]) box(g, [3.4, .21, at], [2.34, .032, .012], iron)
  rod(g, [2.25, .24, -5.268], [3.39, .76, -5.268], .008, iron, 8)
  rod(g, [3.41, .76, -5.268], [4.55, .24, -5.268], .008, iron, 8)
  z = -5.3
  for (const share of [.5, .5]) {
    box(g, [3.4, .24, z + .28 * share], [2.36, .03, .56 * share - .004], wood)
    z += .56 * share
  }

  // A second board on two bearers carries the upper row of sets, an iron strip stiffening its front.
  box(g, [3.4, .496, -5.05], [2.36, .018, .3], wood)
  for (const x of [2.24, 4.56]) box(g, [x, .472, -4.97], [.03, .03, .58], iron)
  box(g, [3.4, .484, -4.904], [2.34, .006, .012], iron)

  // Drawers: a dark gap round each front, a brass cup pull, a keyhole and a paper label.
  for (const [x, name] of [[2.78, '\u96f6\u4ef6'], [3.98, '\u5de5\u5177']] as const) {
    box(g, [x, .736, -4.67], [.99, .116, .012], '#120c07')
    box(g, [x, .736, -4.66], [.965, .096, .016], end)
    box(g, [x, .736, -4.65], [.9, .062, .004], wood)
    const cup = new T.Mesh(new T.CylinderGeometry(.018, .018, .09, 16, 1, true, 0, Math.PI).rotateZ(Math.PI / 2),
      new T.MeshStandardMaterial({ color: '#9a7c3c', roughness: .36, metalness: .8, side: T.DoubleSide }))
    cup.position.set(x, .736, -4.648)
    g.add(cup)
    for (const s of [-.052, .052]) rod(g, [x + s, .747, -4.648], [x + s, .747, -4.643], .0042, brass, 8)
    rod(g, [x - .12, .736, -4.648], [x - .12, .736, -4.645], .009, brass, 14)
    box(g, [x - .12, .733, -4.6445], [.0028, .009, .0006], '#0c0906')
    const slip = shelfTag(name, '\u2022', .09)
    slip.position.set(x + .3, .735, -4.645)
    slip.rotation.z = x < 3 ? .03 : -.04
    g.add(slip)
  }
  vice(g, 4.47, .845, -4.7)
  benchExtras(g)
  // Where the feet stand and the shelf shades the floor.
  const shade = contactShadow(2.55, .82, .004)
  shade.position.x = 3.4
  shade.position.z = -4.97
  g.add(shade)
  // A flex stapled along the back edge down to the floor.
  wire(g, [[4.62, 1.03, -5.3], [4.6, .9, -5.318], [4.4, .854, -5.3], [3.6, .852, -5.302], [2.5, .852, -5.3], [2.22, .83, -5.315], [2.2, .3, -5.31], [2.3, .01, -5.28]], .004, '#1b1815')
}
