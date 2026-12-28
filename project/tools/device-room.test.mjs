import assert from 'node:assert/strict'
import test, { afterEach, beforeEach } from 'node:test'
import { chooseMemory, learnRoom, lessRoom, moreRoom, roomShare } from '../../engine/device-room.ts'

const near = (share, wanted) => assert.ok(Math.abs(share - wanted) < 1e-9, share + ' is not ' + wanted)
let store
beforeEach(() => {
  store = new Map()
  globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
})
afterEach(() => { chooseMemory(false); delete globalThis.localStorage })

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

const minutes = (learn, from, count, gap, full = true) => { let t = from; for (; t <= from + count * 60_000; t += gap) learn(t, full); return t }

test('a device with strength to spare gets more room during play, and keeps what lasted a minute', () => {
  const heard = [], learn = learnRoom(8, share => heard.push(share))
  let t = minutes(learn, 0, 1.1, 16.7)
  assert.deepEqual(heard, [1.25])
  // It has not lasted yet.
  near(roomShare(), 1)
  t = minutes(learn, t, 1.1, 16.7)
  near(roomShare(), 1.25)
  t = minutes(learn, t, 10, 16.7)
  // Three steps a visit.
  assert.equal(heard.length, 3)
  near(roomShare(), 1.25 ** 3)
  minutes(learnRoom(2.2, share => heard.push(share)), 0, 10, 16.7)
  near(roomShare(), 2.2)
})

test('a device that is late, or whose room is not full, gets no more', () => {
  const never = () => assert.fail('grew')
  minutes(learnRoom(8, never), 0, 10, 33)
  minutes(learnRoom(8, never), 0, 10, 16.7, false)
  near(roomShare(), 1)
  // One that lost room earns it back first.
  store.set('area-room', '{"share":0.5,"use":2}')
  minutes(learnRoom(8, never), 0, 4, 16.7)
})

test('a share that closed the page is not tried again', () => {
  minutes(learnRoom(8, () => {}), 0, 1.1, 16.7)
  lessRoom()
  near(roomShare(), 1)
  const heard = []
  minutes(learnRoom(8, share => heard.push(share)), 0, 12, 16.7)
  assert.deepEqual(heard, [])
  near(roomShare(), 1)
})

test('a page closed by the player does not count against the share it was trying', () => {
  minutes(learnRoom(8, () => {}), 0, 1.1, 16.7)
  const heard = [], learn = learnRoom(8, share => heard.push(share))
  lessRoom()
  near(roomShare(), .5)
  store.clear()
  minutes(learn, 0, 1.1, 16.7)
  assert.deepEqual(heard, [1.25])
})

test('where frames come late after it grew, the room goes back and is not tried again in this visit', () => {
  const heard = [], learn = learnRoom(8, share => heard.push(share))
  let t = minutes(learn, 0, 1.1, 16.7)
  t = minutes(learn, t, 1.2, 40)
  assert.deepEqual(heard, [1.25, 1])
  minutes(learn, t, 4, 16.7)
  assert.equal(heard.length, 2)
  near(roomShare(), 1)
})

test('a steady 30 frames a second in the sharp view is enough up to the share that was tested', () => {
  const heard = [], learn = learnRoom(8, share => heard.push(share))
  const play = (learn, from, count) => { let t = from; for (; t <= from + count * 60_000; t += 33) learn(t, true, true); return t }
  play(learn, 0, 12)
  assert.deepEqual(heard, [1.25, 1.25 ** 2, 1.25 ** 3])
  play(learnRoom(8, share => heard.push(share)), 0, 12)
  assert.deepEqual(heard.slice(3), [1.25, 1.25 ** 2, 1.25 ** 3])
  near(roomShare(), 1.25 ** 3)
})

test('a learned room comes back in steps, quickly but only while frames are on time', () => {
  store.set('area-room', '{"share":1.953125,"held":1.953125,"use":2}')
  const heard = [], learn = learnRoom(8, share => heard.push(share))
  let t = minutes(learn, 0, 2, 60)
  assert.deepEqual(heard, [])
  t = minutes(learn, t, .3, 16.7)
  assert.deepEqual(heard, [1.25])
  t = minutes(learn, t, .55, 16.7)
  assert.deepEqual(heard, [1.25, 1.25 ** 2, 1.25 ** 3])
  // In a busy stretch it goes back to the known room, and nothing learned is lost.
  minutes(learn, t, 2.2, 60)
  assert.equal(heard.at(-1), 1)
  near(roomShare(), 1.25 ** 3)
})

test('the safer choice keeps the smallest room, learns nothing, and can be undone during play', () => {
  store.set('area-room', '{"share":1.25,"held":1.25,"use":2}')
  const heard = [], learn = learnRoom(8, share => heard.push(share)), before = store.get('area-room')
  chooseMemory(true)
  near(roomShare(), .5)
  const t = minutes(learn, 0, 12, 16.7)
  lessRoom()
  assert.deepEqual(heard, [.5])
  assert.equal(store.get('area-room'), before)
  chooseMemory(false)
  minutes(learn, t, .1, 16.7)
  assert.deepEqual(heard, [.5, 1])
  near(roomShare(), 1.25)
})

test('a larger room that was only being tried is forgotten when the safer choice is made', () => {
  const heard = [], learn = learnRoom(8, share => heard.push(share)), t = minutes(learn, 0, 1.1, 16.7)
  chooseMemory(true)
  minutes(learn, t, .1, 16.7)
  chooseMemory(false)
  assert.deepEqual(heard, [1.25, .5])
  near(roomShare(), 1)
  assert.equal(JSON.parse(store.get('area-room')).trying, undefined)
})
