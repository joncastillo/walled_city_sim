import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { outdoorExposure, rainOf } from '../engine/lighting/outdoor.ts'

const strip = {
  at: [-.8, 0, -4], east: [.8, 0, -4], south: [-.8, 0, 0], height: 10, count: 6, sheltered: false,
}

test('the street keeps a modest highlight reduction even where strips overlap', () => {
  const drip = { ...strip, at: [2.2, 0, -4], east: [3.8, 0, -4], south: [2.2, 0, 0], sheltered: true }
  const meter = outdoorExposure([strip, strip, drip])
  const at = (x, y, z, night = false) => meter(new T.Vector3(x, y, z), night)
  assert.equal(at(0, 1.3, -1), 2 ** -.55)
  assert.equal(at(0, 1.3, 2), 2 ** -.55)
  assert.equal(at(3, 1.3, -1), 1)
  assert.equal(at(0, 1.3, -1, true), 2 ** .45, 'the lane is lifted at night')
  assert.equal(at(3, 1.3, -1, true), 1)
  assert.equal(at(0, 3, -1), 1)
  assert.ok(Math.abs(at(1.15, 1.3, -1) - 2 ** -.275) < 1e-10)
  let last = 2 ** -.55
  for (let cm = 80; cm <= 151; cm++) {
    const now = at(cm / 100, 0, -1)
    assert.ok(now >= last && now - last < .02)
    last = now
  }
  assert.equal(last, 1)
})

test('rotated and skewed areas use world space including roof level', () => {
  const root = new T.Group(), drops = new T.Group()
  drops.userData.chunkRain = { west: 0, east: 5, north: 0, south: 4, height: 10, count: 10, sheltered: false }
  root.add(drops)
  root.matrixAutoUpdate = false
  root.matrix.set(0, 0, 1, 2, 0, 1, 0, 9, -1, 0, .25, 1, 0, 0, 0, 1)
  const meter = outdoorExposure(rainOf(root))
  assert.equal(meter(new T.Vector3(4, 10, -1)), 2 ** -.55)
  assert.equal(meter(new T.Vector3(4, 8, -1)), 1)
  assert.equal(meter(new T.Vector3(7, 10, -1)), 1)
})

test('missing or collapsed rain areas leave exposure alone', () => {
  for (const areas of [[], [{ ...strip, east: strip.south }], [{ ...strip, height: 0 }]]) {
    assert.equal(outdoorExposure(areas)(new T.Vector3()), 1)
  }
})
