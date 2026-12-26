// Restore fine detail more slowly than we shed it.
// A late frame during an upload or tab switch should not resize the canvas.
//
// A frame is often late for other reasons than its size, such as many things to draw. So the sharp view tries: if frames
// are not quicker at the smaller size it goes back, and for a while it stays there. And while frames stay late it tries a
// step up, less often each time it fails, and keeps it unless frames get slower: a lucky second once left a phone blurry for a whole walk.
const holdFor = 30000, helps = .93, tryAfter = 5000, longest = 40000
export function phoneScale(recovery: boolean, sharp = false) {
  const steps = sharp ? [1.25, 1.5, 1.75, 2] : [.8, .9, 1, 1.125, 1.25]
  let level = sharp || recovery ? 1 : 2
  let elapsed = 0, slow = 0, fast = 0, frames = 0, hold = 0, before = 0, late = 0, wait = tryAfter, tried = 0
  return {
    maxPixels: sharp ? 1500000 : 560000,
    get ratio() { return steps[level] },
    sample(ms: number, uploading = false) {
      if (ms <= 0 || ms > 1000 || !Number.isFinite(ms)) {
        elapsed = slow = fast = frames = 0
        return false
      }
      ms = Math.min(100, ms)
      hold -= ms
      elapsed += ms
      frames++
      if (ms > 40) slow += ms
      if (uploading) fast = 0
      else if (ms < 35) fast += ms
      if (elapsed < 1000) return false
      const was = level, mean = elapsed / frames, isLate = slow > elapsed * .6
      late = isLate ? late + elapsed : 0
      if (tried) {
        const slower = mean > tried / helps
        if (slower) level--
        else hold = holdFor
        wait = slower ? Math.min(longest, wait * 2) : tryAfter
        tried = late = 0
      } else if (sharp && late > wait && level < steps.length - 1) {
        level++
        tried = mean
      } else if (before && mean > before * helps) {
        level++
        hold = holdFor
      } else if (isLate) { if (hold <= 0) level = Math.max(0, level - 1) }
      else if (elapsed < 4000 && fast > elapsed * .9) return false
      else if (fast > elapsed * .9) level = Math.min(steps.length - 1, level + 1)
      before = sharp && level < was ? mean : 0
      elapsed = slow = fast = frames = 0
      return was !== level
    },
  }
}
