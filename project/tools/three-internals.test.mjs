import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { pointShadow } from 'three/tsl'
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

test('the first point shadow draw already has a full atlas', () => {
  const lamp = new T.PointLight()
  lamp.shadow.mapSize.set(256, 256)
  const node = pointShadow(lamp)
  usePointShadowAtlas(lamp, node)
  assert.equal(lamp.shadow.shadowNode, node)
  const { shadowMap, depthTexture } = node.setupRenderTarget(lamp.shadow, {
    createRenderTarget: (width, height) => new T.RenderTarget(width, height),
  })
  assert.deepEqual([shadowMap.width, shadowMap.height], [1024, 512])
  assert.deepEqual([depthTexture.image.width, depthTexture.image.height], [1024, 512])
  let disposed = false
  shadowMap.addEventListener('dispose', () => { disposed = true })
  shadowMap.setSize(1024, 512)
  assert.equal(disposed, false)
})
