import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { shareBatchArrays } from '../../engine/release-geometry.ts'

test('only identical static batch data shares memory and keeps independent GPU attributes', async () => {
  const root = new T.Group()
  function add() {
    const mesh = new T.Mesh(new T.BufferGeometry())
    root.add(mesh)
    mesh.matrixWorldAutoUpdate = false
    mesh.userData.partsOwner = mesh.uuid
    mesh.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(2048), 2))
    mesh.geometry.setIndex(new T.BufferAttribute(new Uint16Array(3072).fill(3), 1))
    return mesh.geometry
  }
  const a = add(), b = add(), c = add(), live = add(), moving = add()
  live.userData.live = true
  moving.attributes.uv.setUsage(T.DynamicDrawUsage)
  c.attributes.uv.array[2047] = -0
  await shareBatchArrays(root)
  assert.notEqual(a.attributes.uv, b.attributes.uv)
  assert.equal(a.attributes.uv.array.buffer, b.attributes.uv.array.buffer)
  assert.equal(a.index.array.buffer, b.index.array.buffer)
  assert.ok(b.index.array instanceof Uint16Array)
  assert.equal(b.index.getX(3000), 3)
  for (const g of [c, live, moving]) assert.notEqual(a.attributes.uv.array.buffer, g.attributes.uv.array.buffer)
  assert.ok(Object.is(c.attributes.uv.array[2047], -0))
  a.dispose()
  assert.equal(b.attributes.uv.array.length, 2048)
})
