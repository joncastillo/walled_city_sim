import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { keepPlace, lastPlace, ranWell, returnTo } from '../../engine/last-place.ts'

const at = { x: 4, y: 3.2, z: 9, yaw: 1, pitch: .2 }
let store, heard, canvas
beforeEach(() => {
  store = new Map()
  heard = {}
  canvas = { addEventListener: (name, fn) => { heard[name] = fn } }
  Object.assign(globalThis, {
    location: { search: '?start=alley' }, addEventListener: (name, fn) => { heard[name] = fn },
    localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
  })
})
function play(seconds, place = at) {
  const keep = keepPlace(canvas)
  for (let t = 0; t <= seconds * 1000; t += 50) keep(1000 + t, place)
}
const same = place => assert.deepEqual(place && { x: place.x, y: place.y, z: place.z, yaw: place.yaw, pitch: place.pitch }, at)

test('a page the browser closed goes back to where she stood', () => {
  assert.equal(lastPlace(), null)
  play(90)
  assert.ok(ranWell())
  same(lastPlace())
  // Closed again while that one loads: it asks first.
  assert.ok(!ranWell())
})

test('a page left on purpose starts from the beginning, but not one that had lost its graphics', () => {
  play(90)
  heard.pagehide()
  assert.equal(lastPlace(), null)
  play(90)
  heard.webglcontextlost()
  heard.pagehide()
  same(lastPlace())
})

test('a place that keeps closing the page is given up, and one that lasted is not', () => {
  play(90)
  for (let i = 0; i < 2; i++) { same(lastPlace()); play(10) }
  assert.equal(lastPlace(), null)
  play(90)
  for (let i = 0; i < 4; i++) { same(lastPlace()); play(90) }
})

test('another link, a test address and an old visit have their own start', () => {
  play(90)
  location.search = '?start=noodles'
  assert.equal(lastPlace(), null)
  location.search = '?start=alley&walk=noodles'
  assert.equal(lastPlace(), null)
  location.search = '?start=alley'
  store.set('last-place', JSON.stringify({ ...JSON.parse(store.get('last-place')), at: Date.now() - 31 * 60_000 }))
  assert.equal(lastPlace(), null)
})

test('blocked or broken storage does not stop the game', () => {
  store.set('last-place', '{"open":true')
  assert.equal(lastPlace(), null)
  globalThis.localStorage = { getItem() { throw Error('blocked') }, setItem() { throw Error('blocked') } }
  play(5)
  assert.equal(lastPlace(), null)
})

test('a tab that stops leaves the place of another tab alone', async () => {
  play(90, { ...at, x: 50 })
  await new Promise(resolve => setTimeout(resolve, 5))
  returnTo(at)
  heard.pagehide()
  same(lastPlace())
})
