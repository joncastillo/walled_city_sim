// Three consecutive 10 s windows after a 5 s warm-up. Discard interrupted tests.
export function frameSamples() {
  let start: number | undefined, previous = 0, elapsed = 0
  const intervals: number[] = []
  const samples: { fps: number, p50: number, p95: number, worst: number }[] = []
  return (now: number, hidden = false) => {
    if (samples.length === 3) return samples
    if (hidden) {
      start = undefined
      intervals.length = samples.length = elapsed = 0
      return samples
    }
    start ??= now
    const delta = now - previous
    const warming = previous - start < 5000
    previous = now
    if (warming || delta <= 0) return samples
    elapsed += delta
    intervals.push(delta)
    if (elapsed >= 10000) {
      intervals.sort((a,b) => a-b)
      const percentile = (p: number) => +intervals[Math.ceil(intervals.length * p)-1].toFixed(2)
      samples.push({ fps: +(intervals.length * 1000 / elapsed).toFixed(2),
        p50: percentile(.5), p95: percentile(.95), worst: percentile(1) })
      intervals.length = elapsed = 0
    }
    return samples
  }
}
