import { northEdge, southEdge, wallDepth } from './map'
import * as T from 'three'
import { box, glow, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { enamel } from '../../../../components/signs/enamel'
import { canvasMap, worn } from '../../../../materials/surfaces'

function barber(g: T.Group, wall: T.Material) {
  const tile = worn('tile', 74)
  const steel = aged('#847d65')
  const leather = '#863929'
  const sill = 0.03,
    ceiling = 2.675,
    lintel = 2.885
  const height = ceiling - sill
  const middle = (ceiling + sill) / 2
  box(g, [-2.61, sill - 0.07, 2], [2.24, 0.14, 4], tile)
  box(g, [-2.61, (ceiling + lintel) / 2, 2], [2.24, lintel - ceiling, 4], wall)
  box(g, [-1.58, (3.39 + lintel) / 2, 2], [0.18, 3.39 - lintel, 4], wall)
  box(g, [-3.73, middle, 2], [0.15, height, 4], tile)
  for (const z of [0.11, 3.89]) box(g, [-2.5725, middle, z], [2.165, height, 0.22], wall)
  box(g, [-1.62, 0.41, 2], [0.15, 0.82, 3.73], tile)
  box(g, [-1.62, 0.85, 2], [0.32, 0.07, 3.8], steel)
  box(g, [-3.59, 1.6, 2], [0.14, 1.41, 1.7], steel)
  box(g, [-3.506, 1.6, 2], [0.033, 1.3, 1.59], '#52625b')
  box(g, [-3.485, 1.6, 2], [0.012, 1.23, 1.52], '#6d8580')
  for (const z of [1.16, 1.42, 1.68, 1.94, 2.2, 2.46, 2.72, 2.98, 3.24, 3.5, 3.76])
    rod(g, [-3.43, 1.02, z], [-3.43, 2.19, z], 0.018, aged('#5b675e'), 8)
  for (const y of [1.04, 2.16]) rod(g, [-3.43, y, 1.18], [-3.43, y, 3.76], 0.025, steel, 8)
  box(g, [-3.38, 0.88, 2], [0.53, 0.08, 2.63], '#693a29')
  for (const [z, h] of [
    [0.94, 0.27],
    [1.12, 0.18],
    [1.28, 0.22],
    [2.76, 0.19],
    [2.9, 0.25],
  ]) {
    rod(g, [-3.36, 0.93, z], [-3.36, 0.93 + h, z], 0.054, '#726234')
    rod(g, [-3.36, 0.93 + h, z], [-3.36, 1 + h, z], 0.023, '#eee1b7')
  }
  rod(g, [-2.48, 0, 2], [-2.48, 0.09, 2], 0.35, steel, 24)
  rod(g, [-2.48, 0.09, 2], [-2.48, 0.56, 2], 0.087, steel, 20)
  box(g, [-2.48, 0.59, 2], [0.61, 0.12, 0.59], leather)
  box(g, [-2.19, 0.91, 2], [0.14, 0.67, 0.58], leather).rotation.z = -0.17
  box(g, [-2.13, 1.34, 2], [0.15, 0.19, 0.31], leather)
  for (const z of [1.68, 2.32])
    wire(
      g,
      [
        [-2.23, 0.58, z],
        [-2.3, 0.82, z],
        [-2.67, 0.82, z],
        [-2.68, 0.58, z],
      ],
      0.025,
      '#8e8a76',
    )
  rod(g, [-3.21, 2.38, 1.28], [-3.21, 2.38, 2.72], 0.034, glow('#ffebbb', 2))
  const colors = ['#912623', '#fff3df', '#325382', '#fff3df']
  const stripe = canvasMap(128, 512, (c) => {
    for (let i = -4; i < 16; i++) {
      c.fillStyle = colors[(i + 4) % 4]
      c.beginPath()
      c.moveTo(0, i * 32)
      c.lineTo(128, i * 32 + 128)
      c.lineTo(128, i * 32 + 161)
      c.lineTo(0, i * 32 + 33)
      c.fill()
    }
  })
  const poleMat = new T.MeshPhongMaterial({
    map: stripe,
    emissiveMap: stripe,
    emissive: 0x777777,
    shininess: 68,
  })
  rod(g, [-1.32, 1.19, 3.62], [-1.32, 2.28, 3.62], 0.095, poleMat, 28)
  for (const y of [1.13, 2.28]) rod(g, [-1.32, y, 3.62], [-1.32, y + 0.06, 3.62], 0.126, steel)
}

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
  barber(g, wall)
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
