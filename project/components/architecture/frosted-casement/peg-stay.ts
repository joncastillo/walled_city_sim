import * as T from 'three'
import { box, rod } from '../../../../engine/objects'

// A flat stay behind the open light. The two end holes turn on the sash pin and transom peg.
// All dimensions in metres. The pivot is given in the fixed frame's coordinates.
export function pegStay(frame: T.Object3D, sash: T.Object3D, pivot: T.Vector3, steel: T.Material, worn: T.Material) {
  const peg = new T.Vector3(-.3, pivot.y, .041)
  const span = peg.distanceTo(pivot)
  const edge = .009
  const shape = new T.Shape()
  shape.moveTo(0, -edge)
  shape.lineTo(span, -edge)
  shape.absarc(span, 0, edge, -Math.PI / 2, Math.PI / 2, false)
  shape.lineTo(0, edge)
  shape.absarc(0, 0, edge, Math.PI / 2, 3 * Math.PI / 2, false)
  const intervals = Math.max(1, Math.round(span / .031))
  for (let i = 0; i <= intervals; i++) {
    const hole = new T.Path()
    hole.absarc(span * i / intervals, 0, .0046, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }
  const bar = new T.ExtrudeGeometry(shape, {
    depth: .003, curveSegments: 8, bevelSegments: 1, bevelSize: .00045, bevelThickness: .00045,
  })
  bar.rotateX(-Math.PI / 2)
  const mesh = new T.Mesh(bar, worn)
  mesh.rotation.y = Math.atan2(pivot.z - peg.z, peg.x - pivot.x)
  mesh.position.copy(pivot)
  frame.add(mesh)

  // Separate seats on the back of the sash rail and the front of the transom.
  box(sash, [-.23, .46, -.028], [.028, .018, .028], steel)
  box(frame, [peg.x, .425, .036], [.028, .018, .023], steel)
  for (const [point, bottom] of [[pivot, .4694], [peg, .4344]] as const) {
    const { x, y, z } = point
    rod(frame, [x, bottom, z], [x, y - .0008, z], .0065, steel, 12)
    rod(frame, [x, y - .0005, z], [x, y + .009, z], .0037, worn, 12)
  }
  rod(frame, [pivot.x, pivot.y + .0093, pivot.z], [pivot.x, pivot.y + .012, pivot.z], .006, steel, 12)
}
