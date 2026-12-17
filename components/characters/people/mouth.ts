// Seconds, mouth shape and strength. Shapes are morph names from people.py.
export type Cue = [at: number, shape: string, strength: number]

// Blend between the two cues around a moment, as lips move ahead of each sound.
export function mouthAt(cues: Cue[], time: number, out: Record<string, number>) {
  let next = cues.findIndex(cue => cue[0] > time)
  if (next < 0) next = cues.length
  const before = cues[next - 1], after = cues[next]
  const gap = before && after ? after[0] - before[0] : .12
  const span = Math.min(gap, .12)
  const start = after ? after[0] - span : Infinity
  const mix = after ? Math.min(1, Math.max(0, (time - start) / span)) : 0
  const ease = mix * mix * (3 - 2 * mix)
  if (before?.[1]) out[before[1]] = (out[before[1]] ?? 0) + before[2] * (1 - ease)
  if (after?.[1]) out[after[1]] = (out[after[1]] ?? 0) + after[2] * ease
}
