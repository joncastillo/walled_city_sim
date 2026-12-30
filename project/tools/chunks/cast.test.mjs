import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { recordCast } from './cast-entry.ts'
import { moved, sampleCast } from './cast-samples.ts'

function subject() {
  const scene = new T.Scene()
  const actor = new T.Group(), bone = new T.Bone()
  actor.userData.entity = { kind: 'person', name: 'worker' }
  actor.add(bone)
  scene.add(actor)
  const rig = { parts: [bone], rows: [{ p: [], q: [], s: [] }] }
  return { scene, bone, rig }
}

test('ten seconds of work includes the first and last pose, regardless of the browser clock', async () => {
  const { bone, rig } = subject()
  const times = await sampleCast([rig], 10, (t, dt) => {
    assert.equal(dt, 1 / 30)
    bone.position.x = t
    bone.rotation.y = t / 10
  })
  assert.equal(times.length, 301)
  assert.equal(times[0], 0)
  assert.equal(times.at(-1), 10)
  assert.deepEqual(rig.rows[0].p.filter((_, i) => i % 3 === 0), times)
  assert.equal(moved(rig), true)
})

test('a turn in place counts as motion even if the pose returns to its starting position', async () => {
  const { bone, rig } = subject()
  await sampleCast([rig], 1, t => { bone.rotation.z = Math.sin(t * Math.PI) })
  assert.equal(moved(rig), true)
})

test('a scene update error or an entirely frozen cast stops the export before saving files', async () => {
  const { scene } = subject()
  const sample = step => recordCast(scene, null, undefined, 1, true, () => assert.fail('unexpected GLB'), step)
  await assert.rejects(sample(() => { throw Error('shop animation failed') }), /shop animation failed/)
  await assert.rejects(sample(() => {}), /cast did not move/)
})

test('a resume can skip a previously completed file and an empty scene is rejected', async () => {
  const { scene } = subject()
  const skip = () => assert.fail('unexpected export')
  const result = await recordCast(scene, null, undefined, 1, true, skip, skip, ['worker'], true)
  assert.deepEqual(result, { files: [], failed: [] })
  await assert.rejects(recordCast(new T.Scene(), null, undefined, 1, true, skip, skip), /No cast/)
})
