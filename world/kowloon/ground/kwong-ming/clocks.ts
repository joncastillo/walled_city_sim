import * as T from 'three'
import { wallClock, type ClockStyle } from '../../../../components/household/wall-clock'
import { lightFromShops } from './probes'
import { tag } from '../../../../engine/tag'
import { repairShift } from './plan'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'

// Inferred placements: [style, colour, x, y, z, yaw].
const places: [ClockStyle, string, number, number, number, number][] = [
  // Keung's hangs above the vegetable stand, where the counter can read it.
  ['round', '#a8322a', 5.62, 1.98, 1.66, Math.PI],
   ['round', '#2f6f63', 6.885, 2.25, -1.25, -Math.PI / 2],
  // The repair stall hangs its finished work behind the bench.
  ['square', '#b8ad94', 2.42, 2.02, -5.306 + repairShift, 0], ['round', '#d9d2bd', 2.8, 1.72, -5.306 + repairShift, 0], ['square', '#8e3128', 2.95, 2.24, -5.306 + repairShift, 0],
  ['round', '#2d4f7c', 3.2, 1.83, -5.306 + repairShift, 0], ['round', '#e0dac8', 3.6, 2.06, -5.306 + repairShift, 0], ['round', '#b5652a', 2.39, 1.53, -5.306 + repairShift, 0],
  ['square', '#4d6670', 4.15, 2.28, -5.306 + repairShift, 0], ['round', '#39393a', 3.52, 1.53, -5.306 + repairShift, 0],
]

export function clocks(scene: T.Scene) {
  for (const [i, [style, color, x, y, z, yaw]] of places.entries()) {
    const clock = wallClock(style, color)
    clock.position.set(x, y, z)
    clock.rotation.y = yaw
    if (i) lightFromShops(clock)
    if (z >= -5) {
      // A soft shade under the case seats the shop clock on its wall.
      const shade = contactShadow(.46, .46, 0)
      shade.rotation.x = 0
      shade.position.set(.008, -.03, .002)
      clock.add(shade)
    }
    // Each clock is tagged with its own room: the finished work behind the repair bench, the shops.
    scene.add(tag(clock, z < -5 ? 'clock' : 'shop-wall-clock'))
  }
}
