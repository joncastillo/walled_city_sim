import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { actorShadows } from '../../engine/actor-shadows.ts'
import { describe, people } from '../../engine/entities.ts'

function street(t, gpu = true) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(58, 1.55, .03, 50)
  camera.position.set(0, 1.52, 4)
  camera.lookAt(0, .6, 0)
  camera.coordinateSystem = gpu ? T.WebGPUCoordinateSystem : T.WebGLCoordinateSystem
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const shadows = actorShadows(gpu), calls = []
  function draw() {
    calls.length = 0
    scene.updateMatrixWorld(true)
    shadows.draw({
      setRenderTarget() {},
      render(world, eye) {
        eye.updateMatrixWorld()
        if (world.children.length) calls.push({ eye, meshes: [...world.children] })
      },
    }, scene, camera)
  }
  function actor(animal = false) {
    const root = new T.Group()
    describe(root, animal ? 'animal' : 'person', animal ? 'rat' : 'visitor')
    t.after(() => people.delete(root))
    scene.add(root)
    root.add(new T.Mesh(new T.BoxGeometry(.4, .5, .2)))
    return root
  }
  const lamp = new T.PointLight('white', 3, 6)
  lamp.position.set(-1, 2.4, .3)
  scene.add(lamp)
  return { scene, camera, lamp, actor, views: shadows.views, calls, draw }
}

test('moving a lamp moves the projection, and the two depth conventions address the same surface', t => {
  const results = []
  for (const gpu of [false, true]) {
    const { camera, lamp, actor, views, draw, calls } = street(t, gpu)
    actor()
    draw()
    const [{ matrix, settings }] = views
    const coord = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(matrix)
    const middle = coord(0, .78, 0)
    assert.ok(Math.abs(middle.x - .5) < 1e-6 && Math.abs(middle.y - .5) < 1e-6)
    const floor = coord(.45, 0, -.05)
    assert.ok(floor.z > middle.z && floor.z < 1)
    results.push(floor)
    assert.ok(settings.x > 0)
    lamp.position.x = 1
    draw()
    assert.ok(calls[0].eye.position.equals(lamp.position))
    assert.ok(Math.abs(coord(.45, 0, -.05).x - floor.x) > .1)
  }
  results[1].y = 1 - results[1].y
  assert.ok(results[0].distanceTo(results[1]) < 1e-6)
})

test('the player casts in first person, with the live pose and without the contact plane', t => {
  const { scene, actor, calls, draw } = street(t)
  const root = scene.userData.walker = actor()
  root.visible = false
  const body = new T.SkinnedMesh(new T.BoxGeometry())
  body.bind(new T.Skeleton([new T.Bone()]))
  const plane = new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({ transparent: true, depthWrite: false }))
  root.add(body, plane)
  draw()
  const { meshes } = calls[0]
  assert.equal(meshes.length, 2)
  assert.equal(meshes[1].skeleton, body.skeleton)
  assert.equal(meshes[1].matrixWorld, body.matrixWorld)
  assert.equal(body.parent, root)
  assert.equal(root.visible, false)
  assert.equal(plane.visible, true)
  assert.equal(scene.children.length, 2)
})

test('rat body, tail and legs follow the current pose, and hiding or releasing a caster leaves no stale shadow', t => {
  const { scene, actor, calls, draw, views } = street(t)
  const rat = actor(true), other = actor()
  other.visible = false
  const tail = new T.Mesh()
  rat.children[0].add(tail)
  for (let i = 0; i < 4; i++) rat.add(new T.Mesh())
  draw()
  assert.equal(calls.length, 1)
  assert.equal(calls[0].meshes.length, 6)
  const copy = calls[0].meshes[1]
  tail.rotation.y = .42
  draw()
  assert.equal(calls[0].meshes[1], copy)
  assert.equal(copy.matrixWorld, tail.matrixWorld)
  rat.visible = false
  other.visible = true
  scene.remove(other)
  draw()
  assert.equal(calls.length, 0)
  assert.ok(views.every(view => view.settings.x === 0))
})

test('no phantom shadow under a switched off lamp, a distant light or a sky fill', t => {
  const { scene, actor, lamp, draw, calls } = street(t)
  actor()
  lamp.intensity = 0
  draw()
  assert.equal(calls.length, 0)
  lamp.intensity = 4
  lamp.distance = 1
  draw()
  assert.equal(calls.length, 0)
  lamp.distance = 5
  lamp.userData.sky = true
  draw()
  assert.equal(calls.length, 0)
  const sun = new T.DirectionalLight()
  sun.position.set(4, 10, -2)
  scene.add(sun, sun.target)
  draw()
  assert.ok(calls[0].eye.isOrthographicCamera)
})

test('the shadow pass stays bounded in a crowd and includes the nearby rat', t => {
  const { actor, calls, draw } = street(t)
  for (let i = 0; i < 12; i++) actor()
  const rat = actor(true)
  draw()
  assert.equal(calls.length, 4)
  assert.ok(calls.some(one => one.meshes[0].parent === rat))
})
