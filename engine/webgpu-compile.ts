// compileAsync normally visits every draw in one browser task. The Three.js patch
// lends us its two lists once. Only pipeline preparation is sliced, never a frame.
export type CompileProgress = (done: number, total: number, pending: number) => void
type Draw = (transparent: boolean, first: number, end: number) => void
type Prepare = (opaque: number, transparent: number, draw: Draw, pipelines: Promise<unknown>[]) => Promise<void>
type Compiler = { prepareDrawList?: Prepare }

function breathe() {
  // A normal task leaves room for paint and timers. Prioritised continuations
  // delayed both in Chrome, and a background tab may get no animation frames.
  return new Promise<void>(resolve => {
    const channel = new MessageChannel()
    channel.port1.onmessage = () => {
      channel.port1.close()
      channel.port2.close()
      resolve()
    }
    channel.port2.postMessage(null)
  })
}

// A new kind of material can be much slower than another copy of a wall.
// Check after small groups and aim to release the main thread every 10 ms.
export async function compileInTurns(renderer: object, compile: () => Promise<void>,
    progress: CompileProgress, check: () => void, pause = breathe, sliceMs = 10) {
  const gpu = renderer as Compiler
  if (gpu.prepareDrawList) throw Error('Already preparing a WebGPU scene')
  gpu.prepareDrawList = async (opaque, transparent, draw, pipelines) => {
    const total = opaque + transparent
    let done = 0, group = 2, pending = 0, failed = false, failure: unknown
    const limit = 48
    const waiting = new Set<Promise<void>>()
    // Observe rejections before yielding. Drop finished driver promises as we go.
    function watch() {
      for (const pipeline of pipelines.splice(0)) {
        pending++
        const ready = pipeline.then(() => {}, error => {
          if (!failed) { failed = true; failure = error }
        }).then(() => { pending--; waiting.delete(ready) })
        waiting.add(ready)
      }
    }
    progress(0, total, 0)
    try {
      while (done < total) {
        check()
        if (failed) throw failure
        const start = performance.now()
        do {
          const glass = done >= opaque, offset = glass ? opaque : 0
          const capacity = Math.max(1, limit - pending - pipelines.length)
          const end = Math.min(done + group, done + capacity, glass ? total : opaque)
          const from = performance.now()
          draw(glass, done - offset, end - offset)
          const cost = Math.max(.1, performance.now() - from)
          group = Math.max(1, Math.min(64, group * 2, Math.floor(3 * (end - done) / cost)))
          done = end
        } while (done < total && performance.now() - start < sliceMs && pending + pipelines.length < limit)
        watch()
        progress(done, total, pending)
        // Bound the number of asynchronous pipeline creations on a busy device.
        if (pending >= limit) await Promise.all(waiting)
        if (done < total) await pause()
      }
    } finally {
      watch()
      await Promise.all(waiting)
    }
    if (failed) throw failure
    check()
    progress(done, total, 0)
  }
  try {
    await compile()
  } finally {
    delete gpu.prepareDrawList
  }
}
