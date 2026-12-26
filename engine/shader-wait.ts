import * as T from 'three'
import { drawnLike } from './shaders-ready'
import { shadersOf, standIn, type Shader } from './three-internals'

// Says which meshes can be drawn now without waiting for a shader, and gets the shaders of the others built meanwhile.
//
// What stands behind a corner when play starts was never drawn. Its shaders were handed over in the middle of the first
// frame that showed it, and that frame stood still until they were built: up to 4.1 s at the corner of the alley, on an
// iPhone 14 Pro Max that had none of them from an earlier visit (2026-12-27).
//
// 'meshes' are those that come into view, the most important first.
export type ShaderWait = (renderer: T.WebGLRenderer, meshes: T.Mesh[]) => T.Mesh[]
// In one frame. Each question to the graphics card costs about a millisecond on a phone.
const handed = 6, questions = 6

export function shaderWait(scene: T.Scene, camera: T.Camera): ShaderWait {
  const known = new WeakMap<T.Mesh, { material: T.Mesh['material'], shaders: Shader[] }>()
  const used = new WeakSet<Shader>()
  const finishes = (mesh: T.Mesh) => [mesh.material].flat()

  // The shaders of a mesh, or nothing if they still have to be handed over.
  function shadersFor(mesh: T.Mesh) {
    const had = known.get(mesh)
    // It may wear another finish by now, or its shader was given back (old-shaders.ts).
    return had && had.material === mesh.material && had.shaders.every(shader => shader.usedTimes > 0) ? had.shaders : undefined
  }

  function handOver(renderer: T.WebGLRenderer, meshes: T.Mesh[]) {
    const some = new T.Group(), pairs = new Set<string>(), taken: T.Mesh[] = []
    for (const mesh of meshes) {
      const pair = finishes(mesh).map(material => material.uuid).join() + drawnLike(mesh)
      if (!pairs.has(pair)) {
        if (pairs.size === handed) continue
        pairs.add(pair)
        some.children.push(standIn(mesh))
      }
      taken.push(mesh)
    }
    renderer.compile(some, camera, scene)
    for (const mesh of taken) known.set(mesh, { material: mesh.material, shaders: finishes(mesh).flatMap(one => shadersOf(renderer, one)) })
  }

  return (renderer, meshes) => {
    const fresh = meshes.filter(mesh => !shadersFor(mesh))
    if (fresh.length) handOver(renderer, fresh)
    let left = questions
    const asked = new Set<Shader>()
    const built = (shader: Shader) => {
      if (used.has(shader)) return true
      if (asked.has(shader) || !left) return false
      left--
      asked.add(shader)
      if (!shader.isReady()) return false
      // The first use reads its settings from the card.
      shader.getUniforms()
      used.add(shader)
      return true
    }
    return meshes.filter(mesh => shadersFor(mesh)?.every(built))
  }
}
