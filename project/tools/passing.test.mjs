import test from 'node:test'
import assert from 'node:assert/strict'
import { passingStep, personClear } from '../../engine/passing.ts'

const npc = { key: {}, x: 0, z: 0 }
const dt = 1 / 60
function walk(open, people = [npc]) {
  const through = passingStep()
  const player = { x: 0, z: .82 }
  let distance = Infinity, active = 0, sideways = []
  for (let frame = 0; frame < 350; frame++) {
    const step = { x: 0, z: -1.35 * dt }
    const passing = through(player, step, dt, people, open)
    if (passing) {
      active++
      assert.ok(Math.hypot(step.x, step.z) <= .52 * dt + 1e-9)
    }
    const x = player.x + step.x
    if (open(x, player.z) && personClear(player, x, player.z, people)) player.x = x
    const z = player.z + step.z
    if (open(player.x, z) && personClear(player, player.x, z, people)) player.z = z
    assert.ok(open(player.x, player.z))
    distance = Math.min(distance, Math.hypot(player.x, player.z))
    sideways.push(player.x)
    if (player.z < -.6) break
  }
  return { player, distance, active, sideways }
}

test('slows down and passes a standing person without crossing their space', () => {
  const result = walk((x, z) => Math.abs(x) < .337)
  assert.ok(result.player.z < -.6, JSON.stringify(result.player))
  assert.ok(result.active > 0)
  assert.ok(result.distance >= .32 - 1e-8)
})

test('takes the other side when there is a wall to the right', () => {
  const result = walk((x, z) => x > -.4 && x < .04)
  assert.ok(result.player.z < -.6, JSON.stringify(result.player))
  assert.ok(result.sideways.every(x => x <= .001))
  assert.ok(result.distance >= .32 - 1e-8)
})

test('does not force a pass through a closed gap', () => {
  const result = walk((x, z) => Math.abs(x) < .14)
  assert.ok(result.player.z >= .32)
  assert.ok(result.distance >= .32 - 1e-8)
})

test('allow a separating step when a moving actor encroaches on the player', () => {
  assert.ok(personClear({ x: .18, z: 0 }, .22, 0, [npc]))
  assert.ok(!personClear({ x: .18, z: 0 }, .12, 0, [npc]))
})

test('normal movement keeps the requested step on an empty route', () => {
  const result = walk(() => true, [])
  assert.equal(result.active, 0)
  assert.equal(result.player.x, 0)
  assert.ok(result.player.z < -.6)
})
