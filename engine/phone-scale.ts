// Start at native CSS size. Restore fine detail more slowly than we shed it.
// A late frame during an upload or tab switch should not resize the canvas.
export function phoneScale(recovery: boolean) {
  const steps = [.8, .9, 1, 1.125, 1.25]
  let level = recovery ? 1 : 2
  let elapsed = 0, slow = 0, fast = 0
  return {
    get ratio() { return steps[level] },
    sample(ms: number) {
      if (ms <= 0 || ms > 1000 || !Number.isFinite(ms)) {
        elapsed = slow = fast = 0
        return false
      }
      ms = Math.min(100, ms)
      elapsed += ms
      if (ms > 40) slow += ms
      if (ms < 30) fast += ms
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
