import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildStage } from './build-stage.mjs'

function fixture(t) {
  const previous = process.cwd()
  const folder = mkdtempSync(join(tmpdir(), 'admin-build-'))
  process.chdir(folder)
  t.after(() => {
    process.chdir(previous)
    rmSync(folder, { recursive: true, force: true })
  })
  const calls = []
  const state = { source: 'one', stop: null }
  function execute(tier) {
    calls.push(tier)
    if (state.stop === tier) throw Error('Interrupted')
    mkdirSync('dist/ready', { recursive: true })
    if (tier === 'browser') {
      writeFileSync('dist/index.html', 'ok')
      return
    }
    const name = tier === 'low' ? 'phone' : tier
    const file = (tier === 'low' ? '' : tier + '-') + 'a'.repeat(16)
    writeFileSync('dist/ready/' + file + '.bin', 'ok')
    writeFileSync('dist/ready/' + name + '.json', JSON.stringify({
      tier, lamps: file, kept: file, blocks: file, pieces: [{ file }],
    }))
  }
  function run(mode = 'resume') {
    calls.length = 0
    for (const part of ['browser', 'scenery']) buildStage(part, mode, execute, () => state.source)
    return calls
  }
  return { run, state, calls }
}

const all = ['browser', 'low', 'mid', 'high']

test('interruption preserves finished stages, clean ignores them', t => {
  const { state, calls, run } = fixture(t)
  state.stop = 'mid'
  assert.throws(() => run(), /Interrupted/)
  assert.deepEqual(calls, ['browser', 'low', 'mid'])
  state.stop = null
  assert.deepEqual(run(), ['mid', 'high'])
  assert.deepEqual(run(), [])
  assert.deepEqual(run('clean'), all)
  state.stop = 'browser'
  assert.throws(() => run('clean'), /Interrupted/)
  state.stop = null
  assert.deepEqual(run(), all)
})

test('same-size corruption invalidates the affected tier, browser changes invalidate all tiers', t => {
  const { run, state } = fixture(t)
  assert.deepEqual(run(), all)
  writeFileSync('dist/ready/mid-aaaaaaaaaaaaaaaa.bin', 'no')
  assert.deepEqual(run(), ['mid'])
  rmSync('dist/ready/high.json')
  assert.deepEqual(run(), ['high'])
  writeFileSync('dist/index.html', 'no')
  assert.deepEqual(run(), all)
  state.source = 'two'
  assert.deepEqual(run(), all)
  state.source = null
  assert.deepEqual(run(), all)
  assert.deepEqual(run(), all)
  assert.throws(() => run('bogus'), /Invalid/)
})
