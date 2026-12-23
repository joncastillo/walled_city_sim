import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { approachLots, centerAt } from './plan'

// Where the traced walls stand either side of the walk at one depth, at most 2.5 m from its middle.
function wallsAt(z: number) {
  const middle = centerAt(z)
  let west = middle - 2.5, east = middle + 2.5
  for (const { ring } of approachLots) for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    if ((a.z > z) === (b.z > z)) continue
    const x = a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z)
    if (x < middle) west = Math.max(west, x)
    else east = Math.min(east, x)
  }
  return [west, east]
}

// A steel angle strutting the two sides apart, on bolted plates, with the odd lashing and rag.
export function crossbar(z: number, seed: number) {
  const g = new T.Group(), r = random(4111 + seed * 17)
  const [west, east] = wallsAt(z), span = east - west, mid = (west + east) / 2
  const steel = aged('#6a5846'), rust = aged('#7c4a30'), y = 2.73
  box(g, [mid, y, z], [span, .008, .05], steel)
  box(g, [mid, y - .021, z + .0205], [span - .004, .046, .008], steel)
  for (const [x, inward] of [[west, 1], [east, -1]]) {
    box(g, [x + inward * .006, y - .015, z], [.012, .14, .13], rust)
    for (const dy of [-.062, .032]) for (const dz of [-.043, .043])
      rod(g, [x + inward * .012, y + dy, z + dz], [x + inward * .024, y + dy, z + dz], .009, steel, 6)
    rod(g, [x + inward * .012, y - .08, z], [x + inward * .2, y - .024, z], .009, steel, 6)
  }
  for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) {
    const x = mid + (r() - .5) * span * .7
    for (let k = 0; k < 4; k++) wire(g, [[x + k * .007, y + .012, z - .027], [x + k * .007 + .004, y + .014, z + .029], [x + k * .007, y - .05, z + .028]], .0028, '#3b332a')
    const drop = .1 + r() * .24, cloth = new T.PlaneGeometry(.05 + r() * .09, drop, 5, 8), at = cloth.attributes.position
    for (let v = 0; v < at.count; v++) at.setZ(v, .012 * Math.sin(at.getX(v) * 90 + at.getY(v) * 14))
    cloth.computeVertexNormals()
    const rag = new T.Mesh(cloth, new T.MeshLambertMaterial({ color: ['#6f6a5e', '#7d4a3c', '#4d5a66'][Math.floor(r() * 3)], side: T.DoubleSide }))
    rag.position.set(x, y - .03 - drop / 2, z + .03)
    g.add(rag)
  }
  return g
}
