import * as T from 'three'
import { closeLid, type LidShape } from './lid-shape'

export type PortraitFit = {
  lid: LidShape
  tuck?: number
  warmth: number
  krea?: {
    filter: number
    brow: [height: number, arch: number, tilt: number, density: number]
  }
  grain: number
  closure: number
  iris: [width: number, height: number, centreY: number, inset?: number]
}

// The back of the neck is a separate UV island on the 5,371 point
// child head. Match the split edge to the rest of the neck. The cast
// already gives each pair identical joint weights.
export const nape = [
  [64, 5344], [1495, 5345], [36, 5346], [1496, 5369], [253, 5370], [1404, 5368], [10, 5348],
  [1401, 5357], [11, 5350], [1405, 5359], [12, 5360], [1397, 5367], [8, 5365],
]

// The portrait changes the eye line, lid clearance and surface planes. These
// corrections belong to its own clone, never to the shared expressions.
export function fitSurface(mesh: T.Mesh, geometry: T.BufferGeometry, fit: PortraitFit) {
  const { position, normal, uv } = geometry.attributes
  if (mesh.name.endsWith('Eyes')) {
    const [width, height, centreY, inset = .0018] = fit.iris
    // Both UV islands read in the same direction across the face.
    for (let i = 0; i < uv.count; i++) {
      // Keep the iris round when the opening changes height.
      const side = Math.sign(position.getX(i))
      uv.setX(i, .263 + (uv.getX(i) - .263) * width - side * inset)
      uv.setY(i, centreY + (uv.getY(i) - .933) * height)
    }
    return
  }
  if (!mesh.name.endsWith('Head')) return
  const blink = mesh.morphTargetDictionary?.blink
  const lid = blink !== undefined && geometry.morphTargetsRelative ? geometry.morphAttributes.position?.[blink] : null
  const previous = mesh.geometry === geometry ? normal.clone() : mesh.geometry.attributes.normal
  const v = new T.Vector3(), old = new T.Vector3()
  const offset = mesh.name === 'boyHead' ? -.037 : 0
  const seam = mesh.name === 'meiHead' && position.count === 5371 ? nape : []
  for (const [i, j] of seam) position.setXYZ(j, position.getX(i), position.getY(i), position.getZ(i))
  // The lower edge is fitted to the boy's crew neck. Five points on
  // one side have more neck influence than their matching shirt points.
  if (mesh.name === 'boyHead' && position.count === 4876) {
    const weights = geometry.attributes.skinWeight
    for (const i of [1276, 587, 3019, 588]) weights.setXY(i, .9, .1)
    weights.setXY(1241, .95, .05)
  }
  geometry.computeVertexNormals()
  for (let i = 0; i < normal.count; i++) {
    // The Krea neck and the knot of hair share a corner of the atlas.
    // Compress only the lower nape into the clear strip above the knot.
    const u = uv.getX(i), row = uv.getY(i) * 1200
    if (fit.krea && position.getZ(i) < .099 && position.getY(i) < 1.14 && row > 645 && u > .61) {
      const taper = T.MathUtils.smoothstep(u, .61, .725)
      uv.setY(i, (row - .73 * (row - 645) * taper) / 1200)
    }
    // Retain continuous normals across the split UV seams on the scalp and neck.
    const weight = T.MathUtils.smoothstep(position.getZ(i) - offset, -.026, -.01)
    old.fromBufferAttribute(previous, i)
    v.fromBufferAttribute(normal, i).lerp(old, weight).normalize()
    normal.setXYZ(i, v.x, v.y, v.z)
    if (lid && lid.getY(i) < 0) {
      const cover = T.MathUtils.smoothstep(-lid.getY(i), .0001, .006)
      const travel = lid.getY(i) * fit.closure
      lid.setY(i, closeLid(fit.lid, position.getX(i) + lid.getX(i), position.getY(i), travel))
      // A slight inward turn brings the outer corner against the lower rim.
      const tuck = (fit.tuck ?? 0) * T.MathUtils.smoothstep(-lid.getY(i), .00004, .0021)
      lid.setZ(i, lid.getZ(i) - .0012 * cover + tuck)
    }
  }
  for (const [i, j] of seam) normal.setXYZ(j, normal.getX(i), normal.getY(i), normal.getZ(i))
}
