import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { reclaimed } from '../../../materials/reclaimed'

// A large pot on a gas ring with bamboo steamer baskets. Origin at the floor centre. Safe to batch.
// Without its stand the pot and baskets alone are drawn, the pot's foot at .355, to set on another ring.
export function steamer(baskets = 4, seed = 1, stand = true) {
  const g = new T.Group(), iron = aged('#4b463c'), tin = aged('#a3a49c'), cane = reclaimed(3), r = random(seed)
  for (let i = 0; stand && i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + .3
    rod(g, [Math.cos(a) * .17, 0, Math.sin(a) * .17], [Math.cos(a) * .13, .34, Math.sin(a) * .13], .014, iron, 8)
  }
  if (stand) {
    const ring = new T.Mesh(new T.TorusGeometry(.14, .014, 6, 28), iron)
    ring.rotation.x = Math.PI / 2
    ring.position.y = .34
    g.add(ring)
    rod(g, [0, .27, 0], [0, .31, 0], .075, iron, 20)
    wire(g, [[0, .28, 0], [.12, .2, -.05], [.16, .04, -.12], [.02, .02, -.2]], .009, '#7c3524')
  }
  const pot = [[0, .355], [.17, .355], [.19, .38], [.195, .62], [.207, .625], [.2, .632], [.185, .625], [.18, .39], [0, .37]]
  g.add(new T.Mesh(new T.LatheGeometry(pot.map(([x, y]) => new T.Vector2(x, y)), 30), tin))
  for (const s of [-1, 1]) wire(g, [[s * .196, .57, -.04], [s * .235, .575, -.03], [s * .235, .575, .03], [s * .196, .57, .04]], .007, tin)
  for (let i = 0; i < baskets; i++) {
    const y = .632 + i * .088, x = (r() - .5) * .012
    rod(g, [x, y, 0], [x, y + .083, 0], .185, cane, 30)
    for (const h of [.012, .07]) {
      const band = new T.Mesh(new T.TorusGeometry(.186, .006, 5, 34), new T.MeshLambertMaterial({ color: '#a9814b' }))
      band.rotation.x = Math.PI / 2
      band.position.set(x, y + h, 0)
      g.add(band)
    }
  }
  return g
}
