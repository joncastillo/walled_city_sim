import * as T from 'three'
import { box, light, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { points } from './plan'

export function threshold(group: T.Group, scene: T.Scene) {
  const metal = aged('#7a6b5d')
  const wireTie = aged('#615344')
  const r = random(94)
  for (const z of [-0.38, -2.32, -5.19]) {
    box(group, [-.415, 2.562, z], [1.43, .044, .05], metal)
    for (const x of [-1.04, 0.19]) {
      rod(group, [x, 1.91, z], [x, 2.55, z], 0.016, metal)
      rod(group, [x, 1.9, z], [x, 1.942, z], 0.029, wireTie, 6)
    }
    rod(group, [-1.12, 1.962, z], [0.23, 1.962, z], 0.025, metal)
    for (let i = 0; i < 6; i++) {
      const x = -0.96 + i * 0.183
      wire(group, [[x, 2.31, z - 0.03], [x + 0.013, 1.924, z - 0.04],
        [x, 1.92, z + 0.042], [x + 0.02, 2.31, z + 0.037]], 0.005, wireTie)
    }
  }
  const paint = canvasMap(168, 384, (c) => {
    c.fillStyle = '#ce7924'
    c.font = 'bold 82px Arial'
    c.fillText('6A', 5, 115)
    c.fillText('36', 18, 219)
    c.fillRect(84, 240, 10, 116)
    for (let i = 0; i < 3600; i++)
      c.clearRect(r() * 168, r() * 384, 1 + r() * 3, 1 + r() * 5)
  })
  const mark = new T.Mesh(new T.PlaneGeometry(0.235, 0.57),
    new T.MeshLambertMaterial({ map: paint, alphaTest: 0.38 }))
  mark.rotation.y = Math.PI / 2
  mark.position.set(-1.127, 1.49, -0.26)
  group.add(mark)

  const base = points[0].z
  light(scene, [-0.36, 1.71, base + 0.22], '#fff1db', 3.7, 4.9)
  for (let i = 0; i < 8; i++) {
    const z = -0.15 - i * 0.37
    const brick = box(group, [-0.982, 0.038, z], [0.24, 0.076, 0.356], metal)
    brick.rotation.y = (r() - 0.5) * 0.04
  }
}
