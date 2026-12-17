import * as T from 'three'
import { box, light, rod, glow, random } from '../../../../engine/objects'
import { worn } from '../../../../materials/surfaces'
import { back, front, partition, gap, joined, furnishings, homeSide, homeWall, washroomPlan } from './home-plan'
import { washroom } from './washroom'

export function home(group: T.Group, scene: T.Scene) {
  const plaster = worn('plaster', 58)
  const timber = '#71472b',
    frame = '#552617'
  function wall(a: number, b: number, z: number) {
    box(group, [(a + b) / 2, 1.55, z], [b - a, 3.1, 0.14], plaster)
  }
  wall(-2, -0.65, front)
  wall(0.65, 2, front)
  wall(-2, 2, back)
  for (const s of [-1, 1])
    box(group, [s * 0.671, 1.13, front], [0.09, 2.26, 0.23], frame)
  function sideWall(x: number, a: number, b: number, bottom: number) {
    const wall = box(group, [x, (bottom + 3.1) / 2, (a + b) / 2], [homeWall, 3.1 - bottom, b - a], plaster)
    const { normal, position, uv } = wall.geometry.attributes
    for (let i = 0; i < uv.count; i++) {
      const face = normal.getX(i)
      if (!face) continue
      const u = (position.getZ(i) + wall.position.z - front) / (back - front)
      const v = (position.getY(i) + wall.position.y) / 3.1
      uv.setXY(i, face > 0 ? 1 - u : u, v)
    }
  }
  const [doorNear, doorFar] = washroomPlan.opening
  sideWall(-homeSide, front, back, 0)
  sideWall(homeSide, front, doorNear, 0)
  sideWall(homeSide, doorFar, back, 0)
  sideWall(homeSide, doorNear, doorFar, 2.04)
  box(group, [0, 2.69, front], [1.3, 0.86, 0.14], plaster)
  box(group, [1.29, 1.1, front - 0.14], [1.23, 2.2, 0.08], '#9b2c18')
  for (const x of [0.997, 1.58])
    for (const y of [0.58, 1.61]) box(group, [x, y, front - 0.2], [0.5, 0.91, 0.05], '#761f12')
  rod(group, [1.76, 1, front - 0.17], [1.76, 1, front - 0.33], 0.048, '#ddae58')
  const floor = worn('tile', 32)
  floor.map!.repeat.y = 2
  box(group, [0, -0.05, (front + back) / 2], [4, 0.1, back - front], floor)
  box(group, [0, 3.14, (front + back) / 2], [4, 0.1, back - front], frame)
  washroom(group, scene, plaster, frame)
  if (joined) {
    wall(-2, gap.left, partition)
    wall(gap.right, 2, partition)
    box(group, [-0.9, 2.58, partition], [1.04, 1.04, 0.14], plaster)
    const r = random(74)
    for (const x of [gap.left, gap.right])
      for (let i = 0; i < 18; i++)
        box(
          group,
          [x, i * 0.115 + 0.057, partition],
          [r() * 0.087, 0.103, 0.15],
          i % 3 ? '#8a5538' : '#c6af94',
        )
  } else wall(-2, 2, partition)

  for (const [a, b, c, d] of furnishings) {
    const x = (a + b) / 2,
      z = (c + d) / 2
    if (a > 0.9) {
      box(group, [x, 0.78, z], [b - a, 0.07, d - c], timber)
      for (const u of [a + 0.08, b - 0.08])
        for (const v of [c + 0.08, d - 0.08]) box(group, [u, 0.37, v], [0.075, 0.74, 0.075], frame)
      for (let i = 0; i < 3; i++)
        rod(group, [x, 0.82, z - 0.37 + i * 0.35], [x, 0.894, z - 0.37 + i * 0.35], 0.123, '#bdb68a')
    } else {
      box(group, [x, 0.21, z], [b - a, 0.36, d - c], timber)
      box(group, [x, 0.45, z], [b - a, 0.12, d - c], '#aeb8a0')
      box(group, [x, 0.535, c + 0.22], [b - a - 0.12, 0.1, 0.31], '#ece0be')
      box(group, [x, 0.5525, z + 0.21], [b - a, 0.085, 0.48], '#873a28')
    }
  }
  for (const z of [front + 1.4, back - 1.44]) {
    rod(group, [0, 3.1, z], [0, 2.36, z], 0.01, frame)
    rod(group, [0, 2.35, z], [0, 2.41, z], 0.137, glow('#fff2ba', 2))
    light(scene, [0, 2.18, z], '#ffd39e', 4, 3.75)
  }
}
