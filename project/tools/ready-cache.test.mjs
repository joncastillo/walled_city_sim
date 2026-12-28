import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile, copyFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { readyCache } from './ready-cache.mjs'

test('reuse only intact bytes for the exact input and compression version', async t => {
  const root = await mkdtemp(join(tmpdir(), 'ready-test-'))
  t.after(() => rm(root, { recursive: true }))
  const cache = readyCache(root), a = 'a'.repeat(64), b = 'a'.repeat(63) + 'b'
  const bytes = gzipSync('an exported piece')
  assert.equal(await cache.read(a), undefined)
  await cache.save(a, bytes)
  assert.deepEqual(await cache.read(a), bytes)
  assert.equal(await cache.read(b), undefined)
  assert.equal(await readyCache(join(root, 'next')).read(a), undefined)
  await copyFile(join(root, a), join(root, b))
  assert.equal(await cache.read(b), undefined)
  await writeFile(join(root, a), Buffer.alloc(50))
  assert.equal(await cache.read(a), undefined)
  await cache.save(a, bytes)
  assert.deepEqual(await cache.read(a), bytes)
  await assert.rejects(cache.read('../outside'), /Invalid/)
})
