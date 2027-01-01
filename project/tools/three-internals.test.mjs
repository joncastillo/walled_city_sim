import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { pointShadow } from 'three/tsl'
import Textures from 'three/src/renderers/common/Textures.js'
import { checkedWith, markAsScreen, standIn, usePointShadowAtlas } from '../../engine/three-internals.ts'

const source = readFileSync(new URL(import.meta.resolve('three')), 'utf8')

test('the Three.js release is the one the internals were read against', () => {
  assert.equal(T.REVISION, checkedWith,
    'Three.js was upgraded. Read engine/three-internals.ts and the three files it names against the new source, then change checkedWith.')
})

test('Three.js still has the parts the engine reaches into', () => {
  for (const part of ['materialProperties.programs', 'this.isReady = function', 'textureProperties.__version = texture.version',
    'isXRRenderTarget'])
    assert.ok(source.includes(part), 'Three.js no longer has: ' + part)
})

test('a stand-in reads from its object, has no children and leaves the object alone', () => {
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial())
  mesh.add(new T.PointLight())
  mesh.visible = false
  const stand = standIn(mesh, { visible: true })
  assert.equal(stand.geometry, mesh.geometry)
  assert.equal(stand.material, mesh.material)
  assert.ok(stand.isMesh)
  assert.equal(stand.children.length, 0)
  assert.equal(stand.visible, true)
  assert.equal(mesh.visible, false)
  assert.equal(mesh.children.length, 1)
})

test('a picture is marked as a screen once', () => {
  const target = new T.WebGLRenderTarget(2, 2)
  assert.equal(markAsScreen(target), true)
  assert.equal(markAsScreen(target), false)
})

test('a shadow atlas bound before its lamp turns on survives the first clear', t => {
  if (!('VideoFrame' in globalThis)) {
    globalThis.VideoFrame = class {}
    t.after(() => { delete globalThis.VideoFrame })
  }
  const allocated = new Set(), released = []
  // Use the real renderer cache. A target can keep its size while both GPU textures are replaced.
  const textures = new Textures({}, {
    createSampler() {}, destroySampler() {}, delete() {},
    createTexture(texture) { allocated.add(texture) },
    destroyTexture(texture) { released.push(texture) },
  }, { memory: { textures: 0 } })
  const lamp = new T.PointLight()
  lamp.shadow.mapSize.set(256, 256)
  const node = pointShadow(lamp)
  usePointShadowAtlas(lamp, node)
  assert.equal(lamp.shadow.shadowNode, node)
  const { shadowMap, depthTexture } = node.setupRenderTarget(lamp.shadow, {
    renderer: { _textures: textures },
    createRenderTarget: (width, height) => new T.RenderTarget(width, height),
  })
  assert.deepEqual([shadowMap.width, shadowMap.height], [1024, 512])
  assert.deepEqual([depthTexture.image.width, depthTexture.image.height], [1024, 512])
  // Until a second bulb comes into range the shader can sample both attachments without rendering into them.
  textures.updateTexture(shadowMap.texture)
  textures.updateTexture(depthTexture)
  assert.deepEqual(allocated, new Set([shadowMap.texture, depthTexture]))
  shadowMap.setSize(1024, 512)
  textures.updateRenderTarget(shadowMap)
  assert.equal(released.length, 0)
  shadowMap.dispose()
  assert.deepEqual(released, [shadowMap.texture, depthTexture])
})

test('each lamp refresh shares all six faces and releases the list even after a failed draw', () => {
  const scene = new T.Scene(), light = new T.PointLight(), camera = light.shadow.camera
  camera.userData.fixtureView = true
  camera.layers.set(30)
  camera.far = 10
  const group = new T.Group()
  scene.add(group)
  function put(x, y, z) {
    const mesh = new T.Mesh(new T.BoxGeometry())
    mesh.layers.enable(30)
    group.add(mesh)
    mesh.position.set(x, y, z)
    mesh.updateMatrixWorld()
    return mesh
  }
  const corner = put(9, 9, 9), edge = put(10.4, 0, 0)
  const distant = put(16, 1, 0)
  const hidden = put(1, 0, 0)
  hidden.visible = false
  let first
  const node = { setupRenderTarget() {}, renderShadow() {
    first = camera.userData.fixtureChildren()
    for (let i = 1; i < 6; i++) assert.equal(camera.userData.fixtureChildren(), first)
    throw Error('draw failed')
  } }
  usePointShadowAtlas(light, node)
  assert.throws(() => node.renderShadow({ scene }), /draw failed/)
  assert.deepEqual(first, [corner, edge])
  assert.equal(camera.userData.fixtureChildren, undefined)
  camera.position.set(15, 0, 0)
  assert.throws(() => node.renderShadow({ scene }), /draw failed/)
  assert.ok(first.includes(distant))
})
