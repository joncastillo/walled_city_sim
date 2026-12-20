import { about, tag } from '../../../../engine/tag'
import * as T from 'three'
import { rod, wire, random } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'

// Wrought iron balustrade for a straight flight, in the red-painted geometric pattern of mplus.jpg.
// From (x0, y0) to (x1, y1) at depth z; the rail runs .84 above the stair line.
export function stairRail(g: T.Group, x0: number, y0: number, x1: number, y1: number, z: number) {
  const iron = aged('#7a3322'), r = random(Math.round(Math.abs(x0 * 100 + y1 * 10)))
  const length = Math.hypot(x1 - x0, y1 - y0), count = Math.max(4, Math.round(length / .13))
  const at = (t: number, up = 0): [number, number, number] => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + up, z]
  about(g, 'home-stair-balustrade', () => { for (let i = 0; i <= count; i++) {
    const t = i / count
    rod(g, at(t, .02), at(t, .84), .011, iron, 6)
  }
  // Lower and upper bars, and a repeated stepped diamond between them.
  rod(g, at(0, .15), at(1, .15), .012, iron, 6)
  rod(g, at(0, .62), at(1, .62), .012, iron, 6)
  for (let i = 0; i < count; i += 2) {
    const a = i / count, b = (i + 1) / count, c = (i + 2) / count
    wire(g, [at(a, .15), at(b, .39), at(c, .15)], .0045, '#7a3322')
    wire(g, [at(a, .62), at(b, .39), at(c, .62)], .0045, '#7a3322')
  } })
  // The top rail is worn bare where hands slide.
  about(g, 'home-stair-rail-top', () => { rod(g, at(0, .86), at(1, .86), .022, new T.MeshStandardMaterial({ color: '#8f3a22', roughness: .4, metalness: .35 }), 10) })
  // A cloth left over the rail, as in the photograph.
  const cloth = new T.Mesh(new T.PlaneGeometry(.34, .5, 4, 6), new T.MeshStandardMaterial({ color: '#b08a3a', roughness: .95, side: T.DoubleSide }))
  const p = at(.55, .62)
  cloth.position.set(p[0], p[1] - .02, z)
  cloth.rotation.set(0, Math.PI / 2, Math.atan2(y1 - y0, x1 - x0) * .2)
  const pos = cloth.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setZ(i, (r() - .5) * .04 + Math.sin(pos.getY(i) * 9) * .015)
  cloth.geometry.computeVertexNormals()
  g.add(tag(cloth, 'home-stair-cloth'))
}
