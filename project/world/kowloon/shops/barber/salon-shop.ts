import * as T from 'three'
import { box, light, random, rod, wire } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { wallFinish } from '../../../../materials/wall-finish'
import { hairdresser } from '../../studies/hairdresser'
import { hairTuft } from '../../../../components/props/hair-clippings'
import { doorAircon } from '../../studies/hairdresser/aircon'
import { layout } from '../../studies/hairdresser/layout'
import { salonMirror } from '../../studies/hairdresser/mirror'
import { capping, tiles } from '../../studies/hairdresser/tiles'
import { mosaic } from '../../studies/hairdresser/floor'
import { stripes, towel } from '../../studies/hairdresser/hangers'
import { plasticChair } from '../../../../components/household/plastic-chair'
import { salonBack } from './salon-back'
import { salonAirconAlong, salonDoors } from './salon-doors'
import { salonPlaces } from './salon-places'
import { prop } from './props'
import { flask } from '../../../../components/household/rest-corner'
import { saucer } from '../../../../components/props/toiletries'
import { contact } from '../../../../components/props/roof/contact'
import { galvanised } from '../../../../components/plumbing/wet-kit'

// The hairdresser in the shop on the ground floor of Mei's building: the furnishings from the study, turned so the
// mirror runs along the stair wall, with painted walls over a tiled base as in Greg Girard's 1989 photograph.
export function salonShop(scene: T.Scene, low: boolean, shop: { x: number, z: number, width: number, depth: number }) {
  // 'far' is the wall opposite the mirror.
  const { x, z, width } = shop, depth = layout.depth, far = 2.5
  const g = new T.Group()
  g.name = 'salon-ground-floor'
  scene.add(g)
  const study = hairdresser(0, true)
  study.add(salonMirror(0, 0, low))
  // The study's frontage runs across its width; here that width runs from the street to the back.
  study.rotation.y = -Math.PI / 2
  // Stood a little off the walls, so nothing flat on the study's walls shares a surface with the paint.
  study.scale.z = (width - .016) / layout.width
  study.position.set(x + width / 2, .008, z + depth + .008)
  g.add(study)

  // The day's cut hair, not yet swept, lies in curls round the chairs.
  about(g, 'shop-salon-walls', () => {
    const q = random(517), locks = new T.InstancedMesh(hairTuft(23, 6), new T.MeshStandardMaterial({ color: '#1c130d', roughness: .5 }), 260), spot = new T.Object3D()
    const heaps = Array.from({ length: 6 }, () => [x + .7 + q() * (width - 1.5), z + .75 + q() * 1.1])
    for (let i = 0; i < 260; i++) {
      // Thickest in the middle of each patch, thinning to single pinches, never packed into a ball.
      const [hx, hz] = heaps[i % 6], far = q() ** 1.3 * .36, a = q() * 6.3
      spot.position.set(hx + Math.cos(a) * far, .0085 + q() * .003, hz + Math.sin(a) * far)
      spot.rotation.set((q() - .5) * .12, q() * 6.3, (q() - .5) * .12)
      spot.scale.setScalar(.55 + q() * .7)
      spot.updateMatrix()
      locks.setMatrixAt(i, spot.matrix)
    }
    g.add(locks)
  })

  // His tea things on the counter: the flask the hot water comes in, and the saucer his glass stands on.
  about(g, 'shop-salon-counter', () => {
    const [a, , b] = salonPlaces.tea, dish = saucer(), water = flask()
    // The counter's top: the shelf of the study, raised with it off the floor.
    const top = .891 + study.position.y
    dish.position.set(x + a, top + .0008, z + b)
    water.position.set(x + a - .1, top + .0008, z + b - .108)
    water.rotation.y = -.5
    water.scale.setScalar(.86)
    // Each sits in its own soft shade, as the other things on the counter do.
    g.add(dish, water, contact(.17, .17, .6, [dish.position.x, top + .0004, dish.position.z]),
      contact(.19, .19, .7, [water.position.x, top + .0003, water.position.z]))
  })

  const paint = wallFinish('paint', 41, '#b9a46a', .34)
  about(g, 'shop-salon-walls', () => {
    // A thin coat over the building's walls: paint above, white tile below.
    const skin = (west: number, east: number, north: number, south: number) => {
      const run = Math.max(east - west, south - north)
      box(g, [(west + east) / 2, .455, (north + south) / 2], [east - west, .91, south - north], tiles(run, .91))
      box(g, [(west + east) / 2, 1.79, (north + south) / 2], [east - west, 1.76, south - north], paint)
    }
    const wall = z + far, front = x + width
    skin(x, x + width, z, z + .004)
    // The mirror wall's tile is finished with a capping course, seen at both ends of the counter and just above it.
    const rail = capping(width)
    rail.position.set(x, .909, z + .004)
    g.add(rail)
    skin(x, x + .004, z, wall)
    skin(x, x + .7, wall - .004, wall)
    skin(x + 1.45, x + 2.4, wall - .004, wall)
    skin(x + 3.2, front, wall - .004, wall)
    // A painted ceiling under the bare slab of the floor above (study-9).
    box(g, [(x + front) / 2, layout.ceiling + .008, (z + wall) / 2], [width, .016, wall - z], wallFinish('paint', 43, '#c9c0a0', .6))
    skin(front - .004, front, z, z + .48)
    skin(front - .004, front, z + 1.28, wall)
    // One mosaic floor over the salon and on into the storage, stopping at the walls.
    const floor = (west: number, east: number, north: number, south: number) =>
      box(g, [(west + east) / 2, .003, (north + south) / 2], [east - west, .01, south - north], mosaic(east - west, south - north))
    floor(x, front, z, wall + .1)
    floor(x + 1.95, front, wall + .1, z + shop.depth)
  })
  // The opposite-angle photo shows a shampoo chair under the water heater, along the wall behind the barber.
  const washWall = z + far - .01, heaterX = x + 1.72
  prop(g, 'shampoo', x + 2.28, .008, washWall, Math.PI, 'shop-basin')
  prop(g, 'heater', heaterX, 1.58, washWall, Math.PI, 'shop-basin')
  about(g, 'shop-basin', () => {
    const pipe = galvanised(), back = washWall - .03
    for (const [offset, drop] of [[.08, .36], [-.01, .84], [-.09, .75]] as const) {
      const at = heaterX + offset
      rod(g, [at, 1.285, back], [at, drop, back], .011, pipe)
      box(g, [at, 1.14, back + .016], [.035, .021, .032], pipe)
      rod(g, [at, drop, back], [at, drop, washWall + .005], .011, pipe)
    }
  })
  const seat = plasticChair('#517d75')
  seat.position.set(x + 3.45, .008, z + 2.25)
  seat.rotation.y = Math.PI - .12
  about(g, 'shop-waiting-chairs', () => g.add(seat))
  salonBack(g, x, z)
  salonDoors(g, x, z, width)
  // The towel on the doorway pier is visible directly in study-9, separate from the reflected row.
  about(g, 'shop-drying-towels', () => {
    const wall = x + width - .004, track = z + salonAirconAlong + .19
    rod(g, [wall, 2.27, track], [wall - .055, 2.27, track], .006, '#8d8d85', 8)
    towel(g, stripes('door'), [wall - .055, 2.24, track], -Math.PI / 2, .46, 11)
  })
  const air = new T.Group()
  doorAircon(air, 0, true)
  air.position.set(x + width, 0, z + salonAirconAlong - (layout.entryStart + layout.entryEnd) / 2)
  about(g, 'shop-aircon', () => g.add(air))
  about(g, 'shop-power-cables', () => {
    const wall = x + width - .055
    for (const [height, colour] of [[2.54, '#393834'], [2.6, '#62615a']] as const) {
      wire(g, [[wall, layout.ceiling, z + .29], [wall, height + .025, z + .29],
        [wall, height, z + .36], [wall, height, z + salonAirconAlong - .18]], .009, colour)
      for (const along of [.45, .72, .99]) box(g, [wall + .006, height, z + along], [.019, .028, .022], '#77736a')
    }
  })
  light(g, [x + width / 2, 2.3, z + 1.1], '#ffe6bd', 3.2, 3.6)
  for (const along of [1, 2.9]) light(g, [x + along, 2.3, z + 3.7], '#dfe8ee', 1.1, 2.4)
  return g
}
