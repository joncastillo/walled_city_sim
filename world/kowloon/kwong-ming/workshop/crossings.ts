import { home } from './home'
import * as T from 'three'
import { box, light, rod } from '../../../../engine/objects'
import { worn } from '../../../../materials/surfaces'
import { crossings, crossReach, halfWidth, laneStart, northExit, wallDepth } from './map'
import { outdoor } from '../../south/walk'
import { street } from '../../south/walk/plan'

export function junctions(shell: T.Group, scene: T.Scene, wall: T.Material) {
  const floor = worn('paving', 12)
  floor.map!.repeat.x = 5
  const metal = worn('shutter', 11)
  for (const { at } of crossings) {
    const south = at.z === laneStart
    const sign = south ? 1 : -1
    const far = at.z + sign * halfWidth
    box(shell, [0, south ? -0.04 : -0.045, at.z], [2 * street.west, 0.08, 2 * halfWidth], floor)
    box(shell, [0, 3.25, at.z], [2 * street.west, 0.14, 2 * halfWidth], wall)
    for (const s of [-1, 1]) {
      box(shell, [5.25 * s, 1.6, at.z - sign * (halfWidth + wallDepth / 2)], [7.5, 3.2, wallDepth], wall)
      const jamb = south ? 2.07 : 1.7
      box(shell, [(s * (9 + jamb)) / 2, 1.6, far + sign * 0.1], [9 - jamb, 3.2, 0.2], metal)
      rod(shell, [s * 1.65, 0, far], [s * 1.65, 3.2, far], 0.068, '#524433')
      if (!south || s < 0)
        box(shell, [s * (crossReach + 2), 1.6, at.z], [0.14, 3.2, 2 * halfWidth], wall)
    }
    if (south) {
      home(shell, scene)
      outdoor(shell, scene)
      light(scene, [0, 2.1, at.z], '#ffca82', 2.5, 3)
    }
  }
  const run = 6.1
  const mid = northExit - run / 2
  const continuation = floor.clone()
  continuation.map = floor.map!.clone()
  continuation.map.repeat.set(1, run / 3)
  box(shell, [0, -0.045, mid], [3, 0.08, run], continuation)
  for (const s of [-1, 1]) box(shell, [s * 1.6, 1.6, mid], [0.2, 3.2, run], wall)
  box(shell, [0, 1.6, northExit - run - 0.1], [3, 3.2, 0.2], metal)
}
