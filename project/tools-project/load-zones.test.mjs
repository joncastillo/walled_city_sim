import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { streamZones } from '../../engine/load-zones.ts'

const box = (a, b) => new T.Box3(new T.Vector3(...a), new T.Vector3(...b))
function world() {
  const scene = new T.Scene(), shared = new T.DataTexture(new Uint8Array(4), 1, 1), own = new T.DataTexture(new Uint8Array(4), 1, 1)
  const freed = []
  const mesh = (name, at, map) => {
    const m = new T.Mesh(new T.BoxGeometry(.5, .5, .5), new T.MeshBasicMaterial({ map }))
    m.position.set(...at)
    m.name = name
    m.geometry.addEventListener('dispose', () => freed.push(name))
    scene.add(m)
    return m
  }
  const parts = { room: mesh('room', [0, 1, 0], own), upstairs: mesh('upstairs', [0, 4, 0], shared),
    street: mesh('street', [8, 1, 0], shared), far: mesh('far', [60, 1, 0], shared) }
  own.addEventListener('dispose', () => freed.push('own map'))
  shared.addEventListener('dispose', () => freed.push('shared map'))
  return { scene, parts, freed }
}
const zones = [
  { id: 'g', box: box([-2, 0, -2], [2, 3, 2]), near: ['u'], reach: 20 },
  { id: 'u', box: box([-2, 3, -2], [2, 6, 2]), near: ['g'], reach: 20 },
  { id: 'attic', box: box([-2, 6, -2], [2, 9, 2]), reach: 20 },
]
const on = parts => Object.entries(parts).filter(([, m]) => m.layers.mask).map(([name]) => name).join(' ')

test('a scene loads its zone, its neighbours and the street within reach', () => {
  const { scene, parts, freed } = world()
  const stream = streamZones(scene, { mode: 'scene', zones, outside: ['g'] })
  stream.update(new T.Vector3(8, 1.5, 0))
  assert.equal(on(parts), 'room street far')
  assert.deepEqual(freed, ['upstairs'])
  stream.update(new T.Vector3(0, 1.5, 0))
  assert.equal(on(parts), 'room upstairs street')
  assert.equal(stream.info().zone, 'g')
  // Leaving by a hair keeps the scene. A clear step out changes it.
  stream.update(new T.Vector3(2.2, 1.5, 0))
  assert.equal(stream.info().zone, 'g')
  stream.update(new T.Vector3(0, 7, 0))
  assert.equal(on(parts), 'street')
  assert.ok(freed.includes('own map') && !freed.includes('shared map'))
  stream.update(new T.Vector3(0, 1.5, 0))
  assert.equal(on(parts), 'room upstairs street')
})

test('distance mode loads by radius with a margin against flicker', () => {
  const { scene, parts } = world()
  const stream = streamZones(scene, { mode: 'distance', zones, radius: 10 })
  stream.update(new T.Vector3(0, 1, 0))
  assert.equal(on(parts), 'room upstairs street')
  stream.update(new T.Vector3(-6, 1, 0))
  assert.equal(on(parts), 'room upstairs street')
  stream.update(new T.Vector3(-20, 1, 0))
  assert.equal(on(parts), '')
  stream.update(new T.Vector3(55, 1, 0))
  assert.equal(on(parts), 'far')
})
