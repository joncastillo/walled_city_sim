import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { laneEnd, laneStart } from './map'

const junctions = [[laneStart, 1], [laneEnd, -1]]
const slab = 3.18

export function pipeReturns(g: T.Group, position: T.Vector3, radius: number, color: string) {
  const { x, y } = position
  const sleeve = aged('#635345')
  for (const [z, sign] of junctions) {
    const bend = z + sign * 0.19
    wire(g, [[x, y, z], [x, y, z + sign * 0.09], [x, y + 0.03, z + sign * 0.16],
      [x, y + 0.1, bend], [x, slab + 0.035, bend]], radius, aged(color))
    rod(g, [x, y, z - sign * 0.022], [x, y, z + sign * 0.04], radius * 1.2, sleeve, 14)
    rod(g, [x, slab - 0.035, bend], [x, slab + 0.01, bend], radius * 1.4, sleeve, 14)
  }
}

export const trunkX = 1.43
export const trunkY = 2.7

export function cableEnds(g: T.Group, supports: number[]) {
  const steel = aged('#665e4d')
  const jacket = aged('#3c423c')
  for (const side of [-1, 1]) {
    const x = side * trunkX
    rod(g, [x, trunkY, laneEnd - 0.44], [x, trunkY, laneStart + 0.44], 0.033, jacket)
    for (let z = laneEnd + 0.65; z < laneStart; z += 1.7) {
      rod(g, [x, trunkY, z - 0.024], [x, trunkY, z + 0.024], 0.042, steel)
      rod(g, [x, trunkY, z], [x, 3.32, z], 0.009, steel, 6)
    }
    for (const [z, sign] of junctions) {
      const end = z + sign * 0.44
      const near = side * 1.25
      const inner = supports.find(x => Math.sign(x) === side && Math.abs(x) < 1)!
      rod(g, [inner, 2.642, end], [near, 2.642, end], 0.039, jacket)
      wire(g, [[near, 2.642, end], [side * 1.37, 2.65, end], [x, trunkY, end],
        [x, 2.87, end], [x, slab + 0.02, end]], 0.034, jacket)
      for (const bx of [inner, near]) {
        box(g, [bx, 2.65, end], [0.224, 0.148, 0.165], steel)
        box(g, [bx, 2.574, end], [0.198, 0.014, 0.14], jacket)
        rod(g, [bx, 2.72, end], [bx, slab + 0.01, end], 0.013, steel, 8)
      }
    }
  }
}
