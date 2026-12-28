// Keeps the chunks near the viewer standing: fetches the ones that come within reach, nearest first, and lets go of
// the ones left behind. It knows nothing of how a chunk is drawn, so any client can use it. The Unreal game follows
// the same rule (unreal/Kowloon/Source/Kowloon/World/ChunkStreamer.cpp). See docs-project/unreal/chunks.md.
export type Chunk = { id: string, file: string, box: number[][] }

// Metres from a spot to the nearest side of a box. Zero inside.
export const awayFromBox = ([min, max]: number[][], at: number[]) =>
  Math.hypot(...at.map((v, i) => Math.max(min[i] - v, 0, v - max[i])))

export function chunkStream<Made>({ chunks, load, drop, within = 60, beyond = 75, atOnce = 3 }: {
  chunks: readonly Chunk[]
  // Fetches and builds one chunk. A failure is not tried again.
  load: (chunk: Chunk) => Promise<Made>
  drop: (made: Made, chunk: Chunk) => void
  // Metres. A chunk comes within the first and goes beyond the second, so that a step back and forth swaps nothing.
  within?: number, beyond?: number,
  atOnce?: number
}) {
  const standing = new Map<Chunk, Made>(), coming = new Set<Chunk>(), failed = new Set<Chunk>()
  let viewer: number[] = [0, 0, 0]
  function bring(chunk: Chunk) {
    coming.add(chunk)
    load(chunk).then(made => {
      // The viewer may have walked off while it was on the way.
      if (awayFromBox(chunk.box, viewer) > beyond) drop(made, chunk)
      else standing.set(chunk, made)
    }, () => failed.add(chunk)).finally(() => coming.delete(chunk))
  }
  return {
    // Call every frame, or as often as the viewer moves.
    update(at: number[]) {
      viewer = at
      for (const [chunk, made] of standing) if (awayFromBox(chunk.box, at) > beyond) {
        standing.delete(chunk)
        drop(made, chunk)
      }
      const wanted = chunks.filter(chunk => !standing.has(chunk) && !coming.has(chunk) && !failed.has(chunk))
        .map(chunk => ({ chunk, away: awayFromBox(chunk.box, at) })).filter(one => one.away < within)
        .sort((a, b) => a.away - b.away)
      for (const { chunk } of wanted.slice(0, Math.max(0, atOnce - coming.size))) bring(chunk)
    },
    // True once every chunk within 'near' metres of a spot stands or has failed: there is ground to stand on.
    settled: (at: number[], near: number) =>
      chunks.every(chunk => awayFromBox(chunk.box, at) >= near || standing.has(chunk) || failed.has(chunk)),
    count: () => standing.size,
  }
}
