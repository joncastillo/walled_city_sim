import assert from 'node:assert/strict'
import test from 'node:test'
import { autoTextures, detailRadius, drawDistance, supportsWebGpuTier, textureLimit } from '../../engine/graphics-preferences.ts'

test('draw distance accepts the menu values and defaults to 70 metres', () => {
  for (const value of [30, 50, 70, 100]) assert.equal(drawDistance(String(value)), value)
  for (const value of [null, 'auto', '-1', 'Infinity', '500']) assert.equal(drawDistance(value), 70)
})

test('desktop WebGPU works with full Ultra, Low and prebuilt Mid', () => {
  for (const tier of ['low', 'high']) {
    assert.equal(supportsWebGpuTier(tier, false, false), true)
    assert.equal(supportsWebGpuTier(tier, true, false), true)
  }
  assert.equal(supportsWebGpuTier('mid', false, false), false)
  assert.equal(supportsWebGpuTier('mid', true, false), true)
  assert.equal(supportsWebGpuTier('mid', false, true), true)
})

test('Auto resolves the same recovery limit as the renderer', () => {
  assert.equal(textureLimit(null, null), 'high')
  assert.equal(textureLimit('high', null), 'mid')
  assert.equal(textureLimit('mid', null), 'low')
  assert.equal(textureLimit('low', null), 'low')
  assert.equal(textureLimit(null, 'mid'), 'mid')
  assert.equal(textureLimit(null, 'low'), 'low')
})

test('a desktop RTX 4090 can use Ultra automatically and the launcher releases its probe', t => {
  let released = 0, interrupted = null
  const gl = {
    MAX_TEXTURE_SIZE: 1,
    getParameter: key => key === 1 ? 16384 : 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 Direct3D11)',
    getExtension: key => key === 'WEBGL_lose_context' ? { loseContext: () => released++ } : { UNMASKED_RENDERER_WEBGL: 2 }
  }
  for (const [name, value] of Object.entries({
    document: { createElement: () => ({ getContext: () => gl }) },
    navigator: { hardwareConcurrency: 32, deviceMemory: 32, maxTouchPoints: 0 },
    matchMedia: () => ({ matches: false }),
    sessionStorage: { getItem: key => key === 'loading-textures' ? interrupted : null }
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original)
      else delete globalThis[name]
    })
  }
  assert.equal(autoTextures(), 'high')
  interrupted = 'high'
  assert.equal(autoTextures(), 'mid')
  assert.equal(released, 2)
})

test('detail radius is independent of the camera range and defaults to five metres', () => {
  for (const value of [3, 5, 10, 15, 20, 30]) assert.equal(detailRadius(String(value)), value)
  for (const value of [null, 'auto', '-1', 'Infinity', '70']) assert.equal(detailRadius(value), 5)
})
