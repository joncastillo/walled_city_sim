import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { allowStartup, recoveryMode } from '../engine/startup-recovery.ts'
import { configureTextures, startsLow, tier } from '../engine/quality.ts'
import { fitTextures, fallbackMap } from '../engine/phone-textures.ts'

test('normal tiers retain their existing recovery order', () => {
  for (const previous of [null, 'high', 'mid']) assert.equal(recoveryMode(false, previous), 'normal')
  assert.equal(recoveryMode(false, 'low'), 'safe')
  assert.equal(recoveryMode(true, 'safe'), 'pause')
})

test('interrupted Low tries lighter graphics once, then waits for a tap', () => {
  let marker = 'low'
  const status = { replaceChildren(message, link) { this.link = link }, hidden: true }
  const select = { dataset: {}, options: [{}] }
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
  const gl = { getParameter: () => 8192, canvas: { addEventListener(k, fn) { listeners[k] = fn } } }
  configureTextures(gl)
  assert.equal(tier, 'low')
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
  configureTextures(gl)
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
