import assert from 'node:assert/strict'
import test from 'node:test'
import { duel, middle } from '../apps-project/waiting/duel.ts'

// Only barrels come with .9, and an outlaw first with .1.
const game = chance => {
  const seen = [], play = duel(event => seen.push(event), () => chance)
  return { ...play, seen, until(ready) { for (let i = 0; i < 600 && !ready(); i++) play.play(1 / 60); assert.ok(ready()) } }
}

test('he has to jump over a barrel', () => {
  const still = game(.9)
  still.until(() => still.seen.length)
  assert.deepEqual(still.seen, ['hit'])
  const jumps = game(.9)
  jumps.until(() => jumps.state.barrels.some(one => Math.abs(one.x - middle) < 60))
  jumps.jump()
  jumps.until(() => jumps.seen.length > 1)
  assert.deepEqual(jumps.seen, ['jump', 'over'])
})

test('every barrel can be cleared, also at full speed', () => {
  const { state, seen, jump, play } = game(.9)
  for (let i = 0; i < 60 * 60; i++) {
    if (state.barrels.some(one => !one.over && Math.abs(one.x - middle) < one.speed * .2)) jump()
    play(1 / 60)
  }
  assert.ok(state.score > 60, 'only ' + state.score)
  assert.ok(!seen.includes('hit'))
})

test('an outlaw fires unless he is quicker', () => {
  const slow = game(.1)
  slow.until(() => slow.seen.length)
  assert.deepEqual(slow.seen, ['hit'])
  const quick = game(.1)
  quick.until(() => quick.state.outlaws.length)
  quick.fire()
  assert.deepEqual(quick.seen, ['shot'])
})

test('a slow page plays at the same speed, and a long stop costs no life', () => {
  const quick = game(.9), slow = game(.9)
  for (let i = 0; i < 42; i++) quick.play(1 / 60)
  for (let i = 0; i < 7; i++) slow.play(1 / 10)
  assert.ok(Math.abs(quick.state.barrels[0].x - slow.state.barrels[0].x) < 5)
  slow.play(30)
  assert.equal(slow.state.lives, 3)
})
