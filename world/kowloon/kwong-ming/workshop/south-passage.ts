import * as T from 'three'
import { box, glow, light, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { worn } from '../../../../materials/surfaces'
import { halfWidth, laneStart, southDogleg, wallDepth } from './map'

const { entry, bend, turn, exit } = southDogleg
const h = halfWidth
const mouth = laneStart + h
const landing = exit - 1.65

export function southPassage(g: T.Group, scene: T.Scene, wall: T.Material) {
  const floor = worn('paving', 113)
  floor.map!.repeat.set(2, 2)
  const iron = aged('#706450')
  const lamp = glow('#fce5bc', 2.3)
  const slabs = [
    [entry - h, entry + h, mouth, bend + h],
    [turn - h, entry - h, bend - h, bend + h],
    [turn - h, turn + h, bend + h, exit],
  ]
  for (const [x0, x1, z0, z1] of slabs) {
    box(g, [(x0 + x1) / 2, -0.04, (z0 + z1) / 2], [x1 - x0, 0.08, z1 - z0], floor)
    const end = Math.min(z1, landing)
    box(g, [(x0 + x1) / 2, 3.25, (z0 + end) / 2], [x1 - x0, 0.14, end - z0], wall)
  }
  for (const [x, a, b, side] of [
    [entry - h, mouth, bend - h - wallDepth, -1], [entry + h, mouth + wallDepth, bend + h, 1],
    [turn - h, bend - h, exit, -1], [turn + h, bend + h + wallDepth, exit, 1],
  ]) {
    box(g, [x + side * wallDepth / 2, 1.59, (a + b) / 2], [wallDepth, 3.18, b - a], wall)
    if (b - a > 3) {
      const pipeX = x - side * 0.077
      rod(g, [pipeX, 2.46, a + 0.08], [pipeX, 2.46, b - 0.09], 0.036, iron)
      for (let z = a + 0.41; z < b - 0.28; z += 1.63)
        box(g, [pipeX, 2.46, z], [0.103, 0.096, 0.05], iron)
    }
  }
  for (const [z, a, b, side] of [
    [bend - h, turn - h, entry - h, -1], [bend + h, turn + h, entry + h, 1],
  ]) {
    box(g, [(a + b) / 2, 1.59, z + side * wallDepth / 2], [b - a, 3.18, wallDepth], wall)
    wire(g, [[a + 0.06, 2.49, z - side * 0.08], [(a + b) / 2, 2.35, z - side * 0.12],
      [b - 0.06, 2.47, z - side * 0.09]], 0.017)
  }
  for (const [x, z] of [[entry, bend + 0.43], [turn + 2.57, bend - 0.57], [turn, bend + 4.22]]) {
    box(g, [x, 3.13, z], [0.13, 0.07, 0.56], iron)
    box(g, [x, 3.084, z], [0.075, 0.025, 0.48], lamp)
    light(scene, [x, 2.62, z], '#ffdfa6', 3, 4.9)
  }
  for (const x of [turn - 0.98, turn, turn + 0.98]) {
    rod(g, [x, 0.03, exit - 0.055], [x, 0.73, exit - 0.055], 0.028, iron)
  }
  for (const y of [0.38, 0.73])
    rod(g, [turn - h, y, exit - 0.055], [turn + h, y, exit - 0.055], 0.024, iron)
  light(scene, [turn, 3.55, exit + 0.25], '#d7ecff', 7.5, 7)
}
