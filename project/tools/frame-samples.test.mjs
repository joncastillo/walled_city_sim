import test from 'node:test'
import assert from 'node:assert/strict'
import { frameSamples } from '../../engine/frame-samples.ts'

test('warm up, discard interrupted windows and freeze three timed samples', () => {
  const tick = frameSamples()
  for (let t=0; t<=15000; t+=20) tick(t)
  assert.equal(tick(15020).length, 1)
  tick(15021, true)
  for (let t=20000; t<34980; t+=20) assert.equal(tick(t).length, 0)
  for (let t=34980; t<=65000; t+=20) tick(t)
  assert.deepEqual(tick(70000), Array(3).fill({fps:50, p50:20, p95:20, worst:20}))
})

test('detect intermittent slow frames', () => {
  const tick = frameSamples()
  let now = 0
  for (; now<5000; now+=10) tick(now)
  for (let i=0; i<800; i++) tick(now += i%10 ? 10 : 50)
  const [sample] = tick(now)
  assert.equal(sample.p50, 10)
  assert.equal(sample.p95, 50)
})

import { viewSweep } from '../../engine/view-sweep.ts'

test('camera sweep skips turns, discards hidden time and reports eight headings', () => {
  const step = viewSweep()
  for (let t = 1; t <= 8101; t += 20) step(t, false)
  assert.equal(step(8121, false).results.length, 1)
  assert.equal(step(8141, true).results.length, 0)
  for (let t = 20001; t <= 50001; t += 20) step(t, false)
  const { results, offset } = step(50021, false)
  assert.equal(offset, 0)
  assert.deepEqual(results.map(r => r.degrees), [0,45,90,135,180,225,270,315])
  assert.ok(results.every(r => r.fps === 50 && r.p95 === 20))
})

test('the sweep holds its heading while shop details arrive', () => {
  const step = viewSweep()
  for (let t = 1; t <= 7501; t += 20) step(t, false)
  for (let t = 7521; t <= 17501; t += 20)
    assert.equal(step(t, false, true).offset, Math.PI / 4)
  for (let t = 17521; t <= 20501; t += 20) step(t, false)
  assert.equal(step(20521, false).results.length, 2)
})
