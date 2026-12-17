import { storage } from './storage'
import { supplies, magazines } from './supplies'
import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { layout } from './layout'

import { nickel } from './chair'
import { canvasMap } from '../../../../materials/canvas-map'

export { dryer } from './hood'

export function station(g: T.Group) {
  const x = -layout.depth + layout.shelfDepth / 2
  const rng = random(41)
  const grain = canvasMap(512, 128, (c) => {
    c.fillStyle = '#604935'
    c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 275; i++) {
      const x = rng() * 512
      const y = rng() * 128
      c.fillStyle = i % 4 ? '#a1805935' : '#3c271f6c'
      c.fillRect(x, y, 16 + rng() * 144, 0.4 + rng() * 2)
    }
  })
  const wood = new T.MeshPhongMaterial({ map: grain, specular: 0x251d17, shininess: 22 })
  wood.name = 'salon oak'
  for (const y of [0.59, 0.875]) {
    const shelf = box(g, [x, y, 0], [layout.shelfDepth, 0.032, 3.24], wood)
    const p = shelf.geometry.attributes.position, uv = shelf.geometry.attributes.uv
    for (let i=0;i<p.count;i++) uv.setXY(i,p.getZ(i)/1.8,p.getX(i)/1.8+p.getY(i))
  }
  for (const z of [-1.6, -0.79, 0, 0.79, 1.6])
    box(g, [x, 0.732, z], [layout.shelfDepth - 0.01, 0.251, 0.028], wood)
  box(g, [x-.15,.732,0], [.02,.252,3.16], '#39251d')
  box(g, [x+.166,.875,0], [.006,.021,3.231], '#a88056')
  storage(g, wood)
  magazines(g, x)
  supplies(g, x)
  box(g, [x + 0.038, 0.914, 0.69], [0.135, 0.049, 0.069], '#302c25').rotation.y = 0.16
  box(g, [x + 0.108, 0.928, 0.676], [0.048, 0.022, 0.072], nickel).rotation.y = 0.16
}
