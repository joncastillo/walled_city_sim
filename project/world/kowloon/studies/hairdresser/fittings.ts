import { sections } from '../../shops/shared/said'
import { reclaimed } from '../../../../materials/reclaimed'
import { storage } from './storage'
import { supplies, magazines } from './supplies'
import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
import { layout } from './layout'
import { clipper } from '../../../../components/props/barber-tools'
import { shopFinish } from '../../../../materials/shop-finish'

import { nickel } from './chair'

export { dryer } from './hood'

export function station(g: T.Group, cupboard = true) {
  const x = -layout.depth + layout.shelfDepth / 2
  const wood = reclaimed(1)
  for (const y of [0.59, 0.875]) {
    const shelf = box(g, [x, y, 0], [layout.shelfDepth, 0.032, 3.24], wood)
    const p = shelf.geometry.attributes.position, uv = shelf.geometry.attributes.uv
    for (let i=0;i<p.count;i++) uv.setXY(i,p.getZ(i)/1.8,p.getX(i)/1.8+p.getY(i))
  }
  for (const z of [-1.6, -0.79, 0, 0.79, 1.6])
    box(g, [x, 0.732, z], [layout.shelfDepth - 0.01, 0.251, 0.028], wood)
  box(g, [x-.15,.732,0], [.02,.252,3.16], shopFinish('rosewood', .55, 0, '#6e5446', .5))
  // A brass wearing strip along the front edge, screwed every half metre.
  box(g, [x+.166,.875,0], [.006,.021,3.231], shopFinish('oldbrass', .38, .8))
  for (let z = -1.55; z < 1.6; z += .516) rod(g, [x+.168,.875,z], [x+.1705,.875,z], .0045, nickel, 10)
  // Iron brackets screwed to the wall under each upright carry the two shelves. Inferred.
  const iron = shopFinish('tinplate', .62, .5, '#6a5646', .5), wall = -layout.depth
  for (const z of [-1.6, -0.79, 0, 0.79, 1.6]) {
    box(g, [wall + .003, .49, z], [.006, .17, .028], iron)
    box(g, [wall + .141, .571, z], [.282, .006, .022], iron)
    rod(g, [wall + .008, .42, z], [wall + .262, .566, z], .007, iron, 8)
    for (const y of [.44, .545]) rod(g, [wall + .005, y, z], [wall + .0095, y, z], .006, nickel, 8)
  }
  const said = sections(g)
  if (cupboard) storage(g, wood)
  said('shop-salon-cupboard')
  magazines(g, x)
  said('shop-magazines')
  supplies(g, x)
  said('shop-salon-counter')
  // A second clipper, without its flex, kept by the mirror.
  const spare = clipper()
  spare.position.set(x + .04, .891, .69)
  spare.rotation.y = .16
  g.add(spare)
}
