import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { mergeStatic, batchCopy } from '../../engine/static-batch.ts'

test('mixed static batches preserve tap order, normals and UVs without expanding vertices', () => {
  const box = new T.BoxGeometry(), flat = new T.PlaneGeometry().toNonIndexed()
  const merged = mergeStatic([box, flat, box])
  assert.equal(merged.attributes.position.count, 54)
  assert.ok(merged.index.array instanceof Uint16Array)
  const expanded = merged.toNonIndexed()
  for (const key of ['position', 'normal', 'uv']) {
    const a = [...box.toNonIndexed().attributes[key].array]
    assert.deepEqual([...expanded.attributes[key].array], [...a, ...flat.attributes[key].array, ...a])
  }
  assert.equal(mergeStatic([flat, flat]).index, null)
})

test('large batches use 32-bit indices', () => {
  const grid = new T.PlaneGeometry(1, 1, 255, 255)
  const merged = mergeStatic([grid, new T.PlaneGeometry()])
  assert.ok(merged.index.array instanceof Uint32Array)
  assert.deepEqual([...merged.index.array.slice(-6)], [...new T.PlaneGeometry().index.array].map(i => i + 65536))
})

test('packing a street group early retains shared buffers and picking data', async () => {
  const { releaseGeometry } = await import('../../engine/release-geometry.ts')
  const group = new T.Group(), g = new T.BoxGeometry()
  const { position, normal, uv } = g.attributes
  const other = g.clone().setAttribute('normal', normal)
  group.add(new T.Mesh(g), new T.Mesh(other))
  releaseGeometry(group)
  releaseGeometry(group)
  assert.equal(g.attributes.position, position)
  assert.equal(g.attributes.normal, other.attributes.normal)
  assert.deepEqual(g.attributes.normal.array, Int16Array.from(normal.array, v => Math.round(v * 32767)))
  assert.deepEqual(g.attributes.uv.array, Uint16Array.from(uv.array, T.DataUtils.toHalfFloat))
  g.attributes.uv.onUploadCallback()
  assert.equal(g.attributes.uv.array.length, 0)
  assert.ok(position.array.length && g.index.array.length)
})

test('High drops only what the card holds of merged meshes', async () => {
  const { dropSentBatches } = await import('../../engine/release-geometry.ts')
  const root = new T.Group(), [merged, single, live] = [0, 0, 0].map(() => new T.Mesh(new T.BoxGeometry()))
  merged.userData.partsOwner = merged.uuid
  live.userData.partsOwner = live.uuid
  live.geometry.userData.live = true
  root.add(merged, single, live)
  const { normal, uv, position } = merged.geometry.attributes, before = normal.array
  dropSentBatches(root)
  assert.equal(normal.array, before)
  for (const mesh of [merged, single, live]) for (const attribute of Object.values(mesh.geometry.attributes)) attribute.onUploadCallback()
  assert.equal(normal.array.length + uv.array.length, 0)
  assert.ok(normal.count === 24 && position.array.length && merged.geometry.index.array.length)
  for (const mesh of [single, live]) assert.ok(mesh.geometry.attributes.normal.array.length)
})

test('offscreen batches return after the pass and reappear on a camera turn', async () => {
  const { batchVisibility } = await import('../../engine/batch-visibility.ts')
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .05, 70)
  const pipe = new T.Mesh(new T.CylinderGeometry(.05, .05, 20, 80))
  pipe.userData.partsOwner = pipe.uuid
  pipe.position.set(5, 0, -2)
  scene.add(pipe)
  scene.updateMatrixWorld()
  const view = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  assert.ok(view.intersectsObject(pipe))
  batchVisibility(scene)
  const pass = () => scene.onBeforeRender(null, scene, camera)
  pass()
  assert.equal(pipe.visible, false)
  scene.onAfterRender()
  assert.equal(pipe.visible, true)
  camera.lookAt(pipe.position)
  camera.updateMatrixWorld()
  pass()
  assert.equal(pipe.visible, true)
  scene.onAfterRender()
  pipe.visible = false
  pass()
  scene.onAfterRender()
  assert.equal(pipe.visible, false)
})

test('solid walls hide only fully covered objects and preserve the doorway', async () => {
  const { batchVisibility, rememberWalls } = await import('../../engine/batch-visibility.ts')
  const scene = new T.Scene(), shell = new T.Group(), camera = new T.PerspectiveCamera(80,1,.035,70)
  scene.add(shell)
  const wall = new T.Mesh(new T.BoxGeometry(2,4,.2),new T.MeshLambertMaterial())
  wall.position.set(-1,0,-3)
  shell.add(wall)
  const parcel = new T.Mesh(new T.BoxGeometry(.5,.5,.5))
  parcel.position.set(-1,0,-6)
  scene.add(parcel)
  rememberWalls(scene,shell)
  batchVisibility(scene)
  function visible(x,z) {
    parcel.position.set(x,0,z)
    scene.updateMatrixWorld()
    scene.onBeforeRender(null,scene,camera)
    const drawn = parcel.visible
    scene.onAfterRender()
    return drawn
  }
  assert.equal(visible(-1,-6),false)
  assert.equal(visible(-.1,-6),true)
  assert.equal(visible(1,-6),true)
  assert.equal(visible(-1,-2),true)
  camera.position.x = 3
  camera.updateMatrixWorld()
  assert.equal(visible(-1,-6),true)
})

test('a finished shape merges with a new one, and stays as it was', async () => {
  const { releaseGeometry } = await import('../../engine/release-geometry.ts')
  const done = new T.BoxGeometry(), fresh = new T.BoxGeometry(), plain = [...fresh.attributes.normal.array]
  releaseGeometry(new T.Group().add(new T.Mesh(done)))
  assert.ok(done.attributes.normal.array instanceof Int16Array)
  const merged = mergeStatic([done, fresh])
  assert.deepEqual([...merged.attributes.normal.array].map(v => +v.toFixed(3) + 0), [...plain, ...plain].map(v => v + 0))
  assert.ok(done.attributes.normal.array instanceof Int16Array)
})

test('a temporary batch can move normals and tangents without rebuilding or damaging its template', () => {
  const source = new T.BoxGeometry(3, 1, .25)
  source.computeTangents()
  source.clone = () => assert.fail('a template must not be rebuilt')
  const before = [...source.attributes.position.array]
  const move = new T.Matrix4().makeRotationZ(.8).scale(new T.Vector3(2, 1, .5)).setPosition(20, 10, 2)
  const expected = new T.BufferGeometry().copy(source).applyMatrix4(move)
  const copy = batchCopy(source).applyMatrix4(move)
  assert.equal(copy.index, source.index)
  assert.equal(copy.attributes.uv, source.attributes.uv)
  for (const name of ['position', 'normal', 'tangent']) {
    assert.notEqual(copy.attributes[name].array.buffer, source.attributes[name].array.buffer)
    assert.deepEqual(copy.attributes[name].array, expected.attributes[name].array)
  }
  const merged = mergeStatic([copy, source])
  assert.equal(merged.attributes.uv.count, source.attributes.uv.count * 2)
  assert.deepEqual([...source.attributes.position.array], before)
  assert.notEqual(merged.index.array.buffer, source.index.array.buffer)
})

test('interleaved positions and normals stay together and the source stays put', () => {
  const data = new T.InterleavedBuffer(new Float32Array([1, 2, 3, 1, 0, 0]), 6)
  const g = new T.BufferGeometry()
    .setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
    .setAttribute('normal', new T.InterleavedBufferAttribute(data, 3, 3))
  const { position, normal } = batchCopy(g).translate(4, 5, 6).attributes
  assert.equal(position.data, normal.data)
  assert.deepEqual([...position.array], [5, 7, 9, 1, 0, 0])
  assert.deepEqual([...data.array], [1, 2, 3, 1, 0, 0])
})

test('a mixed batch retains relative morph targets and keeps the source indices', () => {
  const a = new T.PlaneGeometry(), b = new T.PlaneGeometry().toNonIndexed()
  for (const g of [a, b]) {
    g.morphAttributes.position = [g.attributes.position.clone()]
    g.morphTargetsRelative = true
  }
  const merged = mergeStatic([batchCopy(a), b])
  assert.ok(a.index)
  assert.equal(merged.morphTargetsRelative, true)
  assert.deepEqual(merged.morphAttributes.position[0].array, merged.attributes.position.array)
})

test('street weigh-ins count shared lists, material arrays and shared images once', async () => {
  const { sceneWeight } = await import('../../engine/debug-trail.ts')
  const group = new T.Group(), photo = { width: 1024, height: 256 }
  const material = new T.MeshStandardMaterial({ map: new T.Texture(photo) })
  const second = new T.MeshBasicMaterial({ map: new T.Texture(photo) })
  const g = new T.BufferGeometry(), data = new T.InterleavedBuffer(new Float32Array(262144), 8)
  g.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
  g.setAttribute('normal', new T.InterleavedBufferAttribute(data, 3, 3))
  g.setIndex(new T.BufferAttribute(new Uint32Array(262144), 1))
  group.add(new T.Mesh(g, [material, second]), new T.Mesh(g, second))
  assert.deepEqual(sceneWeight(group), { meshes: 2, meshMB: 2, pictureMB: 1, paintedMB: 0 })
})

async function objectKit() {
  const { build } = await import('esbuild')
  const { fileURLToPath } = await import('node:url')
  const { outputFiles } = await build({ write: false, bundle: true, format: 'esm', stdin: {
    resolveDir: fileURLToPath(new URL('../../engine/', import.meta.url)),
    contents: "export { Group, BoxGeometry, Mesh } from 'three'; export * from './objects'; export * from './tag'; export * from './free-memory'"
  } })
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
}

test('early and late merges agree on every axis, including equal sides, UVs and tap names', async () => {
  const { Group, Mesh, box, batch, docAt, freeAtOnce } = await objectKit()
  freeAtOnce()
  const at = [2, 3, 4], shift = Math.abs(Math.sin(2 * 7 + 3 * 13 + 4 * 29))
  for (const size of [[2, 1, 3], [1, 3, 2], [3, 2, 1], [1, 1, 1]]) {
    const group = new Group(), piece = box(group, at, size, '#6291ad')
    const { geometry, material } = piece, { uv, normal, position } = geometry.attributes
    for (let i = 0; i < uv.count; i++) {
      const axes = [0, 1, 2].filter(j => !normal.getComponent(i, j)).sort((a, b) => size[b] - size[a])
      assert.equal(uv.getX(i), Math.fround(position.getComponent(i, axes[0]) / .8 + shift))
      assert.equal(uv.getY(i), Math.fround(position.getComponent(i, axes[1]) / .8 + shift * 3))
    }
    const second = new Group()
    const later = new Mesh(geometry, material)
    later.position.set(...at)
    second.add(later)
    later.userData.doc = piece.userData.doc = 'sign'
    batch(group, true, undefined, true)
    assert.equal(geometry.index.array.length, 36)
    assert.equal(uv.array.length, 48)
    assert.equal(geometry.attributes.color, undefined)
    batch(second, true)
    const [early] = group.children, [late] = second.children
    for (const key of ['position', 'normal', 'uv', 'color'])
      assert.deepEqual(early.geometry.attributes[key].array, late.geometry.attributes[key].array)
    assert.equal(docAt(early, 11), 'sign')
    assert.equal(docAt(late, 11), 'sign')
  }
})

test('stretches keep one draw per name, material and cell without rebaking transforms', async () => {
  const { Group, tag, box, batch, stagedBatches, docAt, docParts, freeAtOnce } = await objectKit()
  freeAtOnce()
  const stages = stagedBatches()
  const group = id => tag(new Group(), id)
  const first = group('sign'), second = group('sign'), separate = group('pipe')
  const left = tag(box(first, [1, 2, 2], [2, 1, 1], '#cf726b'), 'left')
  const right = tag(box(second, [2, 2, 2], [2, 1, 1], '#ff9130'), 'right')
  box(second, [21, 2, 2], [1, 1, 1], '#cf726b')
  box(separate, [1, 2, 2], [1, 1, 1], '#cf726b')
  const fan = new Group()
  fan.userData.live = true
  second.add(fan)
  for (const part of [first, second, separate]) batch(part, true, undefined, true, stages)
  const a = first.children[0], b = second.children[0]
  const want = Object.fromEntries(['position', 'normal', 'uv', 'color'].map(key =>
    [key, [...a.geometry.attributes[key].array, ...b.geometry.attributes[key].array]]))
  assert.equal([...stages.finish()].length, 1)
  assert.deepEqual([first.children.length, second.children.length, separate.children.length], [1, 2, 1])
  assert.equal(fan.parent, second)
  assert.ok(fan.matrixAutoUpdate)
  assert.equal(a.geometry.index.count, 72)
  for (const [key, values] of Object.entries(want)) assert.deepEqual([...a.geometry.attributes[key].array], values)
  assert.equal(docAt(a, 11), 'left')
  assert.equal(docAt(a, 12), 'right')
  assert.deepEqual(docParts(a).map(p => p[2].toArray()), [[1, 2, 2], [2, 2, 2]])
  assert.deepEqual(a.userData.parts.map(p => p.id), [left.uuid, right.uuid])
  for (const source of [left, right]) assert.equal(source.geometry.attributes.uv.array.length, 48)
  assert.equal([...stages.finish()].length, 0)
})

test('different materials, light map coordinates and storeys stay separate across stretches', async () => {
  const { Group, box, batch, stagedBatches } = await objectKit()
  const stages = stagedBatches()
  const parts = []
  for (let i = 0; i < 5; i++) {
    const part = new Group()
    const mesh = box(part, [1, 1, 1], [1, 1, 1], '#7799aa')
    if (i === 1) {
      mesh.material = mesh.material.clone()
      mesh.material.transparent = true
    }
    if (i === 2) mesh.geometry.setAttribute('uv1', mesh.geometry.attributes.uv.clone())
    batch(part, true, () => i === 3 ? '/up' : '/street', true, stages)
    parts.push(part)
  }
  assert.equal([...stages.finish()].length, 1)
  assert.deepEqual(parts.map(p => p.children.length), [1, 1, 1, 1, 0])
})
