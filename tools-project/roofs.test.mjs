import assert from 'node:assert/strict'
import test from 'node:test'
import { roofs } from '../apps-project/waiting/roofs.ts'

const seeded = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
function run(seed, act, seconds, frame = 1 / 60) {
  const heard = [], game = roofs(event => heard.push(event), seeded(seed))
  for (let t = 0; t < seconds; t += frame) { act(game); game.play(frame) }
  return { ...game, heard }
}
// One who sees what is coming and acts a moment before it.
function good({ state, leap, duck, rise, post, speed }) {
  const soon = speed() * .1, roof = state.roofs.find(one => state.at >= one.x && state.at <= one.end)
  if (!state.begun) return leap()
  if (roof && roof.end - state.at < soon) return leap()
  const near = state.things.filter(one => !one.done && !one.posted && one.x - state.at < soon + 6)
  if (near.some(one => one.kind === 'tank' && one.x > state.at)) leap()
  if (near.some(one => one.kind === 'aerial' || one.kind === 'jet')) duck(true)
  else rise()
  if (near.some(one => one.kind === 'box')) post()
}

test('one who acts in time never loses, on a quick and on a slow phone, and it speeds up', () => {
  for (const seed of [2, 7, 19, 51, 88]) for (const frame of [1 / 60, 1 / 25]) {
    const { state, heard, speed } = run(seed, good, 60, frame)
    assert.equal(state.lives, 3, 'seed ' + seed + ' lost ' + heard.filter(one => one === 'hit' || one === 'fall'))
    assert.ok(state.score > 40, 'score ' + state.score)
    assert.ok(speed() > 240)
  }
})

test('the game waits for the first move', () => {
  const { state, heard } = run(5, () => {}, 30)
  assert.deepEqual([heard, state.lives, state.things.length], [[], 3, 0])
})

test('one who only started it loses three lives, and the game ends once', () => {
  const all = new Set()
  for (const seed of [2, 7, 19, 51, 88]) {
    const { heard } = run(seed, game => { if (!game.state.begun) game.leap() }, 60)
    assert.equal(heard.filter(one => one === 'hit' || one === 'fall').length, 3)
    assert.equal(heard.filter(one => one === 'down').length, 1)
    for (const one of heard) all.add(one)
  }
  assert.ok(all.has('hit') && all.has('fall'))
})

test('a letter counts only near a box, and each box takes one', () => {
  const { heard, state } = run(5, game => { game.post(); good(game) }, 20)
  const posts = heard.filter(one => one === 'post').length
  assert.ok(posts > 0 && posts < 12, posts + ' letters')
  assert.equal(state.lives, 3)
})
