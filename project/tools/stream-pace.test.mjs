import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { streamPace } from '../../engine/stream-pace.ts'
import { frameLimit } from '../../engine/frame-limit.ts'
import { areasAhead } from '../../engine/areas.ts'

test('streaming ramps up slowly, backs off immediately and stays conservative after long stalls', () => {
  for (const hz of [30, 60, 120]) {
    const pace = streamPace(), ms = 1000 / hz
    for (let i = 0; i < hz * 3; i++) pace.sample(ms, ms / 3, ms)
    assert.equal(pace.restMs, 0)
    assert.equal(pace.shaderMs, Math.min(6, ms / 2))
    pace.sample(ms * 2, 1, ms)
    assert.equal(pace.restMs, 200)
    pace.sample(ms, ms, ms)
    assert.equal(pace.restMs, 400)
    for (let i = 0; i < 20; i++) pace.sample(ms * 3, 1, ms)
    assert.equal(pace.shaderMs, 1)
    pace.sample(2000, 1, ms)
    assert.equal(pace.shaderMs, 1)
  }
})

test('streaming recognises the selected cap and high refresh displays', () => {
  for (const [choice, target] of [['auto', 60], ['cool', 30], ['screen', 120]]) {
    const limit = frameLimit(choice)
    for (let i = 1; i < 70; i++) limit.due(i * 1000 / 120)
    assert.ok(Math.abs(limit.streamFrameMs - 1000 / target) < .001)
  }
})

test('a distant piece can yield its wait to a visible nearby piece if both fit', () => {
  const piece = (id, distance, priority) => ({
    id, mb: 4, near: 60, spare: true, bounds: new Box3(), away: () => distance, priority: () => priority,
  })
  for (const [left, visible, rest, expected] of [[8, true, 400, ['near']], [7, true, 400, []],
    [8, false, 400, []], [8, true, 0, ['far']]]) {
    const built = [], far = piece('far', 8, 0), near = piece('near', 2, 12)
    const ahead = areasAhead({ now: [], later: [far, near], room: left, left,
      build: async area => { built.push(area.id) }, drop: assert.fail, failed: assert.fail })
    ahead.update({ x: 0, z: 0, sees: box => box === far.bounds || visible }, 0, rest)
    assert.deepEqual(built, expected)
  }
})

test('startup and stalls pause optional work briefly without starving a slow machine', () => {
  const pace = streamPace()
  pace.sample(0, 0, 16)
  assert.ok(pace.recovering)
  for (let i = 0; i < 65; i++) pace.sample(16, 5, 16)
  assert.equal(pace.recovering, false)
  pace.sample(180, 70, 16)
  assert.ok(pace.recovering)
  assert.equal(pace.shaderMs, 1)
  assert.equal(pace.restMs, 400)
  for (let i = 0; i < 3; i++) pace.sample(100, 70, 16)
  assert.equal(pace.recovering, false)
})

test('recovery pauses prefetch and nearby decoration but still accepts essential structures', async () => {
  const piece = (id, essential) => ({ id, away: () => 1, near: 60, mb: 1, spare: true, essential: () => essential })
  const work = [], at = { x: 0, z: 0 }
  const ahead = areasAhead({ now: [], later: [piece('lamp', false), piece('floor', true)], left: 8, room: 8,
    soon: () => work.push('prefetch'), build: async area => { work.push(area.id) }, drop: assert.fail, failed: assert.fail })
  ahead.update(at, 0, 400, true)
  await new Promise(setImmediate)
  ahead.update(at, 100, 400, true)
  assert.deepEqual(work, ['floor'])
  ahead.update(at, 400, 400, false)
  assert.deepEqual(work, ['floor', 'prefetch', 'lamp'])
})
