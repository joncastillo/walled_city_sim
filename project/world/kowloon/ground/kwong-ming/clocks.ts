import * as T from 'three'
import { wallClock, type ClockStyle } from '../../../../components/household/wall-clock'
import { lightFromShops } from './probes'
import { tag } from '../../../../../engine/tag'
import { repairShift } from './plan'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'

// Inferred placements: [style, colour, x, y, z, yaw].
const bench = -5.306 + repairShift
const places: [ClockStyle, string, number, number, number, number][] = [
  // Keung's hangs above the vegetable stand, where the counter can read it.
  ['round', '#a8322a', 5.62, 1.98, 1.66, Math.PI],
  ['round', '#2f6f63', 6.885, 2.25, -1.25, -Math.PI / 2],
  // The repair stall hangs its finished work behind the bench, clear of the stopped clocks still to be mended.
  ['square', '#b8ad94', 2.44, 2.22, bench, 0], ['round', '#d9d2bd', 2.84, 2.25, bench, 0], ['square', '#8e3128', 3.25, 2.21, bench, 0],
  ['round', '#2d4f7c', 3.66, 2.25, bench, 0], ['square', '#4d6670', 4.08, 2.2, bench, 0], ['round', '#e0dac8', 2.74, 1.79, bench, 0],
  ['round', '#b5652a', 3.71, 1.8, bench, 0], ['round', '#39393a', 3.06, 1.66, bench, 0],
]

export function clocks(scene: T.Scene) {
  for (const [i, [style, color, x, y, z, yaw]] of places.entries()) {
    // Mended clocks are set by hand, so each is a minute or two out from its neighbour.
    const clock = wallClock(style, color, { drift: (i * 7) % 5 - 2 })
    clock.position.set(x, y, z)
    clock.rotation.y = yaw
    if (i) lightFromShops(clock)
    // A soft shade under the case seats each clock on its wall.
    const shade = contactShadow(.46, .46, 0)
    shade.rotation.x = 0
    shade.position.set(.008, -.03, .002)
    clock.add(shade)
    // Each clock is tagged with its own room: the finished work behind the repair bench, the shops.
    scene.add(tag(clock, z < -5 ? 'clock' : 'shop-wall-clock'))
  }
}
