import { Quaternion, Vector3, type Camera, type Material, type Object3D } from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import { fadeIn } from './fade-in.ts'
import { handOver } from './three-internals.ts'
import { drawingGroup } from './entities.ts'

// Keeps play on WebGPU from standing still when something is drawn for the first time. Its shader is written and handed
// to the graphics card, a few milliseconds of each frame, and it stays out of the picture until the card has built it.
// Then it fades in. This covers what is built during play and what stands behind a corner alike, as both pass through here.
//
// On WebGL the same work is done by arrivals.ts, phone-start.ts and shader-wait.ts.
export function webgpuArrivals(gpu: WebGPURenderer) {
  const eye = new Vector3(), rotation = new Quaternion()
  let share = 6, structureShare = 6, lastMove = -Infinity
  function budget(ms: number, camera?: Camera, now = 0) {
    share = structureShare = ms
    if (!camera) return
    if (lastMove === -Infinity || eye.distanceToSquared(camera.position) > .0004 ||
        Math.abs(rotation.dot(camera.quaternion)) < .99999) {
      eye.copy(camera.position)
      rotation.copy(camera.quaternion)
      lastMove = now
    }
    // Only catch up on protected structure after a pause in both walking and turning.
    if (now - lastMove >= 350) structureShare = Math.max(ms, 5)
  }
  // A thing can wear several finishes, each drawn by itself.
  const ready = new WeakMap<Object3D, WeakSet<object>>(), building = new WeakMap<Object3D, WeakSet<object>>()
  const retry = new WeakMap<Object3D, WeakMap<object, number>>()
  const reported = new WeakSet<object>()
  const has = (list: typeof ready, object: Object3D, material: object) => !!list.get(object)?.has(material)
  const add = (list: typeof ready, object: Object3D, material: object) =>
    list.has(object) ? list.get(object)!.add(material) : list.set(object, new WeakSet([material]))
  const missed = new WeakMap<Object3D, number>()
  const prepared = new WeakSet<Object3D>(), settled = new WeakSet<Object3D>()
  // Keep boxes through initial preparation. Once the piece has taken over,
  // revealing a single new detail must not put boxes over the whole piece again.
  function waits(object: Object3D) {
    if (settled.has(object)) return false
    if (performance.now() - (missed.get(object) ?? -Infinity) < 200) return true
    if (prepared.has(object)) settled.add(object)
    return false
  }
  // The pack has one set of boxes per piece, even if it includes an entire
  // shop. Once the first solid finish shows, let the boxes recede behind
  // it and fade. A later shader must never put them back over the shop.
  function show(object: Object3D, material: object, reflected: boolean) {
    if (!reflected && !settled.has(object)) {
      const finish = material as Material
      const mark = finish.isMaterial && !finish.transparent && finish.depthWrite && !finish.alphaTest ? settled : prepared
      for (let one: Object3D | null = object; one && !mark.has(one); one = one.parent) mark.add(one)
    }
    return true
  }
  let playing = false, frame = -1, spent = 0
  // Whether to draw 'object' now. 'draw' is the renderer's own way to draw it.
  function may(object: Object3D, material: object, draw: () => void, reflected = false) {
    if (has(ready, object, material)) return show(object, material, reflected)
    // A protected floor or wall stays visible, but its chunk may also contain hundreds of unrelated meshes.
    // Only actors and explicitly grouped props need to bypass preparation as one unit.
    const group = playing ? drawingGroup(object) : 'together'
    if (group === 'together') {
      add(ready, object, material)
      return show(object, material, reflected)
    }
    const now = performance.now()
    // A mirror may need the other side of a room. Only a gap in the
    // player's own view needs a stand-in for the piece.
    for (let one: Object3D | null = reflected ? null : object; one && !settled.has(one); one = one.parent) {
      if (missed.get(one) === now) break
      missed.set(one, now)
    }
    if (has(building, object, material) || (retry.get(object)?.get(material) ?? 0) > now) return false
    if (gpu.info.frame !== frame) {
      frame = gpu.info.frame
      spent = 0
    }
    const limit = group === 'structure' ? structureShare : share
    if (spent >= limit) return false
    const from = performance.now()
    // A synchronous draw failure must leave the pair eligible for another frame.
    const pending = handOver(gpu, draw)
    add(building, object, material)
    void pending.then(() => {
      building.get(object)?.delete(material)
      retry.get(object)?.delete(material)
      add(ready, object, material)
      if ('isMesh' in object && group === 'ordinary') fadeIn(object as never)
    }, error => {
      building.get(object)?.delete(material)
      let delays = retry.get(object)
      if (!delays) retry.set(object, delays = new WeakMap())
      delays.set(material, performance.now() + 1000)
      if (!reported.has(material)) {
        reported.add(material)
        console.warn('WebGPU pipeline preparation failed. The mesh will retry.', object.name || object.type, error)
      }
    })
    spent += performance.now() - from
    return false
  }
  return {
    may,
    // Only a settled mesh with this exact finish can skip the arrival and reflection checks.
    drawn: (object: Object3D, material: object) => settled.has(object) && has(ready, object, material),
    // From here on nobody waits for a shader. On the loading screen everything is drawn at once.
    play() { playing = true },
    budget,
    get structureMs() { return structureShare },
    // Whether the card has what it needs to draw it.
    sent: (object: Object3D) => ready.has(object),
    waits,
  }
}
