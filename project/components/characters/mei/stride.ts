import tracks from './strides.json'

// MotionBricks samples are spaced by distance within a stride, so stops,
// collisions and speed changes never leave a clip playing ahead of the feet.
type Track = keyof typeof tracks.walk

function sample(values: number[], phase: number, cyclic: boolean) {
  const n = values.length, index = (cyclic ? n : n - 1) * phase
  const a = Math.floor(index), t = index - a
  const at = (i: number) => values[cyclic ? (i + n) % n : Math.min(n - 1, Math.max(0, i))]
  const p = at(a - 1), q = at(a), r = at(a + 1), s = at(a + 2)
  return q + .5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)))
}

export function stride(key: Track, phase: number, run: number) {
  const cyclic = key !== 'travel' && key !== 'heel' && key !== 'toe'
  const walk = sample(tracks.walk[key], phase, cyclic)
  return walk + run * (sample(tracks.run[key], phase, cyclic) - walk)
}
