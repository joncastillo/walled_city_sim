import { residentialFront } from './residential-front'
import { passageRoof } from './rain-gap'
import { home } from './home'
import * as T from 'three'
import { box, light, rod } from '../../../../engine/objects'
import { worn } from '../../../../materials/surfaces'
import { crossings, halfWidth, laneStart, wallDepth } from './map'
import { outdoor } from '../../south/walk'
import { street } from '../../south/walk/plan'
import { southPassage } from './south-passage'

export function junctions(shell: T.Group, scene: T.Scene, wall: T.Material) {
  const floor = worn('paving', 12)
  floor.map!.repeat.x = 5
  const metal = worn('shutter', 11)
  const closed = worn('shutter', 57)
  const tile = worn('tile', 73)
  for (const { at, west, east } of crossings) {
    const south = at.z === laneStart
    const sign = south ? 1 : -1
    const far = at.z + sign * halfWidth
    const right = south ? street.west : east
    const left = south ? west - halfWidth : west
    const mid = (right + left) / 2
    box(shell, [mid, -0.04, at.z], [right - left, 0.08, 2 * halfWidth], floor)
    if (south) passageRoof(shell, left, right, wall)
    else box(shell, [mid, 3.25, at.z], [right - left, 0.14, 2 * halfWidth], wall)
    for (const end of [left, right]) {
      const s = Math.sign(end)
      const reach = Math.abs(end)
      if (reach > 1.5) {
        const jamb = south ? 2.07 : 1.7
        box(shell, [(end + s * 1.5) / 2, 1.6, at.z - sign * (halfWidth + wallDepth / 2)],
          [reach - 1.5, 3.2, wallDepth], wall)
        if (south && s < 0) {
          frontageBays(shell, west + halfWidth, -jamb - 3.12, far, wall, tile, metal, closed)
          residentialFront(shell, -jamb - 3.12, -jamb, far, true)
        } else if (south) {
          residentialFront(shell, jamb, reach, far, false)
        } else {
          const facing = new T.Group()
          facing.rotation.y = Math.PI
          shell.add(facing)
          frontageBays(facing, jamb, reach, far * sign, tile, wall, closed, metal,
            [2.6, 1.4, 1.75])
        }
        rod(shell, [s * 1.65, 0, far], [s * 1.65, 3.2, far], 0.068, '#524433')
      }
      if (!south || s < 0)
        box(shell, [end + s * 0.07, 1.6, at.z], [0.14, 3.2, 2 * halfWidth], wall)
    }
    light(scene, [west / 2, 2.35, at.z], '#ffd9a1', 3, 6)
    if (south) {
      southPassage(shell, scene, wall)
      home(shell, scene)
      outdoor(shell, scene)
      light(scene, [0, 2.1, at.z], '#ffca82', 2.5, 3)
    }
  }
}

function frontageBays(g: T.Group, west: number, east: number, z: number, wall: T.Material,
  tile: T.Material, metal: T.Material, closed: T.Material,
  proportions = [2.48, 1.2, 2.9, 2.2, 3.1, 1.6, 3.4, 3.2]) {
  const scale = (east - west) / proportions.reduce((sum, width) => sum + width, 0)
  let left = west
  for (const [i, proportion] of proportions.entries()) {
    const width = proportion * scale
    const mid = left + width / 2
    const finish = i % 3 === 1 ? tile : wall
    const height = (i === 1 || i === 5) ? 2.11 : 2.38 + (i % 3) * 0.12
    const panel = i === 1 ? '#79483e' : i === 5 ? '#5a5b47' : i % 2 ? metal : closed
    box(g, [mid, (height + 3.2) / 2, z + 0.10], [width, 3.2 - height, 0.2], finish)
    const pier = i % 2 ? 0.13 : 0.20
    for (const x of [left + pier / 2, left + width - pier / 2])
      box(g, [x, height / 2, z + 0.10], [pier, height, 0.2], finish)
    box(g, [mid, height / 2, z + 0.108], [width - 2 * pier, height, 0.128], panel)
    if (i === 1 || i === 5) {
      box(g, [mid + width * 0.25, 0.97, z + 0.026], [0.105, 0.13, 0.037], '#67645a')
      rod(g, [mid + width * 0.22, 0.97, z + 0.003], [mid + width * 0.29, 0.97, z + 0.003], 0.014, '#89816e')
    } else {
      for (const x of [left + pier + 0.023, left + width - pier - 0.023])
        box(g, [x, height / 2, z + 0.035], [0.046, height - 0.018, 0.062], '#615b49')
      box(g, [mid, 0.048, z + 0.029], [width - 2 * pier - 0.095, 0.096, 0.054], '#524d41')
    }
    left += width
  }
}
