import { limitUploads, warmShaders } from '../../engine/phone-start.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { allowStartup, recoveryMode } from '../../engine/startup-recovery.ts'
import { configureTextures, startsLow, tier, multisampled } from '../../engine/quality.ts'
import { fitTextures, fallbackMap } from '../../engine/phone-textures.ts'

test('normal tiers retain their existing recovery order', () => {
  for (const previous of [null, 'high', 'mid']) assert.equal(recoveryMode(false, previous), 'normal')
  assert.equal(recoveryMode(false, 'low'), 'safe')
  assert.equal(recoveryMode(true, 'safe'), 'pause')
})

test('interrupted Low tries lighter graphics once, then waits for a tap', () => {
  let marker = 'low'
  const status = { replaceChildren(message, link) { this.link = link }, hidden: true }
  const select = { dataset: {}, options: [{}, {}] }
  const listeners = {}
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: key => key === 'loading-textures' ? marker : null,
      setItem(key, value) { if (key === 'loading-textures') marker = value },
      removeItem() { marker = null },
    },
    location: { href: 'https://example.org/?start=noodles&textures=high' },
    history: { replaceState(_, __, href) { location.href = href } },
    document: { createElement: () => ({ style: {} }), querySelector: id => id === '#textures' ? select : status },
    window: { addEventListener() {} },
    matchMedia: () => ({ matches: true }),
  })
  assert.ok(allowStartup(status))
  assert.ok(startsLow())
  let antialias = false
  const gl = {
    getContextAttributes: () => ({ antialias }),
    getParameter: () => 8192, canvas: { addEventListener(k, fn) { listeners[k] = fn } },
  }
  configureTextures(gl)
  assert.equal(tier, 'low')
  assert.equal(multisampled, false)
  assert.equal(marker, 'safe')
  assert.equal(allowStartup(status), false)
  assert.equal(status.hidden, false)
  assert.equal(new URL(status.link.href).searchParams.get('start'), 'noodles')
  status.link.onclick()
  assert.equal(marker, null)
  assert.ok(allowStartup(status))

  globalThis.sessionStorage = { getItem() { throw Error('disabled') } }
  location.href = 'https://example.org/?textures=low'
  status.append = link => { status.link = link }
  // A different renderer can use multisampling at the same texture tier.
  antialias = true
  configureTextures(gl)
  assert.equal(tier, 'low')
  assert.equal(multisampled, true)
  listeners.webglcontextlost()
  location.href = status.link.href
  assert.ok(allowStartup(status))
  assert.equal(new URL(location.href).searchParams.get('safe'), '1')
})

test('lighter materials keep color, lighting and required shader inputs', () => {
  const scene = new T.Scene()
  const map = new T.Texture(), lightMap = new T.Texture(), normalMap = new T.Texture()
  const skin = new T.MeshStandardMaterial({ map, lightMap, normalMap, roughnessMap: new T.Texture() })
  scene.add(new T.Mesh(new T.BoxGeometry(), skin))
  fitTextures(scene)
  assert.equal(skin.normalMap, normalMap)
  fitTextures(scene, 512, true)
  assert.equal(skin.normalMap, fallbackMap('normal'))
  assert.equal(skin.roughnessMap, fallbackMap('rough'))
  assert.equal(skin.lightMap, lightMap)
  assert.equal(skin.map, map)
})

test('only recovery shrinks painted canvases below the phone limit', t => {
  class Canvas {
    width = 512
    height = 256
    getContext() { return { drawImage() {} } }
  }
  const previous = globalThis.document
  globalThis.HTMLCanvasElement = Canvas
  globalThis.document = { createElement: () => new Canvas() }
  t.after(() => { delete globalThis.HTMLCanvasElement; globalThis.document = previous })
  const scene = new T.Scene(), image = new Canvas()
  const a = new T.CanvasTexture(image), b = new T.CanvasTexture(image)
  const light = new T.Texture({ width: 512, height: 512 })
  scene.add(new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ map: a, emissiveMap: b, lightMap: light })))
  fitTextures(scene)
  assert.equal(a.image, image)
  fitTextures(scene, 512, true)
  assert.deepEqual([a.image.width, a.image.height], [192, 96])
  assert.equal(a.image, b.image)
  assert.equal(light.image.width, 512)
})

test('only single-owner static canvas memory is released after upload', t => {
  class Canvas { width = 128; height = 64 }
  globalThis.HTMLCanvasElement = Canvas
  t.after(() => { delete globalThis.HTMLCanvasElement })
  const scene = new T.Scene()
  const painted = new T.CanvasTexture(new Canvas())
  painted.userData.staticCanvas = true
  const shared = new T.CanvasTexture(new Canvas())
  shared.userData.staticCanvas = true
  const live = new T.CanvasTexture(new Canvas())
  for (const map of [painted, shared, shared.clone(), live])
    scene.add(new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial({map})))
  fitTextures(scene)
  assert.equal(painted.image.width, 128)
  assert.equal(shared.onUpdate, null)
  assert.equal(live.onUpdate, null)
  painted.onUpdate(painted)
  assert.equal(painted.image.width, 0)
  assert.equal(painted.userData.uploadedPixels, 8192)
})

test('first-use draws are bounded on both startup and turns, with no permanent clipping', async () => {
  const {limitUploads} = await import('../../engine/phone-start.ts')
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(70,1,.035,70)
  const meshes = [1,2,3,4,5].map((size,i) => {
    const mesh = new T.Mesh(new T.BoxGeometry(size,size,size))
    mesh.position.z = i < 2 ? -10 : 10
    mesh.layers.enable(2)
    scene.add(mesh)
    return mesh
  })
  scene.updateMatrixWorld()
  limitUploads(scene,camera,1)
  function draw() {
    scene.onBeforeRender(null,scene,camera)
    const masked = meshes.map(m => m.layers.mask === 0)
    scene.onAfterRender(null,scene,camera)
    assert.ok(meshes.every(m => m.layers.mask === 5))
    assert.equal(scene.userData.waitingMeshes, masked.filter(Boolean).length)
    return masked
  }
  assert.deepEqual(draw(),[true,false,false,false,false])
  assert.ok(!draw().some(Boolean))
  camera.rotation.y = Math.PI
  camera.updateMatrixWorld()
  assert.deepEqual(draw(),[false,false,true,true,false])
  assert.deepEqual(draw(),[false,false,true,false,false])
  assert.ok(!draw().some(Boolean))
  camera.rotation.y = 0
  camera.updateMatrixWorld()
  assert.ok(!draw().some(Boolean))
})

test('in play nothing is drawn before its shaders are built, and what is built does not wait for the rest', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(70,1,.035,70), able = new Set()
  const meshes = [3,2,1].map(size => {
    const mesh = new T.Mesh(new T.BoxGeometry(size,size,size))
    mesh.position.z = -10
    scene.add(mesh)
    return mesh
  })
  scene.updateMatrixWorld()
  let playing = false
  limitUploads(scene,camera,1,undefined,0,()=>playing,(renderer,wanted)=>wanted.filter(mesh=>able.has(mesh)))
  function draw() {
    scene.onBeforeRender(null,scene,camera)
    const drawn = meshes.map(m => m.layers.mask !== 0)
    scene.onAfterRender(null,scene,camera)
    assert.ok(meshes.every(m => m.layers.mask === 1))
    return drawn
  }
  // On the loading screen it draws them all the same.
  assert.deepEqual(draw(),[true,false,false])
  playing = true
  assert.deepEqual(draw(),[true,false,false])
  assert.equal(scene.userData.waitingMeshes,2)
  able.add(meshes[2])
  assert.deepEqual(draw(),[true,false,true])
  able.add(meshes[1])
  assert.deepEqual(draw(),[true,true,true])
})

test('compact normals keep their direction and leave pick geometry unchanged', async () => {
  const { releaseGeometry } = await import('../../engine/release-geometry.ts')
  const mesh = new T.Mesh(new T.SphereGeometry())
  const {normal,position} = mesh.geometry.attributes
  releaseGeometry(mesh,true)
  const compact = mesh.geometry.attributes.normal
  assert.equal(compact.array.byteLength,normal.array.byteLength / 4)
  assert.equal(mesh.geometry.attributes.position,position)
  for (let i=0;i<normal.count;i++) assert.ok(Math.abs(normal.getX(i)-compact.getX(i)) < .004)
})

test('phone resolution follows rotation and caps large displays', async t => {
  const {fitViewport} = await import('../../apps/viewport.ts')
  let resize
  globalThis.ResizeObserver = class { constructor(cb) { resize = cb } observe() {} }
  globalThis.window = {addEventListener() {}}
  t.after(() => { delete globalThis.window; delete globalThis.ResizeObserver })
  const canvas = {clientWidth:390,clientHeight:844}
  let size
  const renderer = {domElement:canvas, setDrawingBufferSize(w,h,r) { size = [Math.floor(w*r),Math.floor(h*r)] }}
  fitViewport(renderer,new T.PerspectiveCamera(),true,undefined,1.25,560000)
  assert.deepEqual(size,[487,1055])
  canvas.clientWidth = 844
  canvas.clientHeight = 390
  resize()
  assert.deepEqual(size,[1055,487])
  canvas.clientWidth = 1366
  canvas.clientHeight = 1024
  resize()
  assert.ok(size[0]*size[1] <= 560000)
})

test('packed world batches preserve placement, normals and triangle picking', async () => {
  const {packBatchPositions} = await import('../../engine/release-geometry.ts')
  const g = new T.BoxGeometry(1.7,1.1,.41,4,4,4).translate(3.7,2,-5)
  const mesh = new T.Mesh(g)
  mesh.userData.partsOwner = mesh.uuid
  const {position,normal} = g.attributes
  const ray = new T.Raycaster(new T.Vector3(3.62,2.17,0),new T.Vector3(0,0,-1))
  const hit = ray.intersectObject(mesh)[0]
  packBatchPositions(mesh)
  assert.equal(g.attributes.position.array.byteLength,position.array.byteLength/2)
  assert.equal(g.attributes.normal,normal)
  const after = ray.intersectObject(mesh)[0]
  assert.equal(after.faceIndex,hit.faceIndex)
  assert.ok(after.point.distanceTo(hit.point)<.0002)
  for (const other of [new T.Mesh(new T.SphereGeometry()),new T.Mesh(new T.PlaneGeometry(45,45,12,12))]) {
    if (other.geometry.type==='PlaneGeometry') other.userData.partsOwner = other.uuid
    packBatchPositions(other)
    assert.ok(other.geometry.attributes.position.array instanceof Float32Array)
  }
})

test('texture retirement respects sharing, reuse and discarded sources', async t => {
  const {textureResidency} = await import('../../engine/phone-start.ts')
  class Image { width=256; height=256 }
  globalThis.HTMLImageElement = globalThis.HTMLCanvasElement = Image
  t.after(() => {delete globalThis.HTMLImageElement; delete globalThis.HTMLCanvasElement})
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const view = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  const map = new T.Texture(new Image()), live = new T.Texture(new Image())
  live.userData.repaint = true
  let disposed=0
  map.addEventListener('dispose',()=>disposed++)
  live.addEventListener('dispose',()=>assert.fail('dynamic canvas disposed'))
  const a = new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial({map,emissiveMap:live}))
  const b = a.clone()
  a.position.z = b.position.z = -2
  scene.add(a,b)
  scene.updateMatrixWorld()
  const sweep = textureResidency()
  sweep(scene,camera,view,0)
  a.visible=false
  sweep(scene,camera,view,5000)
  assert.equal(disposed,0)
  b.visible=false
  sweep(scene,camera,view,10000)
  assert.equal(disposed,1)
  b.visible=true
  sweep(scene,camera,view,12000)
  map.image.width=0
  b.visible=false
  sweep(scene,camera,view,18000)
  assert.equal(disposed,1)
})

import { phoneScale } from '../../engine/phone-scale.ts'
import { appleMobile } from '../../engine/quality.ts'

test('Chrome and Safari on iOS share the mobile startup policy', () => {
  for (const browser of ['CriOS/131.0', 'Version/18.1 Safari/604.1'])
    assert.ok(appleMobile({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1) '+browser, maxTouchPoints:5}))
  assert.ok(appleMobile({userAgent:'Mozilla/5.0 (Macintosh)', maxTouchPoints:5}))
  assert.equal(appleMobile({userAgent:'Mozilla/5.0 (Macintosh)', maxTouchPoints:0}), false)
  assert.equal(appleMobile({userAgent:'Android', maxTouchPoints:5}), false)
})

test('phone scale ignores stalls and background gaps, drops under load and recovers gradually', () => {
  const scale = phoneScale(false)
  const run = (frames, ms) => { for (let i=0;i<frames;i++) scale.sample(ms) }
  assert.equal(scale.ratio, 1)
  scale.sample(990)
  run(30, 30)
  assert.equal(scale.ratio, 1)
  run(19, 50)
  scale.sample(5000)
  assert.equal(scale.sample(50), false)
  run(19, 50)
  assert.equal(scale.ratio, .9)
  run(60, 50)
  assert.equal(scale.ratio, .8)
  run(199, 20)
  assert.equal(scale.ratio, .8)
  assert.equal(scale.sample(20), true)
  assert.equal(scale.ratio, .9)
  run(1000, 20)
  assert.equal(scale.ratio, 1.25)
  assert.equal(phoneScale(true).ratio, .9)
})

test('alley shader warmup targets visible materials without moving objects or drawing', async () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(70,1,.035,18)
  const meshes = [-4,4,-30].map(z => {
    const mesh = new T.Mesh(new T.BoxGeometry())
    mesh.position.z = z
    scene.add(mesh)
    return mesh
  })
  scene.updateMatrixWorld()
  let calls = 0
  await warmShaders({ compileAsync(group, view, target) {
    assert.equal(view,camera)
    assert.equal(target,scene)
    assert.deepEqual(group.children,[meshes[0]])
    calls++
  } },scene,camera)
  assert.equal(calls,1)
  assert.ok(meshes.every(mesh => mesh.parent === scene))
})

test('mesh budget drops during play and restores the original draw layers', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const meshes = Array.from({length:6}, () => new T.Mesh(new T.BoxGeometry()))
  for (const mesh of meshes) mesh.frustumCulled = false
  scene.add(...meshes)
  let limit = 3
  limitUploads(scene,camera,3,()=>limit)
  for (const waiting of [3,2,1,0]) {
    scene.onBeforeRender(null,scene,camera)
    assert.equal(scene.userData.waitingMeshes,waiting)
    limit = 1
    scene.onAfterRender(null,scene,camera)
    assert.ok(meshes.every(mesh=>mesh.layers.mask===1))
  }
})

test('sharper view protects detail under load and scales up at a steady 30 fps', () => {
  const scale = phoneScale(false,true)
  assert.equal(scale.ratio,1.5)
  assert.equal(scale.maxPixels,1500000)
  // Frames that are quicker at the smaller size keep it.
  const run = time => { for (let past=0;past<time;) { const ms = 40*scale.ratio; past += ms; scale.sample(ms) } }
  run(1100)
  assert.equal(scale.ratio,1.25)
  run(3000)
  assert.equal(scale.ratio,1.25)
  for (let i=0;i<400;i++) scale.sample(33.3)
  assert.equal(scale.ratio,2)
})

test('only a phone that keeps its frames on time gets the two sharpest steps', () => {
  const run = (scale, seconds, frame) => { for (let past = 0; past < seconds * 1000;) { const ms = frame(scale.ratio); past += ms; scale.sample(ms) } }
  const strong = phoneScale(false, true), usual = phoneScale(false, true), edge = phoneScale(false, true)
  run(strong, 60, () => 16.7)
  assert.equal(strong.ratio, 3)
  assert.ok(strong.maxPixels > 3.5e6)
  run(usual, 120, () => 25)
  assert.equal(usual.ratio, 2)
  assert.equal(usual.maxPixels, 1500000)
  // One that is quick enough only below: it comes down again, and tries less and less often.
  let high = 0, tries = 0, before = 2
  for (let past = 0; past < 600000;) {
    const ms = edge.ratio > 2 ? 26 : 16.7
    past += ms
    edge.sample(ms)
    if (edge.ratio > 2) high += ms
    if (edge.ratio > 2 && before === 2) tries++
    before = edge.ratio
  }
  assert.ok(tries >= 2 && tries < 9, tries + ' tries')
  assert.ok(high < 60000, 'too large for ' + high)
})

test('a sharper view comes back while something else makes frames late, and not while its size does', () => {
  // Frames of many objects take as long at every size. They vary, so a second at a smaller size can seem quicker.
  const objects = phoneScale(false, true), pixels = phoneScale(false, true)
  let seed = 7, lucky = 0
  const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const share = (scale, time, frame) => {
    let sharp = 0
    for (let past = 0; past < time;) { const ms = frame(scale.ratio); past += ms; if (scale.ratio >= 1.5) sharp += ms; scale.sample(ms) }
    return sharp / time
  }
  share(objects, 1100, () => 60)
  share(objects, 1100, () => 50)
  assert.equal(objects.ratio, 1.25)
  lucky = share(objects, 120000, () => 42 + chance() * 16)
  assert.ok(lucky > .8, 'sharp for ' + lucky)
  assert.ok(share(pixels, 120000, ratio => 40 * ratio) < .15)
})

test('an interrupted walk retries with lighter graphics and stops a second reload', () => {
  const store = new Map([['walking-graphics','low']])
  const status = {replaceChildren(message, link) { this.message = message; this.link = link }}
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: k => store.get(k) ?? null,
      setItem: (k,v) => store.set(k,v),
      removeItem: k => store.delete(k),
    },
    location: { href:'https://example.org/?camera=first&resolution=sharp' },
    history: {replaceState(_,__,href) { location.href = href }},
    document: {createElement: () => ({})},
  })
  assert.equal(allowStartup(status), true)
  assert.equal(new URL(location.href).searchParams.get('safe'), '1')
  assert.equal(new URL(location.href).searchParams.get('camera'), 'first')
  assert.equal(store.has('walking-graphics'), false)
  store.set('walking-graphics','safe')
  assert.equal(allowStartup(status), false)
  assert.match(status.message,/during play/)
  assert.equal(allowStartup(status), false)
  status.link.onclick()
  assert.ok(allowStartup(status))
})

test('first uploads share a byte budget and allow one oversized mesh to progress', async () => {
  const {uploadBudget} = await import('../../engine/phone-start.ts')
  const admit = uploadBudget()
  const mesh = new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({map:new T.Texture({width:512,height:512})}))
  const next = new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({map:new T.Texture({width:512,height:512})}))
  const budget = 2 * 1024 * 1024
  assert.equal(admit([mesh,mesh.clone(),next],3,budget),2)
  assert.equal(admit([next,mesh],2,1024),1)
  assert.equal(admit([mesh,next],2,1024),2)
})

test('resolution waits for uploads before increasing but can still fall', () => {
  const scale = phoneScale(false,true)
  for (let i=0;i<300;i++) scale.sample(20,true)
  assert.equal(scale.ratio,1.5)
  for (let i=0;i<20;i++) scale.sample(50,true)
  assert.equal(scale.ratio,1.25)
})

test('the sharp view returns when a smaller picture is no quicker, and tries again later', () => {
  const scale = phoneScale(false,true)
  const small = seconds => { let n = 0; for (let i=0;i<seconds*20;i++) { scale.sample(50); if (scale.ratio === 1.25) n++ } return n }
  assert.equal(small(1),1)
  assert.equal(small(2),19)
  assert.equal(scale.ratio,1.5)
  assert.equal(small(28),0)
  // As frames take as long at any size, it has gone up to the sharpest. Later it tries a smaller one again.
  assert.equal(scale.ratio,2)
  let less = 0
  for (let i=0;i<35*20;i++) { scale.sample(50); if (scale.ratio < 2) less++ }
  assert.ok(less > 0 && less < 60, less + ' frames')
  assert.equal(scale.ratio,2)
})

test('compact skin weights stay readable for picking after upload', async () => {
  const {releaseGeometry} = await import('../../engine/release-geometry.ts')
  const mesh = new T.SkinnedMesh()
  const weights = new T.Float32BufferAttribute([.6,.25,.1,.05],4)
  mesh.geometry.setAttribute('skinWeight',weights)
  releaseGeometry(mesh,true)
  const packed = mesh.geometry.attributes.skinWeight
  assert.equal(packed.array.byteLength,weights.array.byteLength/2)
  packed.onUploadCallback()
  for (let i=0;i<4;i++) assert.ok(Math.abs(packed.getComponent(0,i)-weights.getComponent(0,i)) < .00001)
})

test('only a visible low-tier game leaves a tab recovery marker', async t => {
  const {crashLog} = await import('../../engine/crash-log.ts')
  const store = new Map(), handlers = {}
  const listen = (key, fn) => (handlers[key] ??= []).push(fn)
  const fire = key => handlers[key].forEach(fn=>fn())
  t.mock.method(globalThis,'setInterval',()=>0)
  Object.assign(globalThis,{
    document: {hidden:false,addEventListener:listen},
    addEventListener:listen,
    sessionStorage: {setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    location: {href:'https://example.org/?camera=first'},
  })
  crashLog({info:{render:{},memory:{}}},new T.PerspectiveCamera(),'low')
  assert.equal(store.get('walking-graphics'),'low')
  document.hidden=true
  fire('visibilitychange')
  assert.equal(store.has('walking-graphics'),false)
  document.hidden=false
  fire('visibilitychange')
  assert.equal(store.get('walking-graphics'),'low')
  fire('pagehide')
  assert.equal(store.has('walking-graphics'),false)
  fire('pageshow')
  assert.equal(store.get('walking-graphics'),'low')
})
