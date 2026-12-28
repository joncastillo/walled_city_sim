import test from 'node:test'
import assert from 'node:assert/strict'
import { areaMemory } from '../../engine/area-memory.ts'
import { areasAhead, planAreas, settleAreaPlan } from '../../engine/areas.ts'
import { sharedPictures } from '../../engine/ready-made/picture-cost.ts'

const at = { x: 0, z: 0 }
function area(id, distance, base, name = 'brick') {
  return { id, mb: base + 8, away: () => distance, near: 20, spare: true,
    shared: { included: 8, textures: new Map([[name, 8]]) } }
}

test('use the exact renderer keys, accounting for sampler variants, limits and repeated images', () => {
  const ready = { ready: 'a', hash: 'a', size: [2048, 1024] }
  const data = { pictures: [ready, { file: 'b' }, ready], textures: [0, 1, 2, 0].map(picture => ({ picture })) }
  const names = ['a:repeat', 'b', 'a:repeat', 'a:clamp']
  const high = sharedPictures(data, names, Infinity)
  assert.equal(high.included, 16)
  assert.deepEqual([...high.textures], [['a:repeat', 8], ['a:clamp', 8]])
  const mid = sharedPictures(data, names, 1024)
  assert.equal(mid.included, 4)
  assert.deepEqual([...mid.textures], [['a:repeat', 2], ['a:clamp', 2]])
  assert.equal(sharedPictures({ pictures: [{ file: 'a' }], textures: [] }, [], Infinity), undefined)
})

test('the first resident pays for the image and only the last departure frees it', () => {
  const memory = areaMemory(), a = area('a', 1, 3), b = area('b', 1, 2)
  assert.equal(memory.cost(a), 11)
  assert.equal(memory.add(a), 11)
  assert.equal(memory.cost(b), 2)
  assert.equal(memory.add(b), 2)
  assert.equal(memory.remove(a), 3)
  assert.equal(memory.cost(a), 3)
  assert.equal(memory.remove(b), 10)
  assert.equal(memory.cost(a), 11)
  assert.equal(memory.add({ mb: 17 }), 17)
})

test('only preload reinvests the saved room before play, with no extra startup cost in other modes', () => {
  const all = [area('a', 0, 5), area('b', 1, 4), area('c', 2, 1), area('d', 3, 2, 'sign')]
  for (const preload of [true, false]) {
    const plan = planAreas(all, at, 26, true)
    const settle = settleAreaPlan(plan, at, preload)
    for (const piece of plan.now) settle(piece)
    assert.deepEqual(plan.now.map(a => a.id), preload ? ['a', 'b', 'c'] : ['a', 'b'])
    assert.equal(plan.left, preload ? 8 : 9)
    assert.equal(plan.later.length + plan.now.length, 4)
  }
})

test('a failed exchange does not free a texture still used by a retained neighbour', async () => {
  const a = area('a', 0, 3), b = area('b', 12, 2), c = area('c', 1, 1, 'paint')
  const dropped = [], built = []
  const street = areasAhead({ now: [a, b], later: [c], left: 0, room: 13, arrivalRest: 0,
    build: async one => built.push(one.id), drop: one => dropped.push(one.id), failed: assert.fail })
  street.update(at, 1000)
  assert.deepEqual(dropped, [])
  assert.deepEqual(built, [])
  street.resize(20)
  street.update(at, 2000)
  await new Promise(setImmediate)
  assert.deepEqual(dropped, ['b'])
  assert.deepEqual(built, ['c'])
  assert.deepEqual(street.standing(), ['a', 'c'])
})

test('an incoming user of the outgoing texture still needs room for its own geometry', async () => {
  const distant = area('old', 14, 2), incoming = area('next', 0, 4)
  const dropped = []
  const street = areasAhead({ now: [distant], later: [incoming], left: 0, room: 10, arrivalRest: 0,
    build: async () => {}, drop: one => dropped.push(one.id), failed: assert.fail })
  street.update(at, 1000)
  assert.deepEqual(dropped, [])
  street.resize(12)
  street.update(at, 2000)
  await new Promise(setImmediate)
  assert.deepEqual(street.standing(), ['next'])
  assert.deepEqual(dropped, ['old'])
})

test('speculative swaps wait for shared texture keys before dropping any street pieces', async () => {
  const wall = area('wall', 9, 4), sign = area('sign', 1, 2)
  const actual = sign.shared
  sign.shared = undefined
  const dropped = []
  const street = areasAhead({ now: [wall], later: [sign], left: 2, room: 14, arrivalRest: 0,
    soon: ([piece]) => { piece.pricing = true },
    build: async () => {}, drop: one => dropped.push(one.id), failed: assert.fail })
  street.update(at, 1000)
  assert.deepEqual(street.standing(), ['wall'])
  assert.deepEqual(dropped, [])
  sign.shared = actual
  sign.pricing = false
  street.update(at, 1100)
  await new Promise(setImmediate)
  assert.deepEqual(street.standing(), ['wall', 'sign'])
  assert.deepEqual(dropped, [])
})

test('an essential floor can start even while its estimate is being refined', async () => {
  const floor = area('floor', 0, 2)
  floor.pricing = true
  floor.essential = () => true
  const street = areasAhead({ now: [], later: [floor], left: 2, room: 2, arrivalRest: 0,
    build: async () => {}, drop: assert.fail, failed: assert.fail })
  street.update(at, 1000)
  await new Promise(setImmediate)
  assert.deepEqual(street.standing(), ['floor'])
})

test('a required arrival uses its real cost before evicting nearby signs', async () => {
  const wall = area('wall', 0, 1), sign = area('sign', 10, 2), floor = area('floor', 0, 2)
  const keys = floor.shared
  floor.shared = undefined
  floor.estimated = true
  floor.essential = () => true
  const street = areasAhead({ now: [wall, sign], later: [floor], left: 2, room: 13, retainWithin: 5,
    build: async () => { floor.shared = keys; floor.estimated = false }, drop: assert.fail, failed: assert.fail })
  street.update(at, 1000)
  await new Promise(setImmediate)
  street.update(at, 1200)
  assert.deepEqual(street.standing(), ['wall', 'sign', 'floor'])
})

test('one large departure leaves the smaller shared pieces in place when they still fit', async () => {
  const sign = area('sign', 16, 1), wall = area('wall', 12, 8), incoming = area('next', 0, 6)
  const dropped = []
  const street = areasAhead({ now: [wall, sign], later: [incoming], left: 0, room: 17, retainWithin: 5,
    build: async () => {}, drop: item => dropped.push(item.id), failed: assert.fail })
  street.update(at, 1000)
  await new Promise(setImmediate)
  assert.deepEqual(dropped, ['wall'])
  assert.deepEqual(street.standing(), ['sign', 'next'])
  street.resize(15)
  street.update(at, 2000)
  assert.deepEqual(dropped, ['wall'])
})

test('after an urgent read, release a single unseen piece before any visible neighbour', async () => {
  const wall = area('wall', 0, 2), banner = area('banner', 15, 3), house = area('house', 10, 10)
  const floor = area('floor', 0, 7)
  const keys = floor.shared
  floor.shared = undefined
  floor.estimated = true
  floor.essential = () => true
  const dropped = []
  banner.bounds = {}
  house.bounds = {}
  const spot = { ...at, sees: box => box === banner.bounds }
  const street = areasAhead({ now: [wall, house, banner], later: [floor], left: 0, room: 23, retainWithin: 5,
    build: async () => { floor.shared = keys; floor.estimated = false }, drop: item => dropped.push(item.id), failed: assert.fail })
  street.update(spot, 1000)
  assert.deepEqual(dropped, [])
  await new Promise(setImmediate)
  street.update(spot, 1200)
  assert.deepEqual(dropped, ['house'])
  assert.deepEqual(street.standing(), ['wall', 'banner', 'floor'])
})

test('an unreadable starting piece gives back its budget and waits for a bounded retry', async () => {
  for (const preload of [true, false]) {
    const missing = area('missing', 0, 2), wall = area('wall', 1, 2), sign = area('sign', 2, 2)
    const plan = planAreas([missing, wall, sign], at, 20, true)
    const settle = settleAreaPlan(plan, at, preload)
    const visits = []
    for (const piece of plan.now) {
      visits.push(piece.id)
      settle(piece, piece !== missing)
    }
    assert.deepEqual(visits, preload ? ['missing', 'wall', 'sign'] : ['missing', 'wall'])
    assert.deepEqual(plan.now, preload ? [wall, sign] : [wall])
    assert.deepEqual(plan.later, preload ? [missing] : [sign, missing])
    assert.equal(plan.left, preload ? 8 : 10)
    const street = areasAhead({ ...plan, room: 20, build: async () => {}, drop: assert.fail, failed: assert.fail })
    street.update(at, 1000)
    await new Promise(setImmediate)
    assert.ok(street.standing().includes('missing'))
  }
})
