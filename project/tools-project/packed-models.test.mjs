import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { GLTFLoader, isPacked, plainModel, unpack, unpackModel } from '../../engine/packed-models.ts'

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

test('a browser that remembers a file as missing gets it on the next try', async t => {
  const real = globalThis.fetch
  t.after(() => { globalThis.fetch = real; delete globalThis.ProgressEvent; delete globalThis.self })
  globalThis.self ??= globalThis
  globalThis.ProgressEvent ??= class extends Event {}
  const address = 'http://localhost/pads.glb'
  globalThis.fetch = async asked => new URL(asked.url).search ? new Response(plain) : new Response('', { status: 404 })
  const { scene } = await new GLTFLoader().loadAsync(address)
  assert.ok(scene.children.length)
})

test('a packed model is read the same as a plain one, and its body is not copied again', async t => {
  t.after(() => { delete globalThis.self })
  globalThis.self ??= globalThis
  const read = data => new Promise((done, failed) => new GLTFLoader().parse(data, '', done, failed))
  const numbers = ({ scene }) => {
    const all = []
    scene.traverse(({ name, geometry }) => all.push(name, ...Object.values(geometry?.attributes ?? {}).map(one => [...one.array]),
      [...(geometry?.index?.array ?? [])]))
    return all
  }
  assert.deepEqual(numbers(await read(own(gzipSync(plain)))), numbers(await read(own(plain))))
  const data = await unpackModel(own(gzipSync(plain))), at = 28 + plain.readUInt32LE(12)
  assert.equal(data.byteLength, at)
  assert.equal(data.slice(at, plain.length), data.slice(at, plain.length))
  assert.deepEqual(Buffer.from(data.slice(at, plain.length)), plain.subarray(at))
  await assert.rejects(unpackModel(own(gzipSync(plain.subarray(0, plain.length - 9)))), /not complete/)
})
