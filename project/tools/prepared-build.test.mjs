import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, renameSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { checkPrepared } from './prepared-build.mjs'

const commit = '1234567890'.repeat(4)

function fixture(t) {
  const dist = mkdtempSync(join(tmpdir(), 'prepared-game-'))
  t.after(() => rmSync(dist, { recursive: true, force: true }))
  mkdirSync(join(dist, 'assets'))
  mkdirSync(join(dist, 'ready'))
  writeFileSync(join(dist, 'index.html'), 'Version 123456789 today <script src="/assets/app.js"></script>')
  writeFileSync(join(dist, 'assets/app.js'), 'game')
  for (const tier of ['low', 'mid', 'high']) {
    const file = (tier === 'low' ? '' : tier + '-') + 'a'.repeat(16)
    const world = { tier, lamps: file, blocks: file, kept: file, pieces: [{ file }] }
    writeFileSync(join(dist, 'ready', (tier === 'low' ? 'phone' : tier) + '.json'), JSON.stringify(world))
    writeFileSync(join(dist, 'ready', file + '.bin'), 'pack')
  }
  return dist
}

test('accepts a complete build and rejects another revision or missing entry assets', t => {
  const dist = fixture(t)
  checkPrepared(commit, dist)
  assert.throws(() => checkPrepared('b'.repeat(40), dist), /does not match/)
  rmSync(join(dist, 'assets/app.js'))
  assert.throws(() => checkPrepared(commit, dist), /app.js/)
})

test('rejects old, empty and missing scenery before upload', t => {
  const dist = fixture(t)
  const high = join(dist, 'ready/high.json')
  utimesSync(high, 1, 1)
  assert.throws(() => checkPrepared(commit, dist), /predates/)
  rmSync(high)
  assert.throws(() => checkPrepared(commit, dist), /high.json/)
  writeFileSync(join(dist, 'ready/mid-aaaaaaaaaaaaaaaa.bin'), '')
  assert.throws(() => checkPrepared(commit, dist), /mid-aaaaaaaaaaaaaaaa.bin/)
})

test('prepared release dry run skips the build and scenery exporters', t => {
  const root = fixture(t)
  const dist = join(root, 'dist')
  mkdirSync(dist)
  for (const file of ['assets', 'index.html', 'ready']) renameSync(join(root, file), join(dist, file))
  const { scripts } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url)))
  const args = scripts['release:prepared'].split(' ').filter(arg => arg.startsWith('--'))
  const publish = new URL('./publish.mjs', import.meta.url)
  // Intercept every external command in a separate process. No network or credentials.
  const result = execFileSync(process.execPath, ['--input-type=module', '-e', `
    import child from 'node:child_process'
    import { syncBuiltinESMExports } from 'node:module'
    child.execFileSync = (cmd, args) => {
      if (cmd !== 'git') return
      if (args[0] === 'rev-parse') return '${commit}'
      if (args[0] === 'branch') return 'main'
      return ''
    }
    child.spawnSync = () => { throw Error('Unexpected subprocess') }
    syncBuiltinESMExports()
    await import('${publish.href}')
  `, '--', ...args, '--dry-run'], { cwd: root, encoding: 'utf8' })
  assert.match(result, /check:seams -- --reuse-passed/)
  assert.match(result, /wrangler deploy .*--dry-run/)
  assert.doesNotMatch(result, /run (build|ready:all)/)
})
