import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { mergeStatic } from '../engine/static-batch.ts'

test('mixed static batches preserve tap order, normals and UVs without expanding vertices', () => {
  const box = new T.BoxGeometry(), flat = new T.PlaneGeometry().toNonIndexed()
  const merged = mergeStatic([box, flat, box])
  assert.equal(merged.attributes.position.count, 54)
  assert.ok(merged.index.array instanceof Uint16Array)
  const expanded = merged.toNonIndexed()
  for (const key of ['position', 'normal', 'uv']) {
    const a = [...box.toNonIndexed().attributes[key].array]
    assert.deepEqual([...expanded.attributes[key].array], [...a, ...flat.attributes[key].array, ...a])
  }
  assert.equal(mergeStatic([flat, flat]).index, null)
})

test('large batches use 32-bit indices', () => {
  const grid = new T.PlaneGeometry(1, 1, 255, 255)
  const merged = mergeStatic([grid, new T.PlaneGeometry()])
  assert.ok(merged.index.array instanceof Uint32Array)
  assert.deepEqual([...merged.index.array.slice(-6)], [...new T.PlaneGeometry().index.array].map(i => i + 65536))
})

test('packing a street group early retains shared buffers and picking data', async () => {
  const { releaseGeometry } = await import('../engine/release-geometry.ts')
  const group = new T.Group(), g = new T.BoxGeometry()
  const { position, normal, uv } = g.attributes
  const other = g.clone().setAttribute('normal', normal)
  group.add(new T.Mesh(g), new T.Mesh(other))
  releaseGeometry(group)
  releaseGeometry(group)
  assert.equal(g.attributes.position, position)
  assert.equal(g.attributes.normal, other.attributes.normal)
  assert.deepEqual(g.attributes.normal.array, Int16Array.from(normal.array, v => Math.round(v * 32767)))
  assert.deepEqual(g.attributes.uv.array, Uint16Array.from(uv.array, T.DataUtils.toHalfFloat))
  g.attributes.uv.onUploadCallback()
  assert.equal(g.attributes.uv.array.length, 0)
  assert.ok(position.array.length && g.index.array.length)
})

test('offscreen batches return after the pass and reappear on a camera turn', async () => {
  const { batchVisibility } = await import('../engine/batch-visibility.ts')
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .05, 70)
  const pipe = new T.Mesh(new T.CylinderGeometry(.05, .05, 20, 80))
  pipe.userData.partsOwner = pipe.uuid
  pipe.position.set(5, 0, -2)
  scene.add(pipe)
  scene.updateMatrixWorld()
  const view = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  assert.ok(view.intersectsObject(pipe))
  batchVisibility(scene)
  const pass = () => scene.onBeforeRender(null, scene, camera)
  pass()
  assert.equal(pipe.visible, false)
  scene.onAfterRender()
  assert.equal(pipe.visible, true)
  camera.lookAt(pipe.position)
  camera.updateMatrixWorld()
  pass()
  assert.equal(pipe.visible, true)
  scene.onAfterRender()
  pipe.visible = false
  pass()
  scene.onAfterRender()
  assert.equal(pipe.visible, false)
})
