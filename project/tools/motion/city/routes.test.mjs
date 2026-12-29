import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { catalogue } from './catalogue.mjs'
import { distance, plan } from './route.mjs'
import { checkGround } from './errand.mjs'
import { cpuKeys } from '../../contribute/compute.js'

const { beats, routes } = catalogue()
const forRole = actor => beats.filter(b => b.actor === actor)
const project = new URL('../../../', import.meta.url)
const read = path => readFileSync(new URL(path, project), 'utf8')
const distinct = new Set(beats.map(b => b.actor))

test('every named portrait, room seat, street figure and principal has at least two movements', () => {
  const files = readdirSync(new URL('components/characters/faces/', project))
  const portraits = files.flatMap(f => /^face-(.+)\.bin$/.exec(f)?.[1] || [])
  const seats = JSON.parse(read('components/characters/faces/seats.json'))
  const street = read('world/kowloon/ground/tung-tau-tsuen/shops/front-life.ts')
  const crowd = [...street.matchAll(/^  \['(front-[a-z]\d+)'/gm)].map(match => 'street-' + match[1])
  assert.ok(portraits.length >= 126 && crowd.length >= 35)
  const principal = ['keung', 'salon-barber', 'salon-customer', 'noodle-maker', 'noodle-helper', 'noodle-child',
    'home-roof-child-small', 'home-roof-child-tall']
  for (const role of [...portraits, ...Object.values(seats), ...crowd, ...principal, ...distinct]) {
    const list = forRole(role)
    assert.ok(list.length >= 2, role)
    assert.ok(list.every(b => b.cue.length && b.space), role)
    assert.equal(new Set(list.map(b => JSON.stringify(routes[b.name]))).size, list.length, role)
  }
})

test('worker receives only finite, bounded walking keys and body poses', () => {
  assert.deepEqual(catalogue().routes, routes)
  const tuple = xyz => assert.ok(xyz.length === 3 && xyz.every(Number.isFinite))
  const body = (pose = {}) => {
    for (const [part, n] of Object.entries(pose)) {
      assert.ok(['lean', 'turn', 'head', 'crouch'].includes(part) && Number.isFinite(n))
      assert.ok(part === 'crouch' ? n >= 0 && n <= .2 : Math.abs(n) <= .5)
    }
  }
  for (const [name, route] of Object.entries(routes)) {
    assert.ok(JSON.stringify({ name, spec: route }).length < 16384)
    assert.ok(route.keys.length >= 1 && route.keys.length <= 8, name)
    tuple(route.from)
    body(route.body)
    let from = route.from
    for (const key of route.keys) {
      tuple(key.at)
      body(key.body)
      assert.ok(key.seconds >= .6 && key.seconds <= 1.94, name)
      assert.ok(distance(from, key.at) / key.seconds <= 1.02, name)
      if (key.speed !== undefined) assert.ok(key.speed >= .2 && key.speed < 1)
      from = key.at
    }
    assert.equal(route.keys.at(-1).speed, undefined, name)
  }
  const { add } = plan()
  add('test', 'step', 'Wait.', routes['mei-ask-keung'])
  assert.throws(() => add('test', 'step', 'Leave.', routes['mei-leave-counter']))
  assert.throws(() => catalogue('unknown'))
})

test('saved route data recovers the same two job IDs, including after a key reorder', async () => {
  const name = 'mei-ask-keung', spec = routes[name]
  const keys = await cpuKeys(name, spec)
  assert.match(keys.motion, /^[a-f0-9]{64}$/)
  assert.match(keys.bake, /^[a-f0-9]{64}$/)
  assert.notEqual(keys.motion, keys.bake)
  assert.deepEqual(await cpuKeys(name, Object.fromEntries(Object.entries(spec).reverse())), keys)
  const next = await cpuKeys(name, { ...spec, from: [0, 1, 2] })
  assert.notEqual(next.motion, keys.motion)
  assert.notEqual(next.bake, keys.bake)
})

test('both street trips clear the openings, stop for Keung and come back to their own start', () => {
  for (const who of ['mei', 'passage-walker']) {
    const route = forRole(who)
    const start = routes[route[0].name].from
    let last = start, length = 0, stopped = false
    for (const { name } of route) {
      const spec = routes[name]
      assert.deepEqual(spec.from, last, name)
      length += checkGround(name, spec)
      last = spec.keys.at(-1).at
      const [x, z] = last
      if (x > 1.5 && z < 1.5 && Math.hypot(x - 2.62, z - 1.93) < 1.75) stopped = true
    }
    assert.ok(stopped && length > (who === 'mei' ? 65 : 45), who)
    assert.equal(distance(start, last), 0)
  }
})

test('seat, patient and fixed contacts never request a walking footstep', () => {
  assert.deepEqual(forRole('operating-patient').map(b => b.space), ['seat', 'seat'])
  for (const { space, name } of beats) {
    if (!['chair', 'fixed', 'seat', 'breath', 'stand'].includes(space)) continue
    const spec = routes[name]
    assert.ok(spec.keys.every(k => distance(spec.from, k.at) === 0 && k.speed === undefined), name)
    if (space === 'breath') assert.ok(spec.keys.every(k => !k.body.turn && !k.body.head && !k.body.crouch))
  }
})

test('the walking child and adult arrive together and look towards one another', () => {
  const [child, adult] = ['b5', 'b6'].map(id => forRole('street-front-' + id).map(b => routes[b.name]))
  const duration = spec => spec.keys.reduce((t, key) => t + key.seconds, 0)
  child.forEach((leg, i) => assert.ok(Math.abs(duration(leg) - duration(adult[i])) < .06))
  assert.ok(child[0].keys.at(-1).body.head < 0 && adult[0].keys.at(-1).body.head > 0)
})
