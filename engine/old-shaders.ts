import * as T from 'three'
import { allShaders } from './three-internals'

// Gives back the shaders of what was taken out of the scene. Three.js keeps a shader until every material that used it is
// disposed of. On a long walk they went from 230 to 587, and an iPhone then dropped its graphics (2026-12-26).
// The newest are kept up to a number, as she may turn round and a shader takes time to build again.
const waiting = new Set<T.Material>()
// Materials without a shader of their own are small, but they should not add up either.
const mostWaiting = 1000
const stripped = new WeakSet<T.Material>()
let limit = Infinity, renderer: T.WebGLRenderer | null = null

export function limitShaders(to: T.WebGLRenderer, most: number) {
  renderer = to
  limit = most
}

// Call with a part that has left the scene for good. 'worn' says which materials another part still wears. Those stay as
// they are: the alley's floor went navy each time a piece with the same finish was let go (2026-12-26).
export function leaveShaders(root: T.Object3D, worn: (material: T.Material) => boolean = () => false) {
  if (!renderer || limit === Infinity) return
  root.traverse(one => {
    for (const material of [(one as T.Mesh).material ?? []].flat()) if (!worn(material)) waiting.add(material)
  })
  // Only the shader is worth keeping, and not the pictures.
  for (const material of [...waiting].reverse()) {
    if (stripped.has(material)) break
    stripped.add(material)
    for (const [name, value] of Object.entries(material)) if (value instanceof T.Texture) Object.assign(material, { [name]: null })
  }
  for (const material of waiting) {
    if (allShaders(renderer).length <= limit && waiting.size <= mostWaiting) break
    waiting.delete(material)
    material.dispose()
  }
}
