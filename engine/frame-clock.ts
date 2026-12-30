import type { WebGPURenderer } from 'three/webgpu'
import { useFrameClock } from './three-internals.ts'

// A busy visible tab can go a second without a screen callback even while timers run.
// Race the next refresh against one timer. Both paths use Three's normal frame bookkeeping.
export function frameClock(host: AnimationFrameProvider, visible: () => boolean, now: () => number) {
  let last = -Infinity
  const timers = new Map<number, ReturnType<typeof setTimeout>>()
  function cancelAnimationFrame(id: number) {
    clearTimeout(timers.get(id))
    timers.delete(id)
    host.cancelAnimationFrame(id)
  }
  function requestAnimationFrame(frame: FrameRequestCallback) {
    function deliver(time: number) {
      if (!timers.has(id)) return
      clearTimeout(timers.get(id))
      timers.delete(id)
      last = Math.max(time, last)
      frame(last)
    }
    const id = host.requestAnimationFrame(deliver)
    timers.set(id, setTimeout(() => {
      if (!visible() || !timers.has(id)) return
      host.cancelAnimationFrame(id)
      deliver(now())
    }, 85))
    return id
  }
  return { requestAnimationFrame, cancelAnimationFrame }
}

export function recoverLateFrames(renderer: WebGPURenderer) {
  useFrameClock(renderer, frameClock(window, () => !document.hidden, () => performance.now()))
}
