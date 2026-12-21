import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Keep the original triangle order for narration and picking. In a mixed
// batch, index the loose triangles instead of expanding all indexed meshes.
export function mergeStatic(parts: T.BufferGeometry[]) {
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
