import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createServer } from 'vite'
import { NearbyDetail, detailLimit, detailBudget, detailBytes, detailBitmap } from '../../engine/phone-detail.ts'

test('more detail never replaces a visible surface if the budget would still be exceeded', () => {
  const cache = new NearbyDetail()
  const restored = []
  const keep = (id, bytes, distance, now) => cache.keep(id, id + '-small', bytes, distance, now, 50,
    (item, original) => restored.push([item, original]))
  assert.ok(keep('sign', 30, 1, 1))
  assert.ok(keep('road', 20, 6, 1))
  assert.equal(keep('shop', 51, 1, 4), false)
  assert.equal(keep('shop', 25, 1, 4), false)
  assert.deepEqual(restored, [])
  // A new close-up can replace a much farther surface.
  assert.ok(keep('lamp', 20, 1, 5))
  assert.deepEqual(restored, [['road', 'road-small']])
  assert.ok(cache.touch('sign', 2, 5000))
  cache.touch('sign', 7, 5000)
  assert.equal(keep('shop', 30, 1, 5100), false)
  assert.ok(keep('shop', 20, 1, 6200))
  assert.equal(cache.used, 50)
  assert.deepEqual(restored.at(-1), ['lamp', 'lamp-small'])
  assert.equal(cache.release('sign'), 'sign-small')
  assert.equal(cache.used, 20)
  assert.equal(cache.release('sign'), undefined)
  assert.equal(cache.used, 20)
  assert.ok(detailBudget(true) > detailBudget(false))
  assert.equal(detailBytes({ width: 512, height: 512 }), 2621440)
  assert.deepEqual([detailLimit(false, true), detailLimit(true, true), detailLimit(true, false)], [1024, 2048, 1024])
})

test('High replaces Mid only after the larger texture fits the budget', () => {
  const cache = new NearbyDetail()
  const unexpected = () => assert.fail('The current texture should stay visible')
  assert.ok(cache.keep('sign', 'original', 20, 1, 1, 50, unexpected))
  assert.equal(cache.keep('sign', 'original', 60, 1, 2, 50, unexpected), false)
  assert.equal(cache.used, 20)
  assert.ok(cache.keep('sign', 'original', 40, 1, 3, 50, unexpected))
  assert.equal(cache.used, 40)
  assert.equal(cache.release('sign'), 'original')
})

class Bitmap {
  constructor(width, height) { Object.assign(this, { width, height }) }
  close() { this.width = this.height = 0 }
}

test('large sources are resized once with the right aspect ratio and no second flip', async t => {
  const full = new Bitmap(4096, 2048), calls = []
  globalThis.createImageBitmap = async (_, options) => {
    calls.push(options)
    return calls.length === 1 ? full : new Bitmap(options.resizeWidth, options.resizeHeight)
  }
  t.after(() => delete globalThis.createImageBitmap)
  const image = await detailBitmap(new Blob(), true, 2048)
  assert.equal(calls[0].imageOrientation, 'flipY')
  assert.equal(calls[0].colorSpaceConversion, 'none')
  assert.equal(calls[1].imageOrientation, undefined)
  assert.equal(calls[1].premultiplyAlpha, 'none')
  assert.deepEqual([image.width, image.height, full.width], [2048, 1024, 0])
})

const server = await createServer({
  configFile: false, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, watch: null, hmr: false },
  define: { __TEXTURE_PREVIEWS__: '{}', __TEXTURE_TIERS__: JSON.stringify({
    'tiles.webp': { low: 'low-tiles.webp', mid: 'mid-tiles.webp' },
    'sign.webp': { low: 'low-sign.webp', sharp: 'sharp-sign.webp' },
    'manual-front.webp': { low: 'low-front.webp', mid: 'mid-front.webp' },
    'manual-back.webp': { low: 'low-back.webp', mid: 'mid-back.webp' },
  }) },
})
after(() => server.close())
const engine = name => server.ssrLoadModule('../engine/' + name + '.ts')
const quality = await engine('quality')
const pictures = await engine('view-pictures')

function phone(t, search) {
  const saved = new Map(), listeners = {}
  const menu = { dataset: {}, options: [{}, {}] }
  const status = { append(link) { this.link = link } }
  const mocks = {
    location: new URL('https://example.org/play?' + search),
    sessionStorage: { setItem(k, v) { saved.set(k, v) }, getItem: k => saved.get(k), removeItem(k) { saved.delete(k) } },
    localStorage: { getItem() { return null }, setItem() {} }, matchMedia: () => ({ matches: true }),
    window: { addEventListener() {} }, ImageBitmap: Bitmap, ImageData: class { data = new Uint8Array(64) },
    document: {
      querySelector: id => id === '#textures' ? menu : status,
      createElement: () => ({ style: {}, getContext: () => ({ putImageData() {}, drawImage() {} }) }),
    },
  }
  const prior = Object.fromEntries(Object.keys(mocks).map(key => [key, globalThis[key]]))
  Object.assign(globalThis, mocks)
  t.after(() => Object.assign(globalThis, prior))
  const gl = { getParameter: () => 8192, canvas: { addEventListener(k, fn) { listeners[k] = fn } } }
  const start = () => quality.configureTextures(gl)
  start()
  return { saved, listeners, status, menu, start }
}

test('the phone pack stays active for manual tiers and recovery reduces the texture setting first', async t => {
  const { saved, listeners, status, menu, start } = phone(t, 'textures=high')
  assert.equal(quality.tier, 'low')
  assert.equal(quality.textureTier, 'high')
  assert.equal(saved.get('loading-textures'), 'high')
  assert.equal(menu.dataset.active, 'high')
  assert.equal(quality.phoneDetail(), true)
  assert.equal(quality.lightGraphics, true)
  listeners.webglcontextlost()
  const first = new URL(status.link.href)
  assert.equal(first.searchParams.get('textures'), 'mid')
  assert.equal(first.searchParams.has('safe'), false)
  start()
  assert.equal(quality.textureTier, 'mid')
  quality.graphicsLost('WebGPU device lost.')
  assert.equal(new URL(status.link.href).searchParams.get('textures'), 'low')
  start()
  assert.equal(quality.textureTier, 'low')
  assert.equal(quality.phoneDetail(), false)
  assert.equal(quality.lightGraphics, true)
})

test('Auto and explicit safety mode avoid extra texture memory', t => {
  const { start } = phone(t, '')
  assert.equal(quality.textureTier, 'low')
  assert.equal(quality.phoneDetail(), false)
  location.search = '?safe=1&textures=high'
  start()
  assert.equal(quality.textureTier, 'low')
  assert.equal(quality.phoneDetail(), false)
})

test('Ultra replaces a visible shared map, restores it at distance and releases the bitmap', async t => {
  phone(t, 'textures=high')
  pictures.fetchPicturesInView(512, true)
  const urls = []
  t.mock.method(T.ImageLoader.prototype, 'loadAsync', async url => {
    urls.push(url)
    return { width: 384, height: 256 }
  })
  t.mock.method(globalThis, 'fetch', async url => {
    urls.push(url)
    return new Response(new Blob([], { type: 'image/webp' }))
  })
  globalThis.createImageBitmap = async () => new Bitmap(2048, 1024)
  t.after(() => delete globalThis.createImageBitmap)
  const map = pictures.pictureAt('tiles.webp', '/tiers/low-old.webp', '/assets/tiles-original.webp')
  const other = map.clone()
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ map }))
  mesh.position.z = -2
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  scene.add(mesh)
  scene.updateMatrixWorld()
  camera.updateMatrixWorld()
  const tick = pictures.picturesAround(scene, camera, 7, 45, 1)
  const next = () => new Promise(resolve => setTimeout(resolve, 5))
  for (let frame = 0; frame < 15 && map.image.width !== 2048; frame++) {
    tick(frame * 300)
    await next()
  }
  assert.deepEqual(urls, ['/.local/texture-tiers/low-tiles.webp', '/assets/tiles-original.webp'])
  assert.equal(map.image.width, 2048)
  assert.equal(map.source, other.source)
  assert.equal(pictures.pictureInfo().sharp, 1)
  assert.equal(map.userData.nearbyDetail, true)
  const bitmap = map.image
  camera.position.z = -100
  camera.updateMatrixWorld()
  for (let i = 0; i < 8; i++) tick(9000 + 300 * i)
  assert.equal(bitmap.width, 0)
  assert.equal(map.userData.nearbyDetail, undefined)
  assert.equal(pictures.pictureInfo().sharp, 0)
})

test('Mid pulls the smaller relief file and never needs a desktop world', async t => {
  phone(t, 'textures=mid')
  pictures.fetchPicturesInView(512, true)
  const urls = []
  t.mock.method(T.ImageLoader.prototype, 'loadAsync', async () => ({ width: 128, height: 128 }))
  t.mock.method(globalThis, 'fetch', async url => {
    urls.push(url)
    return new Response(new Blob([], { type: 'image/webp' }))
  })
  globalThis.createImageBitmap = async () => new Bitmap(512, 512)
  t.after(() => delete globalThis.createImageBitmap)
  const map = pictures.pictureAt('sign.webp', '/tiers/low-old.webp')
  const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ normalMap: map }))
  mesh.position.z = -2
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  scene.add(mesh)
  scene.updateMatrixWorld()
  camera.updateMatrixWorld()
  const tick = pictures.picturesAround(scene, camera)
  for (let frame = 0; frame < 15 && map.image.width !== 512; frame++) {
    tick(frame * 300)
    await new Promise(resolve => setTimeout(resolve, 5))
  }
  assert.deepEqual(urls, ['/.local/texture-tiers/sharp-sign.webp'])
  assert.equal(map.image.width, 512)
})

test('Low phone graphics can request Mid and then High for only the current view', async t => {
  phone(t, 'textures=low')
  pictures.fetchPicturesInView(512, true)
  const urls = []
  t.mock.method(T.ImageLoader.prototype, 'loadAsync', async () => ({ width: 128, height: 128 }))
  t.mock.method(globalThis, 'fetch', async url => {
    urls.push(url)
    return new Response(new Blob([], { type: 'image/webp' }))
  })
  globalThis.createImageBitmap = async (_, options) => new Bitmap(options.resizeWidth ?? 2048, options.resizeHeight ?? 1024)
  t.after(() => delete globalThis.createImageBitmap)
  const front = pictures.pictureAt('manual-front.webp', '/tiers/old-front.webp', '/assets/front.webp')
  const back = pictures.pictureAt('manual-back.webp', '/tiers/old-back.webp', '/assets/back.webp')
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  for (const [map, z] of [[front, -2], [back, 2]]) {
    const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ map }))
    mesh.position.z = z
    scene.add(mesh)
  }
  scene.updateMatrixWorld()
  camera.updateMatrixWorld()
  const tick = pictures.picturesAround(scene, camera)
  let frame = 0
  async function waitFor(size) {
    for (let i = 0; i < 15 && front.image.width !== size; i++) {
      tick(frame++ * 300)
      await new Promise(resolve => setTimeout(resolve, 5))
    }
    assert.equal(front.image.width, size)
  }
  await waitFor(128)
  assert.deepEqual(urls, [])
  assert.ok(pictures.requestNearbyDetail(camera, false, () => {}))
  await waitFor(1024)
  assert.ok(pictures.requestNearbyDetail(camera, true, () => {}))
  assert.equal(front.image.width, 1024)
  await waitFor(2048)
  assert.deepEqual(urls, ['/.local/texture-tiers/mid-front.webp', '/assets/front.webp'])
  assert.equal(back.image.width, 128)
})
