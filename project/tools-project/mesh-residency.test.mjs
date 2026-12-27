// Run with: node --experimental-strip-types --test tools-project/mesh-residency.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import * as T from 'three'
import { meshResidency } from '../../engine/phone-start.ts'

function mesh(scene, edit) {
  const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial())
  edit?.(m.geometry)
  let freed = 0
  m.geometry.addEventListener('dispose', () => freed++)
  scene.add(m)
  return { m, freed: () => freed }
}

test('past the limit the meshes out of view longest come off the card', () => {
  const scene = new T.Scene(), forgotten = []
  const old = mesh(scene), older = mesh(scene), inView = mesh(scene)
  const keep = meshResidency(1, m => forgotten.push(m))
  keep.saw(older.m, 0)
  keep.saw(old.m, 1000)
  keep.saw(inView.m, 9000)
  assert.equal(keep.sweep(scene, 9000), 2)
  assert.deepEqual([older.freed(), old.freed(), inView.freed()], [1, 1, 0])
  assert.deepEqual(forgotten, [older.m, old.m])
  assert.equal(scene.userData.heldMeshes, 1)
})

test('under the limit nothing comes off, however long it is out of view', () => {
  const scene = new T.Scene(), a = mesh(scene), b = mesh(scene)
  const keep = meshResidency(2)
  keep.saw(a.m, 0)
  keep.saw(b.m, 0)
  assert.equal(keep.sweep(scene, 600000), 0)
  assert.equal(a.freed() + b.freed(), 0)
})

test('a mesh just out of view stays for three seconds', () => {
  const scene = new T.Scene(), a = mesh(scene), b = mesh(scene)
  const keep = meshResidency(1)
  keep.saw(a.m, 0)
  keep.saw(b.m, 2000)
  assert.equal(keep.sweep(scene, 2500), 0)
  assert.equal(keep.sweep(scene, 3500), 1)
  assert.equal(a.freed(), 1)
})

test('meshes that cannot be sent again stay on the card', () => {
  const scene = new T.Scene()
  const emptied = mesh(scene, g => { g.attributes.uv.array = new Float32Array(0) })
  const live = mesh(scene, g => { g.userData.live = true })
  const first = mesh(scene), second = mesh(scene, g => g.setAttribute('position', first.m.geometry.attributes.position))
  const keep = meshResidency(0)
  for (const { m } of [emptied, live, first, second]) keep.saw(m, 0)
  assert.equal(keep.sweep(scene, 10000), 0)
  assert.equal(emptied.freed() + live.freed() + first.freed() + second.freed(), 0)
})

test('taking a mesh off moves the frame number on', () => {
  const scene = new T.Scene(), a = mesh(scene)
  const keep = meshResidency(0), renderer = { info: { render: { frame: 7 } } }
  keep.saw(a.m, 0)
  keep.sweep(scene, 5000, renderer)
  assert.equal(renderer.info.render.frame, 8)
})

test('well past the limit, meshes out of view go at once', () => {
  const scene = new T.Scene(), all = Array.from({ length: 300 }, () => mesh(scene))
  const keep = meshResidency(100)
  for (const one of all) keep.saw(one.m, 0)
  // The last 50 are still in view a moment later.
  for (const one of all.slice(250)) keep.saw(one.m, 500)
  keep.sweep(scene, 500)
  assert.equal(scene.userData.heldMeshes, 100)
  assert.ok(all.slice(250).every(one => one.freed() === 0))
})

test('with a camera the farthest meshes come off first', () => {
  const scene = new T.Scene(), near = mesh(scene), far = mesh(scene), camera = new T.PerspectiveCamera()
  near.m.position.x = 3
  far.m.position.x = 60
  for (const one of [near, far]) one.m.geometry.computeBoundingSphere()
  scene.updateMatrixWorld(true)
  const keep = meshResidency(1)
  keep.saw(near.m, 0)
  keep.saw(far.m, 1000)
  keep.sweep(scene, 9000, undefined, camera)
  assert.deepEqual([near.freed(), far.freed()], [0, 1])
})

test('a mesh that was looked at but never sent does not count as held', () => {
  const scene = new T.Scene(), sent = mesh(scene), behind = Array.from({ length: 50 }, () => mesh(scene))
  const keep = meshResidency(1)
  keep.saw(sent.m, 0)
  for (const one of behind) keep.saw(one.m, 0, false)
  assert.equal(keep.sweep(scene, 9000), 0)
  assert.equal(scene.userData.heldMeshes, 1)
  assert.equal(sent.freed(), 0)
})

test('a shape that left the street is not kept in memory', async () => {
  setFlagsFromString('--expose-gc')
  const clean = runInNewContext('gc'), residency = meshResidency(10), scene = new T.Scene()
  const walkPast = () => {
    const mesh = new T.Mesh(new T.BoxGeometry())
    residency.saw(mesh, 0)
    residency.sweep(scene, 0)
    mesh.geometry.dispose()
    return new WeakRef(mesh.geometry.attributes.position)
  }
  const gone = walkPast()
  for (let i = 0; i < 5 && gone.deref(); i++) { await new Promise(resolve => setTimeout(resolve, 20)); clean() }
  assert.equal(gone.deref(), undefined)
})
