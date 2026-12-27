import * as T from 'three'
import type { XYZ } from '../../../../engine/objects'

// A soft stuffed block: rounded at every edge and rumpled. It stays a BoxGeometry of the given size, because
// rooms that dress the bed in their own cloth find its parts by their measurements.
export function pad(parent: T.Object3D, position: XYZ, size: XYZ, material: T.Material, radius: number, rumple = 0, seed = 0) {
  const fine = (v: number) => Math.max(2, Math.min(40, Math.ceil(v / .018)))
  const geometry = new T.BoxGeometry(...size, fine(size[0]), fine(size[1]), fine(size[2]))
  const at = geometry.attributes.position, p = new T.Vector3(), core = new T.Vector3()
  const r = Math.min(radius, Math.min(...size) / 2)
  const half = new T.Vector3(size[0] / 2 - r, size[1] / 2 - r, size[2] / 2 - r)
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    core.copy(p).clamp(half.clone().negate(), half)
    p.sub(core)
    if (p.lengthSq() > 0) p.setLength(r)
    p.add(core)
    const wave = Math.sin(p.x * 31 + p.z * 13 + seed) * Math.sin(p.z * 23 - p.x * 9 + seed * 2) + .5 * Math.sin(p.z * 57 + p.y * 40 + seed)
    at.setXYZ(i, p.x, p.y + rumple * wave * (p.y > 0 ? 1 : .25), p.z)
  }
  geometry.computeVertexNormals()
  // Lay the print out in metres, 45 cm across and 90 cm along, so a narrow edge is not squeezed or smeared.
  const normal = geometry.attributes.normal, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i)), nz = Math.abs(normal.getZ(i))
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const [u, v] = ny >= nx && ny >= nz ? [x, z] : nx >= nz ? [y, z] : [x, y]
    uv.setXY(i, u / .45 + seed * .37, v / .9 + seed * .21)
  }
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...position)
  parent.add(mesh)
  return mesh
}
