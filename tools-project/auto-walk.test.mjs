import test from 'node:test'
import assert from 'node:assert/strict'
import { autoWalk, findWay } from '../engine/auto-walk.ts'

// Two storeys of 6 x 6 m. A wall at x = 0 has a gap at its far end, and a stair at x > 2 climbs 3 m along z.
const stair = (x, z) => x > 2 && z >= 0 && z <= 5
const ground = {
  open: (x, z, r, y) => Math.abs(x) < 3 - r && z > -1 + r && z < 6 - r && (y > 2.5 || Math.abs(x) > r || z > 4.5),
  height: (x, z, from) => stair(x, z) && Math.abs(from - z * .6) < .7 ? z * .6 : from > 2.5 ? 3 : 0,
}

test('the way goes round a wall and up the stair', () => {
  const way = findWay({ x: -1.5, y: 0, z: 0 }, { x: -1.5, y: 3, z: 5.4 }, ground)
  assert.ok(way)
  assert.ok(way.some(s => stair(s.x, s.z) && s.y > 1 && s.y < 2), 'climbs')
  for (const s of way) assert.ok(ground.open(s.x, s.z, .21, s.y), JSON.stringify(s))
})

test('no way leads out of the walls', () => {
  assert.equal(findWay({ x: -1.5, y: 0, z: 0 }, { x: 9, y: 0, z: 0 }, ground), null)
})

test('the walk visits each place, passes over one that cannot be reached, and ends', () => {
  const pos = { x: -1.5, y: 0, z: 0 }, said = []
  const lead = autoWalk([{ x: 1, y: 0, z: 0 }, { x: 9, y: 0, z: 0 }, { x: -1.5, y: 3, z: 5.4 }], ground, text => said.push(text))
  let led, frames = 0
  do {
    led = lead(pos, 1 / 30)
    pos.x += led.x * 1.8 / 30
    pos.z += led.z * 1.8 / 30
    pos.y = ground.height(pos.x, pos.z, pos.y)
  } while (!led.done && ++frames < 5000)
  assert.ok(led.done)
  assert.equal(pos.y, 3)
  assert.equal(said.length, 3)
  assert.match(said[1], /no way/)
})
