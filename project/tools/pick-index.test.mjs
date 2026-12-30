import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { fixedStreetIndex, pickIndex } from '../../engine/pick-index.ts'

// Many small balls in one mesh, as the static batcher makes them.
function merged(balls, seed = 1) {
  const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const one = new T.IcosahedronGeometry(.5, 2).attributes.position, points = []
  for (let b = 0; b < balls; b++) {
    const at = [dice() * 10 - 5, dice() * 4, dice() * 10 - 5]
    for (let i = 0; i < one.count; i++) points.push(one.getX(i) + at[0], one.getY(i) + at[1], one.getZ(i) + at[2])
  }
  const mesh = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(points, 3)))
  mesh.position.set(1, 2, 3)
  mesh.rotation.y = .7
  mesh.updateMatrixWorld()
  mesh.matrixWorldAutoUpdate = false
  mesh.userData.partsOwner = mesh.uuid
  return { mesh, dice }
}
const found = hits => hits.map(hit => [hit.faceIndex, hit.distance])

test('Before a tree is ready and after, a ray finds just what Three finds', () => {
  const { mesh, dice } = merged(260), cast = pickIndex([mesh])
  const rays = Array.from({ length: 80 }, () => new T.Raycaster(new T.Vector3(dice() * 8 - 4, dice() * 6, dice() * 8 - 2),
    new T.Vector3(dice() - .5, dice() - .5, dice() - .5).normalize(), 0, dice() < .5 ? Infinity : 4))
  const right = rays.map(ray => found(ray.intersectObject(mesh)))
  assert.ok(right.flat().length > 40)
  assert.deepEqual(rays.map(ray => found(cast(ray))), right)
  // With null only what those rays asked about is built, and that is this mesh.
  while (cast.buildAhead(null, 5));
  assert.deepEqual(rays.map(ray => found(cast(ray))), right)
})

test('A mesh a ray has asked about is built first, however far away it is', () => {
  const near = merged(30, 2).mesh, far = merged(30, 3).mesh
  far.matrixWorld.setPosition(60, 0, 0)
  let now = 0
  const cast = pickIndex([near, far], () => now)
  const ray = new T.Raycaster(new T.Vector3(50, 2, 0), new T.Vector3(1, 0, 0))
  const reads = [], position = far.geometry.attributes.position
  cast(ray)
  // Whoever builds the tree reads the corners of that mesh.
  far.geometry.attributes.position = new Proxy(position, { get: (of, key) => { reads.push(key); return of[key] } })
  now = 1
  cast.buildAhead(new T.Vector3(), 0)
  assert.ok(reads.includes('array'))
})

test('A mesh that changes gets new boxes', () => {
  const { mesh } = merged(30, 5), cast = pickIndex([mesh])
  const down = new T.Raycaster(new T.Vector3(1, 20, 3), new T.Vector3(0, -1, 0))
  cast(down)
  mesh.geometry.attributes.position.array.fill(50)
  mesh.geometry.attributes.position.array.set([-1, 0, -1, 1, 0, -1, 0, 0, 2])
  mesh.geometry.attributes.position.needsUpdate = true
  mesh.geometry.computeBoundingSphere()
  mesh.geometry.computeBoundingBox()
  down.ray.direction.set(0, -1, 0)
  assert.deepEqual(found(cast(down)), found(down.intersectObject(mesh)))
})

test('streaming can clear a mesh between steps of either picking job', () => {
  for (const asked of [false, true]) {
    const { mesh } = merged(80)
    const cast = pickIndex([mesh])
    if (asked) cast(new T.Raycaster(new T.Vector3(1, 20, 3), new T.Vector3(0, -1, 0)))
    assert.equal(cast.buildAhead(asked ? null : mesh.position, 0), true)
    // emptyShapes releases the old mesh. The next frame can have a new index.
    mesh.geometry.attributes = {}
    mesh.geometry.index = null
    const next = pickIndex([])
    assert.equal(next.buildAhead(null, 10), false)
  }
})

test('fixed street partitions match Three through uneven and overlapping groups', () => {
  const shape = new T.BoxGeometry(), finish = new T.MeshBasicMaterial()
  const meshes = Array.from({ length: 300 }, (_, i) => {
    const mesh = new T.Mesh(shape, finish)
    mesh.position.set(i < 80 ? 0 : i % 13, 0, i === 299 ? -5000 : -i)
    mesh.updateMatrixWorld()
    mesh.matrixWorldAutoUpdate = false
    mesh.userData.partsOwner = mesh.uuid
    return mesh
  })
  const cast = pickIndex(meshes)
  for (let x = 0; x < 13; x++) {
    const ray = new T.Raycaster(new T.Vector3(x + .1, .2, 5), new T.Vector3(0, 0, -1), 0, 250)
    const hits = list => list.map(hit => [hit.object.id, hit.distance])
    assert.deepEqual(hits(cast(ray)), hits(ray.intersectObjects(meshes)))
  }
  const index = fixedStreetIndex()
  const ray = new T.Raycaster(new T.Vector3(.1, .2, 5), new T.Vector3(0, 0, -1))
  const compare = list => {
    const refreshed = pickIndex(list, undefined, index)
    const ids = hits => hits.map(hit => hit.object.id)
    assert.deepEqual(ids(refreshed(ray)), ids(ray.intersectObjects(list)))
  }
  compare(meshes)
  compare(meshes.slice(2))
  meshes[10].position.x = 10
  meshes[10].matrixWorldAutoUpdate = true
  meshes[10].updateMatrixWorld(true)
  meshes[10].matrixWorldAutoUpdate = false
  compare(meshes.slice(2))
  compare(meshes)
})
