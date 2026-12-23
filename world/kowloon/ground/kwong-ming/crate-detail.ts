import type * as T from 'three'
import { random, rod } from '../../../../engine/objects'

// What two stacked produce crates show close to: nail heads at every slat end, iron strap on the corners and
// a few empty bottles left standing in the top one. at is the footprint [west, east, north, south].
export function crateDetail(g: T.Group, [a, b, c, d]: readonly number[], top: number) {
  const nail = '#77716a', strap = '#4a4038', r = random(62)
  for (const level of [0, 1]) {
    const base = level * .34
    for (const y of [.078, .151, .224, .295]) for (const x of [a, b]) for (const z of [c + .037, d - .037]) {
      const out = x === a ? -1 : 1
      rod(g, [x - out * .003, base + y, z], [x + out * .0035, base + y + .001, z], .0055, nail, 8)
      const end = z < (c + d) / 2 ? c : d, side = end === c ? -1 : 1, nx = x - out * .037
      rod(g, [nx, base + y, end - side * .003], [nx, base + y, end + side * .0035], .0055, nail, 8)
    }
    for (const x of [a, b]) for (const z of [c, d]) {
      const ox = x === a ? -.002 : .002, oz = z === c ? -.002 : .002
      rod(g, [x + ox, base + .04, z + oz], [x + ox, base + .33, z + oz], .006, strap, 6)
    }
  }
  const floor = top - .34 + .058
  for (let i = 0; i < 6; i++) {
    const x = a + .09 + (i % 2) * (b - a - .19) + (r() - .5) * .03, z = c + .11 + Math.floor(i / 2) * (d - c - .22) / 2
    const glass = ['#2f5a42', '#6a4a22', '#8aa79c'][i % 3], tall = .2 + r() * .05
    rod(g, [x, floor, z], [x, floor + tall, z], .033, glass, 16)
    rod(g, [x, floor + tall, z], [x, floor + tall + .035, z], .02, glass, 12)
    rod(g, [x, floor + tall + .035, z], [x, floor + tall + .085, z], .012, glass, 10)
    rod(g, [x, floor + tall + .085, z], [x, floor + tall + .093, z], .015, strap, 10)
  }
}
