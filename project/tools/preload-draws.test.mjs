import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, Line, Mesh, PerspectiveCamera, PointLight, Points, Scene } from 'three'
import { preloadDraws } from '../../engine/preload-draws.ts'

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
