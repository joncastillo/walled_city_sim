import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { lateAnswers } from '../../engine/late-answers.ts'

// A graphics card that finishes when told to, and answers with 'answer'.
function card() {
  const gl = { done: false, answer: [], SIGNALED: 1, createBuffer: () => ({}), deleteBuffer() {}, bindBuffer() {}, bufferData() {},
    readPixels() {}, flush() {}, fenceSync: () => ({}), deleteSync() {}, getSyncParameter: () => gl.done ? 1 : 0,
    getBufferSubData: (_, __, out) => gl.answer.forEach((why, i) => { out[i * 4] = why }) }
  return gl
}
const looking = (x = 0, turn = 0) => {
  const camera = new T.PerspectiveCamera(60, 1, .1, 100)
  camera.position.x = x
  camera.rotation.y = turn
  camera.updateMatrixWorld(true)
  return new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
}
// Two boxes ahead and one behind her.
const centres = [0, 0, -5, 1, 0, -5, 0, 0, 5], extents = Array(9).fill(.5)
const ask = (late, x = 0) => {
  const ahead = new T.Vector3()
  late.begin(new T.Vector3(x, 0, 0), ahead)
  if (!late.busy()) late.ask(1, ahead)
  return ahead
}
const shown = (late, view) => { const out = late.settled(3, view, centres, extents); return out && [0, 1, 2].map(i => out[i * 4]) }

test('there are no answers until the card has finished, and it is asked once meanwhile', () => {
  const gl = card(), late = lateAnswers(gl, 4)
  ask(late)
  assert.equal(shown(late, looking()), null)
  ask(late)
  assert.equal(late.busy(), true)
  gl.done = true
  gl.answer = [0, 1, 2]
  ask(late)
  assert.deepEqual(shown(late, looking()), [0, 1, 2])
})

test('what comes into view as she turns is drawn at once', () => {
  const gl = card(), late = lateAnswers(gl, 4)
  ask(late)
  gl.done = true
  gl.answer = [0, 1, 2]
  ask(late)
  assert.deepEqual(shown(late, looking(0, Math.PI)), [0, 1, 0])
})

test('nothing is taken for hidden after a jump to another place', () => {
  const gl = card(), late = lateAnswers(gl, 4)
  ask(late)
  gl.done = true
  gl.answer = [1, 1, 2]
  ask(late, 3)
  assert.deepEqual(shown(late, looking(3)).slice(0, 2), [0, 0])
})

test('it asks for the place where she will be', () => {
  const late = lateAnswers(card(), 4)
  ask(late, 0)
  assert.ok(Math.abs(ask(late, .1).x - .1) < 1e-9)
  assert.equal(ask(late, 50).x, 0)
})
