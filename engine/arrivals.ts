import * as T from 'three'
import { drawnLike } from './shaders-ready'

// Part of the street is built while the player already walks. A new object used to be drawn in the very next frame,
// which then stood still until the graphics card had built each new shader: 84 of them within three seconds,
// measured outside the noodle workshop on 2026-12-24, with frames of up to half a second.
//
// Call the returned function before each frame. It holds back what is newly put into 'group', hands over a few
// shaders a frame, and shows an object once all of its shaders are ready. 'target' is what the scene is drawn
// into, as a shader depends on it.
type Shader = T.WebGLProgram & { isReady(): boolean }
type Arrival = { object: T.Object3D, parts: T.Object3D[], shaders: Set<Shader> }

// Milliseconds of each frame to spend on this. One shader can take longer than that by itself.
const share = 5

export function arrivals(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, group: T.Object3D,
  target: T.WebGLRenderTarget | null = null) {
  const known = new WeakSet<T.Object3D>(group.children), handed = new Set<string>(), used = new WeakSet<Shader>()
  const waiting: Arrival[] = []

  // One stand-in for each new pair of material and way of drawing it, without its children.
  function partsOf(object: T.Object3D) {
    const parts: T.Object3D[] = []
    object.traverse(one => {
      const mesh = one as T.Mesh
      if (mesh.material && mesh.geometry) parts.push(Object.assign(Object.create(mesh) as T.Object3D, { children: [] }))
    })
    return parts
  }

  // Hands over up to six new pairs together, as each call to Three walks the whole scene for its lamps.
  function handOver(parts: T.Object3D[], shaders: Set<Shader>) {
    const some = new T.Group(), taken: T.Mesh[] = []
    while (parts.length && some.children.length < 6) {
      const part = parts.pop() as T.Mesh, pair = [part.material].flat().map(material => material.uuid).join() + drawnLike(part)
      taken.push(part)
      if (handed.has(pair)) continue
      handed.add(pair)
      some.children.push(part)
    }
    if (some.children.length) {
      const before = renderer.getRenderTarget()
      renderer.setRenderTarget(target)
      renderer.compile(some, camera, scene)
      renderer.setRenderTarget(before)
    }
    for (const part of taken) for (const material of [part.material].flat()) {
      const { programs } = renderer.properties.get(material) as { programs?: Map<string, Shader> }
      for (const shader of programs?.values() ?? []) shaders.add(shader)
    }
  }

  return () => {
    for (const object of group.children) if (!known.has(object)) {
      known.add(object)
      if (!object.visible) continue
      object.visible = false
      waiting.push({ object, parts: partsOf(object), shaders: new Set() })
    }
    const until = performance.now() + share
    while (waiting.length && performance.now() < until) {
      const { object, parts, shaders } = waiting[0]
      if (parts.length) { handOver(parts, shaders); continue }
      // The first use of a shader reads its settings from the graphics card, so do that here too, one by one.
      const next = [...shaders].find(shader => !used.has(shader))
      if (next) {
        if (!next.isReady()) return
        next.getUniforms()
        used.add(next)
        continue
      }
      object.visible = true
      waiting.shift()
    }
  }
}
