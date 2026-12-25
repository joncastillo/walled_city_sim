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

test('the room halves after a closed page, down to an eighth', () => {
  near(roomShare(), 1)
  lessRoom()
  near(roomShare(), .5)
  for (let i = 0; i < 5; i++) lessRoom()
  near(roomShare(), .125)
})

test('a phone that holds more gets more, up to twice as much', () => {
  moreRoom()
  near(roomShare(), 1.1)
  for (let i = 0; i < 20; i++) moreRoom()
  near(roomShare(), 2)
})

test('after a closed page it goes back to what lasted and stays below what was too much', () => {
  moreRoom()
  moreRoom()
  lessRoom()
  near(roomShare(), 1.1)
  for (let i = 0; i < 5; i++) moreRoom()
  near(roomShare(), 1.1)
  // What lasted once can still be too much another day.
  lessRoom()
  near(roomShare(), .55)
  for (let i = 0; i < 20; i++) moreRoom()
  near(roomShare(), 1)
})

test('only a long visit with the room full counts, and only once', () => {
  const play = (learn, from, minutes, full) => { for (let t = from; t <= from + minutes * 60_000; t += 100) learn(t, full) }
  play(learnRoom(), 0, 20, false)
  near(roomShare(), 1)
  const learn = learnRoom()
  play(learn, 0, 4, true)
  learn(60 * 60_000, true)
  near(roomShare(), 1)
  play(learn, 61 * 60_000, 20, true)
  near(roomShare(), 1.1)
})

test('the number an older version saved still counts', () => {
  store.set('area-room', '0.25')
  near(roomShare(), .25)
})
