import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, paint, rod, wire } from '../../../../../engine/objects'

function television(g: T.Group, y: number) {
  const tv = new T.Group()
  tv.position.set(-8.19, y, -4.42)
  tv.rotation.y = -1.32
  g.add(tv)
  const black = '#211f1e'
  const silver = '#999588'
  box(tv, [0, 0.024, 0], [0.48, 0.048, 0.29], black)
  box(tv, [0, 0.228, -0.04], [0.5, 0.36, 0.306], '#48332b')
  box(tv, [0, 0.23, 0.125], [0.52, 0.378, 0.06], black)
  box(tv, [-0.052, 0.23, 0.16], [0.391, 0.326, 0.014], silver)
  const glass = new T.Mesh(
    new RoundedBoxGeometry(0.376, 0.31, 0.112, 4, 0.054),
    new T.MeshStandardMaterial({ color: '#39484a', roughness: 0.19 }),
  )
  glass.position.set(-0.052, 0.23, 0.138)
  tv.add(glass)
  for (const h of [0.27, 0.355]) {
    rod(tv, [0.2, h, 0.155], [0.2, h, 0.177], 0.034, silver, 20)
    box(tv, [0.2, h, 0.181], [0.01, 0.053, 0.009], black).rotation.z = h * 11
  }
  for (let i = 0; i < 11; i++) box(tv, [0.2, 0.074 + i * 0.013, 0.157], [0.076, 0.004, 0.004], silver)
  for (let i = 0; i < 15; i++) box(tv, [0.252, 0.324, 0.06 - i * 0.014], [0.004, 0.093, 0.006], black)
  wire(
    g,
    [
      [-8.05, y + 0.11, -4.53],
      [-7.96, y + 0.06, -4.61],
      [-7.94, y + 0.51, -4.45],
      [-7.938, y + 0.61, -4.31],
    ],
    0.006,
  )
  box(g, [-7.92, y + 0.61, -4.31], [0.055, 0.115, 0.08], '#cdc5ac')
}

export function bowl(g: T.Group, x: number, y: number, z: number) {
  const profile = [
    [0, 0],
    [0.033, 0],
    [0.034, 0.01],
    [0.051, 0.022],
    [0.065, 0.046],
    [0.071, 0.067],
    [0.067, 0.067],
    [0.061, 0.048],
    [0.047, 0.026],
    [0.03, 0.015],
    [0, 0.015],
  ]
  const dish = new T.Mesh(
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      24,
    ),
    paint('#d2dace'),
  )
  dish.position.set(x, y, z)
  g.add(dish)
  const rim = new T.Mesh(new T.TorusGeometry(0.069, 0.0025, 5, 24), paint('#234983'))
  rim.rotation.x = Math.PI / 2
  rim.position.set(x, y + 0.066, z)
  g.add(rim)
}

export function dining(g: T.Group, floor: number) {
  television(g, floor + 0.82)
  const steel = '#bbb9ad'
  const y = floor + 0.765
  box(g, [-8.75, y - 0.022, -4.988], [1.116, 0.027, 0.006], steel)
  bowl(g, -9.09, y, -5.18)
  for (const d of [0, 0.014])
    rod(g, [-9.18, y + 0.071, -5.16 + d], [-8.95, y + 0.071, -5.2 + d], 0.0035, '#89362a')
  for (let i = 0; i < 4; i++) bowl(g, -8.38, y + i * 0.023, -5.18)
  for (const [x, z, h, cap] of [
    [-8.36, -5.43, 0.23, '#c53b28'],
    [-8.48, -5.39, 0.17, '#dec988'],
  ] as const) {
    rod(g, [x, y, z], [x, y + h * 0.72, z], 0.036, '#36231a', 16)
    rod(g, [x, y + h * 0.72, z], [x, y + h, z], 0.016, '#39231c', 16)
    rod(g, [x, y + 0.028, z], [x, y + 0.102, z], 0.037, '#e6b868', 16)
    rod(g, [x, y + h, z], [x, y + h + 0.023, z], 0.019, cap, 16)
  }
  for (const [x, z, base, h] of [
    [-8.2, -3.75, 0, 0.11],
    [-8.2, -3.75, 0.12, 0.23],
    [-8.22, -4.01, 0, 0.09],
  ]) {
    rod(g, [x, floor + 0.82 + base, z], [x, floor + 0.82 + h, z], 0.118, '#777973', 24)
    rod(g, [x, floor + 0.82 + h, z], [x, floor + 0.83 + h, z], 0.124, steel, 24)
  }
  rod(g, [-8.2, floor + 1.06, -3.75], [-8.2, floor + 1.093, -3.75], 0.031, '#302b24')
}
