import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { hideCovered, largeSurfaces } from '../../engine/hide-covered.ts'

// She stands at 0, 1.5, 0 and looks along -z at a wall 5 m away. The renderer only says how large its picture is.
const renderer = { getDrawingBufferSize: size => size.set(400, 800) }
function street({ finish = {}, sent = () => true, defer = false } = {}) {
  const scene = new T.Scene(), group = new T.Group(), camera = new T.PerspectiveCamera(68, .5, .035, 70)
  camera.position.set(0, 1.5, 0)
  camera.updateMatrixWorld()
  const box = (name, x, z, w, h, moves = false, parent = group, material = new T.MeshBasicMaterial()) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, .2), material)
    mesh.name = name
    mesh.position.set(x, h / 2, z)
    mesh.updateMatrixWorld()
    mesh.matrixWorldAutoUpdate = moves
    parent.add(mesh)
    return mesh
  }
  const wall = box('wall', 0, -5, 8, 8, false, group, new T.MeshBasicMaterial(finish))
  scene.add(group)
  hideCovered(scene, camera, group, sent, false, defer)
  scene.userData.showCovered = false
  const look = (from = camera) => {
    // It learns new things for a moment in each frame, and a busy computer needs a few frames for them.
    for (let i = 0; i < 5; i++) {
      scene.onBeforeRender(renderer, scene, from, null)
      scene.onAfterRender(renderer, scene, from)
    }
    scene.onBeforeRender(renderer, scene, from, null)
    const out = []
    scene.traverse(o => { if (o.isMesh && !o.layers.mask) out.push(o.name) })
    scene.onAfterRender(renderer, scene, from)
    scene.traverse(o => { if (o.isMesh) assert.equal(o.layers.mask, 1, 'given back: ' + o.name) })
    return out.sort()
  }
  return { scene, group, camera, box, look, wall }
}

test('what stands behind a wall is left out, also when its piece arrives in play', () => {
  const { box, look } = street()
  box('near', 0, -3, .4, 1)
  assert.deepEqual(look(), [])
  box('far', 0, -8, .4, 1)
  assert.deepEqual(look(), ['far'])
})

test('a piece that leaves takes its cover with it', () => {
  const { box, look, wall, group } = street()
  box('far', 0, -8, .4, 1)
  assert.deepEqual(look(), ['far'])
  group.remove(wall)
  assert.deepEqual(look(), [])
})

test('something that moves is judged by where it is just now, and is no cover', () => {
  const { scene, box, look } = street()
  const towel = box('towel', 0, -8, .4, 1, true, scene)
  assert.deepEqual(look(), ['towel'])
  towel.position.z = -3
  towel.updateMatrixWorld()
  assert.deepEqual(look(), [])
  const { box: more, look: again, wall } = street({ finish: { visible: false } })
  wall.visible = false
  more('door', 0, -5, 8, 8, true)
  more('far', 0, -8, .4, 1)
  assert.deepEqual(again(), [])
})

test('glass, leaves and a wall that is not drawn yet hide nothing', () => {
  for (const finish of [{ transparent: true }, { alphaTest: .5 }, { side: T.BackSide }, { depthWrite: false }]) {
    const { box, look } = street({ finish })
    box('far', 0, -8, .4, 1)
    assert.deepEqual(look(), [], JSON.stringify(finish))
  }
  const { box, look } = street({ sent: mesh => mesh.name !== 'wall' })
  box('far', 0, -8, .4, 1)
  assert.deepEqual(look(), [])
})

test('what the card does not hold yet is drawn once all the same', () => {
  const { box, look } = street({ sent: mesh => mesh.name !== 'far' })
  box('far', 0, -8, .4, 1)
  assert.deepEqual(look(), [])
})

test('reflections and comparisons are drawn whole', () => {
  const { scene, box, look } = street()
  box('far', 0, -8, .4, 1)
  assert.deepEqual(look(new T.PerspectiveCamera()), [])
  scene.userData.showCovered = true
  assert.deepEqual(look(), [])
})

test('where nothing is covered the check rests for a while, and then tries again', t => {
  // Keep the scan budget and the rest period independent of host load.
  let clock = 0
  t.mock.method(performance, 'now', () => clock += .02)
  const { scene, box, look } = street({ finish: { transparent: true } })
  delete scene.userData.showCovered
  for (let i = 0; i < 5; i++) look()
  box('late wall', 0, -5, 8, 8)
  for (let i = 0; i < 200; i++) box('far ' + i, 0, -8, .4, 1)
  assert.deepEqual(look(), [])
  clock += 1050
  assert.equal(Math.max(...[1, 2, 3, 4].map(() => look().length)), 200)
})

test('a mirrored wall keeps its front', () => {
  const plain = new T.Mesh(new T.PlaneGeometry(2, 2)), mirrored = plain.clone()
  mirrored.scale.x = -1
  for (const mesh of [plain, mirrored]) {
    mesh.updateMatrixWorld()
    const [a, b, c] = [0, 3, 6].map(i => new T.Vector3().fromArray(largeSurfaces(mesh), i))
    assert.ok(b.sub(a).cross(c.sub(a)).z > 0)
  }
})

test('only the large triangles are taken, also from packed and scaled shapes', () => {
  const g = new T.PlaneGeometry(1, 1), other = new T.PlaneGeometry(.3, .3)
  other.translate(2, 0, 0)
  const both = [g, other].map(one => one.toNonIndexed().attributes.position.array), corners = Float32Array.from([...both[0], ...both[1]])
  const plain = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(corners, 3)))
  const packed = new T.Mesh(new T.BufferGeometry().setAttribute('position',
    new T.BufferAttribute(Int16Array.from(corners, v => Math.round(v * 4096)), 3, true)))
  packed.scale.setScalar(32767 / 4096)
  for (const mesh of [plain, packed]) {
    mesh.position.set(0, 1, -4)
    mesh.updateMatrixWorld()
    const found = largeSurfaces(mesh)
    assert.equal(found.length, 18)
    for (let i = 0; i < 18; i++) assert.ok(Math.abs(found[i] - corners[i] - [0, 1, -4][i % 3]) < .001)
  }
  plain.scale.setScalar(3)
  plain.updateMatrixWorld()
  assert.equal(largeSurfaces(plain).length, 36)
})

test('a large wall yields between triangle batches and only covers the view once complete', t => {
  let clock = 0
  t.mock.method(performance, 'now', () => clock++)
  const { scene, camera, wall, box } = street()
  const plain = wall.geometry.toNonIndexed().attributes.position.array
  const points = new Float32Array(4096 * 9 + plain.length)
  points.set(plain, 4096 * 9)
  wall.geometry = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(points, 3))
  const far = box('far', 0, -8, .4, 1)
  const frame = () => {
    scene.onBeforeRender(renderer, scene, camera, null)
    const mask = far.layers.mask
    scene.onAfterRender(renderer, scene, camera)
    return mask
  }
  assert.equal(frame(), 1)
  assert.equal(scene.userData.coveredInfo.pieces, 0)
  for (let i = 0; i < 8; i++) frame()
  assert.equal(frame(), 0)
  assert.equal(scene.userData.coveredInfo.pieces, 2)
})

test('preload can defer unseen shaders until the wall no longer covers them', () => {
  const { box, look, wall } = street({ sent: mesh => mesh.name === 'wall', defer: true })
  box('far', 0, -8, .4, 1)
  assert.deepEqual(look(), ['far'])
  wall.visible = false
  assert.deepEqual(look(), [])
})
