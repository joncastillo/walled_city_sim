import * as T from 'three'
import { box } from '../../../../engine/objects'
import { bicycle } from '../../../../components/street/bicycle'
import { enamel } from '../../../../components/signs/enamel'
import { openShop } from '../../tung-tau-tsuen/shops/open-shop'
import { shopEntry } from '../../tung-tau-tsuen/shops/plan'
import { bikeShop, cycleParking, street } from './plan'

// Hop Kee Cycles, open to South Street. Its placement and fittings are inferred.
export function cycleShop(g: T.Group, wall: T.Material) {
  const { x, west, east } = bikeShop, face = street.south
  const inside = new T.Group()
  inside.position.z = face
  g.add(inside)
  openShop(inside, x, 1, 0)
  const { halfWidth } = shopEntry
  for (const [a, b] of [[west, x - halfWidth - .1], [x + halfWidth + .1, east]])
    if (b > a) box(g, [(a + b) / 2, 1.24, face + .115], [b - a, 2.48, .23], wall)
  box(g, [x, 2.79, face + .115], [east - west, .62, .23], wall)
  for (const s of [-1, 1]) box(g, [x + s * 1.525, 1.24, face + 2.015], [.16, 2.48, 3.57], wall)
  box(g, [x, 2.54, face + 2.015], [3.21, .12, 3.57], wall)
  const sign = enamel('\u{5408}\u{8a18}\u{55ae}\u{8eca}', 1.9, .46, '#e2d5b0', '#1f4a3a', 0, 'HOP KEE CYCLES')
  sign.position.set(x, 2.8, face - .03)
  sign.rotation.y = Math.PI
  g.add(sign)
  // One machine waits outside for its turn on the stand.
  const waiting = bicycle('#342e29', true)
  waiting.position.set((cycleParking.west + cycleParking.east) / 2, 0, cycleParking.north + .3)
  waiting.rotation.y = -.08
  g.add(waiting)
}
