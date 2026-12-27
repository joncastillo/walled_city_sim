import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { shareShapes } from '../../engine/shared-shapes.ts'
import { gather } from '../../tools/three-patch.ts'

// A still mesh as the static batcher leaves it.
function still(geometry, material, x = 0) {
  const mesh = new T.Mesh(geometry.translate(x, 0, 0), material)
  mesh.userData.partsOwner = mesh.uuid
  mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
  return mesh
}
// The corners of every triangle, in the order they are drawn, with all that is known of each corner.
function corners(geometry, start = 0, count = (geometry.index ?? geometry.attributes.position).count) {
  const out = []
  for (let i = start; i < start + count; i++) {
    const at = geometry.index ? geometry.index.getX(i) : i
    for (const name of Object.keys(geometry.attributes).sort()) {
      const { array, itemSize } = geometry.attributes[name]
      out.push(...array.subarray(at * itemSize, (at + 1) * itemSize))
    }
  }
  return out
}

test('Each mesh keeps its own triangles, in its slice and for taps', () => {
  const scene = new T.Scene(), wood = new T.MeshStandardMaterial(), tin = new T.MeshStandardMaterial()
  const meshes = [
    still(new T.BoxGeometry(1, 1, 1), wood, 1), still(new T.SphereGeometry(1, 8, 6), tin, 3),
    still(new T.BoxGeometry(2, 1, 1).toNonIndexed(), wood, 5),
  ]
  scene.add(...meshes)
  const before = meshes.map(mesh => corners(mesh.geometry))
  const rays = meshes.map((_, i) => new T.Raycaster(new T.Vector3([1, 3, 5][i], .1, 9), new T.Vector3(0, 0, -1)))
  const hits = rays.map(ray => ray.intersectObjects(meshes).map(hit => [hit.object.id, hit.distance, hit.faceIndex]))
  const found = shareShapes(scene)
  assert.deepEqual(found, { meshes: 3, shapes: 1 })
  meshes.forEach((mesh, i) => {
    assert.deepEqual(corners(mesh.slice.shape, mesh.slice.start, mesh.slice.count), before[i])
    assert.deepEqual(corners(mesh.geometry), before[i])
    assert.equal(mesh.boundingSphere, mesh.geometry.boundingSphere)
  })
  assert.deepEqual(rays.map(ray => ray.intersectObjects(meshes).map(hit => [hit.object.id, hit.distance, hit.faceIndex])), hits)
  // Those of one material lie side by side.
  const [a, , b] = meshes.map(mesh => mesh.slice)
  assert.ok(a.start + a.count === b.start || b.start + b.count === a.start)
  assert.equal(a.kin, b.kin)
})

test('What moves, changes or has a draw step of its own is left alone', () => {
  const scene = new T.Scene(), material = new T.MeshBasicMaterial(), box = () => new T.BoxGeometry()
  const moving = new T.Mesh(box(), material), cloth = still(box(), material), own = still(box(), material)
  cloth.geometry.userData.live = true
  own.onBeforeRender = () => {}
  scene.add(moving, cloth, own)
  assert.deepEqual(shareShapes(scene), { meshes: 0, shapes: 0 })
})

test('Different shadows or places in the world never go in one call', () => {
  const scene = new T.Scene(), material = new T.MeshBasicMaterial()
  const plain = still(new T.BoxGeometry(), material), shaded = still(new T.BoxGeometry(), material), moved = still(new T.BoxGeometry(), material)
  shaded.receiveShadow = true
  moved.position.y = 1
  moved.updateMatrix()
  moved.matrixWorld.copy(moved.matrix)
  scene.add(plain, shaded, moved)
  shareShapes(scene)
  assert.equal(new Set([plain, shaded, moved].map(mesh => mesh.slice.kin)).size, 3)
})

// The step that Three.js gets in a finished build. Returns the triangles that go to the card, and where the list goes on.
const gathered = new Function('list', 'first', 'answers', gather +
  '; const last = gatherSlices(list, first, answers); return { last, starts: [..._sliceStarts.slice(0, _slices)], counts: [..._sliceCounts.slice(0, _slices)] }')
function sent(list, first, answers) {
  const { last, starts, counts } = gathered(list, first, answers), { shape } = list[first].object.slice
  return { last, calls: starts.length, corners: starts.flatMap((start, i) => corners(shape, start / shape.index.array.BYTES_PER_ELEMENT, counts[i])) }
}

test('Neighbours in one call bring every triangle of each, in order', () => {
  const scene = new T.Scene(), wood = new T.MeshStandardMaterial(), tin = new T.MeshStandardMaterial()
  const meshes = [1, 3, 5, 7].map((x, i) => still(new T.BoxGeometry(1, 1 + i, 1), i < 3 ? wood : tin, x))
  scene.add(...meshes)
  const before = meshes.map(mesh => corners(mesh.geometry))
  shareShapes(scene)
  for (const order of [[0, 1, 2, 3], [2, 0, 1, 3], [0, 2, 3, 1]]) {
    const list = order.map(i => ({ object: meshes[i], material: meshes[i].material }))
    for (let first = 0; first < list.length;) {
      const { last, corners } = sent(list, first)
      assert.deepEqual(corners, order.slice(first, last + 1).flatMap(i => before[i]))
      first = last + 1
    }
  }
})

test('Of a long mesh only the pieces in sight go to the card', () => {
  const scene = new T.Scene(), wood = new T.MeshStandardMaterial(), parts = [0, 4, 8, 12].map(x => new T.SphereGeometry(.4, 8, 6).translate(x, 0, 0))
  const mesh = still(mergeGeometries(parts), wood)
  scene.add(mesh)
  const all = corners(mesh.geometry)
  shareShapes(scene)
  const { pieces } = mesh.slice
  assert.equal(pieces.ends.at(-1), mesh.slice.count)
  assert.equal(pieces.boxes.length, 4)
  // Every corner lies in the box of its piece.
  const at = new T.Vector3()
  for (let i = 0, piece = 0; i < mesh.slice.count; i++) {
    if (i === pieces.ends[piece]) piece++
    assert.ok(pieces.boxes[piece].containsPoint(at.fromBufferAttribute(mesh.geometry.attributes.position, mesh.geometry.index.getX(i))))
  }
  const list = [{ object: mesh, material: wood }]
  assert.deepEqual(sent(list, 0).corners, all)
  pieces.slot = 2
  const each = all.length / 4, answers = new Uint8Array(24)
  assert.deepEqual(sent(list, 0, answers).corners, all)
  answers[3 * 4] = 1
  assert.deepEqual(sent(list, 0, answers).corners, [...all.slice(0, each), ...all.slice(each * 2)])
  answers.fill(1)
  assert.deepEqual(sent(list, 0, answers).corners, [])
})
