import * as T from 'three'
import { box, light } from '../../../../engine/objects'
import { about } from '../../../../engine/tag'
import { wallFinish } from '../../../../materials/wall-finish'
import { building } from '../../mei-building'
import { hairdresser } from '../../studies/hairdresser'
import { doorAircon } from '../../studies/hairdresser/aircon'
import { layout } from '../../studies/hairdresser/layout'
import { salonMirror } from '../../studies/hairdresser/mirror'
import { tiles } from '../../studies/hairdresser/tiles'

// The hairdresser in the shop on the ground floor of Mei's building: the furnishings from the study, turned so the
// mirror runs along the stair wall, with painted walls over a tiled base as in Greg Girard's 1989 photograph.
export function salonShop(scene: T.Scene, low: boolean) {
  const { x, z, width } = building.shop, depth = layout.depth
  const g = new T.Group()
  scene.add(g)
  const study = hairdresser(0, true)
  study.add(salonMirror(0, 0, low))
  // The study's frontage runs across its width; here that width runs from the street to the back.
  study.rotation.y = -Math.PI / 2
  study.scale.z = width / layout.width
  study.position.set(x + width / 2, .008, z + depth)
  g.add(study)

  const paint = wallFinish('paint', 41, '#b9a46a', .34)
  about(g, 'shop-salon-walls', () => {
    // A thin coat over the building's walls: paint above, white tile below.
    const skin = (west: number, east: number, north: number, south: number) => {
      const run = Math.max(east - west, south - north)
      box(g, [(west + east) / 2, .46, (north + south) / 2], [east - west, .91, south - north], tiles(run, .91))
      box(g, [(west + east) / 2, 1.79, (north + south) / 2], [east - west, 1.76, south - north], paint)
    }
    const wall = z + depth, front = x + width
    skin(x, x + width, z, z + .006)
    skin(x, x + .006, z, wall)
    skin(x, x + .5, wall - .006, wall)
    skin(x + 1.15, front, wall - .006, wall)
    skin(front - .006, front, z, z + .48)
    skin(front - .006, front, z + 1.28, wall)
    // The striped curtain to the back, drawn most of the way aside.
    for (let i = 0; i < 5; i++)
      box(g, [x + .53 + i * .045, 1.03, wall + .05 + (i % 2) * .03], [.05, 2.0, .012], i % 2 ? '#7a6a3c' : '#8a3a2a')
  })
  const air = new T.Group()
  doorAircon(air, 0)
  air.position.set(x + width, 0, z + .88 - (layout.entryStart + layout.entryEnd) / 2)
  about(g, 'shop-aircon', () => g.add(air))
  light(g, [x + width / 2, 2.3, z + 1.1], '#ffe6bd', 3.2, 3.6)
}
