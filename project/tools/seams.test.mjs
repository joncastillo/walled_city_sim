import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { checkSeamBoxes } from '../../engine/check-seams.ts'

const box = (x0, y0, z0, x1, y1, z1) => new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1))
const pair = (x, name) => [
  { name, box: box(x, 1, 0, x + 1, 2, 1) },
  { name: 'insert', box: box(x - .5, 1.2, .2, x + 1, 1.7, .7) },
]

function warnings(t, parts, floor, scope) {
  const log = t.mock.method(console, 'warn', () => {})
  const count = checkSeamBoxes(parts, floor, scope)
  assert.equal(count, log.mock.calls.length)
  return log.mock.calls.map(call => call.arguments[0])
}

test('overlapping faces across clusters are reported once in scene order', t => {
  const parts = Array.from({ length: 40 }, (_, i) => pair((39 - i) * 4, 'wall-' + i))
  const hits = warnings(t, [...parts.map(p => p[0]), ...parts.map(p => p[1])])
  assert.equal(hits.length, 40)
  for (const [i, message] of hits.entries()) {
    assert.match(message, /^Overlapping x faces/)
    assert.ok(message.includes('(wall-' + i + ' 1.00 x 1.00 x 1.00 and insert '))
  }
})

test('a wall just clear of a join can hide all its samples, but a partial cover cannot', t => {
  const walls = [...pair(0, 'hidden'), ...pair(5, 'visible')]
  // Leave a gap smaller than the distance from the face to the sample.
  walls.push({ name: 'cover', box: box(1.00005, 1.1, .1, 1.9, 1.9, .9) })
  walls.push({ name: 'partial', box: box(6.00005, 1.1, .1, 6.9, 1.9, .6) })
  for (let i = 0; i < 60; i++) walls.push({ name: 'other', box: box(1 + i / 20, 0, 2, 1.02 + i / 20, .3, 3) })
  const hits = warnings(t, walls)
  assert.equal(hits.length, 1)
  assert.ok(hits[0].includes('(visible '))
})

test('room boundaries and the special top of paving still limit the warnings', t => {
  const floor = new T.Mesh(new T.BoxGeometry(4, 1, 4))
  const parts = [
    { name: 'tile', box: box(-1, 0, -1, 1, .5, 1) },
    { name: 'flush side', box: box(-2, -.2, 1.1, -1.5, .2, 1.2) },
    ...pair(12, 'outside'),
  ]
  const hits = warnings(t, parts, floor, box(-3, -2, -3, 3, 3, 3))
  assert.equal(hits.length, 1)
  assert.match(hits[0], /^Overlapping y faces .*\(paving .* and tile /)
})
