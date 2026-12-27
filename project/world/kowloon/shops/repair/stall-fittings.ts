import * as T from 'three'
import { hungTube } from '../../../../components/household/hung-tube'
import { wallCalendar } from '../../../../components/household/wall-calendar'
import { repairPrices } from '../../../../components/signs/repair-prices'
import { box, random, rod, wire, type XYZ } from '../../../../../engine/objects'
import { noodleBay } from '../shared/workshop-plan'

// The batten over the middle of the stall, hung from the slab on its wires.
export function stallLight(g: T.Group, glow: number) {
  const tube = hungTube(1.2, glow * .6, .4)
  tube.position.set(3.4, 2.6, -4.4)
  tube.rotation.y = Math.PI / 2
  g.add(tube)
}

// The price card and a rice shop's calendar by the door, and the wiring a repairer strings up over the years:
// a junction box by the batten, mains flex down to the bench's switch board and aerial leads under the slab.
export function stallWiring(g: T.Group) {
  const r = random(4463), wall = noodleBay.inner + .012
  for (const [piece, z, y] of [[repairPrices(), -3.67, 1.68], [wallCalendar(3), -3.31, 1.5]] as const) {
    piece.position.set(wall, y, z)
    piece.rotation.y = Math.PI / 2
    g.add(piece)
  }
  box(g, [2.66, 2.962, -4.5], [.09, .045, .09], '#cfc8b4')
  rod(g, [2.66, 2.93, -4.5], [2.66, 2.94, -4.5], .036, '#b9b29e', 18)
  const run = (points: XYZ[], radius: number, tone: string) => wire(g, points, radius, tone)
  run([[2.66, 2.96, -4.5], [2.75, 2.92, -4.46], [2.82, 2.79, -4.41], [2.8, 2.66, -4.4]], .0045, '#d8d2bf')
  run([[2.62, 2.965, -4.52], [2.3, 2.95, -4.9], [2.5, 2.93, -5.29], [3.6, 2.9, -5.3], [4.6, 2.86, -5.3], [4.69, 2.3, -5.312], [4.66, 1.7, -5.3], [4.66, 1.18, -5.31]], .0052, '#1c1a17')
  for (const [x, y] of [[2.9, 2.915], [3.6, 2.9], [4.3, 2.872]]) box(g, [x, y, -5.308], [.016, .026, .016], '#8a857a')
  // Loose aerial leads looped from nail to nail along the top of the clock wall.
  for (const [i, tone] of ['#7c2a20', '#c7bb9b', '#2a2724'].entries()) {
    const points: XYZ[] = []
    for (let k = 0; k <= 8; k++) points.push([2.0 + k * .39, 2.78 - i * .045 - (k % 2) * (.05 + r() * .09), -5.306 + i * .004])
    run(points, .0032, tone)
    for (let k = 0; k <= 8; k += 2) rod(g, [points[k][0], points[k][1], -5.325], [points[k][0], points[k][1], -5.29], .0035, '#5a3d28', 6)
  }
}
