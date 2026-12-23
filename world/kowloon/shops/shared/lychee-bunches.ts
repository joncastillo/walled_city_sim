import * as T from 'three'
import { random, wire } from '../../../../engine/objects'

// Brown stalks joining fruit into bunches, and one peeled to show it is sweet.
export function lycheeStalks(g: T.Group, x: number, y: number, z: number) {
  const r = random(6011), wood = new T.MeshLambertMaterial({ color: '#7a5a30' })
  for (let n = 0; n < 7; n++) {
    const cx = x + (r() - .5) * .28, cz = z + (r() - .5) * .2, cy = y + .098
    wire(g, [[cx - .05, cy + .004, cz], [cx, cy + .022, cz + (r() - .5) * .04], [cx + .05, cy + .03, cz + (r() - .5) * .05]], .0032, wood)
    for (let i = 0; i < 4; i++) wire(g, [[cx - .025 + i * .022, cy + .018, cz], [cx - .04 + i * .03, cy - .012, cz + (i % 2 ? .028 : -.028)]], .0018, wood)
  }
  const flesh = new T.Mesh(new T.SphereGeometry(.017, 16, 12), new T.MeshPhongMaterial({ color: '#eee6da', shininess: 100, transparent: true, opacity: .92, emissive: '#2a2620' }))
  flesh.position.set(x + .11, y + .122, z - .1)
  g.add(flesh)
  const husk = new T.Mesh(new T.SphereGeometry(.0195, 16, 8, 0, 6.3, Math.PI / 2, Math.PI / 2), new T.MeshLambertMaterial({ color: '#a82e30', side: T.DoubleSide }))
  husk.position.copy(flesh.position)
  g.add(husk)
}
