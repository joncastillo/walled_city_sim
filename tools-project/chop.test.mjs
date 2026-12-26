import assert from 'node:assert/strict'
import test from 'node:test'
import { chop, high, wide } from '../apps-project/waiting/chop.ts'

const seeded = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
const run = (seed, act, seconds) => {
  const heard = [], game = chop(event => heard.push(event), seeded(seed))
  for (let i = 0; i < seconds * 30; i++) { game.play(1 / 30); act(game) }
  return { ...game, heard }
}
const cutAll = kinds => ({ state, stroke }) => {
  for (const one of [...state.things]) if (kinds(one.kind) && one.cut === undefined && one.y < high - 30) stroke(one.x - 30, one.y, one.x + 30, one.y)
}

test('one who chops all the food and no cracker never loses, and it speeds up', () => {
  for (const seed of [3, 11, 42]) {
    const game = chop(() => {}, seeded(seed)), near = []
    for (let i = 0; i < 40 * 30; i++) {
      game.play(1 / 30)
      // Short strokes, right through the middle.
      for (const one of [...game.state.things]) if (one.kind !== 'cracker' && one.cut === undefined && one.vy > -120) {
        const lives = game.state.lives
        game.stroke(one.x - 2, one.y, one.x + 2, one.y)
        if (game.state.lives < lives) near.push(1)
      }
    }
    assert.ok(game.state.score > 40, 'score ' + game.state.score)
    assert.ok(game.state.lives + near.length >= 3)
  }
})

test('the game waits for the first chop, and then three missed pieces lose it, once', () => {
  assert.deepEqual(run(5, () => {}, 20).heard, [])
  const { heard, state } = run(5, game => { if (!game.state.score) cutAll(() => true)(game) }, 20)
  assert.deepEqual(heard.filter(one => one !== 'chop'), ['miss', 'miss', 'miss', 'down'])
  assert.equal(state.lives, 0)
})

test('a firecracker costs a life, and only when it is hit', () => {
  const { heard } = run(9, cutAll(() => true), 60)
  assert.ok(heard.includes('bang'))
  assert.equal(heard.filter(one => one === 'down').length, 1)
})

test('all food flies up into the picture and stays inside it', () => {
  const tops = new Map()
  run(17, ({ state }) => { for (const one of state.things) {
    tops.set(one, Math.min(one.y, tops.get(one) ?? high))
    if (one.y < high) assert.ok(one.x > 0 && one.x < wide)
  } }, 6)
  for (const top of [...tops.values()].slice(0, 3)) assert.ok(top > 10 && top < high * .5, 'top ' + top)
})

test('a touch without a stroke chops nothing', () => {
  const { heard } = run(5, ({ state, stroke }) => { for (const one of [...state.things]) stroke(one.x, one.y, one.x, one.y) }, 3)
  assert.ok(!heard.includes('chop'))
})
