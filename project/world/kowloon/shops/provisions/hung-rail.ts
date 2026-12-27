import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'
import { bikeSteel } from '../../../../materials/shop-metal'

// A steel tube hung from the ceiling on two bolted straps, with end caps and spare hooks.
export function hungRail(g: T.Group, x: number, y: number, from: number, to: number, ceiling: number) {
  const steel = bikeSteel()
  rod(g, [x, y, from], [x, y, to], .021, steel, 16)
  for (const z of [from, to]) rod(g, [x, y, z - .008], [x, y, z + .008], .026, steel, 16)
  for (const z of [from + .09, to - .09]) {
    box(g, [x, (y + ceiling) / 2, z], [.006, ceiling - y, .028], steel)
    box(g, [x, ceiling - .004, z], [.085, .008, .05], steel)
    for (const side of [-.028, .028]) rod(g, [x + side, ceiling - .016, z], [x + side, ceiling - .006, z], .0075, steel, 6)
    const collar = new T.Mesh(new T.TorusGeometry(.025, .005, 8, 20), steel)
    collar.position.set(x, y, z)
    g.add(collar)
  }
  for (const z of [from + .2, from + .52, to - .38, to - .2]) wire(g,
    [[x - .012, y + .022, z], [x + .02, y + .018, z], [x + .027, y - .02, z], [x + .004, y - .06, z], [x + .012, y - .09, z], [x + .032, y - .078, z]], .0035, steel)
}
