import * as T from 'three'
import { mixNext, plain } from './three-internals.ts'

// Lets a solid mesh come in over a moment and not all at once. The usual way, making its material transparent, builds
// another shader for it. Here the graphics card itself mixes the finished colour with what is already drawn, so the
// shader stays the same. A mesh that is transparent anyway, or that has a draw hook of its own, just shows.
const lasts = 900
const coming = new WeakSet<T.Object3D>()

export function fadeIn(mesh: T.Mesh) {
  const own = T.Object3D.prototype
  if (coming.has(mesh) || mesh.onBeforeRender !== own.onBeforeRender || mesh.onAfterRender !== own.onAfterRender) return
  if ([mesh.material].flat().some(material => material.transparent || material.blending !== T.NormalBlending)) return
  coming.add(mesh)
  const order = mesh.renderOrder
  // After the other solid things, or what stands behind it would not be there yet to mix with.
  mesh.renderOrder = order + 1
  let from = -1
  mesh.onBeforeRender = renderer => {
    const now = performance.now()
    if (from < 0) from = now
    mixNext(renderer, Math.min(1, (now - from) / lasts))
  }
  mesh.onAfterRender = renderer => {
    plain(renderer)
    if (performance.now() - from < lasts) return
    // Taken off again, not set to nothing: a mesh with a step of its own is drawn by itself (engine/shared-shapes.ts).
    delete (mesh as Partial<T.Mesh>).onBeforeRender
    delete (mesh as Partial<T.Mesh>).onAfterRender
    mesh.renderOrder = order
    coming.delete(mesh)
  }
}
