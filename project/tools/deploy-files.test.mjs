import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { unexpectedFiles } from './deploy-files.mjs'
import { simpleFiles } from './simple-street/files.mjs'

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
  const cutaway = join(dir,'assets','cutaway-1234abcd.jpg')
  writeFileSync(cutaway,'unreviewed')
  assert.deepEqual([...unexpectedFiles(dir)], ['assets/cutaway-1234abcd.jpg'])
  copyFileSync('progress/cutaway.jpg',cutaway)
  assert.deepEqual([...unexpectedFiles(dir)], [])
  writeFileSync(join(dir, 'npm-ci.log'), 'test')
  writeFileSync(join(dir, 'assets', 'private.txt'), 'test')
  assert.deepEqual([...unexpectedFiles(dir)].sort(), ['assets/private.txt', 'npm-ci.log'])
})

test('the simple street is published whole, and nothing else beside it', t => {
  const cwd = process.cwd(), dir = mkdtempSync(join(tmpdir(), 'simple-check-'))
  t.after(() => {
    process.chdir(cwd)
    rmSync(dir, { recursive: true, force: true })
  })
  process.chdir(fileURLToPath(new URL('../', import.meta.url)))
  const folder = join(dir, 'simple', 'mid'), code = '-0123456789abcdef'
  mkdirSync(folder, { recursive: true })
  const list = { file: 'street' + code + '.bin', colours: ['colours-0' + code + '.webp'], glow: ['glow-0' + code + '.webp'] }
  writeFileSync(join(folder, 'street.json'), JSON.stringify(list))
  assert.throws(() => simpleFiles(dir, 'mid'), /Missing/)
  for (const name of [list.file, ...list.colours, ...list.glow]) writeFileSync(join(folder, name), 'test')
  assert.equal(simpleFiles(dir, 'mid').length, 4)
  assert.deepEqual([...unexpectedFiles(dir)], [])
  writeFileSync(join(folder, 'street.bin'), 'test')
  assert.deepEqual([...unexpectedFiles(dir)], ['simple/mid/street.bin'])
})
