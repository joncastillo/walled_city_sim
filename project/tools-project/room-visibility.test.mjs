import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {batchVisibility,registerRoom} from '../../engine/batch-visibility.ts'

const box = (a,b) => new T.Box3(new T.Vector3(...a),new T.Vector3(...b))
const walls = box([-2,-2,-2],[2,2,2])
const door = box([-.5,-1,-2],[.5,1,-2])
const sky = box([-.4,2,-.4],[.4,2,.4])

test('a room keeps door and skylight views, restores meshes and releases at thresholds', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(90,1,.035,70)
  const remove = registerRoom(scene,walls,[door,sky])
  const meshes = [[0,0,-4],[2,0,-4],[0,4,0],[2,4,0],[1,0,-1.5],[1,0,-4]].map(p=>{
    const m = new T.Mesh(new T.BoxGeometry(.25,.25,.25))
    m.position.set(...p)
    scene.add(m)
    return m
  })
  scene.updateMatrixWorld()
  batchVisibility(scene,camera)
  const draw = () => {
    camera.updateMatrixWorld()
    scene.onBeforeRender(null,scene,camera)
    const visible = meshes.map(m=>m.visible)
    scene.onAfterRender(null,scene,camera)
    assert.ok(meshes.every(m=>m.visible))
    return visible
  }
  assert.deepEqual(draw(),[true,false,false,false,true,true])
  camera.rotation.x = Math.PI/2
  assert.deepEqual(draw(),[false,false,true,false,false,false])
  camera.rotation.x = 0
  camera.position.z = -1.96
  assert.equal(draw()[1],true)
  camera.position.z = 0
  remove()
  assert.equal(draw()[1],true)
})

test('an opening must be on a room face',()=>{
  assert.throws(()=>registerRoom(new T.Scene(),walls,[box([0,0,0],[1,0,1])]),/one face/)
})

test('moving actors with known bounds can cross an opening without being hidden', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(90,1,.035,70)
  registerRoom(scene,walls,[door])
  const mesh = new T.SkinnedMesh()
  mesh.boundingSphere = new T.Sphere(new T.Vector3(),.4)
  scene.add(mesh)
  batchVisibility(scene,camera)
  for (const [x,visible] of [[3,false],[1.1,true],[0,true],[3,false]]) {
    mesh.position.set(x,0,-4)
    scene.updateMatrixWorld()
    scene.onBeforeRender(null,scene,camera)
    assert.equal(mesh.visible,visible)
    scene.onAfterRender(null,scene,camera)
    assert.equal(mesh.visible,true)
  }
})
