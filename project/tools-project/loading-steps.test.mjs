import assert from 'node:assert/strict'
import test from 'node:test'
import { countFiles, fileWords } from '../../engine/loading-steps.ts'

test('file names read as plain words', () => {
  assert.equal(fileWords('/assets/noodle-phone-De8lhkPo.glb'), 'noodle phone')
  assert.equal(fileWords('/assets/surface-light-B_x9-12a.webp?retry=1'), 'surface light')
  // A plain word of eight letters at the end is part of the name.
  assert.equal(fileWords('/models/shop-lanterns.glb'), 'shop lanterns')
  const tiers = { 'materials/scans/wet-tile.jpg': { mid: 'mid-0123456789abcdef.webp' } }
  assert.equal(fileWords('/tiers/mid-0123456789abcdef.webp', tiers), 'wet tile')
  assert.equal(fileWords('/tiers/low-0123456789abcdef.webp', tiers), '')
})

test('files are counted once each, without the pictures inside a model', () => {
  const heard = [], passed = []
  const manager = { itemStart: url => passed.push(url), itemEnd: url => passed.push(url) }
  const stop = countFiles(manager, (done, of) => heard.push(done + '/' + of))
  manager.itemStart('a.glb'); manager.itemStart('blob:x'); manager.itemStart('b.glb')
  manager.itemEnd('blob:x'); manager.itemEnd('a.glb'); manager.itemEnd('b.glb')
  assert.deepEqual(heard, ['0/1', '0/2', '1/2', '2/2'])
  assert.equal(passed.length, 6)
  stop()
  manager.itemStart('c.glb')
  assert.equal(heard.length, 4)
})
