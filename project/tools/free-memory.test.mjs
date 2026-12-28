import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { free, freeAtOnce } from '../../engine/free-memory.ts'
import { packBatchPositions, releaseGeometry } from '../../engine/release-geometry.ts'

const merged = () => {
  const mesh = new T.Mesh(new T.SphereGeometry(1, 16, 16), new T.MeshBasicMaterial())
  mesh.userData.partsOwner = mesh.uuid
  return mesh
}

test('a finished list is only freed once a phone asks for it', () => {
  const list = new Float32Array(8)
  free(list)
  assert.equal(list.length, 8)
  freeAtOnce()
  free(list)
  assert.equal(list.length, 0)
  free(undefined)
  freeAtOnce(false)
})

test('a list that is part of a larger one stays', () => {
  freeAtOnce()
  const whole = new Float32Array(8)
  free(whole.subarray(0, 4))
  assert.equal(whole.length, 8)
  freeAtOnce(false)
})

test('packing a merged mesh frees the old lists and keeps the new ones', () => {
  freeAtOnce()
  const mesh = merged(), { position, normal } = mesh.geometry.attributes
  releaseGeometry(mesh, true, true)
  packBatchPositions(mesh)
  assert.equal(position.array.length, 0)
  assert.equal(normal.array.length, 0)
  for (const values of Object.values(mesh.geometry.attributes)) assert.equal(values.array.length, values.count * values.itemSize)
  freeAtOnce(false)
})

test('a mesh that no merge made keeps its lists, as others may share them', () => {
  freeAtOnce()
  const mesh = merged(), { normal } = mesh.geometry.attributes
  delete mesh.userData.partsOwner
  releaseGeometry(mesh, true, true)
  assert.equal(normal.array.length, normal.count * 3)
  freeAtOnce(false)
})
