import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { fixtureAreaChanged } from '../../engine/fixture-shadows.ts'
import { forgetLamps, mobileLights } from '../../engine/mobile-lights.ts'

function lamp(parent, x, power = 1, fixture = 'tube') {
  const light = new T.PointLight(0xffecd0, power, 5)
  light.position.set(x, 2, -2)
  light.userData.fixture = fixture
  parent.add(light)
  return light
}

function control(scene, count = 3, shadows = true) {
  const eye = new T.PerspectiveCamera()
  eye.position.set(0, 1.6, 0)
  const prepared = []
  const update = mobileLights(scene, count, shadows ? lamp => prepared.push(lamp) : undefined)
  const pool = scene.children.filter(o => o.userData.pool)
  const maps = pool.filter(l => l.castShadow)
  assert.deepEqual(prepared, maps)
  function frame() {
    update(eye)
    const changed = maps.filter(l => l.shadow.needsUpdate)
    for (const lamp of changed) lamp.shadow.needsUpdate = false
    return changed
  }
  return { eye, pool, maps, frame }
}

test('turning and crossing two lamps reuse the same two maps and keep the direct lights', () => {
  const scene = new T.Scene()
  const a = lamp(scene, -1), b = lamp(scene, 1, 1, 'bulb')
  const fill = lamp(scene, 0, 8)
  fill.userData.fill = true
  const { eye, pool, maps, frame } = control(scene)
  assert.equal(maps.length, 2)
  assert.equal(frame().length, 1)
  assert.equal(frame().length, 1)
  assert.deepEqual(maps.map(l => l.position.x), [-1, 1])
  assert.deepEqual(pool.map(l => l.intensity), [1, 1, 8])
  for (let i = 1; i <= 50; i++) {
    eye.position.x = Math.sin(i)
    eye.rotation.y = i * .2
    assert.equal(frame().length, 0)
    assert.deepEqual(maps.map(l => l.position.x), [-1, 1])
    assert.ok(maps.every(l => l.shadow.intensity > 0 && !l.shadow.autoUpdate))
  }
  a.color.set('red')
  b.intensity = 2
  assert.equal(frame().length, 0)
  assert.equal(maps[0].color.getHex(), 0xff0000)
  assert.equal(maps[1].intensity, 2)
  b.distance += .3
  assert.deepEqual(frame(), [maps[1]])
  assert.equal(maps[1].shadow.camera.far, b.distance)
  a.position.z -= .25
  assert.deepEqual(frame(), [maps[0]])
})

test('only solid stationary parts cast, including arrivals, and only nearby edits cost an update', () => {
  const scene = new T.Scene()
  lamp(scene, -2)
  lamp(scene, 2)
  const put = (root, options = {}) => {
    const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial(options))
    mesh.castShadow = true
    mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
    root.add(mesh)
    return mesh
  }
  const pipe = put(scene), glass = put(scene, { transparent: true }), live = new T.Group()
  live.userData.live = true
  scene.add(live)
  const fan = put(live), rat = put(scene)
  rat.matrixAutoUpdate = true
  const { maps, frame } = control(scene)
  const sees = mesh => mesh.layers.test(maps[0].shadow.camera.layers)
  assert.ok(sees(pipe))
  assert.ok(pipe.layers.isEnabled(0))
  for (const object of [glass, fan, rat]) assert.ok(!sees(object))
  frame()
  frame()
  const later = new T.Group()
  scene.add(later)
  const duct = put(later)
  fixtureAreaChanged(scene, [-5, 0, -4, -4, 2, 0], later)
  assert.ok(sees(duct))
  assert.deepEqual(frame(), [maps[0]])
  assert.equal(frame().length, 0)
  fixtureAreaChanged(scene, [12, 2, 12, 20, 4, 13])
  assert.equal(frame().length, 0)
  later.removeFromParent()
  fixtureAreaChanged(scene, [-5, 0, -4, -4, 2, 0])
  assert.deepEqual(frame(), [maps[0]])
  fixtureAreaChanged(scene, [-1, 0, -4, 1, 2, 0])
  assert.equal(frame().length, 1)
  assert.equal(maps.filter(l => l.shadow.intensity > 0).length, 1)
  assert.equal(frame().length, 1)
  assert.ok(maps.every(l => l.shadow.intensity > 0))
  assert.equal(frame().length, 0)
})

test('new lights, daytime and unloading leave the shader light count unchanged', () => {
  const scene = new T.Scene(), shop = new T.Group()
  scene.add(shop)
  const a = lamp(shop, -1), b = lamp(scene, 1)
  const { pool, maps, frame } = control(scene)
  frame()
  frame()
  a.intensity = b.intensity = 0
  assert.equal(frame().length, 0)
  assert.ok(maps.every(l => l.shadow.intensity === 0))
  a.intensity = b.intensity = 2
  frame()
  frame()
  forgetLamps(shop)
  shop.removeFromParent()
  frame()
  frame()
  assert.equal(pool.length, 2)
  assert.equal(pool.filter(l => l.intensity).length, 1)
  assert.equal(maps.filter(l => l.shadow.intensity).length, 1)
  const late = lamp(scene, -1, 3)
  assert.equal(frame().length, 1)
  assert.equal(frame().length, 0)
  assert.deepEqual(maps.map(l => l.position.x).sort(), [-1, 1])
  assert.equal(late.visible, false)
  assert.equal(scene.children.filter(o => o.visible && o.isPointLight).length, 2)
})

test('a shadow camera sees an offscreen pipe without dropping culling for the main view', async () => {
  const { batchVisibility } = await import('../../engine/batch-visibility.ts')
  const scene = new T.Scene()
  const pipe = new T.Mesh(new T.CylinderGeometry(.05, .05, 20, 80))
  pipe.userData.partsOwner = pipe.uuid
  pipe.position.set(5, 0, -2)
  pipe.castShadow = true
  scene.add(pipe)
  scene.updateMatrixWorld()
  pipe.matrixAutoUpdate = pipe.matrixWorldAutoUpdate = false
  lamp(scene, 1)
  const { maps, eye, frame } = control(scene)
  frame()
  const shadow = maps[0].shadow
  shadow.needsUpdate = true
  batchVisibility(scene, eye)
  const renderer = { shadowMap: { enabled: true } }
  eye.position.set(0, 0, 0)
  eye.updateMatrixWorld()
  scene.onBeforeRender(renderer, scene, eye)
  assert.equal(pipe.visible, false)
  scene.onBeforeRender(renderer, scene, shadow.camera)
  assert.equal(pipe.visible, true)
  assert.ok(pipe.layers.test(shadow.camera.layers))
  scene.onAfterRender(renderer, scene, shadow.camera)
  scene.onAfterRender(renderer, scene, eye)
  assert.equal(pipe.visible, true)
})

test('the default pool and an unconfirmed lamp have no active fixture shadows', () => {
  for (const shadows of [false, true]) {
    const scene = new T.Scene()
    const a = lamp(scene, -1)
    if (shadows) delete a.userData.fixture
    const { pool, maps, frame } = control(scene, 1, shadows)
    assert.equal(frame().length, 0)
    assert.equal(pool[0].intensity, 1)
    assert.equal(maps.length, shadows ? 1 : 0)
    assert.ok(maps.every(l => l.shadow.intensity === 0))
  }
})
