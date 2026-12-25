import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Keep the original triangle order for narration and picking. In a mixed
// batch, index the loose triangles instead of expanding all indexed meshes.
export function mergeStatic(parts: T.BufferGeometry[]) {
  parts = alike(parts)
  if (!parts.some(g => g.index)) return mergeGeometries(parts)
  const vertices = parts.reduce((n, g) => n + g.attributes.position.count, 0)
  const count = parts.reduce((n, g) => n + (g.index ?? g.attributes.position).count, 0)
  const indices = vertices > 65535 ? new Uint32Array(count) : new Uint16Array(count)
  let base = 0, offset = 0
  const attributes = parts.map(g => {
    const length = (g.index ?? g.attributes.position).count
    const src = g.index?.array
    for (let i = 0; i < length; i++) indices[offset++] = base + (src ? src[i] : i)
    base += g.attributes.position.count
    // A shallow view lets Three merge attributes without a temporary JS index array.
    if (!src) return g
    const view = new T.BufferGeometry()
    view.attributes = g.attributes
    view.morphAttributes = g.morphAttributes
    view.morphTargetsRelative = g.morphTargetsRelative
    return view
  })
  return mergeGeometries(attributes).setIndex(new T.BufferAttribute(indices, 1))
}

// A place built later can share a shape with one that is finished, whose directions and colours are stored in smaller
// numbers by now (engine/release-geometry.ts). Three.js merges only lists of one kind, so where kinds are mixed all
// become plain numbers again. The shapes themselves are left as they are.
function alike(parts: T.BufferGeometry[]) {
  const kind = (g: T.BufferGeometry, name: string) => {
    const a = g.attributes[name]
    return a && a.array.constructor.name + a.normalized
  }
  const differs = (name: string) => parts.some(g => g.attributes[name] && kind(g, name) !== kind(parts[0], name))
  const mixed = Object.keys(parts[0]?.attributes ?? {}).filter(differs)
  if (!mixed.length) return parts
  return parts.map(g => {
    const view = new T.BufferGeometry()
    const { index, morphAttributes, morphTargetsRelative } = g
    Object.assign(view, { index, attributes: { ...g.attributes }, morphAttributes, morphTargetsRelative })
    for (const name of mixed) {
      const from = g.attributes[name]
      if (!from || (from.array instanceof Float32Array && !from.normalized)) continue
      const out = new Float32Array(from.count * from.itemSize)
      for (let i = 0; i < from.count; i++) for (let k = 0; k < from.itemSize; k++) out[i * from.itemSize + k] = from.getComponent(i, k)
      view.attributes[name] = new T.BufferAttribute(out, from.itemSize)
    }
    return view
  })
}
