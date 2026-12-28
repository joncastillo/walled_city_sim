import type { Object3D } from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import { fadeIn } from './fade-in.ts'
import { handOver } from './three-internals.ts'
import { drawsTogether } from './entities.ts'

// Keeps play on WebGPU from standing still when something is drawn for the first time. Its shader is written and handed
// to the graphics card, a few milliseconds of each frame, and it stays out of the picture until the card has built it.
// Then it fades in. This covers what is built during play and what stands behind a corner alike, as both pass through here.
//
// On WebGL the same work is done by arrivals.ts, phone-start.ts and shader-wait.ts.
export function webgpuArrivals(gpu: WebGPURenderer) {
  let share = 6
  // A thing can wear several finishes, each drawn by itself.
  const ready = new WeakMap<Object3D, WeakSet<object>>(), building = new WeakMap<Object3D, WeakSet<object>>()
  const has = (list: typeof ready, object: Object3D, material: object) => !!list.get(object)?.has(material)
  const add = (list: typeof ready, object: Object3D, material: object) =>
    list.has(object) ? list.get(object)!.add(material) : list.set(object, new WeakSet([material]))
  const missed = new WeakMap<Object3D, number>()
  let playing = false, frame = -1, spent = 0
  // Whether to draw 'object' now. 'draw' is the renderer's own way to draw it.
  function may(object: Object3D, material: object, draw: () => void) {
    if (has(ready, object, material)) return true
    if (!playing || drawsTogether(object)) {
      add(ready, object, material)
      return true
    }
    for (let one: Object3D | null = object; one; one = one.parent) missed.set(one, performance.now())
    if (has(building, object, material)) return false
    if (gpu.info.frame !== frame) {
      frame = gpu.info.frame
      spent = 0
    }
    if (spent > share) return false
    const from = performance.now()
    add(building, object, material)
    void handOver(gpu, draw).then(() => {
      building.get(object)?.delete(material)
      add(ready, object, material)
      if ('isMesh' in object) fadeIn(object as never)
    })
    spent += performance.now() - from
    return false
  }
  return {
    may,
    // From here on nobody waits for a shader. On the loading screen everything is drawn at once.
    play() { playing = true },
    budget(ms: number) { share = ms },
    // Whether the card has what it needs to draw it.
    sent: (object: Object3D) => ready.has(object),
    // Whether a part of 'object' was left out of the picture just now, so that what stands in for it can stay.
    waits: (object: Object3D) => performance.now() - (missed.get(object) ?? -Infinity) < 200,
  }
}
