import * as T from 'three'
import { shopFinish } from '../../../materials/shop-finish'

// A painted cast iron rainwater pipe in 1.5 m lengths, with a socket at each joint and a two-eared clip under it.
// Metres. The pivot is the middle of the pipe's foot; it runs up +y and its wall is towards `wall` on z.
export function downpipe(height: number, radius = .04, wall = -1) {
  const g = new T.Group(), iron = shopFinish('castiron', .55, .3, '#e8e0d8', 2)
  const turned = (top: number, bottom: number, length: number, y: number, sides = 16) => {
    const geometry = new T.CylinderGeometry(top, bottom, length, sides, 1, false)
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * radius * 12, uv.getY(i) * length * 2.5 + y * 2.5)
    const mesh = new T.Mesh(geometry, iron)
    mesh.position.y = y
    g.add(mesh)
  }
  turned(radius, radius, height, height / 2)
  for (let y = .35; y < height - .1; y += 1.5) {
    turned(radius * 1.3, radius * 1.3, radius * 1.6, y)
    turned(radius * 1.42, radius * 1.42, radius * .35, y + radius * .8)
    turned(radius * 1.14, radius * 1.14, .028, y - radius * 1.6)
    const ears = new T.Mesh(new T.BoxGeometry(radius * 3.6, .022, .006), iron)
    ears.position.set(0, y - radius * 1.6, wall * radius * .95)
    g.add(ears)
    for (const side of [-1, 1]) {
      const bolt = new T.Mesh(new T.SphereGeometry(.007, 8, 6), iron)
      bolt.position.set(side * radius * 1.55, y - radius * 1.6, wall * radius * .95 - wall * .004)
      g.add(bolt)
    }
  }
  return g
}
