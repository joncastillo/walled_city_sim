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
