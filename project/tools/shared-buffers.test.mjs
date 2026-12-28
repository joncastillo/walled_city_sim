import assert from 'node:assert/strict'
import test from 'node:test'
import { shareBuffers, spaced } from '../../engine/shared-buffers.ts'

// Just enough of a graphics card: buffers of bytes, vertex arrays, and draws that note the bytes they read.
const SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4, 5131: 2 }
function card() {
  const fresh = () => ({ places: new Map(), elements: null })
  const standard = fresh(), log = [], live = new Set()
  let array = standard
  const bound = {}
  const read = (buffer, at, length) => {
    assert.ok(live.has(buffer) || buffer.held, 'reads a buffer that is gone')
    assert.ok(at + length <= buffer.bytes.length, 'reads past the end')
    return [...buffer.bytes.subarray(at, at + length)]
  }
  const get = target => target === 34963 ? array.elements : bound[target]
  const draw = (mode, count, type, offset) => {
    const step = SIZE[type], list = read(array.elements, offset, count * step)
    assert.equal(offset % step, 0)
    for (let i = 0; i < count; i++) {
      let n = 0
      for (let k = step - 1; k >= 0; k--) n = n * 256 + list[i * step + k]
      for (const [index, p] of [...array.places].sort((a, b) => a[0] - b[0])) log.push(index, ...read(p.buffer, p.offset + n * p.stride, p.size * SIZE[p.type]))
    }
  }
  return { log, live, ARRAY_BUFFER: 34962, ELEMENT_ARRAY_BUFFER: 34963, STATIC_DRAW: 35044, DYNAMIC_DRAW: 35048, COPY_READ_BUFFER: 36662, COPY_WRITE_BUFFER: 36663,
    createBuffer() { const b = { bytes: new Uint8Array(0), held: true }; live.add(b); return b },
    deleteBuffer(b) { live.delete(b) },
    bindBuffer(target, b) { if (target === 34963) array.elements = b; else bound[target] = b },
    bindBufferBase() {},
    bufferData(target, data) { get(target).bytes = typeof data === 'number' ? new Uint8Array(data) : new Uint8Array(data.buffer, data.byteOffset, data.byteLength).slice() },
    bufferSubData(target, at, data, from = 0, count = 0) {
      const each = data.BYTES_PER_ELEMENT
      get(target).bytes.set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength).subarray(from * each, count ? (from + count) * each : undefined), at)
    },
    copyBufferSubData(a, b, from, to, n) { bound[b].bytes.set(bound[a].bytes.subarray(from, from + n), to) },
    vertexAttribPointer(index, size, type, normalized, stride, offset) { array.places.set(index, { buffer: bound[34962], size, type, stride, offset }) },
    vertexAttribIPointer(index, size, type, stride, offset) { this.vertexAttribPointer(index, size, type, false, stride, offset) },
    createVertexArray: fresh, bindVertexArray(a) { array = a ?? standard }, deleteVertexArray(a) { if (array === a) array = standard },
    drawElements: draw, drawElementsInstanced: draw,
  }
}

// A mesh as Three.js sends it: each list once, then a vertex array that names them.
const kinds = [[Float32Array, 3, 5126], [Int16Array, 3, 5122], [Int8Array, 3, 5120], [Uint16Array, 2, 5131], [Uint16Array, 4, 5123]]
function mesh(gl, random, corners) {
  const lists = kinds.map(([Kind, size, type]) => ({ size, type, step: size * Kind.BYTES_PER_ELEMENT, data: Kind.from({ length: corners * size }, () => Math.floor(random() * 120)) }))
  const index = Uint16Array.from({ length: 30 }, () => Math.floor(random() * corners))
  for (const list of lists) {
    list.buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, list.buffer)
    gl.bufferData(gl.ARRAY_BUFFER, list.data, gl.STATIC_DRAW)
  }
  const array = gl.createVertexArray(), elements = gl.createBuffer()
  gl.bindVertexArray(array)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW)
  lists.forEach((list, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, list.buffer); gl.vertexAttribPointer(i, list.size, list.type, false, list.step, 0) })
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements)
  return { array, elements, lists }
}
function play(gl) {
  let seed = 7
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const meshes = []
  for (let turn = 0; turn < 4000; turn++) {
    const what = random(), pick = meshes[Math.floor(random() * meshes.length)]
    if (!pick || what < .3) meshes.push(mesh(gl, random, random() < .03 ? 9000 : 3 + Math.floor(random() * 700)))
    else if (what < .5) {
      meshes.splice(meshes.indexOf(pick), 1)
      // Three.js deletes the buffers first and the vertex array after them.
      for (const list of pick.lists) gl.deleteBuffer(list.buffer)
      gl.deleteBuffer(pick.elements)
      gl.deleteVertexArray(pick.array)
    } else if (what < .55) {
      const list = pick.lists[Math.floor(random() * pick.lists.length)]
      list.data[list.size + 1] = Math.floor(random() * 120)
      gl.bindBuffer(gl.ARRAY_BUFFER, list.buffer)
      if (random() < .5) gl.bufferSubData(gl.ARRAY_BUFFER, 0, list.data)
      else gl.bufferSubData(gl.ARRAY_BUFFER, list.step, list.data, list.size, list.size)
    } else {
      gl.bindVertexArray(pick.array)
      gl.drawElements(4, 24, 5123, 12)
    }
  }
  return meshes
}

test('a draw reads the same numbers from shared buffers as from its own', () => {
  const plain = card(), shared = card()
  play(plain)
  const log = shared.log, buffers = shareBuffers(shared)
  const left = play(shared)
  assert.ok(log.length > 100000)
  assert.deepEqual(log, plain.log)
  assert.ok(shared.live.size < plain.live.size / 4, shared.live.size + ' buffers instead of ' + plain.live.size)
  // Everything is given back in the end.
  for (const { lists, elements, array } of left) {
    for (const list of lists) shared.deleteBuffer(list.buffer)
    shared.deleteBuffer(elements)
    shared.deleteVertexArray(array)
  }
  assert.equal(buffers.info().pages, 0)
  assert.equal(shared.live.size, 0)
})

test('a deleted list stays while another mesh still uses it', () => {
  const gl = card()
  shareBuffers(gl)
  const random = () => .5, first = mesh(gl, random, 10), other = gl.createVertexArray()
  gl.bindVertexArray(other)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, first.elements)
  first.lists.forEach((list, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, list.buffer); gl.vertexAttribPointer(i, list.size, list.type, false, list.step, 0) })
  gl.drawElements(4, 24, 5123, 0)
  const before = gl.log.splice(0)
  gl.bindVertexArray(first.array)
  for (const list of first.lists) gl.deleteBuffer(list.buffer)
  gl.deleteBuffer(first.elements)
  gl.deleteVertexArray(first.array)
  mesh(gl, () => .9, 10)
  gl.bindVertexArray(other)
  gl.drawElements(4, 24, 5123, 0)
  assert.deepEqual(gl.log, before)
})

test('corners of six bytes are spaced to eight', () => {
  assert.deepEqual([...spaced(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), 6, 8)], [1, 2, 3, 4, 5, 6, 0, 0, 7, 8, 9, 10, 11, 12, 0, 0])
})
