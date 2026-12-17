import * as T from 'three'
import { box, rod, wire, paint, type XYZ } from '../../../../engine/objects'
import { layout } from './layout'

const leather = new T.MeshPhongMaterial({ color: '#912020', specular: 0x694440, shininess: 29 })
const chrome = new T.MeshPhongMaterial({ color: '#aaa391', specular: 0xdad6b8, shininess: 54 })

function cushion(g: T.Group, at: XYZ, size: XYZ) {
  const pad = new T.Mesh(new T.SphereGeometry(1, 24, 16), leather)
  pad.scale.set(...size)
  pad.position.set(...at)
  g.add(pad)
  return pad
}

export function chair(g: T.Group, x: number, z: number) {
  const base = new T.Mesh(
    new T.LatheGeometry(
      [
        new T.Vector2(0.31, 0.01),
        new T.Vector2(0.295, 0.058),
        new T.Vector2(0.14, 0.094),
        new T.Vector2(0.096, 0.16),
        new T.Vector2(0.086, 0.47),
      ],
      24,
    ),
    chrome,
  )
  base.position.set(x, 0, z)
  g.add(base)
  cushion(g, [x, 0.513, z], [0.285, 0.098, 0.31])
  cushion(g, [x + 0.237, 0.824, z], [0.076, 0.335, 0.297]).rotation.z = -0.19
  for (const s of [-1, 1]) {
    const edge = z + s * 0.305
    wire(
      g,
      [
        [x - 0.236, 0.475, edge],
        [x - 0.24, 0.719, edge],
        [x + 0.17, 0.774, edge],
        [x + 0.23, 0.56, edge],
      ],
      0.018,
      chrome,
    )
    cushion(g, [x - 0.042, 0.765, edge], [0.245, 0.042, 0.052]).rotation.z = 0.1
    rod(g, [x + 0.227, 0.54, z + s * 0.178], [x + 0.321, 1.04, z + s * 0.178], 0.013, chrome)
  }
  for (let i = -2; i < 3; i++)
    rod(g, [x + 0.316, 1.009, z + i * 0.08], [x + 0.34, 1.009, z + i * 0.08], 0.011, chrome)
}

export function dryer(g: T.Group) {
  const ivory = '#cfb583'
  const casing = new T.Mesh(new T.SphereGeometry(0.219, 24, 16), paint(ivory))
  casing.position.set(-1.91, 2.207, -1.14)
  g.add(casing)
  const hood = new T.Mesh(
    new T.CylinderGeometry(0.218, 0.233, 0.216, 28, 1, true),
    new T.MeshPhongMaterial({ color: '#534032', side: T.DoubleSide, shininess: 52 }),
  )
  hood.position.set(-1.712, 2.17, -1.14)
  hood.rotation.z = 1.39
  g.add(hood)
  for (const s of [-1, 1]) {
    const z = -1.14 + s * 0.239
    rod(g, [-1.91, 2.21, z], [-1.72, 2.17, z], 0.016, chrome)
    rod(g, [-1.91, 2.21, z], [-1.91, 2.21, z + s * 0.025], 0.034, chrome)
  }
  wire(
    g,
    [
      [-2.14, 2.4, -1.14],
      [-1.93, 2.44, -1.14],
      [-1.91, 2.26, -1.14],
    ],
    0.024,
    chrome,
  )
}

export function station(g: T.Group) {
  const x = -layout.depth + layout.shelfDepth / 2
  const wood = '#6a4229'
  for (const y of [0.59, 0.875]) box(g, [x, y, 0], [layout.shelfDepth, 0.032, 3.24], wood)
  for (const z of [-1.6, -0.79, 0, 0.79, 1.6])
    box(g, [x, 0.732, z], [layout.shelfDepth - 0.01, 0.251, 0.028], wood)
  for (const z of [-1.24, -0.45, 0.3, 1.18]) {
    for (let i = 0; i < 3; i++)
      box(
        g,
        [x, 0.638 + i * 0.057, z + i * 0.018],
        [0.274, 0.052, 0.426],
        ['#cebe9c', '#8b9795', '#e3d8bc'][i],
      ).rotation.y = 0.065 * i
  }
  for (const [i, z] of [-1.27, -1.159, -0.942, -0.125, 0.06, 0.193, 1.34].entries()) {
    const h = [0.17, 0.144, 0.21, 0.176, 0.25, 0.2, 0.139][i]
    const bottle = new T.Mesh(
      new T.LatheGeometry(
        [
          new T.Vector2(0.052, 0),
          new T.Vector2(0.049, h * 0.69),
          new T.Vector2(0.023, h * 0.88),
          new T.Vector2(0.018, h),
          new T.Vector2(0, h),
        ],
        14,
      ),
      paint(['#326544', '#e1b541', '#335789'][i % 3]),
    )
    bottle.position.set(x, 0.892, z)
    g.add(bottle)
    rod(g, [x, 0.892 + h, z], [x, 0.922 + h, z], 0.02, '#212017')
    rod(g, [x, 0.932, z], [x, 0.966, z], 0.052, '#daceaa')
  }
}
