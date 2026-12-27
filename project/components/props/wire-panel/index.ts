import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { aged } from '../../../materials/oxidation'
import type { XYZ } from '../../../../engine/objects'

// A sheet of welded galvanised mesh gone rusty, standing off a wall. Centred on the origin in the XY plane,
// facing +z. `bend` pulls the top corner on the +x side out of the plane, as a knocked sheet does.
export function wirePanel(width: number, height: number, { pitch = .03, upright = .052, bend = 0 } = {}) {
  const wires: T.BufferGeometry[] = []
  const wire = (from: XYZ, to: XYZ, radius: number) => {
    const a = new T.Vector3(...from), along = new T.Vector3(...to).sub(a), length = along.length()
    const g = new T.CylinderGeometry(radius, radius, length, 5, Math.ceil(length / .04), true)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize()))
    g.translate(...a.addScaledVector(along, length / 2).toArray())
    wires.push(g)
  }
  const w = width / 2, h = height / 2
  // The two layers are welded face to face: uprights behind, the closer bars in front.
  const columns = Math.round(width / upright), rows = Math.round(height / pitch)
  for (let i = 0; i <= columns; i++) {
    const x = -w + width * i / columns
    // A few cut ends stick past the last bar.
    wire([x, -h - .006 * (i % 3), -.0018], [x, h + .004 + .007 * (i * 5 % 3), -.0018], i % columns ? .0017 : .0026)
  }
  for (let i = 0; i <= rows; i++) {
    const y = -h + height * i / rows
    wire([-w - .003 * (i % 4), y, .0018], [w + .003 * (i % 3), y, .0018], i % rows ? .0017 : .0026)
  }
  const sheet = mergeGeometries(wires)!
  const at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i)
    const corner = Math.max(0, (x / w + y / h - 1.1) / .9)
    at.setZ(i, at.getZ(i) + bend * corner * corner + .004 * Math.sin(x * 17 + y * 9))
  }
  sheet.computeVertexNormals()
  return new T.Mesh(sheet, aged('#8a857a'))
}
