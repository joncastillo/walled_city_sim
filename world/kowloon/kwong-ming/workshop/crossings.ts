import { home } from './home'
import * as T from 'three'
import { box, light, rod } from '../../../../engine/objects'
import { worn } from '../../../../materials/surfaces'
import { crossings, halfWidth, laneStart, wallDepth } from './map'
import { outdoor } from '../../south/walk'
import { street } from '../../south/walk/plan'

export function junctions(shell: T.Group, scene: T.Scene, wall: T.Material) {
  const floor = worn('paving', 12)
  floor.map!.repeat.x = 5
  const metal = worn('shutter', 11)
  for (const { at, west, east } of crossings) {
    const south = at.z === laneStart
    const sign = south ? 1 : -1
    const far = at.z + sign * halfWidth
    const right = south ? street.west : east
    const mid = (right + west) / 2
    box(shell, [mid, -0.04, at.z], [right - west, 0.08, 2 * halfWidth], floor)
    box(shell, [mid, 3.25, at.z], [right - west, 0.14, 2 * halfWidth], wall)
    for (const end of [west, right]) {
      const s = Math.sign(end)
      const reach = Math.abs(end)
      if (reach > 1.5) {
        const jamb = south ? 2.07 : 1.7
        box(shell, [(end + s * 1.5) / 2, 1.6, at.z - sign * (halfWidth + wallDepth / 2)],
          [reach - 1.5, 3.2, wallDepth], wall)
        box(shell, [(end + s * jamb) / 2, 1.6, far + sign * 0.1], [reach - jamb, 3.2, 0.2], metal)
        rod(shell, [s * 1.65, 0, far], [s * 1.65, 3.2, far], 0.068, '#524433')
      }
      if (!south || s < 0)
        box(shell, [end + s * 0.07, 1.6, at.z], [0.14, 3.2, 2 * halfWidth], wall)
    }
    light(scene, [west / 2, 2.35, at.z], '#ffd9a1', 3, 6)
    if (south) {
      home(shell, scene)
      outdoor(shell, scene)
      light(scene, [0, 2.1, at.z], '#ffca82', 2.5, 3)
    }
  }
}
