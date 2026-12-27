import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { packDetail, unpackDetail, streamDetail } from '../../engine/stream-detail.ts'
import { batchVisibility } from '../../engine/batch-visibility.ts'
import { gpuTime } from '../../engine/gpu-time.ts'
import { pickIndex } from '../../engine/pick-index.ts'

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
  // A ray with an end gives what Three.js gives: nothing past the end, from outside a box or from inside one.
  for (const [x, z, far] of [[0,0,2.4], [0,0,2.6], [3,0,6.5], [3,0,7.5], [7,0,10.4], [7,0,40], [3,-6,.3], [3,-6,3], [5,-4,1e-3]]) {
    ray.set(new T.Vector3(x,.1,z),new T.Vector3(0,0,-1))
    ray.far = far
    const want = ids(ray.intersectObjects(meshes,false))
    assert.deepEqual(ids(pick(ray)),want)
    assert.ok(want.length < 8)
  }
  ray.set(new T.Vector3(3,.1,-6.2),new T.Vector3(.31,.05,-.95).normalize())
  ray.far = 4
  assert.deepEqual(ids(pick(ray)),ids(ray.intersectObjects(meshes,false)))
})

test('large fixed meshes and loose meshes give the hits Three.js gives, in its order', () => {
  let s = 12345
  const rand = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
  const fix = m => { m.updateMatrixWorld(true); m.matrixWorldAutoUpdate = false; m.userData.partsOwner = m.uuid; return m }
  const knot = fix(new T.Mesh(new T.TorusKnotGeometry(2, .6, 160, 24)))
  const shell = new T.Mesh(new T.SphereGeometry(3, 64, 40), [new T.MeshBasicMaterial({ side: T.DoubleSide }), new T.MeshBasicMaterial({ side: T.BackSide })])
  const half = shell.geometry.index.count / 6 * 3
  shell.geometry.addGroup(0, half, 0); shell.geometry.addGroup(half, shell.geometry.index.count - half, 1)
  shell.position.set(4, 1, -2); shell.rotation.set(.3, 1.1, .2); shell.scale.set(1, .6, 1.4)
  fix(shell)
  const loose = fix(new T.Mesh(new T.TorusKnotGeometry(1.5, .4, 120, 16).toNonIndexed(), new T.MeshBasicMaterial({ side: T.DoubleSide })))
  loose.position.set(-3, 0, 2)
  loose.updateMatrixWorld(true)
  // Loose meshes, some under a squashed and turned parent, some instanced.
  const squash = new T.Group()
  squash.scale.set(1, 2.5, .4); squash.rotation.set(.4, .2, .9)
  const movers = Array.from({ length: 60 }, (_, i) => {
    const m = i % 9 === 0 ? new T.InstancedMesh(new T.BoxGeometry(.4, .4, .4), new T.MeshBasicMaterial(), 5) : new T.Mesh(new T.BoxGeometry(.5 + rand(), .5, .5))
    if (m.isInstancedMesh) for (let k = 0; k < 5; k++) m.setMatrixAt(k, new T.Matrix4().makeTranslation(rand() * 3, rand() * 3, rand() * 3))
    m.position.set(rand() * 16 - 8, rand() * 4 - 2, rand() * 16 - 8); m.rotation.set(rand() * 6, rand() * 6, rand() * 6); m.scale.setScalar(.4 + rand() * 2)
    if (i % 4 === 0) squash.add(m)
    return m
  })
  squash.updateMatrixWorld(true)
  for (const m of movers) m.updateMatrixWorld(true)
  const all = [knot, shell, loose, ...movers], pick = pickIndex(all), ray = new T.Raycaster()
  const told = results => results.map(({ object, faceIndex, distance, instanceId, face }) => [all.indexOf(object), faceIndex, distance, instanceId ?? -1, face?.materialIndex ?? -1])
  let hits = 0, onLarge = 0
  for (let n = 0; n < 900; n++) {
    const from = new T.Vector3(rand() * 14 - 7, rand() * 6 - 3, rand() * 14 - 7)
    // Along an axis now and then, and from inside the shell.
    const to = n % 11 === 0 ? new T.Vector3(1, 0, 0) : n % 13 === 0 ? new T.Vector3(0, -1, 0) : new T.Vector3(rand() - .5, rand() - .5, rand() - .5).normalize()
    if (n % 7 === 0) from.set(4, 1, -2)
    ray.set(from, to)
    ray.far = n % 5 === 0 ? Infinity : .2 + rand() * 9
    const want = told(ray.intersectObjects(all, false)), got = told(pick(ray))
    assert.deepEqual(got, want, 'ray ' + n)
    // The same when the loose meshes are measured once for several rays.
    assert.deepEqual(pick.still(() => told(pick(ray))), want, 'ray ' + n + ', measured once')
    hits += want.length
    onLarge += want.filter(([mesh]) => mesh < 3).length
  }
  if (process.env.PICK_COUNTS) console.log('hits', hits, 'on the large meshes', onLarge)
  assert.ok(hits > 400 && onLarge > 300)
  // The draw range is put back, and a mesh that moves or changes shape is indexed again.
  assert.deepEqual([knot.geometry.drawRange.start, knot.geometry.drawRange.count], [0, Infinity])
  knot.matrixWorld.makeTranslation(.7, 0, 0)
  const moved = pickIndex(all)
  ray.set(new T.Vector3(-6, .1, .2), new T.Vector3(1, 0, 0)); ray.far = 30
  assert.deepEqual(told(moved(ray)), told(ray.intersectObjects(all, false)))
  knot.geometry = new T.TorusKnotGeometry(2.4, .5, 200, 20)
  assert.deepEqual(told(moved(ray)), told(ray.intersectObjects(all, false)))
})

test('a triangle index built ahead in steps, or for a loose mesh at rest, gives the hits Three.js gives', () => {
  const fix = m => { m.updateMatrixWorld(true); m.matrixWorldAutoUpdate = false; m.userData.partsOwner = m.uuid; return m }
  // Counts the casts that went through a triangle index: only those narrow the mesh's draw range.
  const watch = mesh => { const range = mesh.geometry.drawRange, seen = { narrowed: 0 }; let start = range.start
    Object.defineProperty(range, 'start', { get: () => start, set: v => { start = v; seen.narrowed++ } }); return seen }
  const told = (all, results) => results.map(({ object, faceIndex, distance }) => [all.indexOf(object), faceIndex, distance])
  const rays = (all, pick, label) => { const ray = new T.Raycaster(); let hits = 0
    for (let n = 0; n < 60; n++) {
      ray.set(new T.Vector3(Math.sin(n) * 6, Math.cos(n * 1.3) * 2, Math.sin(n * .7) * 6), new T.Vector3(-Math.sin(n), -Math.cos(n * 1.3) * .3, -Math.sin(n * .7)).normalize())
      ray.far = n % 4 === 0 ? Infinity : 3 + n % 9
      const want = told(all, ray.intersectObjects(all, false))
      assert.deepEqual(told(all, pick(ray)), want, label + ', ray ' + n)
      hits += want.length
    }
    return hits }

  // Built ahead: the clock moves on with every reading, so each call has time for one step only.
  let now = 0
  const large = fix(new T.Mesh(new T.TorusKnotGeometry(2, .6, 300, 40))), far = fix(new T.Mesh(new T.TorusKnotGeometry(2, .6, 300, 40)))
  far.matrixWorld.makeTranslation(60, 0, 0)
  const used = watch(large), all = [large, far], ahead = pickIndex(all, () => now += 10)
  const here = new T.Vector3()
  assert.equal(ahead.buildAhead(here, 1), true)
  assert.equal(ahead.buildAhead(here, 1), true)
  // A ray that arrives while the index is half built does not wait for it, and gets the right hits.
  rays(all, ahead, 'half built')
  assert.ok(used.narrowed > 0)
  while (ahead.buildAhead(here, 1));
  // The mesh 60 m away is not built ahead from here, and is from beside it.
  assert.equal(ahead.buildAhead(here, 1), false)
  now += 1000
  let calls = 0
  while (ahead.buildAhead(new T.Vector3(60, 0, 0), 1)) calls++
  assert.ok(calls > 20, 'the work is spread over many calls: ' + calls)
  rays(all, ahead, 'built ahead')

  // A loose mesh: no index at first, one after it has stayed put for a second, none again once it moves.
  now = 0
  const loose = new T.Mesh(new T.TorusKnotGeometry(2, .6, 160, 24))
  loose.updateMatrixWorld(true)
  const seen = watch(loose), group = [loose], pick = pickIndex(group, () => now)
  rays(group, pick, 'loose, first sight')
  assert.equal(seen.narrowed, 0)
  now = 1500
  rays(group, pick, 'loose, at rest')
  const whenAtRest = seen.narrowed
  assert.ok(whenAtRest > 0)
  loose.position.set(.5, .2, 0); loose.rotation.set(.3, 0, .1); loose.updateMatrixWorld(true)
  now = 1600
  rays(group, pick, 'loose, just moved')
  assert.equal(seen.narrowed, whenAtRest)
  now = 2700
  rays(group, pick, 'loose, at rest again')
  assert.ok(seen.narrowed > whenAtRest)
  // A change of shape counts as moving too.
  loose.geometry.attributes.position.setX(0, 9); loose.geometry.attributes.position.needsUpdate = true
  loose.geometry.computeBoundingSphere(); loose.geometry.computeBoundingBox()
  const beforeChange = seen.narrowed
  now = 2800
  rays(group, pick, 'loose, reshaped')
  assert.equal(seen.narrowed, beforeChange)
  // The same answers when the loose meshes are measured once for many rays.
  pick.still(() => rays(group, pick, 'loose, measured once'))

  // A person is left out by the ball in the list, then by the box, and never wrongly.
  const body = new T.CylinderGeometry(.5, .5, 1.7, 12, 6), corners = body.attributes.position.count
  body.setAttribute('skinIndex', new T.Uint16BufferAttribute(new Uint16Array(corners * 4), 4))
  body.setAttribute('skinWeight', new T.Float32BufferAttribute(Float32Array.from({ length: corners * 4 }, (_, i) => i % 4 ? 0 : 1), 4))
  const person = new T.SkinnedMesh(body, new T.MeshBasicMaterial()), bone = new T.Bone()
  person.add(bone)
  person.bind(new T.Skeleton([bone]))
  person.position.set(.6, .2, -.5); person.scale.set(1, 1.3, .8); person.rotation.y = .7
  person.updateMatrixWorld(true)
  person.skeleton.update()
  const crowd = [person], look = pickIndex(crowd, () => now)
  assert.ok(rays(crowd, look, 'a person') > 10)
  look.still(() => rays(crowd, look, 'a person, measured once'))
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
  const { reflectThrough } = await import('../../engine/batch-visibility.ts')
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
  const { floorLights } = await import('../../engine/floor-light.ts')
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
