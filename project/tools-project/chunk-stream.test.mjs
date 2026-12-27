import test from 'node:test'
import assert from 'node:assert/strict'
import { awayFromBox, chunkStream } from '../../engine/chunk-stream.ts'

const cube = x => ({ id: 'c' + x, file: '', box: [[x, 0, 0], [x + 8, 8, 8]] })
const row = [0, 8, 16, 100].map(cube), settle = () => new Promise(resolve => setTimeout(resolve))

test('distance to a box is zero inside and straight to its side outside', () => {
  assert.equal(awayFromBox(cube(0).box, [4, 4, 4]), 0)
  assert.equal(awayFromBox(cube(0).box, [11, 4, 4]), 3)
  assert.equal(awayFromBox(cube(0).box, [11, 12, 4]), 5)
})

test('chunks come nearest first, a few at a time, and go when left behind', async () => {
  const log = []
  const stream = chunkStream({ chunks: row, within: 20, beyond: 30, atOnce: 2,
    load: async chunk => (log.push('+' + chunk.id), chunk.id), drop: made => log.push('-' + made) })
  stream.update([1, 1, 1])
  assert.deepEqual(log, ['+c0', '+c8'])
  assert.equal(stream.settled([1, 1, 1], 4), false)
  await settle()
  assert.equal(stream.settled([1, 1, 1], 4), true)
  stream.update([1, 1, 1])
  await settle()
  assert.deepEqual(log, ['+c0', '+c8', '+c16'])
  assert.equal(stream.count(), 3)
  log.length = 0
  stream.update([120, 1, 1])
  await settle()
  assert.deepEqual(log, ['-c0', '-c8', '-c16', '+c100'])
})

test('a chunk that fails is left out and does not hold up the start', async () => {
  const stream = chunkStream({ chunks: [cube(0)], load: async () => { throw Error('offline') }, drop() {} })
  stream.update([1, 1, 1])
  await settle()
  assert.equal(stream.settled([1, 1, 1], 4), true)
  assert.equal(stream.count(), 0)
})

test('a chunk that arrives after the viewer left is let go at once', async () => {
  const log = []
  let arrive
  const stream = chunkStream({ chunks: [cube(0)], within: 20, beyond: 30,
    load: () => new Promise(resolve => { arrive = resolve }), drop: made => log.push('-' + made) })
  stream.update([1, 1, 1])
  stream.update([200, 1, 1])
  arrive('late')
  await settle()
  assert.deepEqual(log, ['-late'])
  assert.equal(stream.count(), 0)
})
