import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group } from 'three'
import { areasAhead, planAreas } from '../../engine/areas.ts'
import { growDesktopRoom } from '../../engine/device-room.ts'
import { storeyAreas, storeyPart } from '../../engine/storeys.ts'

const strip = (id, from, to, mb, near) => ({ id, mb, near, away: x => Math.max(from - x, 0, x - to) })
const near = strip('near', 5, 15, 40, 10), next = strip('next', 16, 30, 80, 10), far = strip('far', 100, 200, 90, 40)
const all = [far, next, near], names = areas => areas.map(area => area.id)

test('a computer builds everything at the start', () => {
  const plan = planAreas(all, { x: 0, z: 0 }, Infinity)
  assert.deepEqual(names(plan.now), ['near', 'next', 'far'])
  assert.deepEqual(plan.later, [])
})

test('a phone builds what is near and fits', () => {
  const plan = planAreas(all, { x: 0, z: 0 }, 100)
  assert.deepEqual(names(plan.now), ['near'])
  assert.deepEqual(names(plan.later), ['far', 'next'])
  assert.equal(plan.left, 60)
})

test('a link straight into a heavy area builds that one and not the others', () => {
  assert.deepEqual(names(planAreas(all, { x: 150, z: 0 }, 100).now), ['far'])
  // Also when it is over the room, as she has to stand on something.
  assert.deepEqual(names(planAreas(all, { x: 20, z: 0 }, 50).now), ['next'])
})

test('desktop startup counts optional scenery within the room even when its bounds contain the player', () => {
  const facade = { ...strip('facade', 18, 30, 15, 50), spare: true, priority: () => -1 }
  const crossing = { ...next, spare: true }
  const plan = planAreas([crossing, facade], { x: 20, z: 0 }, 50, true)
  assert.deepEqual(names(plan.now), ['facade'])
  assert.deepEqual(names(plan.later), ['next'])
  assert.equal(plan.left, 35)
})

test('desktop eviction keeps the visible facade when an out-of-view chunk frees enough room', async () => {
  const spare = (id, from, priority) => ({ ...strip(id, from, from + 1, 40, 60), spare: true, bounds: new Box3(), priority: () => priority })
  const facade = spare('facade', 7, 8), behind = spare('behind', 4, 2), arriving = spare('arriving', 12, 0)
  const edits = [], ahead = areasAhead({ now: [facade, behind], later: [arriving], room: 80, left: 0,
    build: async area => { edits.push('+' + area.id) }, drop: area => edits.push('-' + area.id), failed: assert.fail,
  })
  const view = { x: 0, z: 0, sees: bounds => bounds !== behind.bounds }
  ahead.update(view, 0)
  ahead.update(view, 3000)
  await Promise.resolve()
  assert.deepEqual(edits, ['-behind', '+arriving'])
})

test('desktop eviction prefers an older off-camera chunk over a furnishing she just saw', async () => {
  const spare = (id, priority) => ({ ...strip(id, 6, 8, 40, 60), spare: true, bounds: new Box3(), priority: () => priority })
  const cabinet = spare('cabinet', 10), older = spare('older', 9), arriving = spare('arriving', 0)
  const edits = [], ahead = areasAhead({ now: [cabinet, older], later: [arriving], room: 80, left: 0,
    build: async area => { edits.push('+' + area.id) }, drop: area => edits.push('-' + area.id), failed: assert.fail,
  })
  ahead.update({ x: 0, z: 0, sees: bounds => bounds === cabinet.bounds }, 0)
  ahead.update({ x: 0, z: 0, sees: bounds => bounds === arriving.bounds }, 3000)
  await Promise.resolve()
  assert.deepEqual(edits, ['-older', '+arriving'])
})

test('nearby furnishings survive a camera turn and release their budget after the player walks away', async () => {
  const cabinet = { ...strip('cabinet', 0, 1, 40, 60), spare: true, bounds: new Box3(), priority: () => 12 }
  const street = { ...strip('street', 8, 10, 40, 60), spare: true, bounds: new Box3(), priority: () => 0 }
  const edits = [], ahead = areasAhead({ now: [cabinet], later: [street], room: 40, left: 0, retainWithin: 5,
    build: async area => { edits.push('+' + area.id) }, drop: area => edits.push('-' + area.id), failed: assert.fail,
  })
  ahead.update({ x: 0, z: 0, sees: box => box === cabinet.bounds }, 0)
  ahead.update({ x: 0, z: 0, sees: box => box === street.bounds }, 3000)
  assert.deepEqual(edits, [])
  assert.deepEqual(ahead.standing(), ['cabinet'])
  ahead.update({ x: 8, z: 0, sees: box => box === street.bounds }, 6000)
  await Promise.resolve()
  assert.deepEqual(edits, ['-cabinet', '+street'])
})

test('changing the detail radius protects an upstairs piece until the radius shrinks', async () => {
  const upstairs = { ...strip('upstairs', 0, 1, 40, 60), spare: true, away: (x, z, y) => Math.hypot(x, 8 - y, z),
    priority: () => 20 }
  const street = { ...strip('street', 10, 12, 40, 60), spare: true, priority: () => 0 }
  const ahead = areasAhead({ now: [upstairs], later: [street], room: 40, left: 0, arrivalRest: 0,
    build: async () => {}, drop: () => {}, failed: assert.fail })
  ahead.setDetailRadius(10)
  ahead.update({ x: 0, z: 0, y: 0 }, 1000)
  assert.deepEqual(ahead.standing(), ['upstairs'])
  ahead.setDetailRadius(5)
  ahead.update({ x: 0, z: 0, y: 0 }, 2000)
  await new Promise(setImmediate)
  assert.deepEqual(ahead.standing(), ['street'])
})

test('swap distant scenery before an unseen detail inside the sphere', async () => {
  const spare = (name, x, priority) => ({ ...strip(name, x, x + 1, 40, 60), spare: true, priority: () => priority })
  const inside = spare('inside', 8, 20), outside = spare('outside', 14, 12), next = spare('near', 1, 0)
  const ahead = areasAhead({ now: [inside, outside], later: [next], room: 80, left: 0, arrivalRest: 0,
    build: async () => {}, drop: () => {}, failed: assert.fail })
  ahead.setDetailRadius(10)
  ahead.update({ x: 0, z: 0 }, 1000)
  await new Promise(setImmediate)
  assert.deepEqual(ahead.standing(), ['inside', 'near'])
})

test('nearby furnishings can give up room to a much closer chunk', async () => {
  const cabinet = { ...strip('cabinet', 4, 5, 40, 60), spare: true, priority: () => 12 }
  const counter = { ...strip('counter', 0, 1, 40, 60), spare: true, priority: () => 0 }
  const edits = [], ahead = areasAhead({ now: [cabinet], later: [counter], room: 40, left: 0, retainWithin: 5,
    build: async area => { edits.push('+' + area.id) }, drop: area => edits.push('-' + area.id), failed: assert.fail,
  })
  ahead.update({ x: 0, z: 0 }, 1000)
  await Promise.resolve()
  assert.deepEqual(edits, ['-cabinet', '+counter'])
})

test('an unloaded furnishing returns ahead of unexplored scenery when the player walks back', async () => {
  const spare = (id, x, priority) => ({ ...strip(id, x, x + 1, 40, 60), spare: true,
    bounds: new Box3(), priority: () => priority })
  const bench = spare('bench', 0, 9), south = spare('south', 20, 0), skyline = spare('skyline', 35, -2)
  const edits = [], ahead = areasAhead({ now: [bench], later: [south, skyline], room: 40, left: 0, retainWithin: 5,
    build: async area => { edits.push('+' + area.id) }, drop: area => edits.push('-' + area.id), failed: assert.fail,
  })
  ahead.update({ x: 22, z: 0, sees: box => box === south.bounds }, 0)
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(edits, ['-bench', '+south'])
  ahead.update({ x: 3, z: 0, sees: box => box === skyline.bounds }, 3000)
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(edits, ['-bench', '+south', '-south', '+bench'])
})

test('a reduced budget evicts distant optional chunks before nearby furnishings', async () => {
  const cabinet = { ...strip('cabinet', 0, 1, 40, 60), spare: true, priority: () => 12 }
  const street = { ...strip('street', 8, 10, 40, 60), spare: true, priority: () => 0 }
  const edits = [], ahead = areasAhead({ now: [cabinet, street], later: [], room: 80, left: 0, retainWithin: 5,
    build: async () => {}, drop: area => edits.push(area.id), failed: assert.fail,
  })
  ahead.resize(40)
  ahead.update({ x: 0, z: 0 }, 0)
  ahead.resize(0)
  ahead.update({ x: 0, z: 0 }, 1000)
  assert.deepEqual(edits, ['street', 'cabinet'])
})

test('the current floor and walls stay ahead of optional scenery even on a tight budget', () => {
  const wall = { ...strip('wall', 5, 8, 40, 60), spare: true, essential: () => true }
  const scenery = { ...strip('scenery', 0, 4, 50, 60), spare: true }
  const plan = planAreas([scenery, wall], { x: 0, z: 0 }, 50, true)
  assert.deepEqual(names(plan.now), ['wall'])
  assert.deepEqual(names(plan.later), ['scenery'])
})

test('desktop memory grows on steady frames and remembers only completed trials', t => {
  const saved = new Map(), changed = []
  const oldStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value),
  } })
  t.after(() => { if (oldStorage) Object.defineProperty(globalThis, 'localStorage', oldStorage); else delete globalThis.localStorage })
  const session = growDesktopRoom('high-webgpu', 2048, 4096, room => changed.push(room))
  for (let time = 0; time <= 12000; time += 30) session.update(time, true)
  assert.deepEqual(changed, [2304, 2560])
  const reopened = growDesktopRoom('high-webgpu', 2048, 4096, room => changed.push(room))
  assert.equal(reopened.initial, 2304)
  for (let time = 0; time <= 6500; time += 100) reopened.update(time, true)
  assert.deepEqual(changed, [2304, 2560, 2048])
})

// Walks to each x and says what was built and let go there. 'time' passes at every step.
function world(areas, x, room, { time = 2600, fail = 0 } = {}) {
  const log = [], plan = planAreas(areas, { x, z: 0 }, room)
  let clock = 0
  const ahead = areasAhead({ ...plan, room, pause: 1, drop: area => log.push('-' + area.id), failed: area => log.push('!' + area.id),
    build: async area => { if (fail-- > 0) { log.push('?' + area.id); throw Error('no') } log.push('+' + area.id) } })
  return { ahead, plan, log, async at(x, steps = 1) {
    log.length = 0
    for (let i = 0; i < steps; i++) { ahead.update({ x, z: 0 }, clock += time); await new Promise(resolve => setTimeout(resolve)) }
    return log.join(' ')
  } }
}

test('areas follow the player, one at a time', async () => {
  const { ahead, plan, at } = world(all, -20, 130)
  assert.deepEqual(plan.now, [])
  assert.equal(await at(-10, 3), '')
  assert.equal(await at(4), '+near')
  assert.equal(ahead.missing({ x: 20, z: 0 }).id, 'next')
  assert.equal(await at(8, 3), '+next')
  assert.equal(ahead.missing({ x: 20, z: 0 }), undefined)
})

test('far areas go when a near one needs the room, and come back', async () => {
  const { ahead, at } = world(all, 0, 130)
  assert.equal(await at(28), '+next')
  assert.equal(await at(70, 2), '-near -next +far')
  assert.deepEqual(ahead.standing(), ['far'])
  assert.equal(await at(27, 3), '-far +next')
})

test('one that does not fit waits until she is about to step in, and nothing goes for it in vain', async () => {
  const { at } = world(all, 0, 100)
  assert.equal(await at(8, 3), '')
  assert.equal(await at(14.5), '+next')
})

test('the world grows while nothing else is going on, and leaves a margin', async () => {
  const { at, ahead } = world(all, -50, 130, { time: 1000 })
  assert.equal(await at(-50, 5), '')
  assert.equal(await at(-50, 5), '+near')
  assert.equal(await at(-50, 30), '', 'next has 90 MB for its 80, but that is within the margin')
  assert.deepEqual(ahead.standing(), ['near'])
})

test('she is only put down where the ground stands', async () => {
  const { ahead } = world(all, 0, 130)
  await ahead.bring({ x: 120, z: 0 })
  assert.deepEqual(ahead.standing(), ['near', 'far'])
})

test('an area that failed is tried again', async () => {
  const { ahead, log } = world([far], 0, 100, { fail: 2 })
  await ahead.bring({ x: 120, z: 0 })
  assert.deepEqual(log, ['?far', '?far', '+far'])
  assert.deepEqual(ahead.standing(), ['far'])
})

test('an area that cannot be built does not stop the game', async () => {
  const { ahead, log } = world([far], 0, 100, { fail: 9 })
  await ahead.bring({ x: 120, z: 0 })
  assert.deepEqual(log, ['?far', '?far', '?far', '!far'])
  assert.equal(ahead.missing({ x: 120, z: 0 }), undefined)
})

test('the room counts as full once nothing more is built while she stands still', async () => {
  const many = Array.from({ length: 200 }, (_, i) => strip('piece' + i, i, i + 1, 1, 3))
  const { ahead } = world(many, 0, 100)
  assert.equal(ahead.full(), false)
  for (let time = 0; time < 200 * 7000; time += 1000) { ahead.update({ x: 0, z: 0 }, time); await new Promise(resolve => setImmediate(resolve)) }
  assert.equal(ahead.full(), true)
})

test('height counts in how far away an area is', () => {
  const upstairs = { id: 'up', mb: 10, near: 3, away: (x, z, y) => Math.max(6 - y, 0) }
  assert.deepEqual(names(planAreas([upstairs], { x: 0, z: 0 }, 100).now), [])
  assert.deepEqual(names(planAreas([upstairs], { x: 0, z: 0, y: 4 }, 100).now), ['up'])
})

const piece = name => Object.assign(new Group(), { name })
const tower = { id: 'tower', name: 'Tower', lot: { west: 0, east: 10, north: 0, south: 10 }, top: 3, floorY: n => n * 3,
  build: n => new Group().add(piece('wall ' + n), piece('bed ' + n), piece('locked ' + n)),
  part: ({ name }) => name.startsWith('wall') ? 'shell' : name.startsWith('bed') ? 'inside' : 'unseen' }

test('a building gives one area a storey, and she stands in exactly one', () => {
  const areas = storeyAreas(tower, { 'tower/1': 31 })
  assert.deepEqual(names(areas), ['tower/1', 'tower/2', 'tower/3'])
  assert.deepEqual(areas.map(area => area.mb), [31, 0, 0])
  for (const [y, on] of [[3, 1], [5.7, 1], [5.8, 2], [6, 2], [9, 3], [30, 3]])
    assert.deepEqual(names(areas.filter(area => area.away(5, 5, y) <= 0)), ['tower/' + on], 'at ' + y)
  assert.equal(areas[1].away(13, 14, 6), 5)
  assert.ok(areas[1].away(5, 5, 3) < areas[1].near, 'the next storey stands before she climbs')
})

test('the shell and the inside of a storey are built apart', () => {
  const kept = part => storeyPart(tower, 2, part).children.map(child => child.name)
  assert.deepEqual(kept('shell'), ['wall 2'])
  assert.deepEqual(kept('inside'), ['bed 2'])
})

test('the nearest areas are named before their turn, and those far off are not', () => {
  const spot = x => ({ id: 'at-' + x, mb: 1, near: 4, spare: true, away: from => Math.abs(from - x) })
  const heard = []
  const ahead = areasAhead({ now: [], later: [6, 1, 20].map(spot), left: 10, room: 10, build: () => new Promise(() => {}),
    drop() {}, failed() {}, soon: areas => heard.push(areas.map(area => area.id)) })
  ahead.update({ x: 0, z: 0 }, 0)
  ahead.update({ x: 0, z: 0 }, 100)
  assert.deepEqual(heard, [['at-1', 'at-6']])
})

test('what is in front of her takes the place of what is behind her, and is not pushed out again', async () => {
  const thing = (id, x) => ({ id, mb: 6, near: 4, spare: true, away: () => 0, behind: at => (x - at.x) * at.faceX < 0 })
  const left = thing('left', -2), right = thing('right', 2), dropped = []
  const ahead = areasAhead({ now: [left], later: [right], left: 4, room: 10, build: async () => {}, drop: area => dropped.push(area.id), failed() {} })
  const look = async (faceX, time) => {
    ahead.update({ x: 0, z: 0, faceX, faceZ: 0 }, time)
    await new Promise(resolve => setTimeout(resolve))
  }
  await look(-1, 0)
  assert.deepEqual(ahead.standing(), ['left'])
  await look(1, 10)
  await look(1, 20)
  assert.deepEqual(ahead.standing(), ['right'])
  assert.deepEqual(dropped, ['left'])
})

test('where not all fits, what looks large comes first', async () => {
  const thing = (id, small) => ({ id, mb: 1, near: 4, spare: true, away: () => 1, small: () => small })
  const { at } = world([thing('cup', 3), thing('person', 0)], 0, 1)
  assert.equal(await at(1, 3), '')
  const plan = planAreas([thing('cup', 3), thing('person', 0)], { x: 0, z: 0 }, 1)
  assert.deepEqual(names(plan.now), ['person'])
})

test('a small thing is swapped in sooner than a large one', async () => {
  const swaps = async mb => {
    const thing = (id, behind) => ({ id, mb, near: 4, spare: true, away: () => 0, behind: () => behind })
    const dropped = [], ahead = areasAhead({ now: [thing('a', true), thing('b', true)], later: [thing('c', false), thing('d', false)],
      left: 0, room: 2 * mb, build: async () => {}, drop: area => dropped.push(area.id), failed() {} })
    for (const time of [1000, 1100]) {
      ahead.update({ x: 0, z: 0 }, time)
      await new Promise(resolve => setTimeout(resolve))
    }
    return dropped.length
  }
  assert.equal(await swaps(.2), 2)
  assert.equal(await swaps(3), 1)
})

test('more room brings what was left out, and less room lets go of what she will see last', async () => {
  const spare = (id, from) => ({ ...strip(id, from, from + 1, 40, 60), spare: true })
  const { ahead, at } = world([spare('a', 2), spare('b', 10), spare('c', 20)], 0, 100)
  assert.equal(await at(0, 8), '')
  ahead.resize(150)
  assert.equal(await at(0, 8), '+c')
  ahead.resize(60)
  assert.equal(await at(0, 8), '-c -b')
  assert.deepEqual(ahead.standing(), ['a'])
})

test('while she stands still small pieces come one after another, and large ones after a rest', async () => {
  const parts = () => [strip('here', -1, 1, 1, 5), ...[.1, .1, .1].map((mb, i) => strip('small' + i, 50 + i, 60 + i, mb, 5)),
    strip('large', 80, 90, 20, 5)]
  // 5 s for the three small ones, and 6 s more for the large one.
  const quick = world(parts(), 0, 100, { time: 25 })
  assert.equal(await quick.at(0, 240), '+small0 +small1 +small2')
  assert.equal(await quick.at(0, 120), '')
  assert.equal(await quick.at(0, 160), '+large')
  // Where frames come late every one waits.
  const late = world(parts(), 0, 100, { time: 100 })
  assert.equal(await late.at(0, 110), '+small0')
})

test('a nearby sign survives a short detour but yields to essential structures or a longer walk', () => {
  for (const [x, time, essential, kept] of [[6, 4000, false, true], [6, 14000, false, false],
    [10, 4000, false, false], [6, 4000, true, false]]) {
    const sign = { ...strip('sign', 0, 1, 40, 60), bounds: new Box3(), spare: true, priority: () => 20 }
    const next = { ...strip('next', x, x + 1, 40, 60), bounds: new Box3(), spare: true, essential: at => essential && at.x === x }
    const dropped = []
    const ahead = areasAhead({ now: [sign], later: [next], room: 40, left: 0, retainWithin: 5,
      build: async () => {}, drop: area => dropped.push(area.id), failed: assert.fail })
    ahead.update({ x: 0, z: 0, sees: box => box === sign.bounds }, 0)
    ahead.update({ x, z: 0, sees: box => box === next.bounds }, time)
    if (kept) ahead.update({ x: 0, z: 0, sees: box => box === sign.bounds }, time + 1000)
    assert.deepEqual(dropped, kept ? [] : ['sign'])
  }
})

test('entry waits only for the requested piece, including while its build is in progress', async () => {
  const door = { ...strip('door', 0, 1, 10, 60), spare: true }
  const at = { x: 0, z: 0 }, calls = []
  const ahead = areasAhead({ now: [near], later: [door], room: 100, left: 60,
    build: async area => { calls.push(area.id) }, drop: assert.fail, failed: assert.fail })
  assert.equal(ahead.waitForEntry(door, at), true)
  assert.equal(ahead.waitForEntry(door, at), true)
  assert.equal(ahead.waitForEntry(near, at), false)
  await new Promise(setImmediate)
  assert.equal(ahead.waitForEntry(door, at), false)
  assert.deepEqual(calls, ['door'])
})

test('a newly loaded doorway stays until the player steps through, even when the budget is full', async () => {
  const floor = { ...strip('floor', 0, 1, 10, 60), spare: true, essential: at => at.x === 0 }
  const door = { ...strip('door', 1, 2, 10, 60), spare: true, essential: at => at.x === 1 }
  const from = { x: 0, z: 0 }, to = { x: 1, z: 0 }, drops = []
  const ahead = areasAhead({ now: [floor], later: [door], room: 10, left: 0, retainWithin: 5,
    build: async () => {}, drop: area => drops.push(area.id), failed: assert.fail })
  assert.ok(ahead.waitForEntry(door, to, from))
  await new Promise(setImmediate)
  ahead.update(from, 100)
  assert.deepEqual(drops, [])
  ahead.clearEntry()
  ahead.update(to, 200)
  assert.deepEqual(drops, ['floor'])
})

test('nearby people stay through optional swaps but leave when out of range', async () => {
  const person = { ...strip('person', 0, 0, 3, 7), spare: true, procedural: true }
  const sign = { ...strip('sign', 5, 10, 3, 60), spare: true }
  const edits = []
  const ahead = areasAhead({ now: [person], later: [sign], room: 3, left: 0, retainWithin: 5,
    build: async area => { edits.push('+' + area.id) }, drop: area => edits.push('-' + area.id), failed: assert.fail })
  ahead.update({ x: 5, z: 0 }, 0)
  assert.deepEqual(edits, [])
  ahead.update({ x: 9, z: 0 }, 1000)
  await new Promise(setImmediate)
  assert.deepEqual(edits, ['-person', '+sign'])
})

test('a budget cut keeps a nearby procedural character until no scenery can make room', () => {
  const person = { ...strip('person', 6, 7, 3, 7), spare: true, procedural: true }
  const sign = { ...strip('sign', 0, 1, 3, 60), spare: true }
  const drops = []
  const ahead = areasAhead({ now: [person, sign], later: [], room: 6, left: 0, retainWithin: 5,
    build: assert.fail, drop: area => drops.push(area.id), failed: assert.fail })
  ahead.resize(3)
  ahead.update({ x: 0, z: 0 }, 0)
  assert.deepEqual(drops, ['sign'])
  ahead.resize(0)
  ahead.update({ x: 0, z: 0 }, 1000)
  assert.deepEqual(drops, ['sign', 'person'])
})

test('turning can prefetch two nearby pieces without pushing aside the next build', () => {
  const street = Array.from({ length: 12 }, (_, i) => ({ ...strip('front' + i, 6, 8, 1, 40), bounds: new Box3(), priority: () => i }))
  const corners = [1, 2, 3].map(x => ({ ...strip('side' + x, x, x + 1, 1, 40), bounds: new Box3(), priority: () => 20 }))
  let files, first
  const ahead = areasAhead({ now: [], later: [...street, ...corners], left: 100, room: 100, turnAhead: true,
    build: async area => { first = area }, drop() {}, failed() {}, soon: list => { files = list } })
  ahead.update({ x: 0, z: 0 }, 0, 0)
  assert.equal(first, street[0])
  assert.equal(files.length, 12)
  assert.deepEqual(files.slice(0, 10), street.slice(0, 10))
  assert.deepEqual(new Set(files.slice(10)), new Set(corners.slice(0, 2)))
})
