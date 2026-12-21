// Hold eight headings on the normal camera boom. Attribute the previous
// frame interval to its own heading and discard turns and background time.
export function viewSweep() {
  const results: {degrees:number, fps:number, p95:number, worst:number}[] = []
  const frames: number[] = []
  let start = 0, last = 0, measuring = false
  return (now: number, hidden: boolean, loading = false) => {
    if (hidden) {
      start = last = frames.length = results.length = 0
      measuring = false
    } else if (loading) {
      start = last = frames.length = 0
      measuring = false
    } else if (results.length < 8) {
      if (!start) start = now
      if (measuring && now > last) frames.push(now - last)
      last = now
      const elapsed = now - start
      measuring = elapsed >= (results.length ? 750 : 5000)
      if (measuring && frames.length >= 3) {
        const duration = now - start - (results.length ? 750 : 5000)
        if (duration >= 2000) {
          const sum = frames.reduce((a, b) => a + b, 0)
          frames.sort((a,b) => a - b)
          results.push({degrees: results.length * 45, fps: Math.round(frames.length * 1000 / sum),
            p95: Math.round(frames[Math.ceil(.95 * frames.length) - 1]), worst: Math.round(frames[frames.length - 1])})
          frames.length = 0
          measuring = false
          start = now
        }
      }
    }
    return { offset: results.length % 8 * Math.PI / 4, results }
  }
}
