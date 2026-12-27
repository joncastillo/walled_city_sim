import * as T from 'three'
import { brokenEdge } from '../../../../../components/architecture/cage-balcony/shapes'
import { box, random, rod } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { reclaimed } from '../../../../../materials/reclaimed'
import { scan } from '../../../../../materials/scans'

// Wear on the way into the passage: angle iron on the knocked corners, brick showing where the render has
// fallen at the foot, a timber lintel board and the screw heads that held old signs. `outer` is half the opening.
export function mouthWear(g: T.Group, outer: number, render: T.Material) {
  const edge = brokenEdge(false)
  const r = random(2203), iron = aged('#54463a')
  const clays = ['#6e4534', '#57362b', '#7a5c4a'].map(color => new T.MeshStandardMaterial({ ...scan('cracked_concrete_wall'), color, roughness: .95 }))
  const mortar = new T.MeshStandardMaterial({ color: '#615c52', roughness: 1 })
  for (const side of [-1, 1]) {
    box(g, [side * (outer + .022), .62, .004], [.044, 1.24, .008], iron)
    box(g, [side * (outer - .002), .62, -.02], [.008, 1.24, .044], iron)
    for (const y of [.1, .62, 1.14]) rod(g, [side * (outer + .024), y, .008], [side * (outer + .024), y, .016], .01, iron, 6)
    // A ragged patch of bare bonded brickwork.
    const courses = 7 + Math.floor(r() * 4)
    for (let row = 0; row < courses; row++) {
      const reach = (.3 - row * .024) * (.3 + r() * .8), y = .034 + row * .068
      box(g, [side * (outer + .05 + reach / 2), y + .002, .002], [reach, .07, .004], mortar)
      for (let x = 0, first = row % 2 ? .095 : .195; x + .03 < reach; x += first + .006, first = .195) {
        const long = Math.min(first, reach - x)
        box(g, [side * (outer + .05 + x + long / 2), y, .006 + r() * .006], [long - .008, .056, .012], clays[Math.floor(r() * 3)])
      }
      // The torn edge of the render stands proud over the end of each course.
      for (let k = 0; k < 2; k++) {
        const flake = new T.Mesh(edge, render)
        flake.position.set(side * (outer + .05 + reach + (r() - .4) * .05), y + (k - .5) * .03, .006)
        flake.scale.set(.05 + r() * .06, .045 + r() * .045, .012)
        flake.rotation.z = r() * 6
        g.add(flake)
      }
    }
  }
  // The head of the opening is finished with a weathered board, nailed up crooked.
  const board = box(g, [0, 2.79, .012], [2 * outer + .24, .11, .024], reclaimed(3))
  board.rotation.z = .006
  for (let x = -outer; x <= outer + .01; x += outer / 2) rod(g, [x, 2.79 + (r() - .5) * .05, .022], [x, 2.79, .031], .008, iron, 6)
  for (let i = 0; i < 14; i++) {
    const side = r() < .5 ? -1 : 1, x = side * (outer + .08 + r() * .26), y = 1.4 + r() * 1.5
    rod(g, [x, y, -.002], [x, y, .012 + r() * .02], .006, iron, 6)
  }
}
