import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { unexpectedFiles } from './deploy-files.mjs'

test('the shared release check identifies every unexpected file in a staged build', t => {
  const cwd = process.cwd()
  const dir = mkdtempSync(join(tmpdir(), 'deploy-check-'))
  t.after(() => {
    process.chdir(cwd)
    rmSync(dir, { recursive: true, force: true })
  })
  process.chdir(fileURLToPath(new URL('../', import.meta.url)))
  mkdirSync(join(dir, 'assets'))
  writeFileSync(join(dir, 'index.html'), 'test')
  writeFileSync(join(dir, 'assets', 'game-example.js'), 'test')
  assert.deepEqual([...unexpectedFiles(dir)], [])
  writeFileSync(join(dir, 'npm-ci.log'), 'test')
  writeFileSync(join(dir, 'assets', 'private.txt'), 'test')
  assert.deepEqual([...unexpectedFiles(dir)].sort(), ['assets/private.txt', 'npm-ci.log'])
})
