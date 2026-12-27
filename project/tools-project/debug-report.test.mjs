import test from 'node:test'
import assert from 'node:assert/strict'
import { debugReport } from './debug-report.js'

test('anyone can send a debug report, and only the key can list, read and remove it', async () => {
  const kept = new Map()
  const env = { BACKUP_KEY: 'tx2-key', FILES: {
    put: async (name, body) => { kept.set(name, body) },
    get: async name => kept.has(name) ? { body: new Response(kept.get(name)).body } : null,
    delete: async name => { kept.delete(name) },
    list: async ({ prefix, limit }) => ({ objects: [...kept].filter(([name]) => name.startsWith(prefix)).slice(0, limit).map(([key, data]) => ({ key, size: data.length })) }),
  } }
  const call = async (method, path = '', body, key) => {
    const found = await debugReport(new Request('https://x/api/debug-report' + path, { method, body, headers: key ? { authorization: 'Bearer ' + key } : {} }), env)
    return [found.status, await found.json()]
  }
  const [status, { id }] = await call('POST', '', JSON.stringify({ version: 1, visit: { steps: [] } }))
  assert.equal(status, 201)
  assert.match(id, /^[0-9a-f]{8}$/)
  assert.equal((await call('POST', '', 'not json'))[0], 400)
  assert.equal((await call('POST', '', '[1]'))[0], 400)
  assert.equal((await call('POST', '', JSON.stringify({ pad: 'x'.repeat(210 * 1024) })))[0], 413)
  assert.equal((await call('GET'))[0], 401)
  assert.equal((await call('GET', '', undefined, 'wrong'))[0], 401)
  const [, { reports }] = await call('GET', '', undefined, 'tx2-key')
  assert.equal(reports.length, 1)
  assert.ok(reports[0].name.endsWith('-' + id + '.json'))
  assert.equal((await call('GET', '/../secrets', undefined, 'tx2-key'))[0], 400)
  assert.deepEqual(await call('GET', '/' + reports[0].name, undefined, 'tx2-key'), [200, { version: 1, visit: { steps: [] } }])
  assert.equal((await call('DELETE', '/' + reports[0].name))[0], 401)
  assert.deepEqual(await call('DELETE', '/' + reports[0].name, undefined, 'tx2-key'), [200, { removed: reports[0].name }])
  assert.deepEqual((await call('GET', '', undefined, 'tx2-key'))[1], { reports: [] })
  assert.equal((await debugReport(new Request('https://x/api/debug-report', { method: 'POST', body: '{}' }), {})).status, 503)
})

test('a day takes a limited number of reports', async () => {
  const env = { FILES: { put: async () => {}, list: async ({ limit }) => ({ objects: Array(limit).fill({ key: 'debug-reports/x', size: 1 }) }) } }
  const found = await debugReport(new Request('https://x/api/debug-report', { method: 'POST', body: '{}' }), env)
  assert.equal(found.status, 429)
})
