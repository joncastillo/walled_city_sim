import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, PerspectiveCamera } from 'three'
import { webgpuArrivals } from '../../engine/webgpu-arrivals.ts'
import { drawsTogether } from '../../engine/entities.ts'

test('protected street pieces stay visible to culling but respect the WebGPU preparation budget', async t => {
  let time = 0, calls = 0
  t.mock.method(performance, 'now', () => time)
  const gpu = { info: { frame: 1 }, _createObjectPipeline() {} }
  const queue = webgpuArrivals(gpu)
  const wall = new Mesh(), sign = new Mesh(), root = new Group().add(wall, sign)
  root.userData.keepDrawn = true
  const prepare = () => {
    assert.equal(gpu._handleObjectFunction, gpu._createObjectPipeline)
    calls++
    time += 6
  }
  queue.play()
  queue.budget(1)
  assert.equal(drawsTogether(wall), true)
  assert.equal(queue.may(wall, wall.material, prepare), false)
  assert.equal(queue.may(sign, sign.material, prepare), false)
  assert.equal(calls, 1)
  assert.equal(queue.waits(root), true)
  await new Promise(setImmediate)
  gpu.info.frame++
  assert.equal(queue.may(wall, wall.material, prepare), true)
  assert.equal(queue.may(sign, sign.material, prepare), false)
  await new Promise(setImmediate)
  assert.equal(queue.may(sign, sign.material, prepare), true)
  assert.equal(calls, 2)
  time += 201
  assert.equal(queue.waits(root), false)
})

test('turning to reveal another mesh does not restore boxes over a settled street piece', async t => {
  let time = 0
  t.mock.method(performance, 'now', () => time)
  const gpu = { info: { frame: 1 }, _createObjectPipeline() {} }
  const queue = webgpuArrivals(gpu)
  const wall = new Mesh(), sign = new Mesh(), root = new Group().add(wall, sign)
  root.userData.keepDrawn = true
  assert.equal(queue.may(wall, wall.material, assert.fail), true)
  assert.equal(queue.drawn(wall, wall.material), true)
  assert.equal(queue.drawn(wall, sign.material), false)
  queue.play()
  assert.equal(queue.waits(root), false)
  queue.budget(0)
  assert.equal(queue.may(sign, sign.material, assert.fail), false)
  assert.equal(queue.waits(root), false)

  // A new copy after unloading still needs its initial cover.
  const copy = root.clone()
  assert.equal(queue.waits(copy), false)
  const front = copy.children[0]
  queue.budget(1)
  assert.equal(queue.may(front, front.material, () => {}), false)
  assert.equal(queue.waits(copy), true)
  await new Promise(setImmediate)
  time += 300
  assert.equal(queue.may(front, front.material, assert.fail), true)
  assert.equal(queue.waits(copy), false)
  queue.budget(0)
  const back = copy.children[1]
  assert.equal(queue.may(back, back.material, assert.fail), false)
  assert.equal(queue.waits(copy), false)
})

test('a shader needed only in a reflection does not bring back boxes in the main view', () => {
  const queue = webgpuArrivals({ info: { frame: 1 } })
  const back = new Mesh(), salon = new Group().add(back)
  queue.play()
  queue.budget(0)
  assert.equal(queue.may(back, back.material, assert.fail, true), false)
  assert.equal(queue.waits(salon), false)
  assert.equal(queue.may(back, back.material, assert.fail), false)
  assert.equal(queue.waits(salon), true)
})

test('the first solid surface retires the whole piece of boxes until it leaves the scene', () => {
  const queue = webgpuArrivals({ info: { frame: 1 } })
  const chair = new Mesh(), back = new Mesh(), glass = new Mesh()
  const piece = new Group().add(chair, back, glass)
  glass.material.transparent = true
  assert.equal(queue.may(glass, glass.material, assert.fail), true)
  assert.equal(queue.may(chair, chair.material, assert.fail, true), true)
  queue.play()
  queue.budget(0)
  assert.equal(queue.may(back, back.material, assert.fail), false)
  assert.equal(queue.waits(piece), true)
  assert.equal(queue.may(chair, chair.material, assert.fail), true)
  assert.equal(queue.waits(piece), false)
  assert.equal(queue.may(back, back.material, assert.fail), false)
  assert.equal(queue.waits(piece), false)
  const replacement = new Group().add(back)
  assert.equal(queue.may(back, back.material, assert.fail), false)
  assert.equal(queue.waits(replacement), true)
})

test('startup, characters and grouped props are still drawn together', () => {
  const queue = webgpuArrivals({ info: { frame: 1 } })
  const first = new Mesh()
  assert.equal(queue.may(first, first.material, assert.fail), true)
  queue.play()
  for (const data of [{ entity: { kind: 'person' } }, { entity: { kind: 'animal', name: 'rat' } }, { drawTogether: true }]) {
    const mesh = new Mesh(), parent = new Group().add(mesh)
    parent.userData = data
    assert.equal(queue.may(mesh, mesh.material, assert.fail), true)
  }
})

test('a failed pipeline stays hidden during the retry delay and can then draw', async t => {
  let time = 0
  t.mock.method(performance, 'now', () => time)
  const warn = t.mock.method(console, 'warn', () => {})
  const gpu = { info: { frame: 1 }, _createObjectPipeline() {} }
  const queue = webgpuArrivals(gpu)
  const mesh = new Mesh()
  queue.play()
  const submit = prepare => queue.may(mesh, mesh.material, prepare)
  assert.equal(submit(() => {
    gpu._compilationPromises.push(Promise.reject(new Error('driver failure')))
  }), false)
  await new Promise(setImmediate)
  assert.equal(warn.mock.callCount(), 1)
  time = 999
  assert.equal(submit(assert.fail), false)
  time = 1001
  gpu.info.frame++
  const retry = t.mock.fn()
  assert.equal(submit(retry), false)
  await new Promise(setImmediate)
  assert.equal(retry.mock.callCount(), 1)
  assert.equal(submit(assert.fail), true)
})

test('protected pieces catch up only when the camera is still', () => {
  const queue = webgpuArrivals({ info: { frame: 1 } }), camera = new PerspectiveCamera()
  queue.budget(1, camera, 0)
  assert.equal(queue.structureMs, 1)
  queue.budget(1, camera, 350)
  assert.equal(queue.structureMs, 5)
  camera.position.x += .05
  queue.budget(1, camera, 400)
  assert.equal(queue.structureMs, 1)
  camera.rotateY(.1)
  queue.budget(1, camera, 800)
  assert.equal(queue.structureMs, 1)
  queue.budget(6, camera, 1300)
  assert.equal(queue.structureMs, 6)
})

test('only protected pieces can spend the rest of the shared allowance during a pause', t => {
  let time = 0, calls = 0
  t.mock.method(performance, 'now', () => time)
  const queue = webgpuArrivals({ info: { frame: 1 }, _createObjectPipeline() {} })
  const camera = new PerspectiveCamera()
  queue.play()
  queue.budget(1, camera, 0)
  queue.budget(1, camera, 400)
  function submit(protectedArea, cost) {
    const part = new Group()
    part.userData.keepDrawn = protectedArea
    queue.may(part, {}, () => {
      calls++
      time += cost
    })
  }
  submit(false, 1)
  submit(false, 1)
  assert.equal(calls, 1)
  submit(true, 4)
  submit(true, 1)
  assert.equal(calls, 2)
})
