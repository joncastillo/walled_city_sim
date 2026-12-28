import test from 'node:test'
import assert from 'node:assert/strict'
import { followsRoute, firstSteps, routeCoverage } from '../../engine/ready-made/route-coverage.ts'

const start = { x: 0, y: 0, z: 0, faceX: 0, faceZ: -1 }
const walk = (open, height = () => 0) => firstSteps(start, open, height)
function estimate(boxes, views = [start]) {
  const file = new Int16Array(boxes.flatMap(box => [...box.map(n => Math.round(n * 100)), 0, 0]))
  return routeCoverage(file.buffer, boxes.map(box => ({ boxes: 1, box })), views)
}

test('a shopfront gets the rays that would otherwise hit its back room, in either file order', () => {
  const wall = [-3, 0, -2, 3, 4, -1.9], room = [-3, 0, -4, 3, 4, -3.9]
  for (const order of [[wall, room], [room, wall]]) {
    const coverage = estimate(order)
    assert.ok(coverage[order.indexOf(wall)] > 500)
    assert.equal(coverage[order.indexOf(room)], 0)
  }
})

test('yaw and eye height decide what lies in front, even when the camera is looking diagonally', () => {
  const wall = [1.9, 0, -2, 2, 3, -1.8], upper = [1.9, 4, -2, 2, 6, -1.8], back = [-2, 0, 1.9, -1.9, 3, 2]
  const diagonal = { ...start, faceX: Math.SQRT1_2, faceZ: -Math.SQRT1_2 }
  const sees = view => estimate([wall, upper, back], [view])
  assert.ok(sees(diagonal)[0] > 0)
  assert.equal(sees(diagonal)[1], 0)
  assert.equal(sees(diagonal)[2], 0)
  assert.ok(sees({ ...diagonal, eyeY: 5 })[1] > 0)
  assert.ok(sees({ ...diagonal, faceX: -diagonal.faceX, faceZ: -diagonal.faceZ })[2] > 0)
})

test('a window coming into view on the walk gets credit before entry', () => {
  const screen = [-.8, 0, -1, .8, 3, -.9], window = [-.9, 0, -6, .9, 2, -5.9]
  assert.equal(estimate([screen, window])[1], 0)
  const views = walk(() => true)
  assert.deepEqual(views.map(v => v.z), [0, -2, -4, -6])
  assert.ok(estimate([screen, window], views)[1] > 0)
})

test('short samples stop at a door or drop and follow changes in ground level', () => {
  const heights = []
  const views = walk((x, z, radius, y) => {
    heights.push(y)
    assert.equal(radius, .21)
    return z !== -2.25
  }, (x, z, y) => y + .125)
  assert.equal(heights.at(-1), 1)
  assert.equal(views[1].y, 1)
  assert.equal(views.length, 2)
  assert.equal(walk(() => true, () => -2).length, 1)
})

test('the starting order lasts through a short walk, and releases on a turn or a change of floor', () => {
  const here = change => followsRoute(start, { ...start, ...change })
  assert.equal(here({ z: -5.8, x: -.35 }), true)
  assert.equal(here({ z: -8 }), false)
  assert.equal(here({ z: 2 }), false)
  assert.equal(here({ x: 3.5 }), false)
  assert.equal(here({ faceX: 1, faceZ: 0 }), false)
  assert.equal(here({ faceY: .7 }), false)
  assert.equal(here({ y: 3 }), false)
})

test('walls between views get the real foot positions, stopping before a closed door', () => {
  const points = []
  const views = firstSteps(start, (_x, z) => z > -1, (_x, _z, y) => y + .125,
    (x, z, y) => points.push([x, z, y]))
  assert.deepEqual(points, [[0, -.25, .125], [0, -.5, .25], [0, -.75, .375]])
  assert.deepEqual(views, [start])
})
