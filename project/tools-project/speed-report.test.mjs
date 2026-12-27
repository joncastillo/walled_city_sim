import test from 'node:test'
import assert from 'node:assert/strict'
import { byPlace, freezes, profileReader } from './speed-report.mjs'

const frame = (i, script = 20, gap = 17) => ({ at: 1000 + i * 20, gap, script, place: [-.2, 0, i * .01] })

test('only frames in which she moves count, sorted by place', () => {
  const frames = Array.from({ length: 21 }, (_, i) => frame(i, 20, i === 7 ? 300 : 17))
  frames.push({ ...frames[20], gap: 999 })
  assert.deepEqual(byPlace(frames), { alley: { frames: 20, usual: 17, slow: 300, worst: 300 } })
})

test('a freeze is a frame far longer than those around it, not a slow place', () => {
  const quick = Array.from({ length: 30 }, (_, i) => frame(i)), slow = Array.from({ length: 30 }, (_, i) => frame(i, 200))
  assert.equal(freezes(slow).length, 0)
  quick[12].script = 800
  assert.deepEqual(freezes(quick), [quick[12]])
})

test('the profile says which code ran in a stretch of the page clock', () => {
  const node = (id, functionName, children) => ({ id, callFrame: { functionName, lineNumber: 1 }, children })
  const profile = {
    startTime: 5_000_000,
    nodes: [node(1, '(root)', [2, 3, 5]), node(2, 'speedMark'), node(3, 'frame', [4]), node(4, 'paint'), node(5, '(garbage collector)')],
    samples: [2, 3, 4, 4, 5], timeDeltas: [1000, 10000, 10000, 10000, 10000],
  }
  const read = profileReader(profile, 'speedMark', 100)
  assert.deepEqual(read(105, 135), { ms: 30, own: ['paint 20', 'frame 10'], within: ['frame 30', 'paint 20'] })
  assert.deepEqual(read(135, 145).own, ['(garbage collector) 10'])
})
