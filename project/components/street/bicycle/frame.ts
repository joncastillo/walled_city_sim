import * as T from 'three'
import { rod, type XYZ } from '../../../../engine/objects'
import { ENAMEL_RUN } from './finish'

// Enamelled frame parts: tubes, pointed lugs with their gilt lining, and the UVs the enamel map asks for.
const along = (a: XYZ, b: XYZ, t: number) => a.map((v, i) => v + (b[i] - v) * t) as XYZ
// Each part starts somewhere else down the enamel map.
const shift = (at: XYZ) => Math.abs(Math.sin(at[0] * 37.1 + at[1] * 17.3 + at[2] * 53.7))

export function tube(g: T.Group, a: XYZ, b: XYZ, radius: number, finish: T.Material) {
  const m = rod(g, a, b, radius, finish, 16)
  const { uv } = m.geometry.attributes, length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * length / ENAMEL_RUN + shift(a))
  // Part of the frame: the chain stays lie close enough to the bottom bracket to be taken for part of the cranks.
  m.userData.fixed = true
  return m
}

/** For a torus, whose UVs run along the arc first and round the section second: turn them to suit the enamel. */
export function enamelArc(geometry: T.BufferGeometry, length: number, from: number) {
  const { uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i) * length / ENAMEL_RUN + from)
  return geometry
}

// A lug is a sleeve brazed over the end of a tube, its mouth cut to two points. A slightly longer, thinner sleeve
// under it shows as a gilt line round the mouth.
export function lug(g: T.Group, joint: XYZ, toward: XYZ, radius: number, length: number, enamel: T.Material, gilt: T.Material) {
  const reach = Math.hypot(toward[0] - joint[0], toward[1] - joint[1], toward[2] - joint[2])
  for (const [extra, more, finish] of [[.0032, 0, enamel], [.0016, .0035, gilt]] as const) {
    const sleeve = new T.CylinderGeometry(radius + extra, radius + extra, length + more, 24, 1, true)
    const p = sleeve.attributes.position, uv = sleeve.attributes.uv
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0) p.setY(i, p.getY(i) + .011 * Math.cos(2 * Math.atan2(p.getZ(i), p.getX(i))))
      uv.setY(i, uv.getY(i) * length / ENAMEL_RUN + shift(joint))
    }
    sleeve.computeVertexNormals()
    const m = new T.Mesh(sleeve, finish)
    m.position.set(...along(joint, toward, (length + more) / 2 / reach))
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...toward).sub(new T.Vector3(...joint)).normalize())
    // Part of the frame: whoever turns the cranks or wheels leaves it where it is.
    m.userData.fixed = true
    g.add(m)
  }
}
