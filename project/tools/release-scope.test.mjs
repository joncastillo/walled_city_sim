import assert from 'node:assert/strict'
import test from 'node:test'
import { readyFiles } from './ready-manifest.mjs'
import { assertClientOnly } from './release-scope.mjs'
import { checkLightingOnly, checkSceneManifest, sceneManifest, withLighting } from './chunks/scene-manifest.mjs'

test('a client release accepts runtime changes and rejects scenery and pack format changes', () => {
  assert.doesNotThrow(() => assertClientOnly(['project/apps/graphics-setup.ts', 'project/tools/graphics-setup.test.mjs']))
  assert.doesNotThrow(() => assertClientOnly(['project/apps/weather.ts', 'project/engine/lighting/look.ts']))
  assert.throws(() => assertClientOnly(['project/world/kowloon/room/surface-light.webp']), /full scenery release/)
  assert.throws(() => assertClientOnly(['engine/ready-made/format.ts']), /full scenery release/)
  assert.throws(() => assertClientOnly(['package-lock.json']), /full scenery release/)
  assert.doesNotThrow(() => assertClientOnly(['project/apps/walking-map/surroundings.json',
    'project/tools/city/connections.py','project/progress/site-notes.js']))
  for (const path of ['project/tools/city/services.py','project/world/kowloon/ground/city/services.ts',
    'project/world/kowloon/ground/city/data/paths.json','project/tools/city/roof_life.py'])
    assert.throws(() => assertClientOnly([path]), /full scenery release/)
})

test('staging an existing browser pack includes every required file and rejects paths', () => {
  const world = { tier: 'high', lamps: 'high-1111111111111111', kept: 'high-2222222222222222',
    blocks: 'high-3333333333333333', pieces: [{ file: 'high-4444444444444444' }],
    textures: ['high-5555555555555555.png'],
    previews: { 'high-5555555555555555.png': 'high-6666666666666666.png' } }
  assert.deepEqual([...readyFiles(world, 'high')], [
    'high-1111111111111111.bin', 'high-2222222222222222.bin', 'high-3333333333333333.bin',
    'high-4444444444444444.bin', 'high-5555555555555555.png', 'high-6666666666666666.png',
  ])
  assert.throws(() => readyFiles({ ...world, lamps: '../file' }, 'high'), /invalid/)
  assert.throws(() => readyFiles(world, 'mid'), /Expected a mid export/)
})

test('replacing Unreal lights preserves the scene and updates the immutable release hash', () => {
  const old = sceneManifest({ chunks: [{ file: 'chunks/original.glb' }], objects: [{ id: 'shop' }],
    start: { at: [0, 0, 0] }, lamps: [{ strength: 10 }], sun: { strength: 2 } })
  const next = withLighting(old, { lamps: [{ strength: 20 }], sun: { strength: 3 } })
  assert.notEqual(next.assetRevision, old.assetRevision)
  assert.deepEqual(next.chunks, old.chunks)
  assert.deepEqual(next.lamps, [{ strength: 20 }])
  assert.deepEqual(old.lamps, [{ strength: 10 }])
  assert.doesNotThrow(() => checkLightingOnly(old, JSON.parse(JSON.stringify(next))))
  assert.throws(() => checkLightingOnly(old, sceneManifest({ ...next, chunks: [{ file: 'other.glb' }] })), /geometry/)
  assert.throws(() => checkLightingOnly(old, sceneManifest({ ...next, start: { at: [2, 0, 0] } })), /metadata/)
  assert.throws(() => checkSceneManifest({ ...next, lamps: old.lamps }), /verified Unreal scene manifest/)
  assert.throws(() => withLighting(old, { lamps: [] }), /no lamps/)
})
