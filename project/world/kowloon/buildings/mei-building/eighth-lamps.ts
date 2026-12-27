// The 8/F landing's tube and the old resident's: always on, as nothing on this floor switches them.
import type { Lamp } from './lights'
import { floorY, inner, stair } from './plan'

const y = floorY(9) - .34, ceiling = floorY(9) - .2, north = stair.south + .12
export const eighthLamps: Lamp[] = [
  { at: [inner.east - 1.75, y, north + .72], ceiling, length: .55, kind: 'tube', place: 'room' },
  { at: [inner.west + 1.65, y, north + 2.3], ceiling, length: .9, kind: 'tube', place: 'room' },
]
