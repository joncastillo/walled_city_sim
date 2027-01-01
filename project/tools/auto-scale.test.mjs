import test from 'node:test'
import assert from 'node:assert/strict'
import { frameLimit, refreshesPerFrame } from '../../engine/frame-limit.ts'
import { viewScale } from '../../engine/view-scale.ts'

test('frames are limited to a whole share of the screen rate near 60 or 30', () => {
  assert.deepEqual([60, 75, 90, 120, 144, 165, 240].map(rate => refreshesPerFrame(rate, 60)), [1, 1, 1, 2, 2, 3, 4])
  assert.deepEqual([60, 90, 120, 144].map(rate => refreshesPerFrame(rate, 30)), [2, 3, 4, 5])
  // Frames drawn a second on a screen of the given rate, once the limiter has found the screen's beat.
  const drawn = (rate, choice, frameCost = 0) => {
    const limit = frameLimit(choice)
    let count = 0
    for (let ms = 0; ms < 11000;) {
      const draw = limit.due(ms)
      if (draw && ms >= 1000) count++
      // A frame that costs more than one refresh makes the next refresh late.
      ms += Math.max(1, Math.ceil((draw ? frameCost : 0) / (1000 / rate))) * 1000 / rate
    }
    return Math.round(count / 10)
  }
  assert.equal(drawn(60, 'auto'), 60)
  assert.equal(frameLimit('auto').frameMs, 1000 / 60)
  assert.equal(frameLimit('cool').frameMs, 1000 / 30)
  assert.ok(Math.abs(drawn(120, 'auto') - 60) <= 1)
  assert.ok(Math.abs(drawn(144, 'auto') - 72) <= 1)
  assert.ok(Math.abs(drawn(120, 'screen') - 120) <= 1)
  assert.ok(Math.abs(drawn(60, 'cool') - 30) <= 1)
  assert.ok(Math.abs(drawn(120, 'cool') - 30) <= 1)
  // A machine that needs 25 ms a frame is never held back further.
  assert.equal(drawn(120, 'auto', 25), 40)
})

// Plays for the given seconds on a 60 a second screen that only shows whole refreshes.
// 'pixelMs' is what the graphics chip needs for a full picture and 'fixedMs' what a frame costs whatever its size.
function play(seconds, { pixelMs, fixedMs, scriptShare }) {
  const scale = viewScale(), refresh = 1000 / 60
  let softMs = 0, slowMs = 0, total = 0
  while (total < seconds * 1000) {
    const cost = Math.max(fixedMs, pixelMs * scale.share ** 2)
    const gap = Math.max(1, Math.ceil(cost / refresh - 1e-9)) * refresh
    total += gap
    if (scale.share < 1) softMs += gap
    if (gap > refresh * 1.35) slowMs += gap
    scale.sample(gap, gap * scriptShare, refresh)
  }
  return { share: scale.share, softSeconds: softMs / 1000, slowSeconds: slowMs / 1000 }
}

test('a graphics chip that is too slow for the full picture gets fewer pixels and quick frames', () => {
  const after = play(300, { pixelMs: 30, fixedMs: 4, scriptShare: .2 })
  assert.ok(after.share <= .8 && after.share >= .7, 'share ' + after.share)
  // Slow only at the start and during the few tries to go back up.
  assert.ok(after.slowSeconds < 30, 'slow for ' + after.slowSeconds)
})

test('a machine held back by the number of draws keeps its full picture', () => {
  const after = play(600, { pixelMs: 6, fixedMs: 30, scriptShare: .3 })
  assert.equal(after.share, 1)
  // It tries the way down a few times, each further apart, and takes it back.
  assert.ok(after.softSeconds < 25, 'soft for ' + after.softSeconds)
})

test('isolated loading stalls do not lower resolution between otherwise quick frames', () => {
  const scale = viewScale()
  for (let i = 0; i < 900; i++) {
    scale.sample(i % 15 === 0 ? 600 : 16, 5, 16.7)
    assert.equal(scale.share, 1)
  }
})

test('a CPU bottleneck during a scale trial restores the previous resolution', () => {
  const scale = viewScale()
  for (let i = 0; i < 120; i++) scale.sample(40, 4, 16.7)
  assert.equal(scale.share, .9)
  for (let i = 0; i < 60; i++) scale.sample(40, 36, 16.7)
  assert.equal(scale.share, 1)
})

test('further reductions must improve on the last useful resolution', () => {
  const scale = viewScale()
  for (let i = 0; i < 900; i++) scale.sample(scale.share > .7 ? 50 : 36, 4, 16.7)
  assert.equal(scale.share, .7)
})

test('a machine whose script fills the frame is never made soft', () => {
  const after = play(300, { pixelMs: 6, fixedMs: 30, scriptShare: .9 })
  assert.equal(after.share, 1)
  assert.equal(after.softSeconds, 0)
})

test('a quick machine and a hidden tab change nothing', () => {
  assert.equal(play(120, { pixelMs: 9, fixedMs: 5, scriptShare: .4 }).softSeconds, 0)
  const scale = viewScale()
  for (let i = 0; i < 2000; i++) assert.equal(scale.sample(i % 2 ? 0 : 5000, 1, 16.7), false)
  assert.equal(scale.share, 1)
})
