import test from 'node:test'
import assert from 'node:assert/strict'
import { laneLoading } from './lane-loading.js'

test('a single step uses the prefetched shops, a jump must wait for detail', () => {
  const sample = laneLoading(11, 4)
  assert.deepEqual(sample(5, 100).states.slice(4, 8), ['nearby', 'nearby', 'nearby', 'ahead'])
  const jump = sample(9, 150)
  assert.equal(jump.here, 9)
  assert.deepEqual(jump.states.slice(8), ['pending', 'pending', 'pending'])
  assert.deepEqual(sample(9, jump.next).states.slice(8), ['pending', 'nearby', 'pending'])
  const still = sample(9, 2000)
  assert.deepEqual(still.states.slice(8), ['nearby', 'nearby', 'nearby'])
  assert.equal(still.next, Infinity)
})

test('reversing direction discards outstanding loads and prefetches behind', () => {
  const sample = laneLoading(11, 4)
  sample(10, 0)
  const result = sample(3.2, 40)
  assert.equal(result.here, 3)
  assert.equal(result.states[1], 'ahead')
  assert.equal(result.states[9], '')
  assert.equal(result.states[10], '')
  assert.equal(sample(3.2, 2000).states.filter(s => s === 'nearby').length, 3)
  assert.equal(sample(0, 2010).states.filter(Boolean).length, 2)
  assert.equal(sample(0, 3200).next, Infinity)
})
