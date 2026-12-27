import * as T from 'three'
import { random } from '../../../../engine/objects'

// A sheet of corrugated iron with a ragged eave. It spans left..right in x, its back edge at (y, back)
// and its eave `fall` lower at z = eave. pitch and rise set the waves. Units follow the caller.
export function corrugatedSheet(left: number, right: number, y: number, back: number, eave: number,
  fall: number, material: T.Material, { pitch = .048, rise = .009, seed = 25 } = {}) {
  const r = random(seed), columns = Math.round((right - left) / pitch * 8)
  const geometry = new T.PlaneGeometry(right - left, 1, columns, 3)
  const p = geometry.attributes.position, uv = geometry.attributes.uv
  const ends = Array.from({ length: columns + 1 }, (_, i) => (i % 12 ? 0 : r() * .11 * (eave - back)))
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), t = 1 - uv.getY(i), end = ends[Math.round(u * columns)]
    const x = left + u * (right - left)
    p.setXYZ(i, x, y - fall * t + rise * Math.sin(x * Math.PI * 2 / pitch), back + (eave - back - end) * t)
  }
  geometry.computeVertexNormals()
  const sheet = new T.Mesh(geometry, material)
  material.side = T.DoubleSide
  return sheet
}
