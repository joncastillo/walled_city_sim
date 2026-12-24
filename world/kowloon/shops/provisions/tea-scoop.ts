import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'

// The tea is weighed out loose: a bamboo scoop and dry leaves spilt on the counter.
export function teaScoop(g: T.Group, top: number) {
  const r = random(4127)
  // A bamboo scoop left across the caddy lid.
  rod(g, [2.79, top + .258, 1.345], [2.838, top + .26, 1.372], .0105, '#b79456', 10)
  rod(g, [2.838, top + .26, 1.372], [2.885, top + .254, 1.398], .0045, '#9a7a40', 8)
  const leaf = ['#4f6a2c', '#6a7a34', '#394a20'].map(color => new T.MeshLambertMaterial({ color }))
  for (let i = 0; i < 90; i++) {
    const piece = new T.Mesh(new T.BoxGeometry(.012, .0022, .0028), leaf[i % 3])
    const a = r() * 6.3, d = r() ** 1.4 * .04
    // Spilt at the caddy's foot, with a few in the scoop.
    if (i < 14) piece.position.set(2.79 + d * .35, top + .268, 1.345 + d * .2)
    else piece.position.set(2.92 + Math.cos(a) * d * .7, top + .0012 + r() * .002, 1.29 + Math.sin(a) * d * .6)
    piece.rotation.set(r() - .5, r() * 3, r() - .5)
    g.add(piece)
  }
}
