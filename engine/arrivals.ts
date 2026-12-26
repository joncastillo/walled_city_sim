import * as T from 'three'
import { fadeIn } from './fade-in'
import { drawnLike, firstToReflect } from './shaders-ready'
import { canSend, sendPicture } from './send-pictures'
import { picturesOf, shadersOf, standIn, type Shader } from './three-internals'

// Part of the street is built while the player already walks. A new object used to be drawn in the very next frame,
// which then stood still until the graphics card had built each new shader: 84 of them within three seconds,
// measured outside the noodle workshop on 2026-12-24, with frames of up to half a second.
//
// Call the returned function before each frame. It holds back what is newly put into 'group', hands over a few
// shaders a frame, and shows an object once all of its shaders are ready. 'withPictures' also puts its pictures
// on the card first. A phone leaves that off, as most of them never come into view. 'target' is what the scene is drawn
// into, as a shader depends on it.
type Arrival = { object: T.Object3D, parts: T.Object3D[], shaders: Set<Shader>, pictures?: T.Texture[] }

function standsIn(object: T.Object3D, group: T.Object3D) {
  for (let one: T.Object3D | null = object; one; one = one.parent) if (one === group) return true
  return false
}

// Milliseconds of each frame to spend on this. One shader can take longer than that by itself.
const share = 5

export function arrivals(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, group: T.Object3D,
  target: T.WebGLRenderTarget | null = null, withPictures = false) {
  const known = new WeakSet<T.Object3D>(group.children), handed = new Set<string>(), used = new WeakSet<Shader>()
  const waiting: Arrival[] = [], reflections = new Set<T.Texture>(), reflecting: T.Object3D[] = []

  // One stand-in for each new pair of material and way of drawing it, without its children.
  function partsOf(object: T.Object3D) {
    const parts: T.Object3D[] = []
    object.traverse(one => {
      const mesh = one as T.Mesh
      if (!mesh.material || !mesh.geometry) return
      parts.push(standIn(mesh))
      if (firstToReflect(mesh, reflections)) reflecting.push(standIn(mesh))
    })
    return parts
  }

  // Hands over up to six new pairs together, as each call to Three walks the whole scene for its lamps.
  function handOver(parts: T.Object3D[], shaders: Set<Shader>) {
    const some = new T.Group(), taken: T.Mesh[] = []
    while (parts.length && some.children.length < 6) {
      const part = parts.pop() as T.Mesh
      const pair = [part.material].flat().map(material => material.uuid).join() + drawnLike(part)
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
    for (const part of taken) for (const material of [part.material].flat())
      for (const shader of shadersOf(renderer, material)) shaders.add(shader)
  }

  function picturesIn(object: T.Object3D) {
    const materials = new Set<T.Material>(), pictures = new Set<T.Texture>()
    object.traverse(one => { for (const material of [(one as T.Mesh).material ?? []].flat()) materials.add(material) })
    for (const material of materials) for (const picture of picturesOf(renderer, material)) pictures.add(picture)
    return [...pictures]
  }

  function takeIn(object: T.Object3D) {
    known.add(object)
    if (!object.visible) return
    object.visible = false
    waiting.push({ object, parts: partsOf(object), shaders: new Set() })
    // People and goods may join it later, when their model has been downloaded. They wait for their turn too.
    object.traverse(one => { if ((one as T.Group).isGroup) one.addEventListener('childadded', ({ child }) => { if (!known.has(child)) takeIn(child) }) })
  }

  // True while something still has to be handed over.
  return () => {
    for (const object of group.children) if (!known.has(object)) takeIn(object)
    // What was taken away again before its turn does not wait here any longer, or it would keep all its memory.
    for (let i = waiting.length - 1; i >= 0; i--) if (!standsIn(waiting[i].object, group)) waiting.splice(i, 1)
    const until = performance.now() + share
    while (waiting.length && performance.now() < until) {
      // One wearer of each reflection picture goes before the rest, alone.
      if (reflecting.length) { handOver([reflecting.pop()!], waiting[0].shaders); continue }
      // Everything is handed over first, so that the card can build the shaders of many objects side by side.
      const fresh = waiting.find(arrival => arrival.parts.length)
      if (fresh) { handOver(fresh.parts, fresh.shaders); continue }
      // The first whose next shader is built, so that a slow one holds up only what wears it.
      const unused = (arrival: Arrival) => [...arrival.shaders].find(shader => !used.has(shader))
      const arrival = waiting.find(one => unused(one)?.isReady() ?? true)
      if (!arrival) break
      const { object } = arrival
      // The first use of a shader reads its settings from the graphics card, so do that here too, one by one.
      const next = unused(arrival)
      if (next) {
        next.getUniforms()
        used.add(next)
        continue
      }
      const picture = withPictures && (arrival.pictures ??= picturesIn(object)).pop()
      if (picture) {
        if (canSend(renderer, picture)) sendPicture(renderer, picture)
        continue
      }
      object.traverse(one => { if ((one as T.Mesh).isMesh) fadeIn(one as T.Mesh) })
      object.visible = true
      waiting.splice(waiting.indexOf(arrival), 1)
    }
    return waiting.some(arrival => arrival.parts.length)
  }
}
