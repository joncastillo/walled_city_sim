import test from 'node:test'
import assert from 'node:assert/strict'
import { frameClock } from '../../engine/frame-clock.ts'

function setup(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let visible = true, next = 0
  const pending = new Map(), times = []
  const clock = frameClock({
    requestAnimationFrame(fn) { pending.set(++next, fn); return next },
    cancelAnimationFrame(id) { pending.delete(id) },
  }, () => visible, () => 105)
  const request = () => clock.requestAnimationFrame(time => times.push(time))
  return { pending, times, request, clock, hide: () => { visible = false } }
}

test('a timely refresh wins and a cancelled frame never runs', t => {
  const { request, pending, times, clock } = setup(t)
  pending.get(request())(20)
  clock.cancelAnimationFrame(request())
  t.mock.timers.tick(200)
  assert.deepEqual(times, [20])
})

test('a missing refresh recovers once and a stale callback cannot duplicate or rewind the frame', t => {
  const { request, pending, times } = setup(t)
  const late = pending.get(request())
  t.mock.timers.tick(90)
  assert.equal(pending.size, 0)
  late(90)
  pending.get(request())(100)
  pending.get(request())(120)
  assert.deepEqual(times, [105, 105, 120])
})

test('hidden tabs wait for the browser to resume', t => {
  const { request, pending, times, hide } = setup(t)
  const id = request()
  hide()
  t.mock.timers.tick(500)
  assert.deepEqual(times, [])
  pending.get(id)(600)
  assert.deepEqual(times, [600])
})
