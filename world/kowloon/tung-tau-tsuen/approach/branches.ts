import * as T from 'three'
import { box, glow, light, rod } from '../../../../engine/objects'
import { gateHalfWidth } from '../shops/plan'
import type { branches } from './plan'

type Branch = typeof branches[number]

export function sideLane(parent: T.Group, scene: T.Scene, branch: Branch, originZ: number,
  wall: T.Material, floor: T.Material, shutter: T.Material) {
  const { side, length, slope, z, half, x } = branch
  const lane = new T.Group()
  lane.matrixAutoUpdate = false
  lane.matrix.makeTranslation(side * gateHalfWidth, 0, z - originZ)
  lane.matrix.elements[0] = side
  lane.matrix.elements[10] = side
  lane.matrix.elements[2] = slope
  parent.add(lane)
  const mid = length / 2
  box(lane, [mid, -.05, 0], [length, .1, 2 * half], floor)
  for (const side of [-1, 1])
    box(lane, [mid, 8.4, side*(half+.08)], [length, 12, .16], wall)
  box(lane, [length + .08, 1.19, 0], [.16, 2.38, 2 * half], shutter)
  const count = Math.ceil(length / 2.65)
  const bay = length / count
  for (const edge of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const pos = (i + .5) * bay
      box(lane, [pos, 1.2, edge * (half + .08)], [bay, 2.4, .16], wall)
      if ((i + edge + count) % 3 === 0)
        box(lane, [pos, 1, edge * (half - .02)], [bay * .68, 2, .04], shutter)
    }
    rod(lane, [0, 2.24, edge * .49], [length, 2.24, edge * .49], .036, '#665043')
  }
  const lamp = glow('#ffe7b4', 3)
  for (let d = 1.65; d < length; d += 5) {
    box(lane, [d, 2.38, 0], [.048,.08,2*half], '#47443a')
    rod(lane, [d, 2.32, -.31], [d, 2.32, .31], .024, lamp)
  }
  light(scene, [x + (side + branch.shear * slope) * 1.65, 2.07, z + slope * 1.65], '#ffcd95', 3.8, 6)
}
