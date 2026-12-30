import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { batchVisibility, reflectThrough, rememberWalls } from '../../engine/batch-visibility.ts'
import { glassFrame, streamedGlass } from '../engine/streamed-glass.ts'
import { prepareReflections } from '../apps/native-water-film.ts'

function overlay() {
  const mesh = new T.Mesh(new T.PlaneGeometry(3.15, .98), new T.MeshStandardMaterial({ transparent: true, depthWrite: false }))
  mesh.layers.set(1)
  mesh.userData.docs = [[2, 'shop-salon-mirror', new T.Vector3()]]
  return mesh
}

test('the pane follows the actual corners of a turned, scaled shop and leaves the wear in front', () => {
  const room = new T.Group(), wear = overlay()
  room.add(wear)
  room.position.set(-3, .01, 2)
  room.rotation.y = .7
  room.scale.set(1.1, 1, 1)
  wear.position.set(.5, 1.4, .03)
  const frame = glassFrame(wear)
  const glass = new T.PlaneGeometry()
  const up = new T.Vector3(0, 0, 1).applyQuaternion(room.quaternion)
  for (let i = 0; i < 4; ++i) {
    const a = new T.Vector3().fromBufferAttribute(glass.attributes.position, i).applyMatrix4(frame)
    const b = new T.Vector3().fromBufferAttribute(wear.geometry.attributes.position, i).applyMatrix4(wear.matrixWorld)
    assert.ok(a.addScaledVector(up, .0008).distanceTo(b) < .00001)
  }
})

test('no pane behind a frame, a different object or a damaged set of corners', () => {
  const mesh = overlay()
  mesh.material.transparent = false
  assert.equal(glassFrame(mesh), undefined)
  mesh.material.transparent = true
  mesh.userData.docs[0][1] = 'counter'
  assert.equal(glassFrame(mesh), undefined)
  mesh.userData.docs[0][1] = 'shop-salon-mirror'
  mesh.geometry.attributes.uv.setXY(0, 0, 0)
  assert.equal(glassFrame(mesh), undefined)
})

test('a late streamed mirror returns to one WebGPU camera without retaining the old piece', () => {
  const scene = new T.Scene(), pieces = new T.Group(), camera = new T.PerspectiveCamera()
  scene.add(pieces)
  camera.position.z = 2
  const update = streamedGlass(scene, pieces)
  const pane = scene.getObjectByName('Salon reflection')
  prepareReflections(scene, camera)
  assert.ok(pane.material.isNodeMaterial)
  assert.ok(pane.material.fragmentNode)
  update(camera)
  assert.equal(pane.visible, false)
  const original = pane.material
  for (let i = 0; i < 5; ++i) {
    const piece = new T.Group()
    piece.add(overlay())
    pieces.add(piece)
    update(camera)
    assert.ok(pane.visible)
    assert.equal(pane.material, original)
    assert.equal(pane.layers.mask, 2)
    assert.equal(pane.camera.layers.mask, 1)
    piece.visible = false
    update(camera)
    assert.equal(pane.visible, false)
    piece.removeFromParent()
    update(camera)
    assert.equal(pane.visible, false)
  }
  assert.equal(scene.children.length, 2)
})

test('the WebGL path only renders the resident pane from nearby and in front', () => {
  const scene = new T.Scene(), pieces = new T.Group(), camera = new T.PerspectiveCamera()
  scene.add(pieces)
  pieces.add(overlay())
  const update = streamedGlass(scene, pieces)
  const pane = scene.getObjectByName('Salon reflection')
  assert.ok(pane.material.isShaderMaterial)
  for (const [z, visible] of [[-1, false], [1, true], [8.5, false]]) {
    camera.position.z = z
    update(camera)
    assert.equal(pane.visible, visible)
  }
  // At this distance the pane's bounding sphere still overlaps the eye.
  camera.position.z = 1
  camera.rotation.y = Math.PI
  update(camera)
  assert.equal(pane.visible, false)
  camera.rotation.y = .5
  update(camera)
  assert.equal(pane.visible, true)
})

test('the wall behind a mirror cannot hide the room in a WebGPU reflection', () => {
  const scene = new T.Scene(), shell = new T.Group()
  const pane = new T.Mesh(new T.PlaneGeometry(3, 1))
  pane.position.z = -2
  pane.camera = new T.PerspectiveCamera(80, 1, .035, 70)
  pane.camera.coordinateSystem = T.WebGPUCoordinateSystem
  // A reflector keeps the eye's near distance but clips at the glass instead.
  pane.camera.projectionMatrix.makePerspective(-2, 2, 2, -2, 2, 70, T.WebGPUCoordinateSystem)
  reflectThrough(pane)
  const wall = new T.Mesh(new T.BoxGeometry(4, 3, .1))
  wall.position.z = -1.8
  shell.add(wall)
  const chair = new T.Mesh(new T.BoxGeometry(.5, 1, .5))
  chair.position.z = -4
  scene.add(shell, pane, chair)
  scene.updateMatrixWorld()
  rememberWalls(scene, shell)
  batchVisibility(scene)
  scene.onBeforeRender(null, scene, pane.camera)
  assert.equal(chair.visible, true)
  assert.equal(wall.visible, false)
  scene.onAfterRender()
  assert.ok(wall.visible)
})
