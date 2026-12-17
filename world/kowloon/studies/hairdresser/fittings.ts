import * as T from 'three'
import { box, rod, wire, paint, random } from '../../../../engine/objects'
import { layout } from './layout'

import { nickel } from './chair'
import { canvasMap } from '../../../../materials/canvas-map'

export function dryer(g: T.Group) {
  const ivory = '#cfb583'
  const casing = new T.Mesh(new T.SphereGeometry(0.219, 24, 16), paint(ivory))
  casing.position.set(-1.91, 2.207, -1.14)
  g.add(casing)
  const hood = new T.Mesh(
    new T.CylinderGeometry(0.218, 0.233, 0.216, 28, 1, true),
    new T.MeshPhongMaterial({ color: '#473830', side: T.DoubleSide, shininess: 68, transparent: true, opacity: .74, depthWrite: false }),
  )
  hood.position.set(-1.712, 2.17, -1.14)
  hood.rotation.z = 1.39
  g.add(hood)
  for (const end of [-1, 1]) {
    const ring = new T.Mesh(new T.TorusGeometry(end < 0 ? .218 : .233, .009, 6, 28), nickel)
    ring.rotation.y = Math.PI / 2
    ring.rotateX(.18)
    ring.position.set(-1.712 + end * .106, 2.17 - end * .019, -1.14)
    g.add(ring)
  }
  rod(g, [-1.74, 2.17, -1.14], [-1.73, 2.17, -1.14], .183, '#34271f', 24)
  for (const s of [-1, 1]) {
    const z = -1.14 + s * 0.239
    rod(g, [-1.91, 2.21, z], [-1.72, 2.17, z], 0.016, nickel)
    rod(g, [-1.91, 2.21, z], [-1.91, 2.21, z + s * 0.025], 0.034, nickel)
  }
  wire(
    g,
    [
      [-2.14, 2.4, -1.14],
      [-1.93, 2.44, -1.14],
      [-1.91, 2.26, -1.14],
    ],
    0.024,
    nickel,
  )
}

export function station(g: T.Group) {
  const x = -layout.depth + layout.shelfDepth / 2
  const rng = random(41)
  const grain = canvasMap(512, 128, (c) => {
    c.fillStyle = '#604935'
    c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 275; i++) {
      const x = rng() * 512
      const y = rng() * 128
      c.fillStyle = i % 4 ? '#a1805935' : '#3c271f6c'
      c.fillRect(x, y, 16 + rng() * 144, 0.4 + rng() * 2)
    }
  })
  const wood = new T.MeshPhongMaterial({ map: grain, specular: 0x251d17, shininess: 22 })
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
  box(g, [x + 0.038, 0.914, 0.69], [0.135, 0.049, 0.069], '#302c25').rotation.y = 0.16
  box(g, [x + 0.108, 0.928, 0.676], [0.048, 0.022, 0.072], nickel).rotation.y = 0.16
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
