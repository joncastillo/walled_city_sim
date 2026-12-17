import { paper } from '../../../../components/signs/notice'
import { fixtures } from './plan'
import { wallFinish } from '../../../../materials/wall-finish'
import { windowMesh } from './mesh'
import { hairdresser } from '../../studies/hairdresser'
import { salon } from './salon'
import { northEdge, southEdge, wallDepth } from './map'
import * as T from 'three'
import { box, glow, rod } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { enamel } from '../../../../components/signs/enamel'
import { washstand } from './washstand'
import { barredDoor, rollerShutter } from './metalwork'

export function frontages(g: T.Group, wall: T.Material, tiles: T.Material, shutter: T.Material) {
  if (salon.enabled) {
    const study = hairdresser()
    study.position.set(salon.x, 0, salon.z)
    g.add(study)
  } else {
    box(g, [-1.6, 1.7, 2], [0.2, 3.4, 4], wall)
  }
  washstand(g)
  const [, , start, end] = fixtures[3]
  const contact = new T.Vector4((start + end) / 2, (end - start) / 2, .077, .68)
  const crateWall = wallFinish('cement', 21, '#a49a89', 1.04, contact)
  const washed = wallFinish('tile', 94, '#a8b4ad', .48)
  const stained = wallFinish('plaster', 106, '#baa78c', 1.32)
  const patched = wallFinish('cement', 14, '#aca597', .91)
  for (const [side, a, b, finish] of [
    [-1, 4, southEdge - wallDepth, tiles],
    [-1, -0.1, 0, wall],
    [-1, -5.2, -2.1, patched],
    [-1, northEdge + wallDepth, -5.2, crateWall],
    [1, 0, 4.4, washed],
    [1, 4.4, southEdge - wallDepth, stained],
    [1, -7, -4, wall],
    [1, northEdge + wallDepth, -7, patched],
  ] as const)
    box(g, [side * 1.6, 1.7, (a + b) / 2], [0.2, 3.4, b - a], finish)

  const poster = paper(false)
  poster.position.set(-1.491,1.52,-3.4)
  poster.rotation.y = Math.PI/2
  poster.rotateZ(-.055)
  g.add(poster)
  const warning = paper(true)
  warning.position.set(-1.49,1.65,-6.03)
  warning.rotation.y = Math.PI/2
  warning.rotateZ(.035)
  g.add(warning)

  rollerShutter(g, -1, 5.39, 2.38, 2.42, shutter)
  rollerShutter(g, 1, -5.66, 2.1, 2.34, shutter)
  windowMesh(g)
  const frame = aged('#556f68')
  box(g, [1.456, 1.58, 1.33], [0.09, 1.49, 1.93], frame)
  for (let j = 0; j < 4; j++) {
    const z = 0.626 + j * 0.464
    box(g, [1.397, 1.58, z], [0.031, 1.39, 0.42], glow(j === 0 ? '#403027' : '#f7a957', 0.66))
    for (let k = 0; k < 3; k++)
      rod(g, [1.31, 0.85, z - 0.15 + k * 0.15], [1.31, 2.31, z - 0.15 + k * 0.15], 0.013, frame)
  }
  for (const y of [0.85, 1.41, 2.31]) box(g, [1.31, y, 1.33], [0.056, 0.04, 1.96], frame)
  const gates = [
    [-1, -4.58, 1.08],
    [-1, -8.58, 1.9],
    [1, -9.45, 1.24],
    [1, 5.61, 1.43],
  ]
  for (const [index, [side, z, width]] of gates.entries()) barredDoor(g, side, z, width, index)
  const number = enamel('1 / F', 0.74, 0.22, '#e0d6ae', '#2b3432', 0.6)
  number.position.set(-1.46, 2.83, -1.1)
  number.rotation.y = Math.PI / 2
  g.add(number)
}
