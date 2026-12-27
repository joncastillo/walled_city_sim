import { tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { emptyCarton, refuseSack } from '../../../../../components/props/street-litter'
import { newsprint, wrapper } from '../../../../../components/props/street-litter/paper'

export function debris(g: T.Group, length: number, seed: number) {
  const r = random(112 + seed)
  const paper = [newsprint(seed), newsprint(seed + 1)]
  const scraps = [0, 1, 2, 3].map(wrapper)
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
      const scrap = tag(new T.Mesh(crumple, k % 3 === 0 ? paper[i % 2] : scraps[k % scraps.length]), k % 3 === 0 ? 'road-litter-newsprint' : 'road-litter-scraps')
      scrap.position.set(x - side * r() * 0.19, 0.003 + k * 0.004, z + r() * 0.19)
      scrap.rotation.set(-Math.PI / 2, 0, r() * 6)
      g.add(scrap)
    }
  }
  if (seed !== 1) return
  const carton = emptyCarton()
  carton.position.set(-0.7, 0, -5.24)
  carton.rotation.y = -0.21
  g.add(tag(carton, 'road-litter-redbox'))
  const bag = refuseSack(seed)
  bag.position.set(-0.86, 0, -5.68)
  bag.rotation.y = 0.5
  g.add(tag(bag, 'road-litter-bag'))
}
