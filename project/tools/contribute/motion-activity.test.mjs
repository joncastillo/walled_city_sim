import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { motionActivity } from './motion-activity.js'

const now = '2026-12-29T12:00:00.000Z'
const earlier = '2026-12-28T11:59:00.000Z'
const due = '2026-12-29T12:01:00.000Z'
function service() {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  const env = { DB: { prepare: sql => ({ bind: (...args) => ({ all: () => ({ results: db.prepare(sql).all(...args) }) }) }) } }
  const add = db.prepare(`insert into cpu_tasks
    (id,name,recipe,kind,parent,requires,input,state,lease_until,patience,created,updated)
    values(?,?,?,?,?,'hardware','secret',?,?,3,?,?)`)
  const pair = (id, motion, check, until = null, at = now) => {
    add.run(id, id, 'soma-walk', 'motion', null, motion, until, at, at)
    add.run(id + '-check', id, 'bake-walk', 'validation', id, check, until, at, at)
  }
  return { pair, read: () => motionActivity(env, now) }
}

test('a motion counts once, through lease expiry, handoff and verification', async () => {
  const { read, pair } = service()
  assert.deepEqual(await read(), [])
  pair('mum-first', 'open', 'open')
  pair('mum-early', 'claimed', 'open', due)
  pair('mum-expired', 'claimed', 'open', now)
  pair('mum-stopped', 'failed', 'open')
  pair('mum-won', 'done', 'open')
  pair('mum-retry', 'done', 'claimed', earlier)
  pair('mum-testing', 'done', 'claimed', due)
  pair('mum-checked', 'done', 'done')
  pair('mum-invalid', 'done', 'failed')
  pair('mum-archive', 'done', 'done', null, earlier)
  pair('mum-closed', 'failed', 'open', null, earlier)
  assert.deepEqual(await read(), [{ title: 'Mum at home', waiting: 2, running: 1, pending: 2, checking: 1, checked: 1, failed: 2 }])
})

test('only curated group labels and counts leave the CPU queue', async () => {
  const { read, pair } = service()
  pair('toCandle', 'open', 'open')
  pair('keung-secret-job', 'done', 'done')
  pair('arbitrary-private-name', 'open', 'open')
  const rows = await read()
  assert.deepEqual(rows.map(x => x.title), ['Other residents', 'Uncle Keung'])
  assert.doesNotMatch(JSON.stringify(rows), /private|secret|lease|hardware|toCandle/)
})
