// Automatic resolution for computers. While frames stay slow the game draws fewer pixels, and it goes back up
// once frames have been quick for a while. Phones have their own steps in phone-scale.ts.
//
// Fewer pixels only help when the graphics chip is what holds the frames back. So the picture is left alone
// when the page's own script fills the frame, and a way down that does not make frames quicker is taken back
// and not tried again for a growing time.

// Shares of the full width and height.
const SHARES = [1, .9, .8, .7, .6, .5]
// Frames are watched this long before each decision.
const WINDOW_MS = 1500
// Ignored after a change of size, which itself costs a frame or two, and at the start of play.
const SETTLE_MS = 400, START_MS = 3000
// A frame is slow or quick against the time a frame should take.
const SLOW = 1.35, QUICK = 1.12
// Above this share of script time the processor is the limit, not the pixels.
const SCRIPT_BOUND = .7
// The way down is judged once it has reached this share: half the pixels show a gain on any screen,
// where one small step can hide behind the screen's own beat.
const JUDGE_AT = .7

export function viewScale() {
  let level = 0
  let elapsed = 0, slow = 0, quick = 0, script = 0, frames = 0
  let settle = START_MS, played = 0, quickFor = 0
  // A way down that is under way: where it began and how long a frame took there.
  let descent: { from: number, mean: number } | null = null
  // A step up that the next frames must confirm.
  let raised = false
  let noDownUntil = 0, downHold = 60000
  let noUpUntil = 0, upHold = 20000
  // Why slow frames did not lower the resolution, for the debug notes.
  let scriptFilled = false
  const clear = () => { elapsed = slow = quick = script = frames = 0 }

  // Decides at the end of each window. Returns the level to use next.
  function decide(mean: number, wasSlow: boolean, wasQuick: boolean, scriptBound: boolean) {
    scriptFilled = wasSlow && scriptBound
    if (raised) {
      raised = false
      if (!wasSlow || scriptBound) { upHold = 20000; return level }
      // The step up was too much. Wait longer before the next try.
      noUpUntil = played + upHold
      upHold = Math.min(upHold * 2, 480000)
      return level + 1
    }
    if (descent) {
      if (scriptFilled) {
        const from = descent.from
        descent = null
        return from
      }
      if (!wasSlow) { descent = null; return level }
      const bottom = level === SHARES.length - 1
      if (SHARES[level] > JUDGE_AT && !bottom) return level + 1
      // Less than 7% quicker with half the pixels: the pixels were not the limit. Give the picture back.
      const helped = mean < descent.mean * .93, from = descent.from
      // Below the first useful size, measure each step against the last gain.
      if (helped && !bottom) {
        descent = { from: level, mean }
        return level + 1
      }
      descent = null
      if (helped) return level
      noDownUntil = played + downHold
      downHold = Math.min(downHold * 2, 960000)
      return from
    }
    if (wasSlow && !scriptBound && level < SHARES.length - 1 && played >= noDownUntil) {
      descent = { from: level, mean }
      return level + 1
    }
    quickFor = wasQuick ? quickFor + WINDOW_MS : 0
    if (level > 0 && quickFor >= 8000 && played >= noUpUntil) {
      quickFor = 0
      raised = true
      return level - 1
    }
    return level
  }

  return {
    // The share of the full width and height to draw at.
    get share() { return SHARES[level] },
    // Words for the debug notes on why the picture is kept as it is, or '' when there is nothing to say.
    get held() { return scriptFilled ? 'the script fills the frame' : played < noDownUntil ? 'fewer pixels did not help' : '' },
    // Call once a frame with the time since the frame before, the time the page's script spent on that frame
    // and the time a frame should take, all in milliseconds. True when the share changed.
    sample(gapMs: number, scriptMs: number, frameMs: number) {
      // A hidden tab or a long stall says nothing about the picture.
      if (gapMs <= 0 || gapMs > 1000 || !Number.isFinite(gapMs)) {
        clear()
        quickFor = 0
        return false
      }
      played += gapMs
      if (settle > 0) {
        settle -= gapMs
        return false
      }
      elapsed += gapMs
      frames++
      script += Math.min(scriptMs, gapMs)
      // A few long loading stalls can consume most of a window even when
      // nearly all frames are quick. Count slow frames, not their duration.
      if (gapMs > frameMs * SLOW) slow++
      else if (gapMs < frameMs * QUICK) quick += gapMs
      if (elapsed < WINDOW_MS) return false
      const next = decide(elapsed / frames, slow > frames * .6, quick > elapsed * .9, script > elapsed * SCRIPT_BOUND)
      clear()
      if (next === level) return false
      level = next
      settle = SETTLE_MS
      return true
    },
  }
}
