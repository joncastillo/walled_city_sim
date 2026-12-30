import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh } from 'three'
import { actorShaders } from '../../engine/actor-shaders.ts'

test('warm streamed actors a frame at a time without changing visibility or touching departed meshes', t => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const areas = new Group(), warm = actorShaders(areas)
  const seen = new Mesh(), coat = new Mesh(), eyes = new Mesh(), hat = new Mesh()
  const actor = new Group().add(seen, coat, eyes, hat)
  actor.userData.drawTogether = true
  areas.add(new Group().add(new Mesh()), actor)
  const builds = []
  const step = frame => warm(frame, mesh => mesh === seen, mesh => { builds.push(mesh); now += 35 })
  step(1)
  step(1)
  assert.deepEqual(builds, [coat])
  assert.ok(actor.visible && actor.children.every(mesh => mesh.visible))
  step(2)
  areas.remove(actor)
  step(3)
  assert.deepEqual(builds, [coat, eyes])
})
