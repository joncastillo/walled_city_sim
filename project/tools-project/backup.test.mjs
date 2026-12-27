import test from 'node:test'
import assert from 'node:assert/strict'
import { backup } from './backup.js'

test('the off-site store takes and returns copies with its key, and never deletes', async () => {
  const kept = new Map(), text = async stream => new Response(stream).text()
  const env = { BACKUP_KEY: 'tx2-key', BACKUPS: {
    head: async name => kept.has(name) ? {} : null,
    put: async (name, body) => { const data = await text(body); kept.set(name, data); return { size: data.length } },
    get: async name => kept.has(name) ? { body: new Response(kept.get(name)).body } : null,
    list: async ({ prefix }) => ({ objects: [...kept].filter(([name]) => name.startsWith(prefix)).map(([key, data]) => ({ key, size: data.length, uploaded: 'now' })), truncated: false }),
  } }
  const call = async (method, path, body, key = 'tx2-key') => {
    const found = await backup(new Request('https://x/api/backup' + path, { method, body, headers: { authorization: 'Bearer ' + key } }), env)
    return [found.status, found.headers.get('content-type').includes('json') ? await found.json() : await found.text()]
  }
  const file = 'files/' + 'ab'.repeat(32)
  assert.equal((await call('PUT', '/' + file, 'x', 'wrong'))[0], 401)
  assert.equal((await call('PUT', '/files/../secrets', 'x'))[0], 400)
  assert.deepEqual(await call('PUT', '/' + file, 'first'), [201, { name: file, size: 5 }])
  // The same file again is left as it is. A dated database copy may be sent again within its day.
  assert.deepEqual(await call('PUT', '/' + file, 'second'), [200, { name: file, kept: true }])
  await call('PUT', '/db/scenes-20261223.sqlite.gz', 'morning')
  await call('PUT', '/db/scenes-20261223.sqlite.gz', 'evening')
  assert.deepEqual([await call('GET', '/' + file), await call('GET', '/db/scenes-20261223.sqlite.gz')], [[200, 'first'], [200, 'evening']])
  assert.deepEqual((await call('GET', '?prefix=db/'))[1], { objects: [{ name: 'db/scenes-20261223.sqlite.gz', size: 7, at: 'now' }], cursor: null })
  assert.equal((await call('DELETE', '/' + file))[0], 405)
  assert.equal((await backup(new Request('https://x/api/backup'), {})).status, 503)
})
