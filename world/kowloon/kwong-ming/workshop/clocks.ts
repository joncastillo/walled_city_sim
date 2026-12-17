import * as T from 'three'
import { wallClock, type ClockStyle } from '../../../../components/household/wall-clock'
import { lightFromShops } from './probes'
import { homeY } from './upper/plan'

// Inferred placements: [style, colour, x, y, z, yaw].
const places: [ClockStyle, string, number, number, number, number][] = [
  ['round', '#a8322a', 5.112, 2.33, 2.1, -Math.PI / 2],
  ['sunburst', '#b98f3e', -2.45, 2.02, .232, 0],
  ['round', '#2f6f63', 4.5, 2.02, -.69, Math.PI],
  ['pendulum', '#5b3018', -10.33, homeY + 1.82, -2.252, Math.PI],
]

export function clocks(scene: T.Scene) {
  for (const [i, [style, color, x, y, z, yaw]] of places.entries()) {
    const clock = wallClock(style, color)
    clock.position.set(x, y, z)
    clock.rotation.y = yaw
    if (i) lightFromShops(clock)
    scene.add(clock)
  }
}
