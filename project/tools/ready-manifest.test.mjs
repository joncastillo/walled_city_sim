import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { checkLivePack, checkReadyManifest } from './ready-manifest.mjs'

test('the game release exports all three tiers one at a time', () => {
  const publish = readFileSync(new URL('./publish.mjs', import.meta.url), 'utf8')
  const { scripts } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
  assert.match(publish, /run\('npm --prefix \.\. run ready:all'\)/)
  assert.match(publish, /wrangler deploy[\s\S]*check-ready\.mjs --match-dist[\s\S]*writeFileSync\(state,/)
  assert.match(scripts['check:ready'], /node tools\/check-ready\.mjs$/)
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

function serve(t, tier, change = () => {}) {
  const prefix = tier === 'low' ? '' : tier + '-'
  const file = prefix + '1234567890abcdef'
  const world = { tier, lamps: file, kept: file, blocks: file, pieces: [{ file }] }
  if (prefix) world.textures = [file + '.png']
  const requests = []
  t.mock.method(globalThis, 'fetch', async (address, { method }) => {
    const name = new URL(address).pathname
    requests.push(method + ' ' + name)
    const type = name.endsWith('.json') ? 'application/json; charset=utf-8' :
      name.endsWith('.png') ? 'image/png' : 'application/octet-stream'
    return change(method, name) ?? new Response(method === 'GET' ? JSON.stringify(world) : null,
      { headers: { 'Content-Type': type } })
  })
  return { world, requests, file }
}

for (const tier of ['low', 'mid', 'high']) {
  test('verify the launcher, manifest and sample files for ' + tier, async t => {
    const { world, requests, file } = serve(t, tier)
    const path = '/ready/' + (tier === 'low' ? 'phone' : tier) + '.json'
    assert.equal(await checkLivePack(tier, JSON.stringify(world)), 1)
    const samples = ['HEAD /ready/' + file + '.bin']
    if (tier !== 'low') samples.push('HEAD /ready/' + file + '.png')
    assert.deepEqual(requests, ['HEAD ' + path, 'GET ' + path, ...samples])
  })
}

test('a missing desktop pack fails the check at the same point as Graphics setup', async t => {
  const { requests } = serve(t, 'high', () => new Response(null, { status: 404 }))
  await assert.rejects(checkLivePack('high'), /HEAD \/ready\/high\.json returned 404/)
  assert.deepEqual(requests, ['HEAD /ready/high.json'])
})

test('a successful HEAD cannot hide HTML served instead of scenery', async t => {
  serve(t, 'mid', method => method === 'GET' ? new Response('<html>', { headers: { 'Content-Type': 'text/html' } }) : null)
  await assert.rejects(checkLivePack('mid'), /GET .*200 text\/html/)
})

test('reject a previous build even if it has the right tier', async t => {
  const { world } = serve(t, 'high')
  await assert.rejects(checkLivePack('high', JSON.stringify({ ...world, lamps: 'high-0000000000000000' })), /differs/)
})

test('a live check never follows invalid file names in a manifest', async t => {
  const { world, requests } = serve(t, 'mid')
  world.pieces[0].file = '../other'
  await assert.rejects(checkLivePack('mid'), /invalid mid scenery/)
  assert.equal(requests.length, 2)
})

for (const extension of ['.bin', '.png']) {
  test('fail when the sample ' + extension + ' file is missing', async t => {
    serve(t, 'high', (_, name) => name.endsWith(extension) ? new Response(null, { status: 404 }) : null)
    await assert.rejects(checkLivePack('high'), /returned 404/)
  })
}
