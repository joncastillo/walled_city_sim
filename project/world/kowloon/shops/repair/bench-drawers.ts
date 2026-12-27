import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { shopFinish } from '../../../../materials/shop-finish'

// The bench's two drawers: a plank carcass under the top, a framed front in a dark gap, a brass cup pull screwed
// on by its flange, a keyhole and a paper label. The tool drawer is left a little open. Stall frame.
export function benchDrawers(g: T.Group, wood: T.Material, end: T.Material) {
  const brass = shopFinish('wornbrass', .34, .75)
  const pull = new T.MeshStandardMaterial({ color: '#9a7c3c', roughness: .36, metalness: .8, side: T.DoubleSide })
  for (const [x, name, open] of [[2.78, '\u96f6\u4ef6', 0], [3.98, '\u5de5\u5177', .018]] as const) {
    // Sides, floor and back, so a walker looking under the top sees a drawer and not a floating board.
    const long = .222 + open, mid = -4.668 + open - long / 2
    for (const s of [-1, 1]) box(g, [x + s * .462, .736, mid], [.012, .092, long], end)
    box(g, [x, .692, mid], [.912, .008, long - .004], end)
    box(g, [x, .736, mid - long / 2 + .005], [.91, .084, .01], end)

    box(g, [x, .736, -4.67], [.99, .116, .012], '#120c07')
    const z = -4.66 + open
    box(g, [x, .736, z], [.965, .096, .016], end)
    box(g, [x, .736, z + .01], [.9, .062, .004], wood)
    // The pull is the upper front quarter of a flattened ball, hollow below for the fingers.
    const cup = new T.Mesh(new T.SphereGeometry(1, 20, 8, 0, Math.PI, 0, Math.PI / 2).scale(.045, .022, .017), pull)
    cup.position.set(x, .729, z + .0125)
    g.add(cup)
    box(g, [x, .75, z + .0125], [.108, .008, .0012], brass)
    for (const s of [-.049, .049]) rod(g, [x + s, .75, z + .012], [x + s, .75, z + .0148], .0032, brass, 8)
    rod(g, [x - .12, .736, z + .012], [x - .12, .736, z + .015], .009, brass, 14)
    box(g, [x - .12, .733, z + .0155], [.0028, .009, .0006], '#0c0906')
    const slip = shelfTag(name, '\u2022', .09)
    slip.position.set(x + .3, .735, z + .015)
    slip.rotation.z = x < 3 ? .03 : -.04
    g.add(slip)
  }
}
