import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { restScene } from '../../engine/still-scene.ts'
import { mobileLights } from '../../engine/mobile-lights.ts'

const solid = () => new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial())
const frames = (scene, count) => { for (let i = 0; i < count; i++) scene.updateMatrixWorld() }
const x = object => object.matrixWorld.elements[12]
const view = [{ shadowMap: { enabled: false } }]

test('a resting object is placed again soon after a part inside it moves', () => {
  const scene = new T.Scene(), group = new T.Group(), mesh = solid()
  group.add(mesh)
  scene.add(group)
  restScene(scene)
  frames(scene, 60)
  assert.equal(scene.userData.restInfo().resting, 1)
  mesh.position.x = 3
  frames(scene, 5)
  assert.equal(x(mesh), 3)
})

test('an object that moves as a whole is placed in the same frame', () => {
  const scene = new T.Scene(), group = new T.Group(), mesh = solid()
  group.add(mesh)
  scene.add(group)
  restScene(scene)
  frames(scene, 60)
  group.position.x = 2
  frames(scene, 1)
  assert.equal(x(mesh), 2)
})

test('an object added later is placed in its first frame', () => {
  const scene = new T.Scene(), group = new T.Group()
  scene.add(group)
  restScene(scene)
  frames(scene, 60)
  const late = solid()
  late.position.x = 4
  group.add(late)
  frames(scene, 1)
  assert.equal(x(late), 4)
})

test('the rest of the scene goes on resting when an object is added or taken out', () => {
  const scene = new T.Scene(), group = new T.Group(), other = new T.Group(), mesh = solid(), later = solid()
  group.add(mesh)
  scene.add(group, other)
  restScene(scene)
  frames(scene, 60)
  assert.equal(scene.userData.restInfo().resting, 2)
  other.add(later)
  frames(scene, 1)
  assert.equal(scene.userData.restInfo().resting, 1)
  frames(scene, 60)
  other.remove(later)
  scene.add(later)
  later.position.x = 7
  frames(scene, 1)
  assert.equal(x(later), 7)
})

test('a view lists what is switched on, once each, and then puts the tree back', () => {
  const scene = new T.Scene(), shown = new T.Group(), hidden = new T.Group()
  const parent = solid(), child = solid(), off = solid(), away = solid(), lamp = new T.PointLight()
  parent.add(child)
  shown.add(parent, off, lamp)
  hidden.add(away)
  off.visible = hidden.visible = false
  scene.add(shown, hidden)
  restScene(scene)
  scene.onBeforeRender(...view)
  assert.deepEqual(scene.children, [parent, lamp])
  scene.onAfterRender(...view)
  assert.deepEqual(scene.children, [shown, hidden])
})

test('shadows are drawn from the whole tree, and the view from the list', () => {
  const scene = new T.Scene(), group = new T.Group(), seen = solid(), walled = solid()
  group.add(seen, walled)
  scene.add(group)
  scene.userData.leftOut = { marks: Uint8Array.of(0, 1), batches: [seen, walled] }
  restScene(scene)
  let shadowed
  const renderer = { shadowMap: { enabled: true, render: (_lamps, world) => { shadowed = world.children } } }
  scene.onBeforeRender(renderer)
  assert.deepEqual(scene.children, [seen])
  renderer.shadowMap.render([], scene)
  assert.deepEqual(shadowed, [group])
  assert.deepEqual(scene.children, [seen])
  scene.onAfterRender(renderer)
  assert.deepEqual(scene.children, [group])
})

test('objects marked as out of sight are left off the list', () => {
  const scene = new T.Scene(), seen = solid(), walled = solid()
  scene.add(seen, walled)
  scene.userData.leftOut = { marks: Uint8Array.of(0, 1), batches: [seen, walled] }
  restScene(scene)
  scene.onBeforeRender(...view)
  assert.deepEqual(scene.children, [seen])
  scene.onAfterRender(...view)
})

test('a lamp that arrives during play does not raise the light count', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  scene.add(new T.PointLight(), new T.PointLight())
  const update = mobileLights(scene, 2), lit = () => { let n = 0; scene.traverseVisible(o => { if (o.isPointLight) n++ }); return n }
  update(camera)
  assert.equal(lit(), 2)
  const post = new T.Group(), late = new T.PointLight('#ff0000', 50, 18)
  post.add(late)
  update(camera)
  scene.add(post)
  update(camera)
  assert.equal(lit(), 2)
  // It is the strongest lamp near the camera, so the pool shows it.
  assert.ok(scene.children.some(o => o.userData.pool && o.color.getHexString() === 'ff0000'))
})
