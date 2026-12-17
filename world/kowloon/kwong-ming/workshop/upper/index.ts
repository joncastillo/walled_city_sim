import { panelDoor } from '../../../../../components/architecture/panel-door'
import * as T from 'three'
import { box, glow, light, rod } from '../../../../../engine/objects'
import { enamel } from '../../../../../components/signs/enamel'
import { aged } from '../../../../../materials/oxidation'
import { worn } from '../../../../../materials/surfaces'
import { wallFinish } from '../../../../../materials/wall-finish'
import {
  firstCeiling, firstY, flat, flatDoor, hall, hallEnd, jambLip, laundry,
  laundryDoor, nextFlight, partition, secondCeiling, secondY, type Footprint,
} from './plan'
import { flatFurniture, laundryFurniture } from './rooms'
import { conversion } from './conversion'
import { roofStairs } from './roof-stairs'
import { glazing } from './glazing'
import { lightwells } from './lightwells'

export function upper(g: T.Group, scene: T.Scene, entry: number, concrete: T.Material) {
  const plaster = wallFinish('plaster', 65, '#eab9b0')
  const flatTile = worn('tile', 29)
  const laundryTile = worn('tile', 77)
  const iron = aged('#536258')
  const earth = aged('#684d3a')
  const center = (hall[0] + hall[1]) / 2
  const { start, end, tread, steps, rise } = nextFlight

  function volume([a, b, c, d]: Footprint, low: number, high: number, finish: T.Material) {
    box(g, [(a + b) / 2, (low + high) / 2, (c + d) / 2], [b - a, high - low, d - c], finish)
  }

  function surface(area: Footprint, floor: number, ceiling: number, finish: T.Material) {
    volume(area, floor - 0.19, floor, finish)
    volume(area, ceiling, ceiling + 0.17, plaster)
  }

  function longWall(a: number, b: number, z: number, y: number, ceiling: number) {
    volume([a, b, z, z + partition], y, ceiling, plaster)
  }

  function doorway(a: number, b: number, wallZ: number, y: number, ceiling: number, [l, r]: [number, number]) {
    const top = y + 2.04
    longWall(a, l, wallZ, y, ceiling)
    longWall(r, b, wallZ, y, ceiling)
    longWall(l, r, wallZ, top, ceiling)
    const finish = y === firstY ? earth : iron
    const trimBase = top - 0.006
    const jambOffset = 0.022 - jambLip
    for (const x of [l - jambOffset, r + jambOffset]) {
      box(g, [x, (y + trimBase) / 2, wallZ + partition / 2], [0.044, trimBase - y, partition + 0.044], finish)
    }
    box(g, [(l + r) / 2, trimBase + 0.026, wallZ + partition / 2], [r - l + 0.088, 0.052, partition + 0.044], finish)
  }

  function windowWall(a: number, b: number, wallZ: number, floor: number, ceiling: number,
    left: number, right: number, sill: number, height: number, warm: boolean) {
    const low = floor + sill, high = low + height
    const face = wallZ + partition / 2
    longWall(a, left, wallZ, floor, ceiling)
    longWall(right, b, wallZ, floor, ceiling)
    longWall(left, right, wallZ, floor, low)
    longWall(left, right, wallZ, high, ceiling)
    const w = right - left
    const x = (left + right) / 2
    const finish = warm ? earth : iron
    const outside = warm ? -1 : 1
    glazing(g, x, (low + high) / 2, face, w, height, !warm)
    for (let i = 0; i < 6; i++) {
      const end = left + (i * w) / 5
      box(g, [end, (low + high) / 2, face], [0.036, height, 0.035], finish)
    }
    for (const y of [low + 0.023, (low + high) / 2, high - 0.023])
      box(g, [x, y, face], [w, 0.046, 0.047], finish)
    box(g, [x, low - 0.019, face], [w + 0.13, 0.054, 0.32], finish)
    light(scene, [x, low + height * 0.8, face + outside * 0.23],
      warm ? '#e5c998' : '#9edce3', warm ? 1.8 : 3.2, warm ? 2.6 : 3.8)
  }

  surface([start, entry, ...hall], firstY, firstCeiling, concrete)
  longWall(start, entry, hall[1], firstY, firstCeiling)
  doorway(start, entry, hall[0] - partition, firstY, firstCeiling, flatDoor)
  const leaf = panelDoor(flatDoor[1] - flatDoor[0], 2.03, '#a43624', '#7e231b')
  leaf.position.set(flatDoor[1] + .06 + (flatDoor[1] - flatDoor[0])/2, firstY, hall[0] + .063)
  g.add(leaf)
  surface(flat, firstY, firstCeiling, flatTile)
  volume([flat[1], flat[1] + partition, flat[2], hall[0] - partition], firstY, firstCeiling, plaster)
  conversion(g, scene, flatTile, concrete)
  windowWall(flat[0] - partition, flat[1] + partition, flat[2] - partition,
    firstY, firstCeiling, -9.37, -8.19, 0.91, 1.04, true)

  const bottom = firstY - 0.19
  for (let i = 0; i < steps; i++) {
    const x = start - i * tread
    const y = firstY + (i + 1) * rise
    const left = i === steps - 1 ? end : x - tread
    volume([left, x, ...hall], bottom, y, concrete)
    box(g, [x - 0.041, y + 0.0015, center], [0.044, 0.003, 1.94], '#b7a68b')
  }
  const railZ = hall[1] - 0.124
  rod(g, [start, firstY + 0.91, railZ], [end, secondY + 0.91, railZ], 0.034, iron)
  for (const i of [0, 5, 10, 15]) {
    const x = start - i * tread, y = firstY + 0.91 + i * rise
    rod(g, [x, y, hall[1]], [x, y, railZ], 0.024, iron)
  }
  volume([end, start, ...hall], secondCeiling, secondCeiling + 0.17, plaster)
  for (const z of [hall[0] - partition, hall[1]])
    longWall(end, start, z, firstY, secondCeiling)
  volume([start - partition, start, ...hall], firstCeiling, secondCeiling, plaster)

  surface([hallEnd, end, ...hall], secondY, secondCeiling, concrete)
  longWall(hallEnd, end, hall[0] - partition, secondY, secondCeiling)
  doorway(hallEnd, end, hall[1], secondY, secondCeiling, laundryDoor)
  surface(laundry, secondY, secondCeiling, laundryTile)
  volume([end, end + partition, hall[1] + partition, laundry[3]], secondY, secondCeiling, plaster)
  roofStairs(g, concrete)
  volume([hallEnd - partition, hallEnd, hall[1] + partition, laundry[3]], secondY, secondCeiling, plaster)
  windowWall(hallEnd - partition, end + partition, laundry[3],
    secondY, secondCeiling, -19.14, -16.95, 0.96, 1.18, false)

  const tube = glow('#d5f2d4', 2.8)
  for (const [x, y, z] of [[-10.83, 4.98, -0.46], [-15.26, 6.47, -1.78], [-18.21, 7.72, -0.72]]) {
    box(g, [x, y + 0.08, z], [0.94, 0.13, 0.13], iron)
    rod(g, [x - 0.41, y, z], [x + 0.41, y, z], 0.027, tube)
    light(scene, [x, y - 0.18, z], '#b7dec7', 4.7, 3.6)
  }
  rod(g, [entry - 0.06, 4.82, -0.16], [start + 0.08, 4.82, -0.16], 0.018, earth)
  for (const x of [-7.8, -8.98, -10.56, -12.48])
    box(g, [x, 4.82, -0.139], [0.038, 0.078, 0.079], iron)
  const number = enamel('2 / F', 0.51, 0.22, '#beb79a', '#2d3e39', 0.7)
  number.position.set(-16.77, secondY + 1.92, hall[0] + 0.02)
  g.add(number)
  flatFurniture(g, scene, firstCeiling)
  laundryFurniture(g)
  lightwells(g, scene)
}
