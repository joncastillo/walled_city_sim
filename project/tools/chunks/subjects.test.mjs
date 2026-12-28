import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { tag } from '../../../engine/tag.ts'
import { exportWorld } from './page.ts'
import { catalogue, faceIndex } from './subjects.ts'

const save = async () => {}

test('inspection follows merged collision faces and excludes private references and nonblocking surfaces', async () => {
  const scene = new T.Scene(), plane = new T.PlaneGeometry(1, 1)
  const paint = new T.MeshStandardMaterial(), glass = new T.MeshStandardMaterial()
  glass.userData.chunkNoCollision = true
  const label = new T.Mesh(plane, paint)
  label.userData.docs = [[1, 'first', new T.Vector3(), ['private-file.jpg']], [2, 'second', new T.Vector3()]]
  const group = tag(new T.Group(), 'second')
  group.add(new T.Mesh(plane, paint))
  scene.add(tag(new T.Mesh(plane, glass), 'skip'), label, group, new T.Mesh(plane, paint), tag(new T.Mesh(plane, paint), 'first'))
  const before = await exportWorld(scene, { cell: 8, save, read: id => id === 'first' ? {
    title: 'Public heading', triggered: [{ text: 'Read me' }], narrations: [{ text: 'Detail' }, { text: 'Read me' }],
  } : undefined })
  assert.deepEqual(before.chunks[0].inspect, [0, 1, 0, 1, 4, 1, 6, 8, 0])
  assert.deepEqual(before.objects.map(item => item.id), ['first', 'second'])
  assert.deepEqual(before.objects[0], { id: 'first', title: 'Public heading', caption: 'Read me\n\nDetail' })
  assert.doesNotMatch(JSON.stringify(before), /private-file|skip/)
  scene.traverse(node => { node.userData = {} })
  const after = await exportWorld(scene, { cell: 8, save })
  assert.equal(after.chunks[0].inspect, undefined)
  assert.equal(before.chunks[0].file, after.chunks[0].file, 'labels never change geometry or cached content names')
})

test('a drawing range starts inside an older batch and invalid triangles do not shift later targets', () => {
  const { number, objects } = catalogue(), faces = faceIndex(number)
  const subjects = [[4, 'before'], [6, 'a'], [8, 'b'], [12, 'after']]
  faces.add([{ start: 15, count: 9, subjects }, { start: 0, count: 3, subjects: 'bad?key' }],
    Uint32Array.of(0, 1, 2, 3, 3, 4, 5, 6, 7, 8, 9, 10))
  faces.add([{ start: 0, count: 3, subjects: 'a' }], Uint32Array.of(3, 2, 1))
  assert.deepEqual(faces.ranges, [0, 1, 0, 1, 2, 1, 3, 4, 0])
  assert.deepEqual(objects.map(item => item.id), ['a', 'b'])
})

test('instances reuse a single catalogue entry across cells and obey the export boundary', async () => {
  const post = new T.PlaneGeometry(1, 1), paint = new T.MeshStandardMaterial()
  const copies = tag(new T.InstancedMesh(post, paint, 2), 'sign')
  copies.setMatrixAt(0, new T.Matrix4().makeTranslation(3, 0, 0))
  copies.setMatrixAt(1, new T.Matrix4().makeTranslation(10, 0, 0))
  const far = tag(new T.Mesh(post, paint), 'out-of-range')
  far.position.x = 50
  const seen = await exportWorld(new T.Scene().add(copies, far), { cell: 8, save, around: { x: 0, z: 0, radius: 12 } })
  assert.deepEqual(seen.objects.map(item => item.id), ['sign'])
  assert.deepEqual(seen.chunks.map(entry => entry.inspect), [[0, 2, 0], [0, 2, 0]])
})
