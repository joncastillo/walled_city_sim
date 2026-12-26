import * as T from 'three'

// Reads what the graphics card found (occlusion-cull.ts) a frame or two later, so that the frame does not stand still
// until the card has finished. Meanwhile she has moved a little, so two things are put right:
//
// - What was out of the picture is checked against the picture of now, so turning round leaves no gaps.
// - The question is asked for where the eye will be when the answer comes. If it is elsewhere, nothing is hidden.
const astray = .25
const OUTSIDE = 2

export function lateAnswers(gl: WebGL2RenderingContext, wide: number) {
  let size = 0, buffer: WebGLBuffer | null = null, sync: WebGLSync | null = null, has = false
  let found = new Uint8Array(0), out = new Uint8Array(0)
  let frame = 0, askedAt = 0, frames = 1
  const now = new T.Vector3(), before = new T.Vector3(NaN), pace = new T.Vector3(), asked = new T.Vector3(), answered = new T.Vector3()
  const view = new T.Frustum(), box = new T.Box3()
  return {
    // Call once for each view, before 'busy'. Tells how far ahead of the eye to ask.
    begin(eye: T.Vector3, ahead: T.Vector3) {
      frame++
      now.copy(eye)
      pace.subVectors(now, before)
      // The first frame, or a jump to another place.
      if (!(pace.lengthSq() < 1)) pace.set(0, 0, 0)
      before.copy(now)
      if (sync && gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED) {
        gl.deleteSync(sync)
        sync = null
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer)
        gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, found)
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
        answered.copy(asked)
        frames = Math.min(4, frame - askedAt)
        has = true
      }
      ahead.copy(pace).multiplyScalar(frames)
    },
    // One question at a time. The last answers serve until the next have come.
    busy: () => !!sync,
    // The picture with the answers must be the one that is drawn into now.
    ask(rows: number, ahead: T.Vector3) {
      const bytes = wide * rows * 4
      if (bytes !== size) {
        size = bytes
        found = new Uint8Array(bytes)
        out = new Uint8Array(bytes)
        has = false
        gl.deleteBuffer(buffer)
        buffer = gl.createBuffer()
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer)
        gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_READ)
      } else gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer)
      gl.readPixels(0, 0, wide, rows, gl.RGBA, gl.UNSIGNED_BYTE, 0)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
      sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
      asked.addVectors(now, ahead)
      askedAt = frame
    },
    // The answers as they hold for this picture, or null while there are none.
    settled(count: number, viewProjection: T.Matrix4, centres: ArrayLike<number>, extents: ArrayLike<number>) {
      if (!has) return null
      const lost = answered.distanceTo(now) > astray
      view.setFromProjectionMatrix(viewProjection)
      for (let i = 0; i < count; i++) {
        const why = found[i * 4]
        if (why !== OUTSIDE) { out[i * 4] = lost ? 0 : why; continue }
        const n = i * 3
        box.min.set(centres[n] - extents[n], centres[n + 1] - extents[n + 1], centres[n + 2] - extents[n + 2])
        box.max.set(centres[n] + extents[n], centres[n + 1] + extents[n + 1], centres[n + 2] + extents[n + 2])
        out[i * 4] = view.intersectsBox(box) ? 0 : OUTSIDE
      }
      return out
    },
  }
}
