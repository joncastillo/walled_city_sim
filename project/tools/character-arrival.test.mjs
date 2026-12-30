import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { fadeIn } from '../../engine/fade-in.ts'
import { limitUploads, uploadBudget } from '../../engine/phone-start.ts'

const part = (size = .1) => new T.Mesh(new T.BoxGeometry(size, size, size))
function resident(...parts) {
  const actor = new T.Group()
  actor.userData.entity = { kind: 'person' }
  actor.add(...parts)
  return actor
}

test('a slow eye shader delays only its owner, even with one upload per frame', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(70, 1, .05, 40)
  const body = part(.68), eyes = part(.02), hair = part(.18), other = part(.4), hat = part(.15)
  const crew = new T.Group()
  crew.position.z = -2
  crew.userData.drawTogether = true
  crew.add(resident(body, eyes, hair), resident(other, hat))
  scene.add(crew)
  scene.updateMatrixWorld()
  let ready = false
  const sent = limitUploads(scene, camera, 1, undefined, 0, () => true, (_, list) => list.filter(m => ready || m !== eyes))
  const meshes = [body, eyes, hair, other, hat]
  function draw() {
    scene.onBeforeRender(null, scene, camera)
    const shown = meshes.map(m => m.layers.mask !== 0)
    assert.deepEqual(shown, meshes.map(sent))
    scene.onAfterRender(null, scene, camera)
    assert.ok(meshes.every(m => m.layers.mask === 1))
    return shown
  }
  assert.deepEqual(draw(), [false, false, false, true, true])
  ready = true
  assert.deepEqual(draw(), [true, true, true, true, true])
  assert.equal(scene.userData.waitingMeshes, 0)
  // The separate arrival queue also calls fadeIn before play.
  fadeIn(eyes)
  assert.equal(eyes.onBeforeRender, T.Object3D.prototype.onBeforeRender)
})

test('an actor deferred for size still pays for the whole upload next frame', () => {
  const admit = uploadBudget()
  const body = part(), eyes = part(), first = part(), last = part()
  const group = resident(body, eyes)
  group.userData.entity = undefined
  group.userData.drawTogether = true
  body.material.map = new T.DataTexture(new Uint8Array(128 * 128 * 4), 128, 128)
  assert.equal(admit([first, body, last, eyes], 4, 4096), 1)
  assert.equal(admit([body, last, eyes], 4, 4096), 2)
  assert.equal(admit([last], 1, 4096), 1)
})
