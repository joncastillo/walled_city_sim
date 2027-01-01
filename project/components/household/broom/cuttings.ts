import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const slope = Math.tan(.13)

// Leave a fraction of a millimetre under the tips even when the broom leans up to .13 radians either way.
export function trimTips(geometry: T.BufferGeometry) {
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const floor = .0004 + Math.abs(p.getZ(i)) * slope
    if (p.getY(i) < floor) p.setY(i, floor)
  }
}

// Find the exposed ridge of the last segment of a tapered stalk. Use the actual mesh edge so the
// cut hairs travel with the grass even when the number of stalks and rings changes on phones.
function ridge(stem: T.TubeGeometry, face: number) {
  const p = stem.attributes.position
  const stride = stem.parameters.radialSegments + 1
  let tip = p.count - stride
  for (let i = tip + 1; i < p.count - 1; i++) {
    if (face * p.getZ(i) > face * p.getZ(tip)) tip = i
  }
  return new T.Line3(new T.Vector3().fromBufferAttribute(p, tip), new T.Vector3().fromBufferAttribute(p, tip - stride))
}

// Sample each half with three spans, even when one end is longer. The middle ring stays on the ridge.
class Snag extends T.CatmullRomCurve3 {
  override getPointAt(t: number, target?: T.Vector3) { return this.getPoint(t, target) }
  override getTangentAt(t: number, target?: T.Vector3) { return this.getTangent(t, target) }
}

// Short locks drape over the outer stalks. Adjacent hairs share a bend but come loose at the ends.
export function caught(r: () => number, color: string, stems: T.TubeGeometry[]) {
  const strands: T.BufferGeometry[] = []
  for (const face of [-1, 1]) {
    const edges = stems.map(stem => ridge(stem, face))
    // Stems are ordered across the fan. Pick an exposed stalk in each narrow strip.
    const strips = Math.min(24, Math.floor(edges.length / 5))
    for (let i = 0; i < strips; i++) {
      const strip = edges.slice(Math.floor(i * edges.length / strips), Math.floor((i + 1) * edges.length / strips))
      const edge = strip.reduce((a, b) => face * a.start.z > face * b.start.z ? a : b)
      const along = .09 + r() ** 2 * .64, angle = (r() - .5) * 1.9
      const length = .005 + r() * .011, sag = .001 + r() * .005
      const count = 1 + Math.floor(r() ** 1.4 * 9)
      const step = Math.min(.03, .00052 / edge.distance())
      for (let j = 0; j < count; j++) {
        const seat = edge.at(along + j * step, new T.Vector3())
        const turn = angle + (r() - .5) * .42, radius = .00009 + r() * .0001
        seat.z += face * radius
        const end = (sign: number) => {
          const reach = sign * length * (.45 + r() * .75)
          return new T.Vector3(seat.x + Math.cos(turn) * reach,
            seat.y + Math.sin(turn) * reach - sag * (.55 + r()), seat.z + face * (.001 + r() * .003))
        }
        const path = new Snag([end(-1), seat, end(1)])
        const strand = new T.TubeGeometry(path, 6, radius, 3)
        trimTips(strand)
        strands.push(strand)
      }
    }
  }
  return new T.Mesh(mergeGeometries(strands), new T.MeshStandardMaterial({ color, roughness: .48 }))
}
