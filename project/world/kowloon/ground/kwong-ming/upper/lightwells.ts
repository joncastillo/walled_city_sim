import * as T from 'three'
import { lightwellRuns } from '../../../../../components/plumbing/lightwell-runs'
import { about } from '../../../../../../engine/tag'
import { fromSky } from '../../../../../../engine/lighting/day-sources'
import { box, light, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { wallFinish } from '../../../../../materials/wall-finish'
import { homeY, flat, laundry, partition, secondY } from './plan'

export function lightwells(group: T.Group, scene: T.Scene) {
  const concrete = wallFinish('plaster', 38, '#b8b8a5')
  const door = wallFinish('shutter', 52)
  const drain = aged('#635c4e')
  const sill = aged('#5e695f')
  for (const spec of [
    { side: -1, wall: flat[2] - partition, x: -9.28, low: homeY, width: 3.14, depth: 1.85, warm: true },
    { side: 1, wall: laundry[3] + partition, x: -18.05, low: secondY, width: 2.98, depth: 2.01, warm: false },
  ]) {
    const { side, wall, x, low, width, depth, warm } = spec
    const far = wall + side * depth
    const mid = (wall + far) / 2
    const tall = low + 3.8
    const face = far - side * 0.08
    const floor = 0
    const thickness = 0.16
    box(group, [x, -0.077, mid], [width, 0.154, depth], concrete)
    for (const edge of [-1, 1]) {
      box(group, [x + edge * (width + thickness) / 2, (floor + tall) / 2, mid - side * thickness / 4],
        [thickness, tall - floor, depth - thickness / 2], concrete)
    }

    const ventX = x + (warm ? 0.22 : -0.21)
    const ventY = low + (warm ? 0.91 : 1.21)
    const ventW = warm ? 0.94 : 1.18
    const ventH = 0.76
    const left = ventX - ventW / 2
    const right = ventX + ventW / 2
    const bottom = ventY - ventH / 2
    const top = ventY + ventH / 2
    function facade(a: number, b: number, y: number, end: number) {
      box(group, [(a + b) / 2, (y + end) / 2, far], [b - a, end - y, thickness], concrete)
    }
    facade(x - width / 2 - thickness, left, floor, tall)
    facade(right, x + width / 2 + thickness, floor, tall)
    facade(left, right, floor, bottom)
    facade(left, right, top, tall)
    box(group, [ventX, ventY, far + side * 0.22], [ventW + 0.13, ventH + 0.14, 0.09], '#37392e')
    for (let i = 0; i < 8; i++)
      box(group, [ventX, bottom + 0.055 + i * 0.092, far], [ventW - 0.032, 0.085, 0.045], door)
        .rotation.x = side * 0.32
    box(group, [ventX, bottom - 0.035, face - side * 0.031], [ventW + 0.13, 0.061, 0.202], sill)

    const pipeX = x - width / 2 + (warm ? 0.36 : 0.53)
    const pipeZ = face - side * 0.13
    rod(group, [pipeX, floor + 0.065, pipeZ], [pipeX, tall + 0.15, pipeZ], 0.041, drain, 12)
    for (const y of [low - 0.48, low + 1.19, low + 2.47]) {
      rod(group, [pipeX, y - 0.04, pipeZ], [pipeX, y + 0.04, pipeZ], 0.05, drain, 12)
      box(group, [pipeX + 0.044, y + 0.01, face - side * 0.065], [0.096, 0.058, 0.15], sill)
    }
    const overhangZ = face - side * 0.29
    box(group, [x + 0.018, low + 2.58, overhangZ], [width - 0.036, 0.147, 0.574], concrete)
    rod(group, [x - width / 2 + 0.06, low + 2.503, overhangZ - side * 0.272],
      [x + width / 2 - 0.06, low + 2.503, overhangZ - side * 0.272], 0.025, drain)
    wire(group, [
      [x - width / 2, low + 2.26, wall + side * 0.26],
      [x - 0.26, low + 1.97, mid],
      [x + width / 2, low + 2.3, face - side * 0.52],
    ], 0.013, drain)
    if (!warm) {
      const unitX = x + width / 2 - 0.49
      const unitZ = face - side * 0.19
      box(group, [unitX, low + 0.7, unitZ], [0.67, 0.41, 0.35], '#8e8f78')
      for (let i = 0; i < 7; i++)
        box(group, [unitX, low + 0.555 + i * 0.044, unitZ - side * 0.181], [0.52, 0.016, 0.012], sill)
    }
    // Pipes, lines and washing strung down the shaft, fixed to its side and far walls.
    const bottomY = low - 2, deep = Math.abs(face - wall)
    const runs = lightwellRuns({ width, depth: deep, height: tall - bottomY, seed: warm ? 6 : 11, walls: false })
    runs.position.set(x, bottomY, (wall + face) / 2)
    runs.rotation.y = side < 0 ? 0 : Math.PI
    about(group, 'pipe', () => group.add(runs))
    fromSky(light(scene, [x + (warm ? 0.66 : 0.17), low + (warm ? 2.22 : 2.47), mid],
      warm ? '#d4d6b3' : '#a8d2df', warm ? 4.7 : 6.2, 5.2))
  }
}
