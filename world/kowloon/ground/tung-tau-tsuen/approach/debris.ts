import { about, tag } from '../../../../../engine/tag'
import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { refuseSack } from '../../../../../components/props/street-litter'
import { canvasMap } from '../../../../../materials/canvas-map'

export function debris(g: T.Group, length: number, seed: number) {
  const r = random(112 + seed)
  const print = canvasMap(256, 224, (c) => {
    c.fillStyle = '#c6bca1'
    c.fillRect(0, 0, 256, 224)
    c.fillStyle = '#8a3822'
    c.fillRect(11, 10, 234, 35)
    for (let y = 56; y < 214; y += 6) {
      c.fillStyle = r() > 0.2 ? '#605d51' : '#827968'
      for (let j = 0; j < 3; j++) c.fillRect(12 + j * 78, y, 51 + r() * 20, 3)
    }
  })
  const paper = new T.MeshLambertMaterial({ map: print, side: T.DoubleSide })
  const colors = ['#98724a', '#ddd6c5', '#896e70', '#524740']
  const scraps = colors.map(color => new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
  for (let i = 0; i < length * 0.67; i++) {
    const side = i % 3 ? 1 : -1
    const z = -0.3 - r() * (length - 0.62)
    const x = side * (0.62 + 0.33 * r())
    if (seed === 1 && x < 0 && z > -3.22) continue
    for (let k = 0; k < 2 + r() * 4; k++) {
      const size = 0.05 + r() ** 2 * 0.23
      const crumple = new T.PlaneGeometry(size, size * 0.82, 5, 4)
      const pos = crumple.attributes.position
      for (let n = 0; n < pos.count; n++) {
        const crease = Math.abs(pos.getX(n) - 0.016) / size
        pos.setZ(n, size * (r() ** 2 * 0.23 + crease * 0.12))
      }
      crumple.computeVertexNormals()
      const scrap = tag(new T.Mesh(crumple, k % 3 === 0 ? paper : scraps[k % scraps.length]), k % 3 === 0 ? 'road-litter-newsprint' : 'road-litter-scraps')
      scrap.position.set(x - side * r() * 0.19, 0.003 + k * 0.004, z + r() * 0.19)
      scrap.rotation.set(-Math.PI / 2, 0, r() * 6)
      g.add(scrap)
    }
  }
  if (seed !== 1) return
  about(g, 'road-litter-redbox', () => { box(g, [-0.83, 0.053, -5.41], [0.21, 0.106, 0.13], '#813f2b').rotation.y = -0.21 })
  const bag = refuseSack(seed)
  bag.position.set(-0.86, 0, -5.68)
  bag.rotation.y = 0.5
  g.add(tag(bag, 'road-litter-bag'))
}
