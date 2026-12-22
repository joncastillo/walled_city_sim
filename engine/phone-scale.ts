// Restore fine detail more slowly than we shed it.
// A late frame during an upload or tab switch should not resize the canvas.
export function phoneScale(recovery: boolean, sharp = false) {
  const steps = sharp ? [1.25, 1.5, 1.75, 2] : [.8, .9, 1, 1.125, 1.25]
  let level = sharp || recovery ? 1 : 2
  let elapsed = 0, slow = 0, fast = 0
  return {
    maxPixels: sharp ? 1500000 : 560000,
    get ratio() { return steps[level] },
    sample(ms: number, uploading = false) {
      if (ms <= 0 || ms > 1000 || !Number.isFinite(ms)) {
        elapsed = slow = fast = 0
        return false
      }
      ms = Math.min(100, ms)
      elapsed += ms
      if (ms > 40) slow += ms
      if (uploading) fast = 0
      else if (ms < 35) fast += ms
      if (elapsed < 1000) return false
      const before = level
      if (slow > elapsed * .6) level = Math.max(0, level - 1)
      else if (elapsed < 4000 && fast > elapsed * .9) return false
      else if (fast > elapsed * .9) level = Math.min(steps.length - 1, level + 1)
      elapsed = slow = fast = 0
      return before !== level
    },
  }
}
