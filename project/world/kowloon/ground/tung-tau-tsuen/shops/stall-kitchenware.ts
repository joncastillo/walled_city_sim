import * as T from 'three'
import { rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { stalls } from './plan'

// Kitchenware at the second stall: black pots on the paving under the table, ladles on a rail across its front and
// a striped film bag at its east end. Inferred: a period stall's usual stock, not read from a photograph.
export function stallKitchenware(g: T.Group) {
  const s = stalls[1], black = aged('#2e2c28')
  const tin = new T.MeshStandardMaterial({ color: '#9a9a92', roughness: .35, metalness: .7, side: T.DoubleSide })
  const dark = new T.MeshStandardMaterial({ color: '#2e2c28', roughness: .55, metalness: .4, side: T.DoubleSide })
  const pot = (x: number, y: number, z: number, radius: number, high: number, knob: boolean) => {
    rod(g, [x, y, z], [x, y + high, z], radius, black, 18)
    rod(g, [x, y + high, z], [x, y + high + .012, z], radius + .012, black, 18)
    if (knob) rod(g, [x, y + high + .012, z], [x, y + high + .045, z], .022, black, 8)
  }
  // West of the crate of empties, and in front of the slatted crate. The small one sits on the big one's lid.
  pot(s.east - .78, .002, s.north + .18, .14, .17, false)
  pot(s.east - .78, .1845, s.north + .18, .11, .09, true)
  pot(s.east - 1.1, .002, s.north + .13, .11, .22, true)

  // The rail stands clear of the oilcloth and hooks over the edge of the table top.
  const z = s.north - .055, edge = s.north - .012
  rod(g, [s.east - .85, .78, z], [s.east - .2, .78, z], .007, black, 6)
  for (const x of [s.east - .83, s.east - .22]) wire(g, [[x, .78, z], [x, .868, edge], [x, .868, s.north + .012]], .005, black)
  for (const [i, back] of [.74, .6, .47, .34].entries()) {
    const x = s.east - back, long = .2 + (i % 3) * .05, metal = i % 2 ? tin : dark
    wire(g, [[x, .795, z + .008], [x, .775, z - .012], [x, .78 - long, z - .008]], .005, metal)
    const bowl = new T.Mesh(new T.SphereGeometry(.036 + (i % 2) * .008, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), metal)
    bowl.position.set(x, .78 - long, z - .008)
    bowl.scale.z = .45
    g.add(bowl)
  }

  // White film with grey stripes, slumped on its own weight, hung by both handles from the table's edge.
  const shape = new T.SphereGeometry(.11, 20, 16), at = shape.attributes.position, colors = new Float32Array(at.count * 3)
  const white = new T.Color('#d8d6cc'), grey = new T.Color('#6f747a')
  for (let k = 0; k < at.count; k++) {
    const x = at.getX(k), y = at.getY(k), deep = at.getZ(k), pinch = 1 - Math.max(0, y / .11) * .65
    at.setXYZ(k, x * pinch + Math.sin(y * 70) * .006, y * 1.25, deep * pinch * .65)
    ;(Math.floor((x + 1) / .034) % 2 ? grey : white).toArray(colors, k * 3)
  }
  shape.setAttribute('color', new T.BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  const bag = new T.Mesh(shape, new T.MeshStandardMaterial({ vertexColors: true, roughness: .45 }))
  const x = s.east - .08, out = s.north - .11
  bag.position.set(x, .52, out)
  g.add(bag)
  for (const dx of [-.035, .035]) wire(g, [[x + dx, .62, out], [x + dx * .4, .77, z - .01], [x + dx * .2, .868, edge], [x, .868, s.north + .012]], .006, '#c9c7bd')
}
