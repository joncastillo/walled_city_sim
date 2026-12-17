import { residentialFront } from './residential-front'
import { standpipe } from './standpipe'
import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { passageWalls } from './passage-walls'
import { painted } from '../../../../materials/painted'
import { rubbishPile } from '../../../../components/props/rubbish'
import { concreteFloor } from '../../../../materials/concrete'
import { crossings, halfWidth, laneStart, wallDepth } from './map'
import { outdoor } from '../../south/walk'
import { passageTips, street } from '../../south/walk/plan'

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
    // The arrival passage wears its own stained walls and littered wet floor.
    const skin = south ? painted('grimycream', '#d4cab4', 3.2) : wall
    const slab = box(shell, [mid, -0.04, at.z], [right - left, 0.08, 2 * halfWidth], south ? painted('lanefloor', '#9a948a', 2.1) : floor)
    const uv = slab.geometry.attributes.uv
    if (!south) for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i)*(right-left)/3, uv.getY(i)*2*halfWidth/3)
    if (south) box(shell, [mid, 3.25, at.z], [right - left, 0.14, 2 * halfWidth], wall)
    for (const end of [left, right]) {
      const s = Math.sign(end)
      const reach = Math.abs(end)
      if (reach > 1.5) {
        box(shell, [(end + s * 1.5) / 2, 1.6, at.z - sign * (halfWidth + wallDepth / 2)],
          [reach - 1.5, 3.2, wallDepth], skin)
        if (s > 0) residentialFront(shell, 2.07, reach, far, false, painted('grimycream', '#a8a08a', 2.3))
        rod(shell, [s * 1.65, 0, far], [s * 1.65, 3.2, far], 0.068, '#524433')
      }
      if (!south || s < 0)
        box(shell, [end + s * 0.07, 1.6, at.z], [0.14, 3.2, 2 * halfWidth], skin)
    }
    if (south) {
      const litter = random(512)
      for (const tip of passageTips) {
        const pile = rubbishPile(tip.length, tip.depth, litter, tip.refuse)
        pile.position.set(tip.x, 0, at.z + tip.side * halfWidth)
        pile.rotation.y = tip.side * Math.PI / 2
        shell.add(pile)
      }
      passageWalls(shell)
      standpipe(shell, far)
      outdoor(shell, scene)
    }
  }
}
