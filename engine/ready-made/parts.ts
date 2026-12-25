import * as T from 'three'
import type { Still } from './still'

// Some triangles of one still shape, small enough that it is either in sight or not.
export type Part = { still: Still, faces: Uint32Array, middle: T.Vector3 }

// Long shapes are cut into blocks of this many metres.
const block = 2.5, most = 60000

export function partsOf(still: Still): Part[] {
  const { shape } = still, order = shape.index!.array, points = shape.attributes.position.array
  const count = order.length / 3, box = new T.Box3().setFromArray(points as Float32Array), length = box.getSize(new T.Vector3())
  const middle = box.getCenter(new T.Vector3())
  if (Math.max(length.x, length.y, length.z) < block * 1.5 && count * 3 < most)
    return [{ still, middle, faces: Uint32Array.from({ length: count }, (_, i) => i) }]
  const blocks = new Map<string, number[]>()
  for (let face = 0; face < count; face++) {
    const place = [0, 1, 2].map(axis => Math.floor(
      (points[order[face * 3] * 3 + axis] + points[order[face * 3 + 1] * 3 + axis] + points[order[face * 3 + 2] * 3 + axis]) / 3 / block))
    let key = place.join(), list = blocks.get(key)
    // One part is one drawing of at most 65,535 corners.
    while (list && list.length * 3 >= most) list = blocks.get(key += '+')
    if (list) list.push(face)
    else blocks.set(key, [face])
  }
  return [...blocks].map(([key, faces]) => ({ still, faces: Uint32Array.from(faces),
    middle: new T.Vector3(...key.replace(/\++$/, '').split(',').map(v => (+v + .5) * block)) }))
}

export function bytesOf({ still: { shape }, faces }: Part) {
  const each = Object.values(shape.attributes).reduce((sum, list) => sum + list.itemSize * 2, 0)
  return faces.length * (6 + each * shape.attributes.position.count / (shape.index!.count / 3))
}

// The shape of a part, with only the corners it uses.
export function taken({ still: { shape }, faces }: Part, only?: string[]) {
  const order = shape.index!.array, places = new Map<number, number>(), index = new Uint32Array(faces.length * 3)
  for (let i = 0; i < faces.length; i++) for (let k = 0; k < 3; k++) {
    const corner = order[faces[i] * 3 + k]
    let place = places.get(corner)
    if (place === undefined) places.set(corner, place = places.size)
    index[i * 3 + k] = place
  }
  const out = new T.BufferGeometry()
  for (const [name, { array, itemSize }] of Object.entries(shape.attributes)) {
    if (only && !only.includes(name)) continue
    const list = new Float32Array(places.size * itemSize)
    for (const [corner, place] of places) for (let k = 0; k < itemSize; k++) list[place * itemSize + k] = array[corner * itemSize + k]
    out.setAttribute(name, new T.BufferAttribute(list, itemSize))
  }
  return out.setIndex(new T.BufferAttribute(index, 1))
}
