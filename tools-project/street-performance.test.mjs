import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { packDetail, unpackDetail, streamDetail } from '../engine/stream-detail.ts'
import { batchVisibility } from '../engine/batch-visibility.ts'
import { gpuTime } from '../engine/gpu-time.ts'
import { pickIndex } from '../engine/pick-index.ts'

test('compiled sections retain geometry and reject truncated downloads', () => {
  const original = new T.SphereGeometry(.0175,10,8)
  const bytes = packDetail(original)
  const copy = unpackDetail(bytes.buffer)
  for (const name of ['position','normal','uv']) assert.deepEqual(copy.attributes[name].array,original.attributes[name].array)
  assert.deepEqual(copy.index.array,original.index.array)
  assert.throws(() => unpackDetail(bytes.buffer.slice(0,-1)))
})

test('approach prefetches once, retains a fallback, then releases the close mesh on departure', async () => {
  const far = new T.BoxGeometry(), near = new T.SphereGeometry()
  const object = new T.InstancedMesh(far,new T.MeshBasicMaterial(),1)
  let loads = 0, disposed = 0
  near.addEventListener('dispose',()=>disposed++)
  const update = streamDetail(object,async () => { loads++; return near },9)
  const step = z => update(new T.Vector3(0,0,z))
  step(18)
  assert.equal(loads,0)
  step(13)
  step(8)
  assert.equal(object.geometry,far)
  await new Promise(resolve => setImmediate(resolve))
  step(8)
  step(9.4)
  assert.equal(object.geometry,near)
  assert.equal(loads,1)
  step(12)
  assert.equal(object.geometry,far)
  assert.equal(disposed,0)
  step(25)
  assert.equal(disposed,1)
})

test('refreshing cached shadows includes off-camera casters', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const sun = new T.DirectionalLight(), mesh = new T.Mesh(new T.BoxGeometry())
  sun.castShadow = mesh.castShadow = true
  sun.shadow.autoUpdate = false
  mesh.position.z = 10
  scene.add(sun,mesh)
  scene.updateMatrixWorld()
  batchVisibility(scene)
  for (const refresh of [true,false]) {
    sun.shadow.needsUpdate = refresh
    scene.onBeforeRender({shadowMap:{enabled:true}},scene,camera)
    assert.equal(mesh.visible,refresh)
    scene.onAfterRender()
    assert.ok(mesh.visible)
  }
})

test('spatial ray queries preserve hit faces and follow moving objects', () => {
  const meshes = Array.from({length:32},(_,i) => {
    const m = new T.Mesh(new T.BoxGeometry())
    m.position.set(i%8,0,-3-i)
    m.updateMatrixWorld()
    m.matrixWorldAutoUpdate = i === 31
    m.userData.partsOwner = m.uuid
    return m
  })
  const pick = pickIndex(meshes)
  const ray = new T.Raycaster()
  const ids = results => results.map(({object,faceIndex}) => [object.uuid,faceIndex])
  for (const x of [0,4,7]) {
    meshes[31].position.set(x,0,-2)
    meshes[31].updateMatrixWorld()
    ray.set(new T.Vector3(x,.1,0),new T.Vector3(0,0,-1))
    assert.deepEqual(ids(pick(ray)),ids(ray.intersectObjects(meshes,false)))
  }
})

test('GPU measurements wait for completion and reject disjoint intervals', () => {
  assert.equal(gpuTime({getExtension:()=>null}),undefined)
  let done = false, disjoint = false, reads = 0, ends = 0
  const timer = gpuTime({
    getExtension:()=>({}),createQuery:()=>({}),beginQuery(){},endQuery(){ends++},deleteQuery(){},
    QUERY_RESULT_AVAILABLE:1, QUERY_RESULT:2,
    getQueryParameter:(_,key)=>key===1 ? done : (++reads,4500000),
    getParameter:()=>disjoint,
  })
  timer.begin(); timer.end()
  timer.begin(); timer.end()
  assert.equal(ends,1)
  done = true
  assert.equal(timer.begin(),4.5)
  timer.end()
  disjoint = true
  assert.equal(timer.begin(),undefined)
  timer.end()
  assert.equal(reads,1)
})

test('reflection cameras only need objects visible through the pane', async () => {
  const { reflectThrough } = await import('../engine/batch-visibility.ts')
  const scene = new T.Scene(), pane = new T.Mesh(new T.PlaneGeometry(1,1))
  const camera = new T.PerspectiveCamera(90,1,.1,50)
  pane.camera = camera
  pane.position.z = -2
  pane.updateMatrixWorld()
  reflectThrough(pane)
  const center = new T.Mesh(new T.BoxGeometry(.3,.3,.3)), side = center.clone()
  center.position.z = side.position.z = -6
  side.position.x = 4
  scene.add(center,side)
  scene.updateMatrixWorld()
  batchVisibility(scene)
  scene.onBeforeRender(null,scene,camera)
  assert.ok(center.visible && !side.visible)
  scene.onAfterRender()
  assert.ok(side.visible)
})

test('floor lighting loads the closest atlas first and keeps a fallback throughout', async () => {
  const { floorLights } = await import('../engine/floor-light.ts')
  const calls = []
  const pool = floorLights(async url => { calls.push(url); return {url} })
  const lower = new T.Texture({small:true}), upper = new T.Texture({small:true})
  lower.channel = 1
  pool.add(upper,'upper',4)
  pool.add(lower,'lower',1)
  pool.update(0)
  pool.update(0)
  assert.deepEqual(calls,['lower'])
  assert.equal(lower.image.small,true)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(lower.image.url,'lower')
  assert.equal(lower.channel,1)
  pool.update(0)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(upper.image.url,'upper')
  pool.update(12)
  assert.equal(lower.image.small,true)
  assert.equal(upper.image.url,'upper')
})
