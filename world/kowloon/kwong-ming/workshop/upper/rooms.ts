import { reclaimed } from '../../../../../materials/reclaimed'
import { family } from './family'
import { dining } from './dining'
import * as T from 'three'
import { flatDetails } from './flat-details'
import { box, glow, light, rod, type XYZ } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { bed, cabinet, homeY, hamper, secondY, table, washbench, type Footprint } from './plan'

function furnishing(g: T.Group, site: Footprint, floor: number, lift: number, height: number, finish: string | T.Material) {
  const [a, b, c, d] = site
  box(g, [(a + b) / 2, floor + lift + height / 2, (c + d) / 2], [b - a, height, d - c], finish)
}

function tableLegs(g: T.Group, [a, b, c, d]: Footprint, y: number, height: number, finish: string | T.Material) {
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
  const y = homeY
  const timber = '#685044'
  const edge = '#46372c'
  tableLegs(g, bed, y, 0.34, edge)
  furnishing(g, bed, y, 0.27, 0.12, timber)
  furnishing(g, [-10.57, -9.72, -5.55, -3.62], y, 0.39, 0.11, '#c1b18d')
  flatDetails(g, y)
  family(g, y)
  box(g, [-10.145, y + 0.49, -5.61], [0.92, 0.87, 0.045], edge)

  furnishing(g, cabinet, y, 0, .82, reclaimed(3))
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

function laundryBasin(g: T.Group, y: number) {
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const tint = new T.Color()
  const rings = [
    [0.238, 0.60, 0.012, 0.855, 0x636d65],
    [0.238, 0.60, 0.012, 1.055, 0xb5b6a4],
    [0.199, 0.561, 0.018, 1.055, 0xd2c9ae],
    [0.153, 0.512, 0.029, 0.902, 0x87877a],
    [0.017, 0.017, 0.005, 0.881, 0x544e40],
    [0, 0, 0, 0.880, 0x292a25],
  ]
  for (const [ring, [halfWidth, halfLength, bevel, height, color]] of rings.entries()) {
    const outline = [
      [-halfWidth, -halfLength + bevel], [-halfWidth + bevel, -halfLength],
      [halfWidth - bevel, -halfLength], [halfWidth, -halfLength + bevel],
      [halfWidth, halfLength - bevel], [halfWidth - bevel, halfLength],
      [-halfWidth + bevel, halfLength], [-halfWidth, halfLength - bevel],
    ]
    for (const [edge, [x, z]] of outline.entries()) {
      const drainOffset = ring >= 4 ? 0.36 : 0
      const rimWear = ring === 1 || ring === 2 ? 0.004 * Math.sin(edge * 2.3) : 0
      positions.push(-17.065 + x, y + height + rimWear, 2.62 + z + drainOffset)
      tint.setHex(color).multiplyScalar(0.9 + 0.1 * Math.cos(edge * 2.1 + ring))
      colors.push(tint.r, tint.g, tint.b)
      if (ring === 0) continue
      const outer = (ring - 1) * 8
      const next = (edge + 1) % 8
      indices.push(outer + edge, outer + edge + 8, outer + next,
        outer + next, outer + edge + 8, outer + next + 8)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  const faces = geometry.toNonIndexed()
  faces.computeVertexNormals()
  g.add(new T.Mesh(faces, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.63 })))
}

export function laundryFurniture(g: T.Group) {
  const y = secondY
  const enamel = '#9ca396'
  const steel = aged('#716655')
  tableLegs(g, washbench, y, 0.79, '#605342')
  furnishing(g, washbench, y, 0.79, 0.065, enamel)
  laundryBasin(g, y)
  rod(g, [-16.84, y + 0.93, 3.08], [-16.84, y + 1.22, 3.08], 0.023, steel)
  rod(g, [-16.84, y + 1.22, 3.08], [-17.04, y + 1.22, 3.08], 0.023, steel)
  for (const [i, color] of ['#806140', '#b29b66', '#8d7a52', '#ad986c'].entries())
    furnishing(g, hamper, y, 0.03 + i * 0.112, 0.112, color)
  furnishing(g, [-19.26, -18.67, 2.61, 3.23], y, 0.478, 0.04, '#706248')
  const lineZ = 3.34
  const lineY = y + 2.14
  const lineStart = -19.41
  const lineEnd = -16.76
  const cordHeight = (x: number) => {
    const span = (x - lineStart) / (lineEnd - lineStart)
    return lineY - 0.28 * span * (1 - span)
  }
  for (let i = 0; i < 6; i++) {
    const a = T.MathUtils.lerp(lineStart, lineEnd, i / 6)
    const b = T.MathUtils.lerp(lineStart, lineEnd, (i + 1) / 6)
    rod(g, [a, cordHeight(a), lineZ], [b, cordHeight(b), lineZ], 0.004, '#61594d', 6)
  }
  hangingCloth(g, -18.78, cordHeight, lineZ, 0.84, 0.87, '#c2b191', '#763c35', true)
  hangingCloth(g, -17.83, cordHeight, lineZ, 0.59, 0.51, '#627d81', '#b7c1ad', false)
}

function hangingCloth(g: T.Group, x: number, height: (x: number) => number, z: number,
  width: number, drop: number, color: string, border: string, checked: boolean) {
  const cloth = new T.PlaneGeometry(width, drop, 24, 32)
  const points = cloth.attributes.position
  const colors = new Float32Array(points.count * 3)
  const dyed = new T.Color(color)
  const band = new T.Color(border)
  const tint = new T.Color()
  const y = height(x)
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i) / width + 0.5
    const v = 0.5 - points.getY(i) / drop
    const across = (u - 0.5) * width
    const fold = checked
      ? 0.076 * Math.exp(-((u - 0.24 - 0.08 * v) ** 2) / 0.018)
        - 0.049 * Math.exp(-((u - 0.73 + 0.13 * v) ** 2) / 0.009)
      : 0.037 * Math.sin(13 * u - 2 * v) + 0.009 * Math.cos(24 * u + 3 * v)
    const hem = (u - 0.5) * (checked ? 0.105 : -0.063)
      + 0.022 * Math.sin(u * 12 + drop) + 0.006 * Math.cos(u * 26)
    const edgeCurl = Math.cos(u * Math.PI * 2) ** 8 * 0.018 * v
    points.setXYZ(i, across * (1 - 0.07 * v) + (checked ? -0.04 : 0.035) * v,
      height(x + across) - y - drop * v + hem * v,
      fold * Math.sin(v * Math.PI * 0.67) + edgeCurl - 0.027 * Math.sin(v * Math.PI))
    const distanceToHem = (1 - v) * drop
    const crosswise = checked && Math.abs((distanceToHem + 0.025) % 0.22 - 0.11) < 0.035
    const lengthwise = checked && Math.abs((u * width + 0.052) % 0.22 - 0.11) < 0.038
    const hemBand = !checked && distanceToHem > 0.035 && distanceToHem < 0.12
    const dye = crosswise && lengthwise ? 0.95 : crosswise || lengthwise ? 0.56 : hemBand ? 0.8 : 0
    tint.copy(dyed).lerp(band, dye).multiplyScalar(0.93 + 0.04 * Math.sin(u * 27 + v * 16)
      + 0.025 * Math.cos(u * 43 - v * 31))
    tint.toArray(colors, i * 3)
  }
  cloth.setAttribute('color', new T.BufferAttribute(colors, 3))
  cloth.computeVertexNormals()
  const sheet = new T.Mesh(cloth, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.97, side: T.DoubleSide }))
  sheet.position.set(x, y, z)
  g.add(sheet)
  for (const offset of [-0.45, 0.43]) {
    const pegX = x + offset * width
    box(g, [pegX, height(pegX) + 0.006, z], [0.017, 0.062, 0.023], '#8f7659')
  }
}
