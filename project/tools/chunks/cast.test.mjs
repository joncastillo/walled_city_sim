import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { recordCast } from './cast-entry.ts'
import { moved, sampleCast } from './cast-samples.ts'
import { bindAccessories } from './cast-attachments.ts'
import { castNormals } from './people-file.ts'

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

test('hair follows the head through the recorded turn and keeps the original geometry intact', () => {
  const { scene, bone } = subject()
  const actor = bone.parent
  actor.position.set(3, 2, -1)
  bone.position.y = 1.6
  const skin = new T.SkinnedMesh(new T.BoxGeometry())
  actor.add(skin)
  scene.updateMatrixWorld(true)
  skin.bind(new T.Skeleton([bone]), actor.matrixWorld)
  const group = new T.Group()
  group.position.set(.03, .05, .01)
  bone.add(group)
  const hair = new T.Mesh(new T.BoxGeometry(.2, .1, .2))
  hair.name = 'sidePart'
  hair.position.y = .1
  group.add(hair)
  const point = new T.Vector3().fromBufferAttribute(hair.geometry.attributes.position, 0)
  const before = point.clone()
  bone.rotation.y = -.75
  bindAccessories(actor)
  const bound = actor.getObjectByName('sidePart')
  assert.ok(bound.isSkinnedMesh)
  assert.equal(bound.skeleton, skin.skeleton)
  assert.notEqual(bound.geometry, hair.geometry)
  assert.deepEqual(before, new T.Vector3().fromBufferAttribute(hair.geometry.attributes.position, 0))
  for (const angle of [-.75, 0, 1.1]) {
    bone.rotation.y = angle
    scene.updateMatrixWorld(true)
    const world = bound.localToWorld(bound.getVertexPosition(0, new T.Vector3()))
    const expected = group.localToWorld(point.clone().add(hair.position))
    assert.ok(world.distanceTo(expected) < 1e-6)
  }
})

test('unattached props, hidden accessories and meshes without a matching skeleton stay unchanged', () => {
  const { bone, scene } = subject()
  const prop = new T.Mesh(new T.BoxGeometry())
  const hanging = prop.clone(), hidden = prop.clone()
  hidden.visible = false
  scene.add(prop)
  bone.add(hanging, hidden)
  bindAccessories(scene)
  assert.equal(prop.parent, scene)
  assert.deepEqual(bone.children, [hanging, hidden])
})

test('a supplied normal map takes priority and no unsupported bump scale remains', () => {
  const normalMap = new T.Texture()
  const material = new T.MeshStandardMaterial({ normalMap, bumpMap: new T.Texture(), bumpScale: .25 })
  material.normalScale.set(.4, .5)
  const unused = new T.MeshStandardMaterial({ bumpScale: .17 })
  castNormals(new T.Mesh(new T.BoxGeometry(), [material, unused]))
  assert.equal(material.normalMap, normalMap)
  assert.deepEqual(material.normalScale.toArray(), [.4, .5])
  assert.equal(material.bumpMap, null)
  assert.equal(material.bumpScale, 1)
  assert.equal(unused.bumpScale, 1)
})
