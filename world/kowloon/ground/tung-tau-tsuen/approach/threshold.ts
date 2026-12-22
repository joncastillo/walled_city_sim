import { about, tag } from '../../../../../engine/tag'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { canvasMap } from '../../../../../materials/canvas-map'

export function threshold(group: T.Group) {
  const metal = aged('#7a6b5d')
  const wireTie = aged('#615344')
  const r = random(94)
  about(group, 'road-pipe-rack', () => { for (const z of [-0.38, -2.32, -5.19]) {
    box(group, [-.78, 2.562, z], [.70, .044, .05], metal)
    for (const x of [-1.04, -.46]) {
      rod(group, [x, 1.91, z], [x, 2.55, z], 0.016, metal)
      rod(group, [x, 1.9, z], [x, 1.942, z], 0.029, wireTie, 6)
    }
    rod(group, [-1.12, 1.90, z], [-.43, 1.90, z], 0.025, metal)
    for (let i = 0; i < 5; i++) {
      const x = -0.96 + i * .108
      wire(group, [[x, 2.31, z - 0.03], [x + 0.013, 1.88, z - 0.04],
        [x, 1.88, z + 0.042], [x + 0.02, 2.31, z + 0.037]], 0.005, wireTie)
    }
  } })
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
  tag(mark, 'road-painted-number')
  group.add(mark)

  about(group, 'road-loose-bricks', () => { for (let i = 0; i < 8; i++) {
    const z = -0.15 - i * 0.37
    const brick = box(group, [-0.982, 0.038, z], [0.24, 0.076, 0.356], metal)
    brick.rotation.y = (r() - 0.5) * 0.04
  } })
}
