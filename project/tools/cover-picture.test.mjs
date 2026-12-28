import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { coverPicture } from '../../engine/cover-picture.ts'

// A wall 4 m wide and 3 m high that faces the eye at 0, 1.5, 0 from 5 m away.
const wall = [-2, 0, -5, 2, 0, -5, 2, 3, -5, -2, 0, -5, 2, 3, -5, -2, 3, -5]
const backs = wall.flatMap((_, i) => i % 9 ? [] : [0, 6, 3].flatMap(k => wall.slice(i + k, i + k + 3)))
function look(surfaces, turn = 0) {
  const camera = new T.PerspectiveCamera(68, .5, .035, 70)
  camera.position.set(0, 1.5, 0)
  camera.rotation.y = turn
  camera.updateMatrixWorld()
  const picture = coverPicture(96, 192)
  picture.begin(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements)
  for (const [corners, twoSided] of surfaces) picture.add(corners, twoSided)
  picture.end()
  return (x, y, z, size = .4) => picture.hides(x - size, y - size, z - size, x + size, y + size, z + size)
}

test('what is beside the view is told apart from what only stands behind something', () => {
  const camera = new T.PerspectiveCamera(68, .5, .035, 70), picture = coverPicture(96, 192)
  camera.updateMatrixWorld()
  picture.begin(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements)
  const view = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  for (const spot of [[0, 0, -5], [0, 0, 5], [4, 0, -5], [-4, 0, -5], [0, 6, -5], [0, -6, -5], [1.6, 3, -5], [0, 0, 0]]) {
    const box = new T.Box3().setFromCenterAndSize(new T.Vector3(...spot), new T.Vector3(.4, .8, .2))
    assert.equal(picture.outside(...spot, .2, .4, .1), !view.intersectsBox(box), spot.join())
  }
})

test('a wall hides what is wholly behind it and nothing else', () => {
  const hides = look([[wall, false]])
  assert.ok(hides(0, 1.5, -8))
  // In front of it, reaching through it, beside it, above it and around the eye.
  for (const spot of [[0, 1.5, -3], [0, 1.5, -5], [0, 4.6, -7], [0, 1.5, 0]]) assert.ok(!hides(...spot), spot.join())
  // She turns to its right edge.
  assert.ok(!look([[wall, false]], -.4)(2.4, 1.5, -5.6))
  assert.ok(look([[wall, false]], -.4)(1.6, 1.5, -5.6, .2))
})

test('what is out of the picture is hidden too', () => {
  const hides = look([])
  assert.ok(hides(0, 1.5, 6))
  assert.ok(hides(12, 1.5, -6))
  assert.ok(!hides(0, 1.5, -6))
})

test('the back of a one-sided wall hides nothing', () => {
  assert.ok(!look([[backs, false]])(0, 1.5, -8))
  assert.ok(look([[backs, true]])(0, 1.5, -8))
})

test('two walls side by side hide together, and a gap between them shows', () => {
  const beside = by => wall.map((v, i) => i % 3 ? v : v / 2 + by)
  assert.ok(look([[beside(-1), false], [beside(1), false]])(0, 1.5, -8))
  assert.ok(!look([[beside(-1.1), false], [beside(1.1), false]])(0, 1.5, -8))
})

test('a wall that passes the eye still hides what is behind it', () => {
  // Along the left side of her, from 5 m behind to 20 m ahead.
  const side = [-1, 0, 5, -1, 0, -20, -1, 3, -20, -1, 0, 5, -1, 3, -20, -1, 3, 5]
  assert.ok(look([[side, true]], .6)(-4, 1.5, -5))
  assert.ok(!look([[side, true]], .1)(-.4, 1.5, -5))
})

test('it never hides a point that can be seen, from many places', () => {
  let seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let round = 0; round < 60; round++) {
    const turn = random() * 1.4 - .7, hides = look([[wall, false]], turn)
    for (let i = 0; i < 40; i++) {
      const x = random() * 8 - 4, y = random() * 5 - 1, z = -random() * 12, size = .05 + random() * .4
      if (!hides(x, y, z, size)) continue
      const camera = new T.PerspectiveCamera(68, .5, .035, 70)
      camera.position.set(0, 1.5, 0); camera.rotation.y = turn; camera.updateMatrixWorld()
      for (let k = 0; k < 8; k++) {
        const point = new T.Vector3(x + (k & 1 ? size : -size), y + (k & 2 ? size : -size), z + (k & 4 ? size : -size)), on = point.clone().project(camera)
        if (point.z > -.04 || Math.abs(on.x) > 1 || Math.abs(on.y) > 1 || on.z > 1) continue
        const share = 5 / -point.z, px = point.x * share, py = 1.5 + (point.y - 1.5) * share
        assert.ok(share < 1 && px > -2 && px < 2 && py > 0 && py < 3, [x, y, z, size, turn].join())
      }
    }
  }
})
