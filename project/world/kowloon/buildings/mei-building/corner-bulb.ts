// The store's own pendant bulb: the modelled holder, glass, flex and rose, with the lead a tenant ran from it across
// the ceiling and down the wall to a switch by the door. No photograph shows this room: the run is inferred.
import * as T from 'three'
import { b1Part, hasB1Part } from '../../../../components/architecture/b1-parts'
import { photoParts } from '../../../../components/architecture/b1-parts/photo'
import { box, rod, wire } from '../../../../../engine/objects'
import { bareBulb } from '../../../../components/household/rest-corner'
import { fine } from '../../../../materials/fine'
import { lampFinishes } from './fittings'
import { roundBulb } from './lamp-glass'

// at: the middle of the glass. ceiling: the slab's underside. south: the face of the door wall.
export function cornerBulb(at: [number, number, number], ceiling: number, south: number, switchX: number) {
  const g = new T.Group(), [x, y, z] = at
  if (!hasB1Part('lamp-bulb-glass')) {
    const plain = bareBulb(ceiling - y - .074)
    plain.position.set(x, ceiling, z)
    g.add(plain)
    return g
  }
  const put = (name: string, high: number) => {
    b1Part(g, name)
    const part = g.children[g.children.length - 1]
    part.position.set(x, high, z)
    return part
  }
  const glass = new T.MeshBasicMaterial({ color: new T.Color('#ffd59a').multiplyScalar(1.25), map: fine('glass') })
  roundBulb(glass, at)
  put('lamp-bulb-glass', y).traverse(o => { if (o instanceof T.Mesh) o.material = glass })
  photoParts(put('lamp-bulb-holder', y), lampFinishes)
  const flex = put('lamp-flex', y + .11)
  flex.scale.y = Math.max(.001, ceiling - y - .11)
  photoParts(flex, lampFinishes)
  photoParts(put('lamp-rose', ceiling), lampFinishes)
  const cord = new T.MeshStandardMaterial({ color: '#2b251c', roughness: .8, map: fine('braid') })
  const wood = new T.MeshStandardMaterial({ color: '#5a4432', roughness: .7 }), bakelite = new T.MeshStandardMaterial({ color: '#2a1a12', roughness: .3 })
  const china = new T.MeshStandardMaterial({ color: '#d6d0bc', roughness: .3 })
  // Across the slab on china cleats, sagging between them, then down the wall.
  const wall = south - .012, high = ceiling - .012, sx = switchX, sy = ceiling - 1.22
  wire(g, [[x + .03, high, z], [(x + sx) / 2 + .03, high - .045, (z + wall) / 2], [sx, high, wall - .02], [sx, high - .05, wall], [sx + .012, (high + sy) / 2, wall], [sx, sy + .055, wall]], .0042, cord)
  for (const [cx, cy, cz] of [[(x * 3 + sx) / 4 + .015, ceiling, (z * 3 + wall) / 4], [sx, ceiling, wall - .02], [sx + .012, (high + sy) / 2, south]] as const)
    rod(g, [cx, cy, cz], cy === ceiling ? [cx, cy - .022, cz] : [cx, cy, cz - .022], .011, china, 10)
  box(g, [sx, sy, south - .009], [.092, .11, .018], wood)
  rod(g, [sx, sy, south - .018], [sx, sy, south - .045], .033, bakelite, 24)
  rod(g, [sx, sy, south - .045], [sx, sy - .022, south - .07], .0045, new T.MeshStandardMaterial({ color: '#97793c', roughness: .35, metalness: .8 }), 10)
  return g
}
