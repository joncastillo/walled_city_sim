// Draws no more frames than are worth their heat. A screen that refreshes 120 or 144 times a second would have
// the game draw that many frames, and a laptop runs hot for it. Frames are limited to the screen's own rate
// divided by a whole number, so they stay evenly spaced.

// 'auto' aims for about 60 frames a second, 'cool' for about 30, and 'screen' draws at every refresh.
export type FrameChoice = 'auto' | 'cool' | 'screen'
const choices: FrameChoice[] = ['auto', 'cool', 'screen']
const wanted = { auto: 60, cool: 30, screen: Infinity }

function chosen(): FrameChoice {
  if (typeof location === 'undefined') return 'auto'
  let value = new URL(location.href).searchParams.get('frames')
  if (!value) {
    try { value = localStorage.getItem('frames') } catch { /* Use the default. */ }
  }
  return choices.includes(value as FrameChoice) ? value as FrameChoice : 'auto'
}

// How many screen refreshes one frame lasts. A screen of 75 or 90 a second keeps its own rate: half would be too slow.
export function refreshesPerFrame(screenRate: number, framesWanted: number) {
  return Math.max(1, Math.floor(screenRate / framesWanted + .25))
}

export function frameLimit(choice: FrameChoice = chosen()) {
  const gaps: number[] = []
  let last = 0, drawn = 0, refreshMs = 0, refreshes = 1, seen = 0
  return {
    // Call at every screen refresh with its time. True when a frame should be drawn now.
    due(ms: number) {
      const gap = ms - last
      last = ms
      if (gap > 2 && gap < 100) {
        gaps.push(gap)
        if (gaps.length > 90) gaps.shift()
        // The screen's own beat is the short gap that keeps coming back. Slow frames only add longer ones.
        if (++seen % 15 === 0 && gaps.length >= 30) {
          refreshMs = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 10)]
          refreshes = refreshesPerFrame(1000 / refreshMs, wanted[choice])
        }
      }
      // Half a refresh of slack, so a frame that arrives a little early is not left out.
      if (refreshes > 1 && ms - drawn < (refreshes - .5) * refreshMs) return false
      drawn = ms
      return true
    },
    // Milliseconds a frame may take and still be on time: a 60th of a second, or a 30th for 'cool'.
    // It does not follow the measured beat, which stretches when the machine itself is slow.
    get frameMs() { return 1000 / Math.min(60, wanted[choice]) },
    // Use the actual cadence for fast displays and fractional frame caps, bounded by the selected target.
    get streamFrameMs() {
      const cap = 1000 / Math.min(60, wanted[choice])
      return refreshMs ? Math.min(cap, refreshMs * refreshes) : cap
    },
    get choice() { return choice },
    set choice(next: FrameChoice) {
      choice = next
      refreshes = refreshMs ? refreshesPerFrame(1000 / refreshMs, wanted[next]) : 1
    },
  }
}

// The menu remembers the choice. It applies at once, with no restart.
export function frameSetting(select: HTMLSelectElement, limit: ReturnType<typeof frameLimit>) {
  select.value = limit.choice
  select.onchange = () => {
    limit.choice = select.value as FrameChoice
    try { localStorage.setItem('frames', select.value) } catch { /* Not remembered. */ }
  }
}
