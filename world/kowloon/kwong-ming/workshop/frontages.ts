import { hairdresser } from '../../studies/hairdresser'
import { salon } from './salon'
import { northEdge, southEdge, wallDepth } from './map'
import * as T from 'three'
import { box, glow, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { enamel } from '../../../../components/signs/enamel'
import { worn } from '../../../../materials/surfaces'

function washstand(g: T.Group) {
  const ceramic = worn('tile', 83),
    rust = aged('#825337')
  box(g, [1.24, 0.61, 3.52], [0.51, 0.08, 0.85], ceramic)
  for (const x of [1.02, 1.46]) {
    box(g, [x, 0.72, 3.52], [0.057, 0.2, 0.86], ceramic)
    for (const z of [3.18, 3.86]) rod(g, [x, 0.02, z], [x, 0.61, z], 0.032, rust)
  }
  box(g, [1.24, 0.653, 3.52], [0.43, 0.012, 0.73], '#777d6b')
  rod(g, [1.12, 0.67, 3.24], [1.12, 0.67, 3.8], 0.012, '#d1ccb1', 8)
  for (const z of [3.12, 3.92]) box(g, [1.24, 0.72, z], [0.383, 0.2, 0.057], ceramic)
  wire(
    g,
    [
      [1.38, 0.6, 3.75],
      [1.39, 1.14, 3.75],
      [1.23, 1.17, 3.75],
      [1.21, 1.1, 3.75],
    ],
    0.018,
  )
  rod(g, [1.16, 0.823, 3.9], [1.16, 0.88, 3.9], 0.072, '#dec790')
  const rail = aged('#706753')
  rod(g, [1.31, 2.18, 2.42], [1.31, 2.18, 4.12], 0.024, rail, 16)
  for (const [i, z] of [2.67, 3.12, 3.68].entries()) {
    const width = 0.41,
      length = 0.64 + i * 0.065
    const towel = new T.PlaneGeometry(width, length, 20, 20)
    const points = towel.attributes.position
    for (let n = 0; n < points.count; n++) {
      const u = points.getX(n),
        v = points.getY(n)
      const drop = Math.max(0, -v + length * 0.13)
      points.setZ(
        n,
        Math.sin(u * 35 + i) * 0.012 + Math.sin(u * 13 + i * 2) * 0.022 + drop * (0.04 + 0.018 * i),
      )
      points.setX(n, u + Math.sin(v * 7 + i) * 0.009)
    }
    towel.computeVertexNormals()
    const cloth = new T.Mesh(
      towel,
      new T.MeshLambertMaterial({ color: ['#9c6347', '#c9c6a4', '#607985'][i], side: T.DoubleSide }),
    )
    cloth.position.set(1.28, 1.86 - i * 0.032, z)
    cloth.rotation.y = -Math.PI / 2
    g.add(cloth)
    for (const edge of [-1, 1]) {
      const hem: T.Vector3[] = []
      for (let row = 0; row <= 20; row++) {
        const vertex = row * 21 + (edge === 1 ? 20 : 0)
        hem.push(cloth.localToWorld(new T.Vector3().fromBufferAttribute(points, vertex)))
      }
      wire(
        g,
        hem.map((p) => [p.x, p.y, p.z]),
        0.006,
        ['#67483b', '#777360', '#40545a'][i],
      )
    }
  }
}

export function frontages(g: T.Group, wall: T.Material, tiles: T.Material, shutter: T.Material) {
  if (salon.enabled) {
    const study = hairdresser()
    study.position.set(salon.x, 0, salon.z)
    g.add(study)
  } else {
    box(g, [-1.6, 1.7, 2], [0.2, 3.4, 4], wall)
  }
  washstand(g)
  for (const [side, a, b, finish] of [
    [-1, 4, southEdge - wallDepth, tiles],
    [-1, -0.1, 0, wall],
    [-1, -5.2, -2.1, wall],
    [-1, northEdge + wallDepth, -5.2, tiles],
    [1, 0, 4.4, tiles],
    [1, 4.4, southEdge - wallDepth, wall],
    [1, -7, -4, wall],
    [1, northEdge + wallDepth, -7, tiles],
  ] as const)
    box(g, [side * 1.6, 1.7, (a + b) / 2], [0.2, 3.4, b - a], finish)

  box(g, [-1.47, 1.19, 5.39], [0.08, 2.38, 2.42], shutter)
  box(g, [1.47, 1.05, -5.66], [0.08, 2.1, 2.34], shutter)
  const frame = aged('#556f68')
  box(g, [1.456, 1.58, 1.33], [0.09, 1.49, 1.93], frame)
  for (let j = 0; j < 4; j++) {
    const z = 0.626 + j * 0.464
    box(g, [1.397, 1.58, z], [0.031, 1.39, 0.42], glow(j === 0 ? '#403027' : '#f7a957', 0.66))
    for (let k = 0; k < 3; k++)
      rod(g, [1.31, 0.85, z - 0.15 + k * 0.15], [1.31, 2.31, z - 0.15 + k * 0.15], 0.013, frame)
  }
  for (const y of [0.85, 1.41, 2.31]) box(g, [1.31, y, 1.33], [0.056, 0.04, 1.96], frame)
  for (const [s, z, width] of [
    [-1, -4.58, 1.08],
    [-1, -8.58, 1.9],
    [1, -9.45, 1.24],
    [1, 5.61, 1.43],
  ]) {
    box(g, [s * 1.46, 1.1, z], [0.1, 2.2, width], '#261b16')
    for (let i = 0; i < width / 0.11; i++)
      box(g, [s * 1.38, 1.08, z - width / 2 + 0.05 + i * 0.11], [0.044, 2.16, 0.029], frame)
    box(g, [s * 1.355, 1.06, z], [0.038, 0.084, width], frame)
  }
  const number = enamel('1 / F', 0.74, 0.22, '#e0d6ae', '#2b3432', 0.6)
  number.position.set(-1.46, 2.83, -1.1)
  number.rotation.y = Math.PI / 2
  g.add(number)
}
