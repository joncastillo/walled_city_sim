import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { groupFiles, megabytes, shared } from '../apps/download-groups.ts'

const store = new Map()
let fetched, broken = false, answer
const path = one => new URL(one.url ?? one, 'https://game.test').pathname
globalThis.caches = { open: async () => ({
  match: async one => store.get(path(one))?.clone(),
  keys: async () => [...store.keys()].map(one => ({ url: 'https://game.test' + one })),
  put: async (one, data) => { if (broken) throw Error('No space'); store.set(path(one), data) }, delete: async one => store.delete(path(one)),
}) }
globalThis.fetch = async one => { fetched.push(one); return answer() }
const { dropKept, keepOnly, keptBlob, keptFile, keptSizes } = await import('../../engine/kept-files.ts')
const settled = () => new Promise(resolve => setTimeout(resolve, 5))
beforeEach(() => { store.clear(); fetched = []; broken = false; answer = () => new Response(new Uint8Array([1, 2, 3])) })

test('a file is fetched once, listed with its size, and fetched again after it was removed', async () => {
  for (let n = 0; n < 2; n++) assert.deepEqual([...new Uint8Array(await keptFile('/ready/a.bin'))], [1, 2, 3])
  assert.equal(fetched.length, 1)
  assert.deepEqual([...await keptSizes()], [['/ready/a.bin', 3]])
  await dropKept(['/ready/a.bin'])
  assert.equal((await keptSizes()).size, 0)
  await keptFile('/ready/a.bin')
  assert.equal(fetched.length, 2)
})

test('overlapping reads share a download but receive independently transferable buffers', async () => {
  const address = '/ready/a.bin'
  const [prefetched, opened] = await Promise.all([keptFile(address), keptFile(address)])
  structuredClone(prefetched, { transfer: [prefetched] })
  assert.deepEqual([...new Uint8Array(opened)], [1, 2, 3])
  assert.equal((await keptSizes()).get(address), 3)
  assert.equal(fetched.length, 1)
})

test('image decoders can share one immutable blob with a buffer reader', async () => {
  const path = '/ready/texture.png'
  const [a, b, buffer] = await Promise.all([keptBlob(path), keptBlob(path), keptFile(path)])
  assert.equal(a, b)
  structuredClone(buffer, { transfer: [buffer] })
  assert.deepEqual([...new Uint8Array(await a.arrayBuffer())], [1, 2, 3])
  assert.equal(fetched.length, 1)
})

test('without space the file still arrives, and a wrong answer is not kept', async () => {
  answer = () => new Response('<p>Sign in</p>', { headers: { 'content-type': 'text/html' } })
  await keptFile('/ready/b.bin')
  await settled()
  assert.equal(store.size, 0)
  answer = () => new Response('', { status: 404 })
  await assert.rejects(keptFile('/ready/c.bin'), /did not arrive: 404/)
  broken = true
  answer = () => new Response(new Uint8Array(2))
  assert.equal((await keptFile('/ready/d.bin')).byteLength, 2)
  await settled()
  assert.equal(store.size, 0)
  await dropKept([])
})

test('files of an earlier release go without clearing other quality tiers', async () => {
  for (const name of ['mid-old', 'mid-new', 'high-current']) await keptFile('/ready/' + name + '.bin')
  await keepOnly(['/ready/mid-new.bin'], one => one.startsWith('/ready/mid-'))
  assert.deepEqual([...store.keys()], ['/ready/mid-new.bin', '/ready/high-current.bin'])
})

test('each file is under its nearest place, and what is wide or everywhere is shared', () => {
  const places = [{ group: 'Lane', at: { x: 0, z: 0 } }, { group: 'Road', at: { x: 100, z: 0 } }]
  const files = [{ address: 'a', box: [1, 0, 0, 2, 1, 1] }, { address: 'b', box: [90, 0, 0, 91, 1, 1] },
    { address: 'c', box: [0, 0, 0, 80, 1, 1] }, { address: 'd' }]
  const groups = groupFiles(files, places, (box, at) => Math.abs(box[0] - at.x))
  assert.deepEqual(groups.map(one => one.name + ': ' + one.addresses), ['Lane: a', 'Road: b', shared + ': c,d'])
  assert.equal(megabytes(2.6e6), '3 MB')
})
