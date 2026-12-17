import { dining } from './dining'
import * as T from 'three'
import { flatDetails } from './flat-details'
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
  light(scene, [x, y - 0.2, z], '#ffd29a', 5.8, 3.05)
}

export function flatFurniture(g: T.Group, scene: T.Scene, ceiling: number) {
  const y = firstY
  const timber = '#685044'
  const edge = '#46372c'
  tableLegs(g, bed, y, 0.34, edge)
  furnishing(g, bed, y, 0.27, 0.12, timber)
  furnishing(g, [-10.57, -9.72, -5.55, -3.62], y, 0.39, 0.11, '#c1b18d')
  flatDetails(g, y)
  box(g, [-10.145, y + 0.49, -5.61], [0.92, 0.87, 0.045], edge)

  furnishing(g, cabinet, y, 0, .82, '#5a4233')
  for (const z of [-4.48, -3.83]) {
    box(g, [-8.46, y + .428, z], [0.035, .694, 0.61], '#7c6047')
    box(g, [-8.484, y + .428, z], [0.012, .574, 0.46], '#69503e')
  }
  for (const z of [-4.24, -4.08])
    rod(g, [-8.508, y + .51, z], [-8.508, y + .67, z], 0.019, aged('#9c895e'))
  tableLegs(g, table, y, 0.72, edge)
  furnishing(g, table, y, 0.72, 0.045, '#9f3727')
  dining(g, y)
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
  const lineZ = 3.34
  const lineY = y + 2.14
  rod(g, [-19.41, lineY, lineZ], [-16.76, lineY, lineZ], 0.006, '#61594d')
  hangingCloth(g, -18.71, lineY, lineZ, 0.74, 0.68, '#ac9276')
  hangingCloth(g, -17.89, lineY, lineZ, 0.43, 0.39, '#826853')
}

function hangingCloth(g: T.Group, x: number, y: number, z: number, width: number, drop: number, color: string) {
  const cloth = new T.PlaneGeometry(width, drop, 20, 8)
  const points = cloth.attributes.position
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i) / width + 0.5
    const v = 0.5 - points.getY(i) / drop
    const fold = Math.sin(u * 23 + v * 1.8) * 0.018 + Math.sin(u * 43 - v * 2) * 0.008
    const hem = Math.sin(u * 8 + width) * 0.029 + Math.cos(u * 21) * 0.009
    points.setXYZ(i, (u - 0.5) * width * (1 + 0.05 * v),
      -drop * v + hem * v - Math.sin(u * Math.PI) * 0.025 * (1 - v),
      fold * v - 0.047 * Math.sin(v * Math.PI))
  }
  cloth.computeVertexNormals()
  const sheet = new T.Mesh(cloth, new T.MeshStandardMaterial({ color, roughness: 0.97, side: T.DoubleSide }))
  sheet.position.set(x, y, z)
  g.add(sheet)
  for (const offset of [-0.36, 0.37])
    box(g, [x + offset * width, y + 0.006, z], [0.017, 0.062, 0.023], '#8f7659')
}
