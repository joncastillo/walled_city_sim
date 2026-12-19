import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Keep shared vertices, normals and UV seams when combining the block's fixed fittings.
export function paintGeometry(g: T.BufferGeometry, color: string, x: number, y: number, z: number, yaw: number) {
  g.rotateY(yaw).translate(x, y, z)
  const tint = new T.Color(color)
  const rgb = [tint.r, tint.g, tint.b].map(c => Math.round(c * 65535))
  const colors = new Uint16Array(g.attributes.position.count * 3)
  for (let i = 0; i < colors.length; i += 3) colors.set(rgb, i)
  g.setAttribute('color', new T.BufferAttribute(colors, 3, true))
  g.computeBoundingBox()
  return g
}

export function paintedCells(parts: T.BufferGeometry[], material: T.Material) {
  const cells = new Map<string, T.BufferGeometry[]>()
  const center = new T.Vector3()
  for (const part of parts) {
    part.boundingBox!.getCenter(center).divideScalar(12).floor()
    // Three.js merges indexed and unindexed geometry separately.
    const key = [center.x, center.y, center.z, !!part.index].join(',')
    const cell = cells.get(key)
    if (cell) cell.push(part)
    else cells.set(key, [part])
  }
  const group = new T.Group()
  for (const cell of cells.values()) group.add(new T.Mesh(mergeGeometries(cell)!, material))
  return group
}
