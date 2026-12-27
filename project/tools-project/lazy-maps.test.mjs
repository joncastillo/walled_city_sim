// Run with: node --experimental-strip-types --test tools-project/lazy-maps.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'

const row = ([a], w, h, j) => { for (let i = 0; i < w; i++) a[(j * w + i) * 4] = 200 }

test('a tool gets the full picture at once', async () => {
  const { paintedMaps, updatePaintedMaps } = await import('../../engine/lazy-maps.ts?eager')
  const [map] = paintedMaps(1, 64, 32, row)
  assert.deepEqual([map.image.width, map.image.height], [64, 32])
  assert.equal(updatePaintedMaps(new T.Vector3()), 0)
})

test('a game gets a small copy, the full picture nearby and the small copy again far away', async () => {
  const { deferPaintedMaps, paintedMaps, placePaintedMaps, updatePaintedMaps, paintedMapsInfo } = await import('../../engine/lazy-maps.ts?lazy')
  deferPaintedMaps(128)
  const [map] = paintedMaps(1, 256, 128, row)
  assert.deepEqual([map.image.width, map.image.height], [32, 16])
  const scene = new T.Scene(), mesh = new T.Mesh(new T.BoxGeometry(2, 2, 2), new T.MeshStandardMaterial({ map }))
  mesh.position.set(20, 0, 0)
  scene.add(mesh)
  scene.updateMatrixWorld(true)
  placePaintedMaps(scene)
  assert.equal(paintedMapsInfo().placed, 1)
  // Out of range: nothing is painted.
  updatePaintedMaps(new T.Vector3(0, 0, 0), 10, 26)
  assert.equal(map.image.width, 32)
  // Walking in range paints a slice a frame. This clock allows one row each call.
  let calls = 0, clock = 0
  for (let x = 10; map.image.width === 32 && calls < 200; calls++) updatePaintedMaps(new T.Vector3(x = Math.min(13, x + .1), 0, 0), 10, 26, () => clock += 100)
  assert.deepEqual([map.image.width, map.image.height], [128, 64])
  assert.ok(calls > 30, 'painted over many frames')
  assert.equal(map.image.data[0], 200)
  // Far away the small copy returns.
  updatePaintedMaps(new T.Vector3(-30, 0, 0), 10, 26)
  assert.equal(map.image.width, 32)
  // Arriving by a jump finishes the picture in one call.
  updatePaintedMaps(new T.Vector3(19, 0, 0), 10, 26)
  assert.equal(map.image.width, 128)
})

test('idle time finishes a far picture without a frame painting it', async () => {
  const { deferPaintedMaps, paintedMaps, placePaintedMaps, updatePaintedMaps, paintWhenIdle } = await import('../../engine/lazy-maps.ts?idle')
  deferPaintedMaps(128)
  const [map] = paintedMaps(1, 256, 128, row)
  const scene = new T.Scene(), mesh = new T.Mesh(new T.BoxGeometry(2, 2, 2), new T.MeshStandardMaterial({ map }))
  mesh.position.set(60, 0, 0)
  scene.add(mesh)
  scene.updateMatrixWorld(true)
  placePaintedMaps(scene)
  updatePaintedMaps(new T.Vector3(0, 0, 0), 10)
  assert.equal(map.image.width, 32)
  // Each idle period here has time for three rows.
  const queue = []
  globalThis.requestIdleCallback = run => queue.push(run)
  paintWhenIdle()
  let periods = 0
  for (; queue.length && periods < 500; periods++) { let left = 5; queue.shift()({ timeRemaining: () => left-- }) }
  delete globalThis.requestIdleCallback
  assert.equal(map.image.width, 128)
  assert.ok(periods > 10, 'painted over many idle periods')
})
