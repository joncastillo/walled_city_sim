// Restore fine detail more slowly than we shed it.
// A late frame during an upload or tab switch should not resize the canvas.
//
// A frame is often late for other reasons than its size, such as many things to draw. So the sharp view tries: if frames
// are not quicker at the smaller size it goes back, and for a while it stays there. And while frames stay late it tries a
// step up, less often each time it fails, and keeps it unless frames get slower: a lucky second once left a phone blurry for a whole walk.
// The two sharpest steps are only for a phone that keeps nearly every frame on time at the step below, for a while.
const finest = 2, easily = 20, longer = 10000
const holdFor = 30000, helps = .93, tryAfter = 5000, longest = 40000
export function phoneScale(recovery: boolean, sharp = false) {
  const steps = sharp ? [1.25, 1.5, 1.75, 2, 2.5, 3] : [.8, .9, 1, 1.125, 1.25]
  // The largest that the rules for every phone reach.
  const top = sharp ? steps.indexOf(finest) : steps.length - 1
  let level = sharp || recovery ? 1 : 2
  let elapsed = 0, slow = 0, fast = 0, frames = 0, hold = 0, before = 0, late = 0, wait = tryAfter, tried = 0, easy = 0, climbs = 0
  return {
    // The screen of a large phone has 3.7 million.
    get maxPixels() { return sharp ? steps[level] > finest ? steps[level] ** 2 * 420000 : 1500000 : 560000 },
    get ratio() { return steps[level] },
    sample(ms: number, uploading = false) {
      if (ms <= 0 || ms > 1000 || !Number.isFinite(ms)) {
        elapsed = slow = fast = frames = easy = 0
        return false
      }
      if (sharp && steps[level] >= finest) {
        easy = Math.min(uploading ? 0 : ms <= easily ? easy + ms : easy - ms * 9, longer * 2 ** climbs + ms)
        const up = level < steps.length - 1 && easy > longer * 2 ** climbs, down = steps[level] > finest && easy < -longer / 4
        if (steps[level] === finest) easy = Math.max(0, easy)
        if (up || down) {
          // It climbs less readily each time it had to come down.
          if (down) climbs++
          level += up ? 1 : -1
          elapsed = slow = fast = frames = easy = 0
          return true
        }
        // The rules below are for the sizes that every phone uses.
        if (steps[level] > finest) return false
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
      } else if (sharp && late > wait && level < top) {
        level++
        tried = mean
      } else if (before && mean > before * helps) {
        level++
        hold = holdFor
      } else if (isLate) { if (hold <= 0) level = Math.max(0, level - 1) }
      else if (elapsed < 4000 && fast > elapsed * .9) return false
      else if (fast > elapsed * .9) level = Math.min(top, level + 1)
      before = sharp && level < was ? mean : 0
      elapsed = slow = fast = frames = 0
      return was !== level
    },
  }
}
