import * as T from 'three'
import { box, glow, light, rod, type XYZ } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { bed, cabinet, firstY, hamper, secondY, table, washbench, type Footprint } from './plan'

function furnishing(g: T.Group, site: Footprint, floor: number, lift: number, height: number, finish: string) {
  const [a, b, c, d] = site
  box(g, [(a + b) / 2, floor + lift + height / 2, (c + d) / 2], [b - a, height, d - c], finish)
}

function tableLegs(g: T.Group, [a, b, c, d]: Footprint, y: number, height: number, finish: string) {
  for (const x of [a + 0.055, b - 0.055])
    for (const z of [c + 0.055, d - 0.055])
      box(g, [x, y + height / 2, z], [0.055, height, 0.055], finish)
}

function pendant(g: T.Group, scene: T.Scene, [x, y, z]: XYZ, ceiling: number) {
  rod(g, [x, ceiling, z], [x, y, z], 0.011, '#383128')
  rod(g, [x, y + 0.055, z], [x, y - 0.015, z], 0.183, '#4d5542', 24)
  rod(g, [x, y - 0.015, z], [x, y - 0.034, z], 0.136, glow('#ffdda7', 2), 24)
  light(scene, [x, y - 0.2, z], '#ffb66d', 5.8, 3.05)
}

export function flatFurniture(g: T.Group, scene: T.Scene, ceiling: number) {
  const y = firstY
  const timber = '#685044'
  const edge = '#46372c'
  tableLegs(g, bed, y, 0.34, edge)
  furnishing(g, bed, y, 0.27, 0.12, timber)
  furnishing(g, [-10.57, -9.72, -5.55, -3.62], y, 0.39, 0.11, '#c1b18d')
  furnishing(g, [-10.44, -9.84, -5.44, -5.05], y, 0.5, 0.09, '#ded2b1')
  furnishing(g, [-10.58, -9.71, -4.98, -3.64], y, 0.5, 0.03, '#5b7166')
  for (const x of [-10.49, -10.4, -9.86, -9.78])
    box(g, [x, y + 0.531, -4.31], [0.021, 0.002, 1.3], '#a7956e')
  box(g, [-10.145, y + 0.49, -5.61], [0.92, 0.87, 0.045], edge)

  furnishing(g, cabinet, y, 0, 1.68, '#5a4233')
  for (const z of [-4.48, -3.83]) {
    box(g, [-8.46, y + 0.89, z], [0.035, 1.42, 0.61], '#7c6047')
    box(g, [-8.484, y + 0.89, z], [0.012, 1.19, 0.46], '#69503e')
  }
  for (const z of [-4.24, -4.08])
    rod(g, [-8.508, y + 0.78, z], [-8.508, y + 0.94, z], 0.019, aged('#9c895e'))
  furnishing(g, [-8.33, -8.02, -4.42, -3.72], y, 1.68, 0.095, '#7b7862')

  tableLegs(g, table, y, 0.72, edge)
  furnishing(g, table, y, 0.72, 0.045, timber)
  box(g, [-8.84, y + 0.804, -5.25], [0.31, 0.078, 0.27], '#984f39').rotation.y = 0.12
  for (const [x, z] of [[-8.42, -5.28], [-8.47, -5.11]]) {
    rod(g, [x, y + 0.765, z], [x, y + 0.842, z], 0.052, '#bccec0', 16)
    box(g, [x, y + 0.843, z], [0.064, 0.003, 0.064], '#61523a')
  }
  box(g, [-9.23, y + 0.013, -3.57], [0.63, 0.026, 0.88], '#716855')
  for (let i = 0; i < 13; i++)
    box(g, [-9.23, y + 0.027, -3.974 + i * 0.067], [0.61, 0.005, 0.009], '#928066')
  pendant(g, scene, [-9.15, y + 2.02, -3.95], ceiling)
}

export function laundryFurniture(g: T.Group) {
  const y = secondY
  const enamel = '#9ca396'
  const steel = aged('#716655')
  tableLegs(g, washbench, y, 0.79, '#605342')
  furnishing(g, washbench, y, 0.79, 0.065, enamel)
  furnishing(g, [-17.28, -16.85, 2.52, 3.2], y, 0.855, 0.122, '#6e786d')
  for (const x of [-17.282, -16.848])
    box(g, [x, y + 1.01, 2.86], [0.039, 0.066, 0.722], enamel)
  for (const z of [2.52, 3.2])
    box(g, [-17.065, y + 1.01, z], [0.392, 0.066, 0.039], enamel)
  rod(g, [-16.84, y + 0.93, 3.08], [-16.84, y + 1.22, 3.08], 0.023, steel)
  rod(g, [-16.84, y + 1.22, 3.08], [-17.04, y + 1.22, 3.08], 0.023, steel)
  for (const [i, color] of ['#806140', '#b29b66', '#8d7a52', '#ad986c'].entries())
    furnishing(g, hamper, y, 0.03 + i * 0.112, 0.112, color)
  furnishing(g, [-19.26, -18.67, 2.61, 3.23], y, 0.478, 0.04, '#706248')
  const lineX = -18.69
  rod(g, [lineX, y + 2.14, 0.43], [lineX, y + 2.14, 3.49], 0.009, '#61594d')
  for (const [i, color] of ['#8b6253', '#75888a', '#bdb39c'].entries()) {
    const z = 2 + i * 0.53
    const bottom = y + 1.66 + i * 0.071
    for (let pleat = 0; pleat < 6; pleat++)
      box(g, [lineX + Math.sin(pleat * 2.3 + i) * 0.014, (bottom + y + 2.14) / 2, z + pleat * 0.068],
        [0.025, y + 2.14 - bottom, 0.068], color).rotation.y = 0.12 * Math.cos(pleat * 2.3)
    for (const end of [0.012, 0.33])
      box(g, [lineX, y + 2.146, z + end], [0.044, 0.055, 0.019], '#8f7659')
  }
}
