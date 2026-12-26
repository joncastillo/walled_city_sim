import assert from 'node:assert/strict'
import test, { afterEach, beforeEach } from 'node:test'
import { learnRoom, lessRoom, moreRoom, roomShare } from '../engine/device-room.ts'

const near = (share, wanted) => assert.ok(Math.abs(share - wanted) < 1e-9, share + ' is not ' + wanted)
let store
beforeEach(() => {
  store = new Map()
  globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
})
afterEach(() => { delete globalThis.localStorage })

test('the room halves after a closed page, down to half', () => {
  near(roomShare(), 1)
  lessRoom()
  for (let i = 0; i < 5; i++) lessRoom()
  near(roomShare(), .5)
})

test('good visits give the room back, but never more than is known to fit', () => {
  store.set('area-room', '{"share":0.5,"use":2}')
  moreRoom()
  near(roomShare(), .6)
  for (let i = 0; i < 20; i++) moreRoom()
  near(roomShare(), 1)
})

test('after a closed page it stays below what was too much', () => {
  lessRoom()
  near(roomShare(), .5)
  moreRoom()
  moreRoom()
  near(roomShare(), .7)
  // Back to what lasted before.
  lessRoom()
  near(roomShare(), .6)
  for (let i = 0; i < 20; i++) moreRoom()
  near(roomShare(), .6)
  // What lasted once can still be too much another day.
  lessRoom()
  near(roomShare(), .5)
})

test('only a long visit with the room full counts, and only once', () => {
  const play = (learn, from, minutes, full) => { for (let t = from; t <= from + minutes * 60_000; t += 100) learn(t, full) }
  store.set('area-room', '{"share":0.5,"use":2}')
  play(learnRoom(), 0, 20, false)
  near(roomShare(), .5)
  const learn = learnRoom()
  play(learn, 0, 4, true)
  learn(60 * 60_000, true)
  near(roomShare(), .5)
  play(learn, 61 * 60_000, 20, true)
  near(roomShare(), .6)
})

test('what a leaking version learned is forgotten', () => {
  for (const old of ['0.25', '{"share":0.125,"broke":0.25}']) {
    store.set('area-room', old)
    near(roomShare(), 1)
  }
})
