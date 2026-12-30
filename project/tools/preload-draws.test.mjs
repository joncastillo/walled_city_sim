import assert from 'node:assert/strict'
import test from 'node:test'
import { BoxGeometry, Group, InstancedMesh, Line, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, PointLight, Points,
  Scene, Texture, WebGLRenderTarget } from 'three'
import { preloadDraws, preloadPictures } from '../../engine/preload-draws.ts'

test('preload submits every visible resident once, including those behind the camera, in batches', async () => {
  const scene = new Scene(), camera = new PerspectiveCamera(), lamp = new PointLight()
  const meshes = Array.from({ length: 350 }, () => new Mesh())
  meshes.push(new Points(), new Line())
  meshes[0].add(meshes[1])
  meshes[1].frustumCulled = false
  meshes[5].layers.enable(2)
  const other = new Mesh(), hidden = new Group().add(new Mesh())
  other.layers.set(1)
  hidden.visible = false
  scene.add(meshes[0], ...meshes.slice(2), other, hidden, lamp)
  const submitted = new Set(), steps = []
  await preloadDraws(scene, camera, async () => {
    assert.equal(scene.userData.nothingHidden, true)
    assert.ok(lamp.layers.test(camera.layers))
    assert.equal(other.layers.mask, 2)
    assert.equal(hidden.children[0].frustumCulled, true)
    for (const item of meshes) if (camera.layers.test(item.layers)) {
      assert.equal(item.frustumCulled, false)
      assert.equal(submitted.has(item), false)
      submitted.add(item)
    }
  }, (done, total) => steps.push([done, total]))
  assert.ok(steps.length > 1)
  assert.deepEqual(steps.at(-1), [meshes.length, meshes.length])
  assert.equal(submitted.size, meshes.length)
  assert.equal(meshes[5].layers.mask, 5)
  assert.equal(meshes[1].frustumCulled, false)
  assert.equal(meshes[0].frustumCulled, true)
  assert.equal(scene.userData.nothingHidden, undefined)
})

test('a failed GPU submission restores the whole scene, including the batches still to come', async () => {
  const scene = new Scene()
  scene.userData.nothingHidden = false
  scene.add(...Array.from({ length: 200 }, () => new Mesh()))
  await assert.rejects(preloadDraws(scene, new PerspectiveCamera(), async () => { throw Error('GPU lost') }, assert.fail), /GPU lost/)
  assert.equal(scene.userData.nothingHidden, false)
  assert.ok(scene.children.every(mesh => mesh.frustumCulled && mesh.layers.mask === 1))
})

test('the first view and turns along the walk warm up without preparing distant, unseen rooms', async () => {
  const scene = new Scene(), camera = new PerspectiveCamera(70, 1, .1, 80), shape = new BoxGeometry(.3, .3, .3)
  scene.userData.preloadRoute = [{ x: 0, z: 0 }, { x: 0, z: -3 }]
  camera.position.set(0, 1.45, 0)
  const at = (x, y, z) => {
    const mesh = new Mesh(shape)
    mesh.position.set(x, y, z)
    scene.add(mesh)
    return mesh
  }
  const sign = at(0, 2, -21), behind = at(0, 1, 2), room = at(0, 1, 9), upper = at(0, 9, 1)
  const copies = new InstancedMesh(shape, sign.material, 1)
  copies.setMatrixAt(0, new Matrix4().makeTranslation(2.7, 1.45, -3))
  scene.add(copies)
  const sky = at(0, 30, 1)
  sky.frustumCulled = false
  const drawn = []
  await preloadDraws(scene, camera, async () => {
    for (const one of scene.children) if (one.layers.test(camera.layers)) drawn.push(one)
  }, () => {})
  assert.deepEqual(drawn.map(one => one.id), [sign, behind, copies, sky].map(one => one.id))
  assert.equal(room.layers.mask, 1)
  assert.equal(upper.frustumCulled, true)
  assert.equal(sky.frustumCulled, false)
})

test('preload sends each decoded map once while leaving render targets and pending images alone', async () => {
  const map = new Texture({ width: 10 }), unseen = new Texture({ width: 10 }), pending = new Texture()
  const target = new WebGLRenderTarget(2, 2)
  map.needsUpdate = unseen.needsUpdate = pending.needsUpdate = target.texture.needsUpdate = true
  const materials = [
    new MeshStandardMaterial({ map, emissiveMap: map, bumpMap: pending }),
    new MeshStandardMaterial({ normalMap: map, map: target.texture }),
    new MeshStandardMaterial({ map: unseen, visible: false }),
  ]
  const sent = []
  await preloadPictures(materials, picture => sent.push(picture))
  assert.deepEqual(sent, [map])
  target.dispose()
})

test('a crew outside the first view cannot incur a full synchronous first draw on turning', async () => {
  const scene = new Scene(), camera = new PerspectiveCamera()
  scene.userData.preloadRoute = [{ x: 0, z: 0 }]
  const crew = new Group(), mesh = new Mesh(new BoxGeometry()), prop = new Mesh(mesh.geometry)
  crew.userData.drawTogether = true
  crew.position.z = prop.position.z = 7
  crew.add(mesh)
  scene.add(crew, prop)
  let count = 0
  await preloadDraws(scene, camera, async () => {
    assert.ok(camera.layers.test(mesh.layers))
    assert.ok(!camera.layers.test(prop.layers))
    count++
  }, () => {})
  assert.equal(count, 1)
  assert.equal(prop.layers.mask, 1)
})

test('preload defers a covered room but keeps turns, gaps and the wall itself', async () => {
  const scene = new Scene(), camera = new PerspectiveCamera(70, 1, .035, 80)
  camera.position.y = 1.45
  scene.userData.preloadRoute = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -4 }]
  const box = (x, z, size) => {
    const mesh = new Mesh(new BoxGeometry(size, size, .1))
    mesh.position.set(x, 1.45, z)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
    scene.add(mesh)
    return mesh
  }
  const wall = box(0, -4, 3), door = box(0, -5, .4), room = box(0, -10, .5), sign = box(6, -10, .5)
  const sent = new Set()
  await preloadDraws(scene, camera, async () => {
    for (const mesh of scene.children) if (mesh.layers.test(camera.layers)) sent.add(mesh)
  }, () => {})
  assert.deepEqual([...sent], [wall, door, sign])
  assert.ok(room.layers.test(camera.layers))
  assert.ok(room.frustumCulled)
})
