import * as T from 'three'
import { hairCurler } from '../../../../components/props/hair-curler'

// Dimensions in metres. The end collars carry the load, with each higher
// roller resting between the two below it.
export function rollerStack(parent: T.Group, x: number, floor: number, z: number, turn: number,
  radius: number, length: number, base: number, count: number, colour: () => string) {
  const rim = radius * 1.13
  const pitch = 2 * rim + .001
  const rise = Math.sqrt(4 * rim * rim - pitch * pitch / 4)
  for (let layer = 0; layer < base && count > 0; layer++) {
    const width = base - layer
    for (let i = 0; i < width && count > 0; i++, count--) {
      const offset = (i - (width - 1) / 2) * pitch
      const roller = hairCurler(colour(), length, radius)
      roller.position.set(x + offset * Math.sin(turn), floor + rim + layer * rise + .0001, z + offset * Math.cos(turn))
      roller.rotation.y = turn
      parent.add(roller)
    }
  }
}
