import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkReadyManifest } from './ready-manifest.mjs'

test('the game release exports all three tiers one at a time', () => {
  const publish = readFileSync(new URL('./publish.mjs', import.meta.url), 'utf8')
  const { scripts } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
  assert.match(publish, /run\('npm --prefix \.\. run ready:all'\)/)
  assert.deepEqual(scripts['ready:all'].split(' && '), ['low', 'mid', 'high'].map(tier => 'npm run ready -- --tier=' + tier))
})

for (const tier of ['low', 'mid', 'high']) {
  test(tier + ' validates pieces and any external textures before publishing its manifest', () => {
    const prefix = tier === 'low' ? '' : tier + '-'
    const names = Array.from({ length: 6 }, (_, i) => prefix + String(i).padStart(16, '0') + (i >= 4 ? '.png' : ''))
    const [lamps, kept, blocks, file, full, small] = names
    const world = { tier, lamps, kept, blocks, pieces: [{ file }] }
    if (tier !== 'low') Object.assign(world, { textures: [full, small], previews: { [full]: small } })
    const saved = new Set(names.slice(0, tier === 'low' ? 4 : 6))
    checkReadyManifest(world, tier, saved)
    for (const name of saved) {
      const missing = new Set(saved)
      missing.delete(name)
      assert.throws(() => checkReadyManifest(world, tier, missing), /scenery file/)
    }
    assert.throws(() => checkReadyManifest({ ...world, pieces: [] }, tier, saved), /pieces/)
    assert.throws(() => checkReadyManifest({ ...world, tier: 'another' }, tier, saved), /Expected/)
    assert.throws(() => checkReadyManifest({ ...world, previews: { [full]: 'unlisted' } }, tier, saved), /scenery file/)
    assert.throws(() => checkReadyManifest({ ...world, lamps: '../bad' }, tier, saved), /scenery file/)
  })
}
