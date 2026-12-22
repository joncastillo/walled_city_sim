import { sections } from '../../shops/shared/said'
import { reclaimed } from '../../../../materials/reclaimed'
import { storage } from './storage'
import { supplies, magazines } from './supplies'
import * as T from 'three'
import { box } from '../../../../engine/objects'
import { layout } from './layout'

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
  box(g, [x-.15,.732,0], [.02,.252,3.16], '#39251d')
  box(g, [x+.166,.875,0], [.006,.021,3.231], '#a88056')
  const said = sections(g)
  if (cupboard) storage(g, wood)
  said('shop-salon-cupboard')
  magazines(g, x)
  said('shop-magazines')
  supplies(g, x)
  said('shop-salon-counter')
  box(g, [x + 0.038, 0.914, 0.69], [0.135, 0.049, 0.069], '#302c25').rotation.y = 0.16
  box(g, [x + 0.108, 0.928, 0.676], [0.048, 0.022, 0.072], nickel).rotation.y = 0.16
}
