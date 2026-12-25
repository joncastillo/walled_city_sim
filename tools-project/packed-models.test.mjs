import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { GLTFLoader, isPacked, plainModel, unpack } from '../engine/packed-models.ts'

const plain = readFileSync('components/architecture/b1-parts/stool.glb')
const own = buffer => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)

test('a packed model comes back byte for byte', async () => {
  const packed = own(gzipSync(plain))
  assert.ok(isPacked(packed))
  assert.ok(!isPacked(own(plain)))
  assert.deepEqual(Buffer.from(await unpack(packed)), plain)
  assert.deepEqual(Buffer.from(await plainModel(packed)), plain)
  assert.deepEqual(Buffer.from(await plainModel(own(plain))), plain)
})

test('a damaged packed file reports an error once and never loads', async () => {
  const damaged = own(gzipSync(plain).subarray(0, 200))
  let errors = 0
  await new Promise(done => new GLTFLoader().parse(damaged, '', () => assert.fail('loaded'), () => { errors++; done() }))
  assert.equal(errors, 1)
})

test('a download that fails is tried again before anyone hears of it', async t => {
  const real = globalThis.fetch
  t.after(() => { globalThis.fetch = real; delete globalThis.ProgressEvent; delete globalThis.self })
  // Two things of a browser that the loader reads.
  globalThis.self ??= globalThis
  globalThis.ProgressEvent ??= class extends Event {}
  let asked = 0
  globalThis.fetch = async () => {
    if (++asked < 2) throw new TypeError('Failed to fetch')
    return new Response(plain)
  }
  const { scene } = await new GLTFLoader().loadAsync('http://localhost/stool.glb')
  assert.equal(asked, 2)
  assert.ok(scene.children.length)
})
