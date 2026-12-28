import * as T from 'three'
import { docAt, docParts } from '../../engine/tag.ts'

type Shop = { x: number, z: number, width: number }

// The study's side wall became the street entrance when fitted in Mei's building.
// Keep the stains on the painted wall, including the lintel, with their original UVs.
export function clearSalonDoor(root: T.Object3D, shop: Shop) {
  const east = shop.x + shop.width, from = shop.z + .48, to = shop.z + 1.28, head = 2.05
  const bounds = new T.Box3()
  root.traverse(one => {
    if (!(one instanceof T.Mesh) || !one.material.transparent || docAt(one, 0) !== 'shop-damp') return
    const parts = docParts(one)
    if (parts && parts.length > 1) return
    one.updateWorldMatrix(true, false)
    const shape = one.geometry as T.BufferGeometry
    if (!shape.boundingBox) shape.computeBoundingBox()
    bounds.copy(shape.boundingBox!).applyMatrix4(one.matrixWorld)
    if (bounds.min.x < east - .025 || bounds.max.x > east || bounds.max.x - bounds.min.x > .002 ||
        bounds.min.y >= head || bounds.max.y <= 0 || bounds.max.z <= from || bounds.min.z >= to) return
    const cut = outsideDoor(shape, one.matrixWorld, from, to, head)
    if (!cut) {
      one.visible = false
      one.layers.disableAll()
      return
    }
    one.geometry = cut
    if (parts) parts[0][0] = cut.index!.count / 3
  })
}

// Split a decal triangle at a jamb or the head. Interpolate in its own space so this
// also works on the packed vertices of an older street export.
function outsideDoor(shape: T.BufferGeometry, world: T.Matrix4, from: number, to: number, head: number) {
  const attributes = Object.entries(shape.attributes), position = shape.attributes.position
  const points: number[][] = [], triangles: number[] = []
  const vertices = Array.from({ length: position.count }, (_, i) => {
    const { y, z } = new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(world)
    const values = [y, z]
    for (const [, attr] of attributes) for (let c = 0; c < attr.itemSize; c++) {
      const raw = attr.getComponent(i, c)
      values.push(attr instanceof T.Float16BufferAttribute ? T.DataUtils.fromHalfFloat(raw) : raw)
    }
    return values
  })
  function split(polygon: number[][], axis: number, edge: number, direction: number) {
    const outside: number[][] = [], inside: number[][] = []
    let last = polygon.at(-1)!
    for (const point of polygon) {
      const a = (last[axis] - edge) * direction, b = (point[axis] - edge) * direction
      if (a * b < 0) {
        const cross = last.map((v, k) => T.MathUtils.lerp(v, point[k], a / (a - b)))
        outside.push(cross)
        inside.push(cross)
      }
      if (b <= 0) outside.push(point)
      if (b >= 0) inside.push(point)
      last = point
    }
    if (outside.length >= 3) {
      const start = points.length
      points.push(...outside)
      for (let i = 2; i < outside.length; i++) triangles.push(start, start + i - 1, start + i)
    }
    return inside
  }
  for (let i = 0; i < (shape.index ?? position).count; i += 3) {
    const face = [i, i + 1, i + 2].map(k => vertices[shape.index?.getX(k) ?? k])
    const strip = split(split(face, 1, from, 1), 1, to, -1)
    split(strip, 0, head, -1)
  }
  if (!triangles.length) return
  const result = new T.BufferGeometry().setIndex(triangles)
  let first = 2
  for (const [name, attr] of attributes) {
    const values = points.flatMap(point => point.slice(first, first + attr.itemSize))
    result.setAttribute(name, new T.Float32BufferAttribute(values, attr.itemSize))
    first += attr.itemSize
  }
  result.computeBoundingBox()
  result.computeBoundingSphere()
  return result
}
