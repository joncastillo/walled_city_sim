// Local diagnostics only. Keep numbers, never the scene objects or buffers.
type Frame = {
  at: number, gap: number, update: number, draw: number, total: number, rest?: number, shader?: number, structure?: number
}
type Piece = { at: number, read: number, geometry: number, pictures: number, assemble: number, meshes: number }

export function streamTiming() {
  const frames: Frame[] = [], pieces: Piece[] = [], stalls: Frame[] = []
  function remember<T>(list: T[], sample: T, limit: number) {
    if (list.length === limit) list.shift()
    list.push(sample)
  }
  return {
    frames, pieces, stalls,
    frame(sample: Frame) {
      remember(frames, sample, 600)
      if (sample.gap >= 80 || sample.total >= 80) remember(stalls, sample, 100)
    },
    piece(sample: Piece) { remember(pieces, sample, 200) },
  }
}

export const timings = new URLSearchParams(globalThis.location?.search).has('streamStats') ? streamTiming() : undefined
if (timings) Object.assign(globalThis, { kowloonStream: timings })
