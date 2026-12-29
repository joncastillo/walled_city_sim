import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Copy only the lists that applyMatrix4 writes. Rebuilding a TubeGeometry or
// BoxGeometry via clone() creates the entire shape again before copying it.
// The index, UVs and other read-only attributes are borrowed until the merge.
export function batchCopy(source: T.BufferGeometry) {
  const copy = new T.BufferGeometry()
  // Keep interleaved attributes together if any of the writable lists share storage.
  const { position, normal, tangent } = source.attributes
  if (position instanceof T.InterleavedBufferAttribute || normal instanceof T.InterleavedBufferAttribute ||
      tangent instanceof T.InterleavedBufferAttribute) return copy.copy(source)
  copy.index = source.index
  copy.morphAttributes = source.morphAttributes
  copy.morphTargetsRelative = source.morphTargetsRelative
  copy.attributes = { ...source.attributes }
  if (position) copy.attributes.position = position.clone()
  if (normal) copy.attributes.normal = normal.clone()
  if (tangent) copy.attributes.tangent = tangent.clone()
  return copy
}

// Three checks that the inputs agree on relative morphs but leaves the
// result at its default. Retain the coordinate system of the inputs.
function join(parts: T.BufferGeometry[]) {
  const merged = mergeGeometries(parts)
  merged.morphTargetsRelative = parts[0].morphTargetsRelative
  return merged
}

// Keep the original triangle order for narration and picking. In a mixed
// batch, index the loose triangles instead of expanding all indexed meshes.
export function mergeStatic(parts: T.BufferGeometry[]) {
  parts = alike(parts)
  if (!parts.some(g => g.index)) return join(parts)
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
    const { attributes, morphAttributes, morphTargetsRelative } = g
    return { index: null, attributes, morphAttributes, morphTargetsRelative } as T.BufferGeometry
  })
  return join(attributes).setIndex(new T.BufferAttribute(indices, 1))
}

// A place built later can share a shape with one that is finished, whose directions and colours are stored in smaller
// numbers by now (engine/release-geometry.ts). Three.js merges only lists of one kind, so where kinds are mixed all
// become plain numbers again. The shapes themselves are left as they are.
function alike(parts: T.BufferGeometry[]) {
  const differs = (name: string) => {
    const first = parts[0].attributes[name]
    return parts.some(g => {
      const a = g.attributes[name]
      return a && (a.array.constructor !== first.array.constructor || a.normalized !== first.normalized)
    })
  }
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
