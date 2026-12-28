import assert from 'node:assert/strict'
import test from 'node:test'
import { BufferAttribute, BufferGeometry, DataUtils, Float16BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute } from 'three'
import { webgpuVertices } from '../../engine/webgpu-vertices.ts'

test('expands packed RGB without changing its decoded values or channels', () => {
  const original = new BufferAttribute(new Uint8Array([255, 32, 1, 0, 127, 255]), 3, true)
  const shape = new BufferGeometry().setAttribute('color', original)
  const other = new BufferGeometry().setAttribute('color', original)
  const align = webgpuVertices()
  align(shape)
  align(other)
  const color = shape.getAttribute('color')
  assert.equal(color.itemSize, 3)
  assert.equal(color.normalized, false)
  assert.equal(color.count, 2)
  assert.equal(other.getAttribute('color'), color)
  assert.deepEqual([...color.array], [...original.array].map(value => Math.fround(value / 255)))
})

test('expands a misaligned interleaved attribute and keeps an aligned one unchanged', () => {
  const packed = new InterleavedBuffer(new Uint8Array([0, 255, 42, 33, 0, 17, 128, 255]), 4)
  const rgb = new InterleavedBufferAttribute(packed, 3, 1, true)
  const aligned = new InterleavedBufferAttribute(packed, 4, 0, true)
  const shape = new BufferGeometry().setAttribute('color', rgb).setAttribute('unused', aligned)
  webgpuVertices()(shape)
  assert.equal(shape.getAttribute('unused'), aligned)
  assert.deepEqual([...shape.getAttribute('color').array], [255, 42, 33, 17, 128, 255].map(value => Math.fround(value / 255)))
})

test('decodes half float morph attributes', () => {
  const shape = new BufferGeometry()
  const position = new Float16BufferAttribute([-.25, .125, 1].map(DataUtils.toHalfFloat), 3)
  shape.morphAttributes.position = [position]
  webgpuVertices()(shape)
  assert.deepEqual([...shape.morphAttributes.position[0].array], [-.25, .125, 1])
})

test('packed normals and colours match Three.js at signed and unsigned limits', () => {
  for (const Type of [Int8Array, Int16Array, Uint8Array, Uint16Array]) {
    const data = new Type([-32768, -128, -1, 0, 1, 127, 255, 32767, 65535])
    const original = new BufferAttribute(data, 3, true)
    const shape = new BufferGeometry().setAttribute('packed', original)
    webgpuVertices()(shape)
    const expected = Array.from(data, (_, i) => Math.fround(original.getComponent(Math.floor(i / 3), i % 3)))
    assert.deepEqual([...shape.getAttribute('packed').array], expected)
  }
})
