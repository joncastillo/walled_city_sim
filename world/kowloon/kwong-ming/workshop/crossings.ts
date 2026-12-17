import { residentialFront } from './residential-front'
import { standpipe } from './standpipe'
import * as T from 'three'
import { box, light, rod } from '../../../../engine/objects'
import { concreteFloor } from '../../../../materials/concrete'
import { crossings, halfWidth, laneStart, wallDepth } from './map'
import { outdoor } from '../../south/walk'
import { street } from '../../south/walk/plan'

export function junctions(shell: T.Group, scene: T.Scene, wall: T.Material) {
  const floor = concreteFloor()
  floor.color.set('#87847e')
  for (const { at, west, east } of crossings) {
    const south = at.z === laneStart
    const sign = south ? 1 : -1
    const far = at.z + sign * halfWidth
    const right = south ? street.west : east
    const left = west
    const mid = (right + left) / 2
    const slab = box(shell, [mid, -0.04, at.z], [right - left, 0.08, 2 * halfWidth], floor)
    const uv = slab.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i)*(right-left)/3, uv.getY(i)*2*halfWidth/3)
    if (south) box(shell, [mid, 3.25, at.z], [right - left, 0.14, 2 * halfWidth], wall)
    for (const end of [left, right]) {
      const s = Math.sign(end)
      const reach = Math.abs(end)
      if (reach > 1.5) {
        box(shell, [(end + s * 1.5) / 2, 1.6, at.z - sign * (halfWidth + wallDepth / 2)],
          [reach - 1.5, 3.2, wallDepth], wall)
        if (s > 0) residentialFront(shell, 2.07, reach, far, false)
        rod(shell, [s * 1.65, 0, far], [s * 1.65, 3.2, far], 0.068, '#524433')
      }
      if (!south || s < 0)
        box(shell, [end + s * 0.07, 1.6, at.z], [0.14, 3.2, 2 * halfWidth], wall)
    }
    light(scene, [west / 2, 2.35, at.z], '#ffd9a1', 3, 6)
    if (south) {
      standpipe(shell, scene, far, wall)
      outdoor(shell, scene)
      light(scene, [0, 2.1, at.z], '#ffca82', 2.5, 3)
    }
  }
}
