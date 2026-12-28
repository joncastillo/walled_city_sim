import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { clearSalonDoor } from '../engine/salon-door.ts'

const shop = { x: -5.35, z: -2.03, width: 3.75 }
const stain = (w, h, z) => {
  const mark = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ transparent: true, side: T.DoubleSide }))
  mark.userData.doc = 'shop-damp'
  mark.position.set(-1.612, 1.4, z)
  mark.rotation.y = -Math.PI / 2
  mark.updateMatrixWorld()
  return mark
}
const hits = (mesh, y, z) =>
  new T.Raycaster(new T.Vector3(-2, y, z), new T.Vector3(1, 0, 0)).intersectObject(mesh)

test('the door cuts only the floating part of a stain, preserving the original wall and lintel UVs', () => {
  const mark = stain(2.8, 2.2, -1.15)
  mark.rotateZ(.14)
  mark.updateMatrixWorld()
  const solid = [[1.6, -.56], [1.34, -1.8], [2.14, -1.22]]
  const uv = solid.map(([y, z]) => hits(mark, y, z)[0].uv)
  assert.ok(hits(mark, 1.6, -1.15).length)
  clearSalonDoor(mark, shop)
  for (const z of [-1.54, -1.15, -.76]) for (const y of [.52, 1.25, 2.04]) assert.equal(hits(mark, y, z).length, 0)
  solid.forEach(([y, z], i) => assert.ok(uv[i].distanceTo(hits(mark, y, z)[0].uv) < 1e-6))
})

test('a prebuilt mark inside the opening goes away without removing the door or the opposite wall', () => {
  const root = new T.Group(), mark = stain(.4, .3, -1.15), door = stain(1, 2, -1.15), wall = stain(1, 2, -1.15)
  mark.geometry.applyMatrix4(mark.matrixWorld)
  mark.position.setScalar(0)
  mark.rotation.set(0, 0, 0)
  mark.userData = { docs: [[2, 'shop-damp', new T.Vector3()]] }
  door.userData.doc = 'shop-salon-front'
  wall.position.x = -5
  root.add(mark, door, wall)
  clearSalonDoor(root, shop)
  assert.equal(mark.visible, false)
  assert.equal(mark.layers.mask, 0)
  assert.ok(door.visible && wall.visible)
  assert.equal(door.geometry.index.count, 6)
  assert.equal(wall.geometry.index.count, 6)
})
