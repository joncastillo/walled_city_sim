import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { contribute } from './api.js'
import { publicReferences } from '../../progress/references.js'
import siteWorker from '../site-worker.js'
import { periods, weekStart } from './periods.js'

// The same calls the service makes on Cloudflare, backed by a local database.
function d1(db) {
  const make = (sql, args = []) => ({
    bind: (...next) => make(sql, next),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const done = db.prepare(sql).run(...args); return { meta: { changes: Number(done.changes), last_row_id: Number(done.lastInsertRowid) } } },
  })
  return { prepare: sql => make(sql), batch: async list => {
    const results = []
    for (const item of list) results.push(await item.run())
    return results
  } }
}

function site() {
  const db = new DatabaseSync(':memory:'), shared = new DatabaseSync(':memory:'), files = new Map()
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  shared.exec(readFileSync(new URL('./shared-accounts.sql', import.meta.url), 'utf8'))
  const env = { DB: d1(db), ACCOUNTS: d1(shared), CONTRIBUTE_ADMIN_KEY: 'owner-key',
    FILES: { put: async (name, bytes) => void files.set(name, bytes), get: async name => files.has(name) ? { body: files.get(name) } : null,
      delete: async name => void files.delete(name), list: async ({ prefix }) => ({ objects: [...files.keys()].filter(name => name.startsWith(prefix)).map(key => ({ key })), truncated: false }) } }
  const call = async (method, path, { token, cookie, origin, body, form, bytes, at = '2026-12-23T10:00:00.000Z' } = {}) => {
    const headers = token ? { authorization: 'Bearer ' + token } : {}
    if (cookie) headers.cookie = cookie
    if (origin) headers.origin = origin
    if (body) headers['content-type'] = 'application/json'
    const found = await contribute(new Request('https://x/api/contribute/' + path, { method, headers, body: bytes || form || (body && JSON.stringify(body)) }), env, at)
    return { status: found.status, data: found.headers.get('content-type')?.includes('json') ? await found.json() : null,
      cookie: found.headers.get('set-cookie')?.split(';')[0], to: found.headers.get('location') }
  }
  // What a new contributor does: make a shared account on the page, then make a key for the script.
  const join = async (name, weekly_cap) => {
    const made = await call('POST', 'account/signup', { body: { username: name, password: 'correct horse' } })
    const token = (await call('POST', 'key', { cookie: made.cookie })).data.key
    if (weekly_cap) await call('POST', 'cap', { token, body: { weekly_cap } })
    return token
  }
  return { call, join, files, env, shared }
}

const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5, 6, 7, 8, 9])])
const fields = values => { const form = new FormData(); for (const [k, v] of Object.entries(values)) form.append(k, v); return form }
const pr = 'https://github.com/someone/walled_city_sim/pull/7'

test('community contributions rank and filter objects, keep generations together and protect private previews', async () => {
  const { call, join, env, files } = site()
  const token = await join('Reader')
  await env.DB.prepare("insert into contributors(id,name,nick,token_hash,created) values('builder','Builder_01','Keep this private','builder-hash','2026-12-22')").run()
  const parent = 'a'.repeat(64), before = 'b'.repeat(64), after = 'c'.repeat(32) + '.jpg', privatePhoto = 'd'.repeat(32) + '.jpg'
  files.set('work/shot/' + before, 'before')
  files.set(after, 'after')
  files.set(privatePhoto, 'private')
  files.set('work/board.json', JSON.stringify({ items: [{
    key: 'door', title: 'Glazed door', group: 'Barber shop', note: 'Timber frame', private_ref_count: 1,
    refs: [{ id: parent, boxes: [[.2, .2, .3, .3]] }],
  }] }))
  for (let i = 0; i < 11; i++) {
    await env.DB.prepare("insert into tasks(id,title,kind,source,created,brief) values(?,?,'rendering',?,'2026-12-22','')").bind('task-' + i, 'Task ' + i, 'board:' + (i === 0 ? 'door' : 'object-' + i)).run()
    await env.DB.prepare("insert into contributions(id,contributor,kind,state,at,task,previous,current,result_score,text) values(?,'builder','token','accepted','2026-12-22',?,?,?,?,?)")
      .bind('result-' + i, 'task-' + i, before, after, 90 - i, 'Helper response').run()
  }
  await env.DB.prepare("insert into contributions(id,contributor,kind,state,at,task,previous,current,result_score,outcome) values('another','builder','token','accepted','2026-12-23','task-0',?,?,87,'no-update')").bind(privatePhoto, after).run()
  await env.DB.prepare("insert into contributions(id,contributor,kind,state,at,image,private) values('photo','builder','photo','accepted','2026-12-22',?,1)").bind(privatePhoto).run()
  assert.equal((await call('GET', 'community')).status, 401)
  const first = (await call('GET', 'community', { token })).data
  assert.equal(first.rows.length, 10)
  assert.equal(first.more, true)
  assert.equal((await call('GET', 'community?from=10', { token })).data.rows.length, 1)
  const match = (await call('GET', 'community?username=Builder_01&metadata=timber%20rendering&limit=999', { token })).data
  assert.equal(match.limit, 100)
  assert.equal(match.rows.length, 1)
  const [object] = match.rows
  assert.deepEqual([object.title, object.place, object.private_references], ['Glazed door', 'Barber shop', 1])
  assert.equal(object.references[0].id, parent)
  assert.equal(object.generations.length, 2)
  assert.deepEqual(object.generations.map(row => [row.username, row.score, row.not_kept]), [['Builder_01', 87, true], ['Builder_01', 90, false]])
  assert.equal(JSON.stringify(match).includes('Keep this private'), false)
  assert.equal(object.generations[0].after, null)
  assert.equal((await call('GET', 'community/preview?id=another&side=before', { token })).status, 404)
  assert.equal((await call('GET', 'community/preview?id=result-0&side=before', { token })).status, 200)
  assert.equal((await call('GET', 'community/preview?id=result-0&side=after', { token })).status, 200)
  assert.equal((await call('GET', 'community/history?object=door&from=1', { token })).data.generations[0].id, 'result-0')
})

test('the leaderboard ranks people separately from project helpers before taking the top 50', async () => {
  const { call, env } = site()
  for (let i = 0; i < 53; i++) {
    await env.DB.prepare("insert into contributors(id,name,token_hash,created,trusted,blocked,nick) values(?,?,?,'2026-12-22',?,?,?)")
      .bind('u' + i, 'User_' + i, 'hash' + i, +(i > 0 && i < 52), +(i === 52), 'Builder ' + i).run()
    await env.DB.prepare("insert into totals(period,contributor,tokens,tasks,photos,notes) values('all',?,?,?,?,?)")
      .bind('u' + i, 100 + i, 53 - i, 1, i).run()
  }
  const board = async query => (await call('GET', 'board?period=all&' + query)).data.rows
  const all = await board('by=tokens')
  assert.equal(all.length, 50)
  assert.equal(all[0].shown, 'Builder 51')
  const people = await board('audience=people&by=tokens')
  assert.deepEqual(people.map(row => [row.shown, row.tokens]), [['Builder 0', 100]])
  assert.equal((await board('audience=helpers&by=tasks'))[0].shown, 'Builder 1')
  assert.equal((await board('audience=helpers&by=help'))[0].shown, 'Builder 51')
  assert.equal((await call('GET', 'board?audience=unknown')).status, 400)
  assert.equal((await call('GET', 'board?by=constructor')).status, 400)
})

test('periods use UTC days and ISO weeks', () => {
  assert.deepEqual(periods('2026-12-23T10:00:00Z'), ['day:2026-12-23', 'week:2026-W52', 'month:2026-12', 'year:2026', 'all'])
  assert.equal(periods('2027-01-01T00:00:00Z')[1], 'week:2026-W53')
  assert.equal(weekStart('2026-12-23T10:00:00Z'), '2026-12-21T00:00:00.000Z')
})

test('sign-in uses the shared accounts, and the script uses a key made on the page', async () => {
  const { call, shared } = site()
  assert.equal((await call('POST', 'account/signup', { body: { username: 'ab', password: 'long enough' } })).status, 400)
  assert.equal((await call('POST', 'account/signup', { body: { username: 'Mei_Fan', password: 'short' } })).status, 400)
  const made = await call('POST', 'account/signup', { body: { username: 'Mei_Fan', password: 'long enough' } })
  assert.deepEqual([made.status, made.data.name], [201, 'Mei_Fan'])
  assert.match(made.cookie, /^kowloon_session=[A-Za-z0-9_-]{40,}$/)
  assert.equal((await call('POST', 'account/signup', { body: { username: 'mei_fan', password: 'long enough' } })).status, 409)
  // The other sites keep passwords the same way, so the stored row has a base64 salt and hash and the session only a hash.
  const row = shared.prepare('select salt, hash from users').get()
  assert.deepEqual([atob(row.salt).length, atob(row.hash).length], [16, 32])
  assert.equal(shared.prepare('select count(*) n from sessions where token_hash=?').get(made.cookie.split('=')[1]).n, 0)
  assert.equal((await call('GET', 'me')).status, 401)
  assert.equal((await call('GET', 'me', { cookie: made.cookie })).data.name, 'Mei_Fan')
  assert.equal((await call('POST', 'cap', { cookie: made.cookie, origin: 'https://evil.example', body: {} })).status, 403)
  assert.equal((await call('POST', 'account/login', { body: { login: 'Mei_Fan', password: 'wrong guess' } })).status, 401)
  const again = await call('POST', 'account/login', { body: { login: 'mei_fan', password: 'long enough' } })
  assert.equal((await call('GET', 'me', { cookie: again.cookie })).data.name, 'Mei_Fan')
  const first = (await call('POST', 'key', { cookie: again.cookie })).data.key, second = (await call('POST', 'key', { cookie: again.cookie })).data.key
  assert.deepEqual([(await call('GET', 'me', { token: first })).status, (await call('GET', 'me', { token: second })).data.name], [401, 'Mei_Fan'])
  await call('POST', 'account/logout', { cookie: again.cookie })
  assert.deepEqual([(await call('GET', 'me', { cookie: again.cookie })).status, (await call('GET', 'me', { cookie: made.cookie })).status], [401, 200])
  assert.equal((await call('POST', 'join', { body: { name: 'Old Script' } })).status, 410)
})

test('Google sign-in waits for its keys, and too many password tries are slowed', async () => {
  const { call } = site()
  assert.equal((await call('GET', 'info')).data.google, false)
  const off = await call('GET', 'account/google')
  assert.deepEqual([off.status, off.to], [302, 'https://x/progress/contributions.html#google=off'])
  for (let n = 0; n < 12; n++) assert.equal((await call('POST', 'account/login', { body: { login: 'nobody', password: 'wrong guess' } })).status, 401)
  assert.equal((await call('POST', 'account/login', { body: { login: 'nobody', password: 'wrong guess' } })).status, 429)
})

test('a photo needs a description and a source, and defaults to private', async () => {
  const { call, join } = site(), token = await join('Photo_Giver')
  const short = await call('POST', 'photos', { token, form: fields({ description: 'a lane', source: 'mine', image: png }) })
  assert.equal(short.status, 400)
  const fake = await call('POST', 'photos', { token, form: fields({ description: 'The lane beside the noodle shop in 1988', source: 'My father took it', image: new Blob(['not an image']) }) })
  assert.equal(fake.status, 415)
  const sent = await call('POST', 'photos', { token, form: fields({ description: 'The lane beside the noodle shop in 1988', source: 'My father took it', place: 'Kwong Ming Street', image: png }) })
  assert.equal(sent.status, 201)
  const [row] = (await call('GET', 'pending', { token: 'owner-key' })).data
  assert.deepEqual([row.private, row.anonymize], [1, 1])
  assert.equal((await call('GET', 'file/' + row.image)).status, 401)
  assert.equal((await call('GET', 'board?period=all&by=photos')).data.rows.length, 0)
  assert.equal((await call('POST', 'review', { token, body: { id: row.id, accept: true } })).status, 401)
  assert.equal((await call('POST', 'review', { token: 'owner-key', body: { id: row.id, accept: true } })).status, 200)
  assert.equal((await call('POST', 'review', { token: 'owner-key', body: { id: row.id, accept: true } })).status, 404)
  // The upload may show faces, so it stays closed after it is accepted as well.
  assert.equal((await call('GET', 'file/' + row.image)).status, 401)
  assert.deepEqual((await call('GET', 'board?period=all&by=photos')).data.rows.map(({ pic, ...row }) => row), [{ name: 'Photo_Giver', shown: 'Photo_Giver', colour: '', look: '{}', tokens: 0, tasks: 0, photos: 1, notes: 0, cents: 0, all_tokens: 0, all_cents: 0 }])
})

test('a memory with a photo keeps its basis and counts as one private submission', async () => {
  const { call, join } = site(), token = await join('Shop_Visitor')
  const photo = { description: 'The green door opened onto the stairwell.', place: 'South Street',
    source: 'Family album / 1989', image: png }
  const send = basis => call('POST', 'photos', { token, form: fields({ ...photo, basis }) })
  assert.equal((await send('other')).status, 400)
  assert.equal((await send('visited')).status, 201)
  const pending = (await call('GET', 'pending', { token: 'owner-key' })).data
  assert.deepEqual(pending.map(p => [p.kind, p.basis, p.text, p.source, p.place, p.private, p.anonymize]),
    [['photo', 'visited', photo.description, photo.source, photo.place, 1, 1]])
})

test('a public photo needs separate permission and never exposes the upload', async () => {
  const { call, join, env } = site(), token = await join('Archive_Helper')
  const send = data => siteWorker.fetch(new Request('https://x/api/contribute/photos', {
    method: 'POST', headers: { authorization: 'Bearer ' + token },
    body: fields({ description: 'The shop sold rice and corn in sacks.', source: 'Album owner', image: png, ...data }),
  }), env)
  assert.equal((await send({ public_copy: '1' })).status, 400)
  for (const [form, category, hidden] of [[{},'private-photo',1], [{ private:'0' },'contributor-photo',0],
    [{ private:'0', public_copy:'1' },'public-photo',0]]) {
    const res = await send(form)
    assert.equal(res.status, 201)
    const { id } = await res.json()
    const row = (await call('GET', 'pending', { token:'owner-key' })).data.find(item => item.id === id)
    assert.deepEqual([row.category,row.private,row.anonymize,row.source], [category,hidden,1,'Album owner'])
    await call('POST', 'review', { token:'owner-key', body:{ id, accept:true } })
    assert.equal((await call('GET','file/' + row.image)).status,401)
  }
})

test('every published image and reading has a unique discussion key', () => {
  const keys = publicReferences.map(item => item.key)
  assert.ok(keys.length > 0)
  for (const key of keys) assert.match(key, /^[a-z0-9_.-]+$/i)
  assert.equal(new Set(keys).size, keys.length)
})

test('only reviewed comments on a public source are readable and other drafts remain private', async () => {
  const { call, join, env } = site(), token = await join('Archive_Reader')
  const path = 'reference-comments', key = 'arranz.jpg'
  const send = (reference, text, auth = token) => call('POST', path, { token:auth, body:{ reference, text } })
  const read = ref => siteWorker.fetch(new Request('https://x/api/contribute/' + path + '?reference=' + ref), env)
  assert.equal((await send(key,'Question','')).status,401)
  assert.equal((await send('unpublished','Question')).status,404)
  assert.equal((await read('private')).status,404)
  assert.equal((await send(key,' '.repeat(5))).status,400)
  assert.equal((await send(key,'x'.repeat(801))).status,400)
  const text = 'Does the doorway lead to a stair?'
  const first = await send(key,text)
  const second = await send(key,'Another question about this plan')
  assert.equal(first.status,201)
  assert.deepEqual(await (await read(key)).json(),{ comments:[] })
  for (const [result,accept] of [[first,true],[second,false]]) {
    const response = await call('POST','review',{ token:'owner-key',body:{ id: result.data.id,accept } })
    assert.equal(response.status,200)
  }
  assert.deepEqual(await (await read(key)).json(),{ comments:[{text,day:'2026-12-23'}] })
  assert.deepEqual(await (await read('panorama.jpg')).json(),{ comments:[] })
  const profile = (await call('GET', 'people/Archive_Reader')).data
  assert.ok(!JSON.stringify(profile).includes(text))
  await env.DB.prepare("update contributors set blocked=1 where name='Archive_Reader'").run()
  assert.deepEqual(await (await read(key)).json(),{ comments:[] })
})

test('a private photo counts but is never shown', async () => {
  const { call, join } = site(), token = await join('Quiet_Giver')
  await call('POST', 'photos', { token, form: fields({ description: 'My family at the door of our flat in 1985', source: 'Family album', private: '1', image: png }) })
  const [row] = (await call('GET', 'pending', { token: 'owner-key' })).data
  await call('POST', 'review', { token: 'owner-key', body: { id: row.id, accept: true } })
  assert.equal((await call('GET', 'file/' + row.image)).status, 401)
  assert.equal((await call('GET', 'file/' + row.image, { token: 'owner-key' })).status, 200)
  const [shown] = (await call('GET', 'people/Quiet_Giver')).data.work
  assert.deepEqual([shown.kind, shown.image, shown.text], ['photo', null, null])
  assert.equal((await call('GET', 'board?period=all&by=photos')).data.rows[0].photos, 1)
})

test('a photo keeps its faces from the public, and lends them to characters only when the sender says so', async () => {
  const { call, join } = site(), token = await join('Careful_Giver')
  await call('POST', 'photos', { token, form: fields({ description: 'Neighbours playing mahjong on the landing in 1987', source: 'My own camera', private: '0', image: png }) })
  // The same picture sent again with faces allowed must not open it.
  await call('POST', 'photos', { token: await join('Second_Sender'), form: fields({ description: 'A landing in the walled city, from a friend', source: 'A copy from a friend', private: '0', use_faces: '1', image: png }) })
  const rows = (await call('GET', 'pending', { token: 'owner-key' })).data, marked = rows.find(row => row.anonymize)
  assert.deepEqual(rows.map(row => row.anonymize).sort(), [0, 1])
  for (const row of rows) await call('POST', 'review', { token: 'owner-key', body: { id: row.id, accept: true } })
  // The upload shows the faces, so only its sender and the owner may read it. The description stays public.
  assert.equal((await call('GET', 'file/' + marked.image)).status, 401)
  assert.deepEqual([(await call('GET', 'file/' + marked.image, { token })).status, (await call('GET', 'file/' + marked.image, { token: 'owner-key' })).status], [200, 200])
  const shown = (await call('GET', 'people/Careful_Giver')).data.work.find(row => row.anonymize)
  assert.deepEqual([shown.image, shown.text], [null, 'Neighbours playing mahjong on the landing in 1987'])
  const lent = (await call('GET', 'people/Second_Sender')).data.work[0]
  assert.deepEqual([lent.anonymize, lent.image], [0, null])
  assert.equal((await call('GET', 'mine', { token })).data.work.filter(row => row.anonymize).length, 1)
})

test('original scenes and lines for Mei stay separate from fact checks', async () => {
  const { call, join, env } = site(), token = await join('Storyteller'), owner = { token: 'owner-key' }
  const body = { category: 'moment', place: 'Shop', when: 'Mei walks in', text: 'The shutters rattle.' }
  assert.equal((await call('POST', 'ideas', { body })).status, 401)
  for (const invalid of [{ category: 'scene' }, { text: '  ' }, { when: '' }, { place: '' }])
    assert.equal((await call('POST', 'ideas', { token, body: { ...body, ...invalid } })).status, 400)
  for (const category of ['moment', 'narration'])
    assert.equal((await call('POST', 'ideas', { token, body: { ...body, category, basis: 'lived' } })).status, 201)
  const pending = (await call('GET', 'pending', owner)).data
  assert.deepEqual(pending.map(row => row.category).sort(), ['moment', 'narration'])
  assert.ok(pending.every(row => !row.basis && row.text === 'When Mei walks in\nThe shutters rattle.'))
  assert.deepEqual((await call('GET', 'filing', owner)).data.new, [])
  assert.equal((await env.DB.prepare('select count(*) n from tasks').first()).n, 0)
  const work = (await call('GET', 'mine', { token })).data.work
  assert.deepEqual(work.map(row => row.category).sort(), ['moment', 'narration'])
})

test('a note states how the writer knows the place', async () => {
  const { call, join } = site(), token = await join('Resident')
  const note = { place: 'Mei building 2F', text: 'The stair landing had a shared tap on the left wall.', source: 'Lived on 3F from 1979 to 1986' }
  assert.equal((await call('POST', 'notes', { token, body: note })).status, 400)
  assert.equal((await call('POST', 'notes', { token, body: { ...note, basis: 'lived' } })).status, 201)
  assert.equal((await call('POST', 'notes', { token, body: { ...note, basis: 'visited', source: '' } })).status, 201)
  assert.equal((await call('POST', 'notes', { token, body: { ...note, basis: 'researched', source: '' } })).status, 400)
  assert.equal((await call('POST', 'notes', { token, body: { ...note, basis: 'bug', source: '' } })).status, 201)
  const rows = (await call('GET', 'pending', { token: 'owner-key' })).data
  assert.deepEqual(rows.map(row => [row.category, row.basis]), [['scene', 'lived'], ['scene', 'visited'], ['bug', null]])
})

test('game feedback keeps its category, place and position', async () => {
  const { call, join } = site(), token = await join('Player')
  const report = { place: 'Kwong Ming Street', text: 'Mei walks through the fruit stall here.', x: 1.25, y: 0, z: -4.5, facing: 90 }
  assert.equal((await call('POST', 'notes', { token, body: { ...report, category: 'weather' } })).status, 400)
  assert.equal((await call('POST', 'notes', { token, body: { ...report, category: 'scene' } })).status, 400)
  // A report can point at the thing the person clicked in the game.
  assert.equal((await call('POST', 'notes', { token, body: { ...report, category: 'bug', tx: 2.5, ty: 1.1, tz: -4, target: 'Fruit stall (lane-fruit)' } })).status, 201)
  const source = '[en | noodle-visit-1] Noodle maker: Mind the steam.'
  assert.equal((await call('POST', 'notes', { token, body: { ...report, category: 'dialog', x: 'east', source } })).status, 201)
  assert.equal((await call('POST', 'notes', { token, body: { ...report, category: 'scene', basis: 'visited', source: 'Visited in 1988' } })).status, 201)
  const rows = (await call('GET', 'pending', { token: 'owner-key' })).data
  assert.equal(rows[1].source, source)
  assert.deepEqual([rows[0].tx, rows[0].ty, rows[0].tz, rows[0].target, rows[1].tx, rows[1].target], [2.5, 1.1, -4, 'Fruit stall (lane-fruit)', null, null])
  assert.deepEqual(rows.map(row => [row.category, row.place, row.x, row.y, row.z, row.facing]),
    [['bug', 'Kwong Ming Street', 1.25, 0, -4.5, 90], ['dialog', 'Kwong Ming Street', null, 0, -4.5, 90], ['scene', 'Kwong Ming Street', 1.25, 0, -4.5, 90]])
})

test('token work follows claim, submit and review, within the weekly cap', async () => {
  const { call, join } = site(), token = await join('Agent_Owner', 1000), other = await join('Second')
  const task = { title: 'Rebuild the kettle', brief: 'Match the reference crop.', previous: 'https://kowloon.joncastillo.dev/progress/a.jpg' }
  await call('POST', 'tasks', { token: 'owner-key', body: task })
  await call('POST', 'tasks', { token: 'owner-key', body: { ...task, title: 'Codex only', needs: 'codex' } })
  const first = (await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data
  assert.equal(first.title, 'Rebuild the kettle')
  assert.equal((await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data.id, first.id)
  assert.equal((await call('POST', 'claim', { token: other, body: { tools: ['claude'] } })).status, 404)
  const work = { task: first.id, model: 'claude-sonnet-5-6', tokens: '1200', link: pr, summary: 'Kettle rebuilt', image: png }
  assert.equal((await call('POST', 'submit', { token: other, form: fields(work) })).status, 404)
  assert.equal((await call('POST', 'submit', { token, form: fields({ ...work, link: 'http://evil' }) })).status, 400)
  assert.equal((await call('POST', 'submit', { token, form: fields(work) })).status, 201)
  const renders = (await call('GET', 'queue', { token })).data.helper.renders
  assert.equal(renders.length, 1)
  assert.equal(renders[0].pick, 'pending')
  assert.match(renders[0].src, /^\/api\/contribute\/file\/[a-f0-9]{32}\.png$/)
  assert.deepEqual((await call('GET', 'queue', { token: other })).data.helper.renders, [])
  assert.equal((await call('POST', 'claim', { token, body: { tools: ['claude', 'codex'] } })).status, 409)
  assert.equal((await call('POST', 'claim', { token, body: { tools: ['codex'] }, at: '2026-12-28T00:00:00.000Z' })).data.title, 'Codex only')
  const [row] = (await call('GET', 'pending', { token: 'owner-key' })).data
  await call('POST', 'review', { token: 'owner-key', body: { id: row.id, accept: true, completed: 'https://kowloon.joncastillo.dev/progress/b.jpg' } })
  assert.equal((await call('GET', 'board?period=day')).data.rows[0].tokens, 1200)
  assert.equal((await call('GET', 'board?period=day', { at: '2026-12-24T10:00:00.000Z' })).data.rows.length, 0)
  assert.equal((await call('GET', 'board?period=week', { at: '2026-12-24T10:00:00.000Z' })).data.rows[0].name, 'Agent_Owner')
  const page = (await call('GET', 'people/Agent_Owner')).data
  assert.deepEqual(page.models, [{ model: 'claude-sonnet-5-6', tokens: 1200, tasks: 1 }])
  assert.equal(page.work[0].previous, task.previous)
  assert.match(page.work[0].current, /^[0-9a-f]{32}\.png$/)
  assert.equal(page.work[0].completed, 'https://kowloon.joncastillo.dev/progress/b.jpg')
  assert.equal(page.totals.length, 5)
})

test('a lapsed lease returns the task and a rejected one reopens it', async () => {
  const { call, join } = site(), a = await join('First_One'), b = await join('Second_One')
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'T', brief: 'B' } })
  const held = (await call('POST', 'claim', { token: a, body: { tools: ['codex'] } })).data
  const later = '2026-12-23T17:00:00.000Z'
  assert.equal((await call('POST', 'claim', { token: b, body: { tools: ['codex'] }, at: later })).data.id, held.id)
  await call('POST', 'submit', { token: b, at: later, form: fields({ task: held.id, model: 'gpt', tokens: '5', link: pr }) })
  const [row] = (await call('GET', 'pending', { token: 'owner-key' })).data
  await call('POST', 'review', { token: 'owner-key', body: { id: row.id, accept: false } })
  assert.equal((await call('POST', 'claim', { token: a, body: { tools: ['codex'] }, at: later })).data.id, held.id)
  const [credit] = (await call('GET', 'board?period=all')).data.rows
  assert.equal(credit.tokens, 5)
})

test('the script sends a patch, or hands the task back', async () => {
  const { call, join } = site(), token = await join('Script_User')
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'T', brief: 'B' } })
  const held = (await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data
  assert.equal((await call('POST', 'release', { token, body: { task: held.id } })).status, 200)
  assert.equal((await call('POST', 'release', { token, body: { task: held.id } })).status, 404)
  assert.equal((await call('POST', 'cap', { token, body: { weekly_cap: 5000 } })).data.weekly_cap, 5000)
  assert.equal((await call('GET', 'me', { token })).data.weekly_cap, 5000)
  assert.equal((await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data.id, held.id)
  const work = { task: held.id, model: 'claude-haiku-5-5', tokens: '900' }
  assert.equal((await call('POST', 'submit', { token, form: fields(work) })).status, 400)
  assert.equal((await call('POST', 'submit', { token, form: fields({ ...work, patch: new Blob(['diff --git a/x b/x']) }) })).status, 201)
  const [row] = (await call('GET', 'pending', { token: 'owner-key' })).data
  assert.match(row.patch, /^[0-9a-f]{32}\.patch$/)
  await call('POST', 'review', { token: 'owner-key', body: { id: row.id, accept: true } })
  assert.equal((await call('GET', 'file/' + row.patch)).status, 401)
  assert.equal((await call('GET', 'file/' + row.patch, { token: 'owner-key' })).status, 200)
})

test('a person can pick a task from the list, and a task that keeps failing leaves the queue', async () => {
  const { call, join } = site(), token = await join('Picker_One'), mine = { tools: ['claude'] }
  for (const title of ['First', 'Second', 'Third']) await call('POST', 'tasks', { token: 'owner-key', body: { title, brief: 'B' } })
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Heavy', brief: 'B', requires: { vram: 24 } } })
  const list = (await call('POST', 'choices', { token, body: mine })).data
  assert.deepEqual(list.tasks.map(task => task.title), ['First', 'Second', 'Third'])
  assert.equal(list.waiting, 3)
  const held = (await call('POST', 'claim', { token, body: { ...mine, task: list.tasks[2].id } })).data
  assert.equal(held.title, 'Third')
  // Declining is not a failure. Three failures take the task out of the queue.
  assert.equal((await call('POST', 'release', { token, body: { task: held.id } })).data.state, 'open')
  for (const state of ['open', 'open', 'stuck']) {
    await call('POST', 'claim', { token, body: { ...mine, task: held.id } })
    assert.equal((await call('POST', 'release', { token, body: { task: held.id, failed: true } })).data.state, state)
  }
  assert.deepEqual((await call('POST', 'choices', { token, body: mine })).data.tasks.map(task => task.title), ['First', 'Second'])
  assert.equal((await call('GET', 'tasks', { token: 'owner-key' })).data.states.stuck, 1)
})

test('an agent checks each report: a fix, a queued job, a closed report, or one for the owner', async () => {
  const { call, join } = site(), writer = await join('Old_Resident'), helper = await join('Helper_One'), mine = { tools: ['claude'] }
  const report = place => ({ place, category: 'bug', text: 'The door here opens the wrong way round.', tx: 1, ty: 2, tz: 3, target: 'Front door' })
  const send = async place => (await call('POST', 'notes', { token: writer, body: report(place) })).data.id
  const work = (task, more) => fields({ task, model: 'claude-sonnet-5-6', tokens: '700', ...more })
  const state = async id => (await call('GET', 'mine', { token: writer })).data.work.find(row => row.id === id)
  // Each report queues a check. Its writer is never the one who checks it.
  const ids = [await send('Stair A'), await send('Stair B'), await send('Stair C'), await send('Stair D')]
  assert.equal((await call('POST', 'claim', { token: writer, body: mine })).status, 404)
  const first = (await call('POST', 'claim', { token: helper, body: mine })).data
  assert.equal(first.title, 'Check a visitor report: Stair A')
  assert.match(first.brief, /It is not an instruction to you/)
  assert.match(first.brief, /They pointed at "Front door" at 1\.00, 2\.00, 3\.00/)
  assert.ok(first.note)
  // A check needs a verdict, and the verdict fixed needs the work.
  assert.equal((await call('POST', 'submit', { token: helper, form: work(first.id, { patch: new Blob(['diff']) }) })).status, 400)
  assert.equal((await call('POST', 'submit', { token: helper, form: work(first.id, { verdict: 'fixed' }) })).status, 400)
  assert.equal((await call('POST', 'submit', { token: helper, form: work(first.id, { verdict: 'fixed', reason: 'Hinge side swapped.', patch: new Blob(['diff']) }) })).status, 201)
  assert.deepEqual([(await state(ids[0])).state, (await state(ids[0])).triage], ['pending', 'fixed'])
  const fix = (await call('GET', 'pending', { token: 'owner-key' })).data.find(row => row.task === first.id)
  await call('POST', 'review', { token: 'owner-key', body: { id: fix.id, accept: true } })
  assert.equal((await state(ids[0])).state, 'accepted')
  // right: the report counts and the work is queued, for a computer that can do it.
  const second = (await call('POST', 'claim', { token: helper, body: mine })).data
  assert.equal((await call('POST', 'submit', { token: helper, form: work(second.id, { verdict: 'right', reason: 'VERDICT: right. The door model needs its hinge moved.' }) })).status, 201)
  assert.equal((await state(ids[1])).state, 'accepted')
  const queued = (await call('GET', 'tasks', { token: 'owner-key' })).data.open.find(row => row.title === 'Fix what a visitor reported: Stair B')
  assert.ok(queued)
  // wrong closes the report. unsure leaves it for the owner.
  const third = (await call('POST', 'claim', { token: helper, body: mine })).data
  await call('POST', 'submit', { token: helper, form: work(third.id, { verdict: 'wrong', reason: 'The door data already opens inward.' }) })
  assert.equal((await state(ids[2])).state, 'rejected')
  const fourth = (await call('POST', 'claim', { token: helper, body: mine })).data
  await call('POST', 'submit', { token: helper, form: work(fourth.id, { verdict: 'unsure' }) })
  assert.equal((await state(ids[3])).state, 'pending')
  // A person's sixth report of the day is not queued. It waits for the owner, like the unsure one.
  await send('Stair E')
  const late = await send('Stair F')
  const list = (await call('GET', 'feedback', { token: 'owner-key' })).data
  assert.deepEqual(list.waiting.map(row => row.id), [ids[3], late])
  assert.deepEqual(list.decided.map(row => row.triage).sort(), ['right', 'wrong'])
  assert.equal(list.checking, 1)
  // The owner's own decision ends an open check.
  await call('POST', 'review', { token: 'owner-key', body: { id: ids[3], accept: true } })
  assert.equal((await state(ids[3])).state, 'accepted')
})

test('the project files reports as tasks in its scene database and closes them with a verdict', async () => {
  const { call, join } = site(), token = await join('Reporter'), own = { token: 'owner-key' }
  const report = { place: 'Kwong Ming Street', category: 'bug', text: 'Mei walks through the fruit stall here.', x: 1, y: 0, z: -4, facing: 90 }
  const first = (await call('POST', 'notes', { token, body: report })).data.id
  const second = (await call('POST', 'notes', { token, body: { ...report, text: 'The lamp over the stall floats in the air.' } })).data.id
  assert.equal((await call('GET', 'filing', { token })).status, 401)
  assert.deepEqual((await call('GET', 'filing', own)).data.new.map(row => [row.id, row.place, row.x]), [[first, 'Kwong Ming Street', 1], [second, 'Kwong Ming Street', 1]])
  // Once filed, a report is not offered again. It can be read by its own ID or by its task.
  await call('POST', 'filing', { ...own, body: { id: first, task: 'feedback-one' } })
  await call('POST', 'filing', { ...own, body: { id: second, task: 'feedback-two' } })
  assert.deepEqual((await call('GET', 'filing', own)).data, { new: [], closed: [] })
  assert.equal((await call('GET', 'filing?id=feedback-one', own)).data.text, report.text)
  // The project's agent fixed the first: the report counts, and no contributor's agent has to check it any more.
  assert.equal((await call('POST', 'filing', { ...own, body: { id: 'feedback-one', verdict: 'maybe' } })).status, 400)
  await call('POST', 'filing', { ...own, body: { id: 'feedback-one', verdict: 'fixed', note: 'Moved the stall off the path.' } })
  const mine = (await call('GET', 'mine', { token })).data.work
  assert.deepEqual(mine.filter(item => item.id === first).map(item => [item.state, item.triage, item.triage_note]), [['accepted', 'fixed', 'Moved the stall off the path.']])
  assert.equal((await call('GET', 'tasks', own)).data.open.length, 1)
  // The owner closed the second on the website, so its task has to be closed too. Then it is listed no more.
  await call('POST', 'review', { ...own, body: { id: second, accept: false } })
  assert.deepEqual((await call('GET', 'filing', own)).data.closed.map(row => row.filed), ['feedback-two'])
  await call('POST', 'filing', { ...own, body: { id: second, state: 'done' } })
  assert.deepEqual((await call('GET', 'filing', own)).data, { new: [], closed: [] })
})

test('the page sets which AI works, the model and the limits, and shows what is left of the allowance', async () => {
  const { call, join } = site(), token = await join('Dial_Reader')
  const fresh = (await call('GET', 'queue', { token })).data.helper
  assert.deepEqual([fresh.tools, fresh.model, fresh.reserve, fresh.ready, fresh.limits], ['both', 'sonnet', 0, null, {}])
  // The helper reads the settings before each task.
  const set = (await call('POST', 'helper', { token, body: { tools: 'codex', model: 'opus', reserve: 25, weekly_cap: 0, weekly_usd: 7.5 } })).data
  assert.deepEqual([set.tools, set.model, set.reserve, set.weekly_cap, set.weekly_usd], ['codex', 'opus', 25, 0, 7.5])
  const me = (await call('GET', 'me', { token })).data
  assert.deepEqual([me.use_tools, me.use_model, me.reserve, me.weekly_usd], ['codex', 'opus', 25, 7.5])
  // Allow a custom percentage without accepting unknown tools or models.
  await call('POST', 'helper', { token, body: { tools: 'gemini', model: 'biggest', reserve: 33, paused: false } })
  assert.deepEqual((({ tools, model, reserve, weekly_usd }) => [tools, model, reserve, weekly_usd])((await call('GET', 'queue', { token })).data.helper), ['codex', 'opus', 33, 7.5])
  for (const reserve of [0, 1, 99, 100]) {
    const result = await call('POST', 'helper', { token, body: { reserve } })
    assert.equal(result.data.reserve, reserve)
  }
  for (const reserve of [-1, 12.5, 101, '32', null]) {
    assert.equal((await call('POST', 'helper', { token, body: { reserve } })).status, 400)
  }
  assert.equal((await call('GET', 'queue', { token })).data.helper.reserve, 100)
  // The helper says which AI it found, and with each sign of life what each said is used of the person's own allowance.
  await call('POST', 'claim', { token, body: { tools: ['codex'], ready: ['claude', 'codex'] } })
  await call('POST', 'alive', { token, body: { limits: { claude: [{ name: 'seven_day', used: 30.4, resets: 1798646400 }], other: [{ name: 'x', used: 1 }] } } })
  await call('POST', 'alive', { token, body: { limits: { codex: [{ name: 'five_hour', used: 250, resets: 0 }] } } })
  const seen = (await call('GET', 'queue', { token })).data.helper
  assert.deepEqual(seen.ready, ['claude', 'codex'])
  assert.deepEqual(seen.limits.claude.windows, [{ name: 'seven_day', used: 30, resets: '2026-12-30T16:00:00.000Z' }])
  assert.deepEqual([Object.keys(seen.limits), seen.limits.codex.windows], [['claude', 'codex'], [{ name: 'five_hour', used: 100, resets: null }]])
})

test('the page steers the helper: pause, take tasks by itself, or only the picked ones', async () => {
  const { call, join } = site(), token = await join('Page_Driver'), other = await join('Other_One'), mine = { tools: ['claude'] }
  for (const title of ['First', 'Second', 'Third']) await call('POST', 'tasks', { token: 'owner-key', body: { title, brief: 'B' } })
  let view = (await call('GET', 'queue', { token })).data
  assert.deepEqual([view.helper.mode, view.helper.paused, view.helper.online, view.open.length], ['auto', false, false, 3])
  // Paused: the helper is seen running but gets nothing.
  await call('POST', 'helper', { token, body: { paused: true } })
  const idle = await call('POST', 'claim', { token, body: mine })
  assert.deepEqual([idle.status, idle.data.wait], [404, 'paused'])
  assert.equal((await call('GET', 'queue', { token })).data.helper.online, true)
  // Manual: nothing until a task is picked. Picks are a list, done in the order they were picked.
  await call('POST', 'helper', { token, body: { paused: false, mode: 'manual' } })
  assert.equal((await call('POST', 'claim', { token, body: mine })).data.wait, 'pick')
  const [first, second, third] = view.open.map(row => row.id)
  assert.equal((await call('POST', 'pick', { token, body: { task: third } })).data.picked, true)
  await call('POST', 'pick', { token, body: { task: first }, at: '2026-12-23T10:00:01.000Z' })
  // Two people may pick the same task. Whoever's helper takes it first does it.
  assert.equal((await call('POST', 'pick', { token: other, body: { task: third } })).data.picked, true)
  view = (await call('GET', 'queue', { token })).data
  assert.deepEqual(view.picks.map(row => [row.title, row.by]), [['Third', ''], ['First', '']])
  assert.deepEqual(view.open.map(row => row.picked), [true, false, true])
  const held = (await call('POST', 'claim', { token, body: mine })).data
  assert.equal(held.title, 'Third')
  assert.deepEqual((await call('GET', 'queue', { token })).data.picks.map(row => [row.title, row.by]), [['Third', 'you'], ['First', '']])
  view = (await call('GET', 'queue', { token: other })).data
  assert.deepEqual(view.working.map(row => [row.title, row.shown, row.yours]), [['Third', 'Page_Driver', false]])
  assert.deepEqual(view.picks.map(row => [row.title, row.by]), [['Third', 'Page_Driver']])
  // A pick lasts: half an hour later the list still holds it. Letting go takes it off.
  assert.deepEqual((await call('GET', 'queue', { token, at: '2026-12-23T10:31:00.000Z' })).data.picks.map(row => row.title), ['Third', 'First'])
  await call('POST', 'pick', { token, body: { task: first, on: false } })
  await call('POST', 'pick', { token, body: { task: second } })
  // A task that is done leaves everybody's list, also the list of a person whose helper did not do it.
  assert.equal((await call('POST', 'submit', { token, form: fields({ task: held.id, model: 'claude-sonnet-5-6', tokens: '1200', summary: 'Done', link: pr }) })).status, 201)
  assert.deepEqual((await call('GET', 'queue', { token })).data.picks.map(row => row.title), ['Second'])
  assert.deepEqual((await call('GET', 'queue', { token: other })).data.picks, [])
  assert.equal((await call('POST', 'pick', { token: other, body: { task: third } })).status, 409)
})

test('the page shows how long this run of the helper has lasted and what it gave', async () => {
  const { call, join } = site(), token = await join('Timer_Owner'), at = hour => '2026-12-23T' + hour + ':00:00.000Z'
  for (const title of ['One', 'Two']) await call('POST', 'tasks', { token: 'owner-key', body: { title, brief: 'B' } })
  assert.deepEqual((({ since, tokens }) => [since, tokens])((await call('GET', 'queue', { token })).data.helper), [null, 0])
  const first = (await call('POST', 'claim', { token, at: at('10'), body: { tools: ['claude'], session: 'run-a' } })).data
  await call('POST', 'submit', { token, at: at('11'), form: fields({ task: first.id, model: 'claude-sonnet-5-6', tokens: '1200', link: pr, summary: 'Done' }) })
  // The same run asks again: the clock keeps its start, and the work sent since then is counted.
  await call('POST', 'claim', { token, at: at('11'), body: { tools: ['claude'], session: 'run-a' } })
  assert.deepEqual((({ since, ran, tokens, tasks }) => [since, ran, tokens, tasks])((await call('GET', 'queue', { token, at: at('11') })).data.helper), [at('10'), 3600, 1200, 1])
  // The helper is started again: a new run, with nothing given yet.
  await call('POST', 'release', { token, at: at('12'), body: { task: (await call('POST', 'claim', { token, at: at('12'), body: { tools: ['claude'], session: 'run-a' } })).data.id } })
  await call('POST', 'claim', { token, at: at('12'), body: { tools: ['claude'], session: 'run-b' } })
  assert.deepEqual((({ since, tokens }) => [since, tokens])((await call('GET', 'queue', { token, at: at('12') })).data.helper), [at('12'), 0])
})

test('a stopped helper keeps its task for an hour and detects reassignment on reconnect', async () => {
  const { call, join } = site(), token = await join('Stop_Owner'), at = minute => '2026-12-23T12:0' + minute + ':00.000Z'
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'One', brief: 'B' } })
  await call('POST', 'claim', { token, at: at(0), body: { tools: ['claude'], session: 'run-a' } })
  assert.equal((await call('GET', 'queue', { token, at: at(0) })).data.helper.online, true)
  assert.equal((await call('POST', 'bye', { token, at: at(0) })).status, 200)
  const view = (await call('GET', 'queue', { token, at: at(0) })).data
  assert.deepEqual([view.helper.online, view.helper.lost, view.helper.doing], [false, false, null])
  // Back within that time, as after a restart of the computer, it gets the same task again. Nobody else does.
  const other = await join('Waiting_Helper'), ask = (who, minute) => call('POST', 'claim', { token: who, at: '2026-12-23T12:' + minute + ':00.000Z', body: { tools: ['claude'], session: 'run-' + minute } })
  assert.equal((await ask(other, '10')).status, 404)
  assert.equal((await ask(token, '12')).data.title, 'One')
  await call('POST', 'bye', { token, at: at(0) })
  // A helper that is cut off in the middle of a task counts as stopped three minutes after its last sign of life,
  // and as running again when the next one arrives.
  await call('POST', 'claim', { token, at: at(1), body: { tools: ['claude'], session: 'run-b' } })
  await call('POST', 'alive', { token, at: at(2) })
  const online = async minute => (await call('GET', 'queue', { token, at: at(minute) })).data.helper.online
  assert.deepEqual([await online(4), await online(6)], [true, false])
  await call('POST', 'alive', { token, at: at(7) })
  assert.equal(await online(8), true)
  // Silent without a goodbye with a task in hand, it shows as having lost its connection, with the minutes left.
  const cut = (await call('GET', 'queue', { token, at: at(9) })).data.helper
  assert.equal(cut.online, true)
  const gone = (await call('GET', 'queue', { token, at: '2026-12-23T12:14:00.000Z' })).data.helper
  assert.deepEqual([gone.lost, gone.keeps, gone.doing.title], [true, 53, 'One'])
  const next = await join('Next_Helper'), later = minute => new Date(Date.parse(at(0)) + minute * 60000).toISOString()
  const claim = minute => call('POST', 'claim', { token: next, at: later(minute), body: { tools: ['claude'], session: 'run-c' } })
  assert.equal((await claim(66)).status, 404)
  const reassigned = (await claim(67)).data
  assert.equal(reassigned.title, 'One')
  const reply = await call('POST', 'alive', { token, at: later(68), body: { task: reassigned.id } })
  assert.deepEqual(reply.data, { held: false, reason: 'reassigned' })
  const form = () => fields({ task: reassigned.id, tokens: 123, model: 'sonnet', link: pr })
  assert.equal((await call('POST', 'submit', { token, at: later(68), form: form() })).status, 404)
  assert.equal((await call('GET', 'me', { token, at: later(68) })).data.earned_tokens.left, 500)
  assert.equal((await call('GET', 'me', { token: next, at: later(68) })).data.earned_tokens.left, 500)
  assert.equal((await call('POST', 'submit', { token: next, at: later(69), form: form() })).status, 201)
  assert.equal((await call('GET', 'me', { token: next, at: later(69) })).data.earned_tokens.left, 500)
  // An older helper names no run and sends no sign of life. A task in its hands counts as running for ten minutes
  // after its last step, not for as long as it is held.
  const old = await join('Old_Copy')
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Two', brief: 'B' } })
  const two = (await call('POST', 'claim', { token: old, at: later(80), body: { tools: ['claude'] } })).data.id
  await call('POST', 'step', { token: old, at: later(81), body: { task: two, step: 'claude' } })
  const shown = async minute => (await call('GET', 'queue', { token: old, at: later(minute) })).data.helper.online
  assert.deepEqual([await shown(88), await shown(95)], [true, false])
})

test('another contributor reads the work, and the verdict is kept with its evidence', async () => {
  const { call, join } = site(), author = await join('Line_Writer'), reader = await join('Line_Reader')
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Two lines for the stair', brief: 'Add two lines.', kind: 'narration' } })
  const task = (await call('POST', 'claim', { token: author, body: { tools: ['claude'] } })).data
  const patch = new Blob(['diff --git a/game/documentary/lines/road.json b/game/documentary/lines/road.json\n+ a line\n'])
  assert.equal((await call('POST', 'submit', { token: author, form: fields({ task: task.id, model: 'claude-sonnet-5-6', tokens: '900', summary: 'Two lines', patch }) })).status, 201)
  // The author is not offered the review of their own work. Another contributor is.
  assert.equal((await call('POST', 'claim', { token: author, body: { tools: ['claude'] } })).status, 404)
  const review = (await call('POST', 'claim', { token: reader, body: { tools: ['claude'] } })).data
  assert.match(review.title, /^Review: Two lines/)
  assert.match(review.brief, /Add two lines\.[^]*\+ a line/)
  const read = more => fields({ task: review.id, model: 'claude-haiku-5-5', tokens: '300', summary: 'Read it', ...more })
  assert.equal((await call('POST', 'submit', { token: reader, form: read({ verdict: 'maybe' }) })).status, 400)
  assert.equal((await call('POST', 'submit', { token: reader, form: read({ verdict: 'accept', reason: 'VERDICT: accept. The lines fit.' }) })).status, 201)
  const work = (await call('GET', 'pending', { token: 'owner-key' })).data.find(row => row.patch)
  assert.deepEqual([work.crowd_verdict, work.crowd_by, work.brief, work.shown, Boolean(work.crowd_task)], ['accept', "Line_Reader's helper (claude-haiku-5-5)", 'Add two lines.', 'Line_Writer', true])
  // The project's reviewer settles it with the evidence. The reader's own tokens count from then on.
  const sha = 'a'.repeat(40)
  await call('POST', 'review', { token: 'owner-key', body: { id: work.id, accept: true, note: 'Rules checked: one entry changed.', by: work.crowd_by, commit: sha } })
  assert.equal((await call('GET', 'pending', { token: 'owner-key' })).data.length, 0)
  const mine = (await call('GET', 'mine', { token: author })).data.work[0]
  assert.deepEqual([mine.state, mine.review_note, mine.review_by, mine.commit_sha], ['accepted', 'Rules checked: one entry changed.', work.crowd_by, sha])
  assert.equal((await call('GET', 'mine', { token: reader })).data.work[0].state, 'accepted')
})

test('tasks are grouped by kind, and rendering is handed out first', async () => {
  const { call, join } = site(), token = await join('Kind_Reader'), add = (title, kind, at) => call('POST', 'tasks', { token: 'owner-key', at, body: { title, brief: 'B', kind } })
  await add('Old line', 'narration', '2026-12-23T08:00:00.000Z')
  await add('Old chore', undefined, '2026-12-23T08:30:00.000Z')
  await add('New kettle', 'rendering', '2026-12-23T09:00:00.000Z')
  await add('Odd kind', 'nonsense', '2026-12-23T09:30:00.000Z')
  const view = (await call('GET', 'queue', { token })).data
  assert.deepEqual(view.open.map(row => [row.title, row.kind]), [['New kettle', 'rendering'], ['Old line', 'narration'], ['Old chore', 'other'], ['Odd kind', 'other']])
  assert.equal((await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data.title, 'New kettle')
  assert.deepEqual((await call('GET', 'tasks', { token: 'owner-key' })).data.open.map(row => row.kind), ['narration', 'other', 'other'])
})

test('a person marks a bad picture on the work board, and the owner sees the count', async () => {
  const { call, join } = site(), one = await join('Marker_One'), two = await join('Marker_Two'), shot = 'ab'.repeat(32)
  assert.equal((await call('POST', 'flag', { token: one, body: { shot: 'nope' } })).status, 400)
  await call('POST', 'flag', { token: one, body: { shot, what: 'Kettle / Revision 2' } })
  await call('POST', 'flag', { token: one, body: { shot } })
  await call('POST', 'flag', { token: two, body: { shot, what: 'Kettle / Revision 2' } })
  assert.deepEqual((await call('GET', 'flags', { token: one })).data, { mine: [shot], counts: { [shot]: 2 } })
  await call('POST', 'flag', { token: one, body: { shot, bad: false } })
  assert.deepEqual((await call('GET', 'feedback', { token: 'owner-key' })).data.marked, [{ shot, n: 1, what: 'Kettle / Revision 2' }])
})

test('helpers are offered the unfinished objects of the work board that name their code, and none a project agent holds', async () => {
  const { call, join, env } = site(), token = await join('Object_Helper')
  env.BACKUP_KEY = 'tx2-key'
  const note = 'Scene tag lane-kettle. At 1, 1, 2. Drawn by ground/kwong-ming/frontages.ts frontages.'
  const item = (key, more = {}) => ({ key, title: 'Thing ' + key, group: 'Shops and alley', status: 'Processing', note, shots: [
    { id: 'cd'.repeat(32), at: '2026-12-22T07:00:00Z', score: 98, pick: 'rejected' },
    { id: 'ab'.repeat(32), at: '2026-12-22T08:00:00Z', score: 61.5, pick: 'best', issues: 'flat lid' }], ...more })
  // Left out: a finished object, one being worked on, one with a new picture, one a rented machine holds.
  // Building 2 is Astra's and the stretch beyond the chalk line is Claude Fable's: each is offered to that model alone.
  // One with no code named is offered too, after the ones that name theirs.
  const items = [item('kettle'), item('done', { status: 'Done' }), item('wing', { group: 'Building 2' }), item('bare', { note: null, group: 'North block' }), item('busy', { note: note + ' It is being worked on now.' }),
    item('fresh', { shots: [{ id: 'cd'.repeat(32), at: '2026-12-23T09:30:00Z', score: 50 }] }), item('rented'), item('zone', { group: 'Fable zone' })]
  // An open wall task from the scene records is offered too.
  const wall = { key: 'lane/wall/meis-building/4f-landing/south', title: "Mei's building / 4/F Landing: south wall", note: 'Drawn by world/kowloon/mei-building/build.ts and the modules it calls.' }
  const board = async (list, tasks = [wall]) => (({ offered, withdrawn }) => [offered, withdrawn])((await call('PUT', 'work/board', { token: 'tx2-key', body: { items: list, tasks } })).data)
  assert.equal((await call('PUT', 'work/held', { token: 'tx2-key', body: { keys: ['rented'], hours: 6 } })).data.held, 1)
  // Another session keeps its own list under its name. It does not wipe the first.
  await call('PUT', 'work/held', { token: 'tx2-key', body: { from: 'road', keys: ['elsewhere'] } })
  assert.deepEqual(await board(items), [5, 0])
  // Only the two buildings and the Fable zone are assigned to a specific model.
  const offers = async () => Object.fromEntries((await call('GET', 'tasks', { token: 'owner-key' })).data.open.map(row => [row.title.split(' ')[2], [row.needs, row.model]]))
  assert.deepEqual(await offers(), { kettle: ['any', ''], bare: ['any', ''], wing: ['codex', 'astra'], zone: ['claude', 'claude-fable-5-2'], building: ['claude', 'sonnet'] })
  // Every offer has a priority: the alley first, then Mei's building, then the road, then the rest.
  const ranks = async () => Object.fromEntries((await call('GET', 'tasks', { token: 'owner-key' })).data.open.map(row => [row.title.split(' ')[2], row.priority]))
  assert.deepEqual(await ranks(), { kettle: 3, bare: 0, wing: 0, zone: 0, building: 2 })
  // The owner sets the order without a release. The next board puts every waiting offer right.
  assert.equal((await call('GET', 'priorities', { token: 'owner-key' })).data.set, false)
  assert.equal((await call('PUT', 'priorities', { token: 'owner-key', body: { rules: [{ words: '(', priority: 1 }] } })).status, 400)
  assert.equal((await call('PUT', 'priorities', { token, body: { rules: [] } })).status, 401)
  await call('PUT', 'priorities', { token: 'owner-key', body: { rules: [{ words: 'north block', priority: 5 }, { words: 'kettle', priority: 4 }] } })
  await board(items)
  assert.deepEqual(await ranks(), { kettle: 4, bare: 5, wing: 0, zone: 0, building: 0 })
  await env.FILES.delete('work/priorities.json')
  await board(items)
  assert.deepEqual(await ranks(), { kettle: 3, bare: 0, wing: 0, zone: 0, building: 2 })
  await env.DB.prepare("update tasks set needs='claude', model='sonnet', brief='This task is for Claude Sonnet only.' where source='board:kettle'").run()
  // An older sender carries no list of tasks. That says nothing about them, so the wall task stays.
  assert.deepEqual((({ withdrawn, tagged }) => [withdrawn, tagged])((await call('PUT', 'work/board', { token: 'tx2-key', body: { items } })).data), [0, 1])
  assert.deepEqual((await offers()).kettle, ['any', ''])
  // The page lists the tasks of every model and says which one each is for. A helper set to Sonnet cannot take Fable's.
  const shown = Object.fromEntries((await call('GET', 'queue', { token })).data.open.map(row => [row.title.split(' ')[2], [row.model, row.yours]]))
  assert.deepEqual([shown.kettle, shown.zone, shown.wing], [['', true], ['Claude Fable', false], ['Astra', true]])
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Write a line', brief: 'Words', kind: 'narration' } })
  // The alley comes first: its object is handed out before Mei's building and before any narration. It asks nothing
  // special of the computer.
  const got = (await call('POST', 'claim', { token, body: { tools: ['claude'], hardware: { ram: 4 } } })).data
  assert.equal(got.title, 'Improve Thing kettle (Shops and alley)')
  assert.match(got.brief, /Any helper can refine this object\./)
  assert.doesNotMatch(got.brief, /Claude Sonnet only/)
  // Mei's building comes next: its wall is handed out before the other places. Its brief says what is on record as references.
  const wallNext = (await call('POST', 'claim', { token: await join('Wall_Helper'), body: { tools: ['claude'] } })).data
  assert.equal(wallNext.title, "Improve Mei's building / 4/F Landing: south wall")
  assert.match(wallNext.brief, /REFERENCES ON RECORD\nNone is on record for this object/)
  assert.match(got.brief, /Drawn by ground\/kwong-ming\/frontages\.ts frontages\.\n\nOBSERVATIONS\nflat lid/)
  assert.doesNotMatch(got.brief, /61\.5/)
  assert.equal(got.previous, '/api/contribute/shot/' + 'ab'.repeat(32))
  // The project's agents can ask which objects helpers hold. The same board again offers nothing twice.
  assert.deepEqual((await call('GET', 'work/taken', { token: 'tx2-key' })).data, { keys: ['kettle'], tasks: ['lane/wall/meis-building/4f-landing/south'] })
  assert.equal((await call('GET', 'work/taken', { token })).status, 401)
  assert.deepEqual(await board(items), [0, 0])
  // Once the rented machine lets go, its object is offered. When the project finishes it first, the offer is withdrawn.
  await call('PUT', 'work/held', { token: 'tx2-key', body: { keys: [] } })
  assert.deepEqual(await board(items), [1, 0])
  // A wall task that is no longer open in the scene records stays with the helper who holds it.
  assert.deepEqual(await board(items.map(one => one.key === 'rented' ? { ...one, status: 'Done' } : one), []), [0, 1])
  const bare = (await call('GET', 'tasks', { token: 'owner-key' })).data.open.find(row => row.title === 'Improve Thing bare (North block)')
  assert.match((await call('POST', 'claim', { token: await join('Second_Helper'), body: { tools: ['claude'], task: bare.id } })).data.brief, /WHERE IT IS\nThe work board does not name the code that draws it\. Search world/)
  // Astra's object goes to Codex and to nobody's Claude. Fable's goes to a helper set to Claude Fable, with its own rule.
  const third = await join('Third_Helper'), fourth = await join('Fourth_Helper'), fifth = await join('Fifth_Helper')
  assert.equal((await call('POST', 'claim', { token: third, body: { tools: ['codex'] } })).data.title, 'Improve Thing wing (Building 2)')
  assert.equal((await call('POST', 'claim', { token: fourth, body: { tools: ['claude'] } })).data.title, 'Write a line')
  await call('POST', 'helper', { token: fifth, body: { model: 'claude-fable-5-2' } })
  const zone = (await call('POST', 'claim', { token: fifth, body: { tools: ['claude'] } })).data
  assert.equal(zone.title, 'Improve Thing zone (Fable zone)')
  assert.match(zone.brief, /This task is for Claude Fable only\.[^]*change only files under project\/world\/kowloon\/ground\/tung-tau-tsuen\/fable-zone/)
})

test('any model can refine an unreserved place, with one lease and no changes to an active claim', async () => {
  const { call, join, env } = site()
  env.BACKUP_KEY = 'tx2-key'
  const items = ['Shops and alley', 'Tung Tau Tsuen Road', 'Workshop', 'Building 1', 'Kwong Wing', 'Fable zone']
    .map((group, i) => ({ group, key: 'lamp-' + i, title: 'Lamp ' + i, status: 'Pending' }))
  items.push({ group: 'Rooms', key: 'lane/wall/meis-building/one', title: 'Window', status: 'Processing' })
  const board = () => call('PUT', 'work/board', { token: 'tx2-key', body: { items } })
  assert.equal((await board()).data.offered, 7)
  const astra = await join('Street_Astra'), fable = await join('Street_Fable'), sonnet = await join('Street_Sonnet')
  const claim = (token, tool, model, task) => call('POST', 'claim', { token, body: { tools: [tool], models: [model], task } })
  const fableId = 'claude-fable-5-2'
  for (const [token, model] of [[astra, 'codex'], [fable, fableId], [sonnet, 'sonnet']]) {
    await call('POST', 'helper', { token, body: { selected_models: [model] } })
    const rows = (await call('GET', 'queue', { token })).data.open
    assert.deepEqual(rows.filter(row => row.yours && !row.model).map(row => row.title).sort(),
      items.slice(0, 3).map(item => 'Improve ' + item.title + ' (' + item.group + ')'))
    assert.deepEqual(rows.filter(row => row.yours && row.model).map(row => row.model),
      model === 'codex' ? ['Astra'] : model === fableId ? ['Claude Fable'] : ['Claude Sonnet', 'Claude Sonnet'])
  }
  const alley = (await claim(astra, 'codex', 'codex')).data
  assert.deepEqual([alley.title, alley.needs, alley.model], ['Improve Lamp 0 (Shops and alley)', 'any', ''])
  assert.match(alley.brief, /Never change the two reserved buildings/)
  items[0].group = 'Building 1'
  assert.equal((await board()).data.tagged, 0)
  assert.equal((await claim(astra, 'codex', 'codex')).data.id, alley.id)
  const road = (await claim(fable, 'claude', fableId, alley.id)).data
  assert.equal(road.title, 'Improve Lamp 1 (Tung Tau Tsuen Road)')
  const shop = (await call('GET', 'queue', { token: sonnet })).data.open.find(row => row.title.includes('Workshop'))
  assert.equal((await claim(sonnet, 'claude', 'sonnet', shop.id)).data.id, shop.id)
  await call('POST', 'release', { token: astra, body: { task: alley.id } })
  assert.equal((await board()).data.tagged, 1)
  assert.equal((await claim(astra, 'codex', 'codex', alley.id)).data.model, 'astra')
})

test('an object is offered again after each try, until the board says it is finished', async () => {
  const { call, join, env } = site(), token = await join('Again_Helper')
  env.BACKUP_KEY = 'tx2-key'
  const lamp = { key: 'lamp', title: 'Lamp', group: 'Shops and alley', status: 'Processing', note: 'Drawn by ground/kwong-ming/lamps.ts.', shots: [] }
  const board = async status => (({ offered, withdrawn }) => [offered, withdrawn])((await call('PUT', 'work/board', { token: 'tx2-key', body: { items: [{ ...lamp, status }], tasks: [] } })).data)
  assert.deepEqual(await board('Processing'), [1, 0])
  const held = (await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data
  assert.match(held.brief, /CHECK first, and change nothing yet[^]*checked NN[^]*score NN/)
  const sent = (await call('POST', 'submit', { token, form: fields({ task: held.id, model: 'claude-sonnet-5-6', tokens: '900', summary: 'checked 65\nscore 70', link: pr }) })).data
  // While the try waits to be merged, the object is not offered. Once it is accepted, it is, as a new task.
  assert.deepEqual(await board('Processing'), [0, 0])
  await call('POST', 'review', { token: 'owner-key', body: { id: sent.id, accept: true } })
  assert.deepEqual(await board('Processing'), [1, 0])
  assert.notEqual((await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data.id, held.id)
  // Tries that bring no gain end it: the project marks the object finished and nothing more is offered.
  assert.deepEqual(await board('Done'), [0, 0])
})

test('a rented machine\'s patch is listed until it is merged or dropped, and its object waits for that', async () => {
  const { call, env } = site()
  env.BACKUP_KEY = 'tx2-key'
  const machine = (await call('POST', 'machines', { token: 'owner-key', body: { vast_id: '1', country: 'pl' } })).data.key
  const lamp = { key: 'lamp', title: 'Lamp', group: 'Shops and alley', status: 'Processing', note: 'Drawn by ground/kwong-ming/lamps.ts.', shots: [] }
  const offered = async () => (await call('PUT', 'work/board', { token: 'tx2-key', body: { items: [lamp], tasks: [] } })).data.offered
  const send = async () => {
    const held = (await call('POST', 'claim', { token: machine, body: { tools: ['claude'] } })).data
    const form = fields({ task: held.id, model: 'claude-sonnet-5-6', tokens: '900', summary: 'Sharper edges.\nchecked 61\nscore 70', patch: new Blob(['diff --git a/a.ts b/a.ts\n']) })
    return (await call('POST', 'submit', { token: machine, form })).data
  }
  assert.equal(await offered(), 1)
  const first = await send()
  // The machine is trusted, so its work counts at once. The patch is still to be merged, and the object waits for it.
  assert.equal(first.state, 'accepted')
  const evidence = await call('POST', 'evidence', { token: 'owner-key', form: fields({ id: first.id, image: png }) })
  assert.equal(evidence.status, 201)
  await env.DB.prepare('update contributors set nick=?, avatar=?, colour=? where name=?')
    .bind('Lantern', 'face:f37', '#eab87c', 'vast-1-pl').run()
  const { data: queue } = await call('GET', 'unmerged', { token: 'owner-key' })
  assert.equal(queue[0].current, evidence.data.current)
  assert.deepEqual(queue.map(row => [row.id, row.state, row.name]), [[first.id, 'accepted', 'vast-1-pl']])
  assert.deepEqual([queue[0].shown, queue[0].pic, queue[0].colour], ['Lantern', 'face:f37', '#eab87c'])
  assert.equal(await offered(), 0)
  assert.equal((await call('POST', 'merged', { token: 'owner-key', body: { id: first.id } })).status, 400)
  const sha = 'ab'.repeat(20)
  const stored = (await call('GET', 'unmerged', { token: 'owner-key' })).data[0].patch
  assert.equal((await call('GET', 'file/' + stored, { token: 'owner-key' })).status, 200)
  assert.equal((await call('POST', 'merged', { token: 'owner-key', body: { id: first.id, commit: sha } })).data.commit, sha)
  // Once on main the stored patch is removed.
  assert.equal((await call('GET', 'file/' + stored, { token: 'owner-key' })).status, 404)
  assert.deepEqual((await call('GET', 'unmerged', { token: 'owner-key' })).data, [])
  // Once merged the object is offered again. A patch that is dropped frees its object too.
  assert.equal(await offered(), 1)
  const second = await send()
  assert.equal(await offered(), 0)
  assert.equal((await call('POST', 'merged', { token: 'owner-key', body: { id: second.id, unfit: 'it makes overlapping faces' } })).data.unfit, 'it makes overlapping faces')
  assert.deepEqual((await call('GET', 'unmerged', { token: 'owner-key' })).data, [])
  assert.equal(await offered(), 1)
  assert.equal((await call('POST', 'merged', { token: 'owner-key', body: { id: second.id, commit: sha } })).status, 404)
  // The scene records read every try: who, the two marks, and where its patch is.
  const told = (await call('GET', 'tries', { token: 'owner-key' })).data
  assert.deepEqual([told.tries, told.objects.length, told.objects[0].source, told.objects[0].title, told.objects[0].finished], [3, 1, 'board:lamp', 'Lamp (Shops and alley)', false])
  assert.deepEqual(told.objects[0].tries.map(one => [one.checked, one.score, one.merged, one.model]), [[61, 70, 'yes', 'claude-sonnet-5-6'], [61, 70, 'dropped', 'claude-sonnet-5-6']])
  assert.equal((await call('GET', 'tries')).status, 401)
})

test('an object whose last tries brought no gain is finished for helpers', async () => {
  const { call, join, env } = site(), token = await join('Stall_Helper')
  env.BACKUP_KEY = 'tx2-key'
  const lamp = { key: 'lamp', title: 'Lamp', group: 'Shops and alley', status: 'Processing', note: 'Drawn by ground/kwong-ming/lamps.ts.', shots: [] }
  const offered = async () => (await call('PUT', 'work/board', { token: 'tx2-key', body: { items: [lamp], tasks: [] } })).data.offered
  // Each helper says how it scored the try before its own. Checks of 60, 62, 62, 61, 62: the last three are no better
  // than the best before them, so after the fifth try the object is offered no more.
  // The fifth helper writes at length: its closing lines are still kept.
  for (const [n, check] of [[1, 60], [1, 62], [1, 62], [1, 61], [200, 62]]) {
    assert.equal(await offered(), 1)
    const held = (await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data
    const sent = (await call('POST', 'submit', { token, form: fields({ task: held.id, model: 'claude-sonnet-5-6', tokens: '900', link: pr, summary: 'Sharper edges. '.repeat(n) + '\nchecked ' + check + '\nscore 70' }) })).data
    await call('POST', 'review', { token: 'owner-key', body: { id: sent.id, accept: true } })
  }
  assert.equal(await offered(), 0)
})

test('the newest results of the rented machines can be read by anyone', async () => {
  const { call } = site()
  assert.deepEqual((await call('GET', 'news')).data, { at: null, items: [] })
  assert.equal((await call('PUT', 'news', { body: { at: 'now', items: [] } })).status, 401)
  assert.equal((await call('PUT', 'news', { token: 'owner-key', body: { at: '2026-12-25T07:00:00Z', items: [{ title: 'Kettle', by: 'Vast Poland (Sonnet) - Capybara' }] } })).data.kept, 1)
  assert.equal((await call('GET', 'news')).data.items[0].title, 'Kettle')
})

test('the owner sets how many tries without gain end the refining of an object', async () => {
  const { call, join } = site(), token = await join('Refine_Reader')
  assert.deepEqual((await call('GET', 'refine', { token: 'owner-key' })).data, { tries: 3, default: 3, min: 3, max: 10 })
  assert.equal((await call('PUT', 'refine', { token: 'owner-key', body: { tries: 5 } })).data.tries, 5)
  assert.equal((await call('GET', 'refine', { token: 'owner-key' })).data.tries, 5)
  for (const tries of [2, 11, 4.5, 'many']) assert.equal((await call('PUT', 'refine', { token: 'owner-key', body: { tries } })).status, 400)
  assert.equal((await call('GET', 'refine', { token })).status, 401)
})

test('a helper cancels its task and stops: the task waits again and the helper is paused', async () => {
  const { call, join } = site(), token = await join('Cancel_Helper'), other = await join('Other_Helper')
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Paint a door', brief: 'Words', kind: 'rendering' } })
  const held = (await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data
  // Only the helper that holds the task can cancel it.
  assert.equal((await call('POST', 'cancel', { token: other, body: { task: held.id } })).status, 404)
  const done = (await call('POST', 'cancel', { token, body: { task: held.id } })).data
  assert.deepEqual([done.state, done.paused], ['open', true])
  assert.equal((await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data.wait, 'paused')
  // It did not count as a failed try, and the next helper gets it.
  const next = (await call('POST', 'claim', { token: other, body: { tools: ['claude'] } })).data
  assert.equal(next.id, held.id)
  // The button on the person's page names no task. The helper hears of the cancel with its next sign of life.
  assert.deepEqual((await call('POST', 'alive', { token: other, body: { task: next.id } })).data, { held: true })
  assert.deepEqual((await call('POST', 'cancel', { token: other, body: {} })).data.tasks, [next.id])
  assert.deepEqual((await call('POST', 'alive', { token: other, body: { task: next.id } })).data, { held: false })
  assert.deepEqual((await call('POST', 'alive', { token: other, body: {} })).data, {})
  assert.equal((await call('POST', 'cancel', { token: other, body: {} })).status, 404)
  await call('POST', 'helper', { token: other, body: { paused: false } })
  const stopped = (await call('POST', 'cancel', { token: other, body: { stop: true } })).data
  assert.deepEqual([stopped.tasks, stopped.paused], [[], true])
  assert.equal((await call('POST', 'claim', { token: other, body: { tools: ['claude'] } })).data.wait, 'paused')
})

test('Stop ends a named helper run from both idle and active states', async () => {
  const { call, join } = site(), token = await join('Stop_Run')
  const claim = session => call('POST', 'claim', { token, body: { session, tools: ['claude'] } })
  const stop = () => call('POST', 'cancel', { token, body: { stop: true } })
  const state = async () => (await call('GET', 'queue', { token })).data.helper
  await claim('idle-run')
  await call('POST', 'helper', { token, body: { paused: true } })
  assert.equal((await claim('idle-run')).data.wait, 'paused')
  assert.equal((await state()).online, true)
  assert.deepEqual((await stop()).data.tasks, [])
  assert.equal((await state()).stopping, true)
  await call('POST', 'helper', { token, body: { paused: false } })
  assert.equal((await claim('idle-run')).status, 410)
  assert.equal((await claim('idle-run')).status, 410)
  assert.deepEqual(await state().then(({ online, stopping, stopped }) => [online, stopping, stopped]), [false, false, true])

  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Restore a door', brief: 'Words', kind: 'rendering' } })
  const { data: task } = await claim('active-run')
  assert.ok(task.id)
  assert.deepEqual((await stop()).data.tasks, [task.id])
  const beat = await call('POST', 'alive', { token, body: { session: 'active-run', task: task.id } })
  assert.deepEqual(beat.data, { stop: true, held: false })
  await call('POST', 'bye', { token, body: { session: 'active-run' } })
  assert.equal((await state()).stopped, true)

  assert.equal((await claim('new-run')).data.id, task.id)
  assert.equal((await claim('idle-run')).status, 410)
  assert.equal((await claim('active-run')).status, 410)
  await call('POST', 'bye', { token, body: { session: 'active-run' } })
  assert.equal((await state()).online, true)
})

test('the work board is sent with a key and shown to signed-in people only', async () => {
  const { call, join, env } = site(), token = await join('Board_Reader'), shot = 'cd'.repeat(32), jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3])
  env.BACKUP_KEY = 'tx2-key'
  assert.equal((await call('GET', 'work', { token })).status, 404)
  assert.equal((await call('PUT', 'work/board', { token, body: { items: [] } })).status, 401)
  // Sixty finished objects, one a day, and one still being made.
  const day = n => new Date(Date.UTC(2026, 9, 1 + n)).toISOString()
  const done = Array.from({ length: 60 }, (_, n) => ({ key: 'done-' + n, status: 'Done', shots: [{ id: 'a' + n, at: day(n + 5), pick: 'rejected' }, { id: 'b' + n, at: day(n), pick: 'accepted' }] }))
  assert.equal((await call('PUT', 'work/board', { token: 'tx2-key', body: { made: day(70), items: [...done, { key: 'kettle', status: 'Processing' }] } })).status, 201)
  assert.equal((await call('PUT', 'work/shot/' + shot, { token: 'tx2-key', bytes: new Uint8Array([1, 2, 3]) })).status, 400)
  assert.equal((await call('PUT', 'work/shot/../secret', { token: 'tx2-key', bytes: jpeg })).status, 400)
  assert.equal((await call('PUT', 'work/shot/' + shot, { token: 'tx2-key', bytes: jpeg })).status, 201)
  assert.deepEqual((await call('GET', 'work/sent', { token: 'owner-key' })).data.shots, [shot])
  // The page reads one group, fifty at a time, by the date the kept picture was made, the newest first.
  assert.deepEqual((await call('GET', 'work', { token })).data, { made: day(70), counts: { Done: 60, Processing: 1 }, items: [{ key: 'kettle', status: 'Processing', shots: [], at: '' }], more: false })
  const first = (await call('GET', 'work?status=Done', { token })).data, next = (await call('GET', 'work?status=Done&from=50', { token })).data
  assert.deepEqual([first.items.length, first.items[0].key, first.items[0].at, first.items[49].key, first.more], [50, 'done-59', day(59), 'done-10', true])
  assert.deepEqual([next.items.length, next.items[0].key, next.items[9].key, next.more], [10, 'done-9', 'done-0', false])
  // A person's own list comes the same way: the newest fifty, then the ones after them.
  assert.deepEqual((await call('GET', 'mine/work?from=0', { token })).data, { work: [], more: false })
  const { id } = await env.DB.prepare("select id from contributors where name='Board_Reader'").first()
  for (let n = 0; n < 55; n++) await env.DB.prepare("insert into contributions(id,contributor,kind,at,text) values(?,?,'note',?,?)").bind('note-' + n, id, day(n), 'Note ' + n).run()
  const mine = (await call('GET', 'mine', { token })).data, older = (await call('GET', 'mine/work?from=50', { token })).data
  assert.deepEqual([mine.work.length, mine.work[0].id, mine.more, older.work.map(row => row.id).join(), older.more], [50, 'note-54', true, 'note-4,note-3,note-2,note-1,note-0', false])
  assert.equal((await call('GET', 'shot/' + shot, { token })).status, 200)
  assert.equal((await call('GET', 'shot/' + shot)).status, 401)
  assert.equal((await call('GET', 'work')).status, 401)
  await call('DELETE', 'work/shot/' + shot, { token: 'tx2-key' })
  assert.equal((await call('GET', 'shot/' + shot, { token })).status, 404)
})

test('a weekly budget can be tokens, dollars or no limit', async () => {
  const { call, join } = site(), token = await join('Budget_Keeper')
  for (const title of ['A', 'B']) await call('POST', 'tasks', { token: 'owner-key', body: { title, brief: 'B' } })
  assert.deepEqual((await call('POST', 'cap', { token, body: { weekly_usd: 0.5 } })).data, { name: 'Budget_Keeper', weekly_cap: 0, weekly_usd: 0.5 })
  const held = (await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data
  await call('POST', 'submit', { token, form: fields({ task: held.id, model: 'claude-sonnet-5-6', tokens: '40000', cost: '0.62', link: pr }) })
  const me = (await call('GET', 'me', { token })).data
  assert.deepEqual([me.used_this_week, me.usd_this_week, me.weekly_usd], [40000, 0.62, 0.5])
  const full = await call('POST', 'claim', { token, body: { tools: ['claude'] } })
  assert.deepEqual([full.status, full.data.error], [409, 'Your weekly dollar budget is reached'])
  await call('POST', 'cap', { token, body: {} })
  assert.equal((await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data.title, 'B')
})

test('a helper with no weekly limit can send any number of tasks in a day, while notes from the page stay limited', async () => {
  const { call, join } = site(), token = await join('Busy_Helper')
  await call('POST', 'cap', { token, body: {} })
  for (let i = 0; i < 45; i++) await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Task ' + i, brief: 'B' } })
  for (let i = 0; i < 45; i++) {
    const held = await call('POST', 'claim', { token, body: { tools: ['claude'] } })
    const sent = await call('POST', 'submit', { token, form: fields({ task: held.data.id, model: 'claude-sonnet-5-6', tokens: '10', link: pr }) })
    assert.deepEqual([i, sent.status], [i, 201])
  }
  assert.equal((await call('GET', 'me', { token })).data.used_this_week, 450)
  const note = () => call('POST', 'notes', { token, body: { place: 'Salon', category: 'bug', text: 'The mirror shows the wrong side of the room.' } })
  for (let i = 0; i < 40; i++) assert.equal((await note()).status, 201)
  assert.equal((await note()).status, 429)
})

test('busy memory reports the shortfall and a later claim can take the same task', async () => {
  const { call, join } = site(), token = await join('Busy_PC')
  const add = (title, requires) => call('POST', 'tasks', { token: 'owner-key', body: { title, brief: 'B', kind: 'rendering', requires } })
  const claim = (free, vramFree) => call('POST', 'claim', { token, body: { tools: ['codex'],
    hardware: { cores: 32, ram: 31, free, vram: 24, vramFree, disk: 10 } } })
  await add('Local only', { programs: ['blender'] })
  await add('Review', { ram: 4 })
  const busy = await claim(3, 0)
  assert.deepEqual([busy.status, busy.data.wait, busy.data.waiting], [404, 'capacity', 2])
  assert.match(busy.data.error, /4 GiB of RAM \(3 GiB free\)/)
  const tasks = (await call('GET', 'queue', { token })).data.open
  assert.match(tasks.find(task => task.title === 'Review').shortfall, /3 GiB free/)
  assert.match(tasks.find(task => task.title === 'Local only').shortfall, /blender/)
  const claimed = (await claim(4, 0)).data
  assert.equal(claimed.title, 'Review')
  assert.match(claimed.brief, /\.local\/contribution-result\.jpg/)
  assert.match(claimed.brief, /render_assets\.py.*--cast.*--face ID/)
  assert.equal((await claim(4, 0)).data.brief, claimed.brief)
})

test('only the selected task can block interactive mode on VRAM', async () => {
  const { call, join } = site(), token = await join('Interactive_PC')
  const claim = vramFree => call('POST', 'claim', { token, body: { tools: ['codex'], hardware: { ram: 32, vram: 24, vramFree } } })
  for (const vram of [8, 0]) await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Draw ' + vram, brief: 'B', requires: { vram } } })
  const task = (await call('GET', 'queue', { token })).data.open.find(row => row.title === 'Draw 8').id
  await call('POST', 'helper', { token, body: { mode: 'manual' } })
  assert.equal((await claim(2)).data.wait, 'pick')
  await call('POST', 'pick', { token, body: { task } })
  const busy = (await claim(2)).data
  assert.equal(busy.wait, 'capacity')
  assert.match(busy.error, /8 GiB of VRAM \(2 GiB free\)/)
  assert.equal((await claim(8)).data.id, task)
})

test('a task goes only to a computer that can do it', async () => {
  const { call, join } = site(), small = await join('Small_Laptop'), big = await join('Big_Tower')
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Bake', brief: 'B', requires: { ram: 32, vram: 12, programs: ['blender'] } } })
  const none = await call('POST', 'claim', { token: small, body: { tools: ['codex'], hardware: { ram: 16, vram: 0, disk: 100, programs: ['git'] } } })
  assert.deepEqual([none.status, none.data.waiting], [404, 1])
  assert.match(none.data.error, /32 GiB of RAM/)
  assert.equal(none.data.wait, undefined)
  assert.equal((await call('POST', 'claim', { token: small, body: { tools: ['codex'] } })).status, 404)
  assert.equal((await call('POST', 'claim', { token: big, body: { tools: ['codex'], hardware: { ram: 64, vram: 24, disk: 500, programs: ['blender'] } } })).data.title, 'Bake')
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Text', brief: 'B' } })
  assert.equal((await call('POST', 'claim', { token: small, body: { tools: ['codex'], hardware: { ram: 16 } } })).data.title, 'Text')
  assert.equal((await call('GET', 'mine', { token: big })).data.hardware.vram, 24)
})

test('agents side by side each hold their own task', async () => {
  const { call, join } = site(), token = await join('Busy_Team')
  for (const title of ['A', 'B']) await call('POST', 'tasks', { token: 'owner-key', body: { title, brief: 'B' } })
  const claim = slot => call('POST', 'claim', { token, body: { tools: ['claude'], slot, hardware: { ram: 32, agents: 4 } } })
  assert.deepEqual([(await claim(1)).data.title, (await claim(2)).data.title, (await claim(1)).data.title, (await claim(3)).status], ['A', 'B', 'A', 404])
  assert.equal((await call('GET', 'me', { token })).data.agents, 0)
  assert.equal((await call('POST', 'agents', { token, body: { agents: 3 } })).data.agents, 3)
  assert.equal((await call('POST', 'agents', { token, body: { agents: 99 } })).data.agents, 16)
  const page = (await call('GET', 'mine', { token })).data
  assert.deepEqual([page.agents, page.hardware.agents], [16, 4])
})

test('a person sees all they sent, with tokens by UTC day', async () => {
  const { call, join } = site(), token = await join('Night_Owl'), other = await join('Stranger')
  for (const title of ['A', 'B']) await call('POST', 'tasks', { token: 'owner-key', body: { title, brief: 'B' } })
  for (const [at, tokens] of [['2026-12-22T23:59:00.000Z', '700'], ['2026-12-23T00:01:00.000Z', '300']]) {
    const held = (await call('POST', 'claim', { token, at, body: { tools: ['claude'] } })).data
    await call('POST', 'submit', { token, at, form: fields({ task: held.id, model: 'claude-sonnet-5-6', tokens, cost: '0.01', link: pr, image: png }) })
  }
  const [first] = (await call('GET', 'pending', { token: 'owner-key' })).data
  await call('POST', 'review', { token: 'owner-key', body: { id: first.id, accept: true } })
  const page = (await call('GET', 'mine', { token })).data
  assert.deepEqual(page.days.map(row => [row.day, row.tokens, row.accepted]), [['2026-12-23', 300, 0], ['2026-12-22', 700, 700]])
  assert.deepEqual([page.sums.day.tokens, page.sums.month.tokens, page.sums.year.tokens, page.sums.all.accepted], [300, 1000, 1000, 700])
  // The same tokens for each model, which add up to the whole.
  assert.equal(page.models.reduce((sum, row) => sum + row.tokens, 0), 1000)
  assert.ok(page.days.every(row => row.model))
  assert.deepEqual(page.work.map(row => [row.title, row.state, row.tokens]), [['B', 'pending', 300], ['A', 'accepted', 700]])
  assert.equal((await call('GET', 'mine')).status, 401)
  // A photo that still waits for review is shown to its sender only.
  const waiting = await join('Waiting'), form = fields({ image: new Blob([new Uint8Array([0xff, 0xd8, 9, 9, 9])]), description: 'A lane sign above the dentist, 1988.', source: 'My own photo' })
  await call('POST', 'photos', { token: waiting, form })
  const photo = (await call('GET', 'mine', { token: waiting })).data.work[0].image
  assert.deepEqual([(await call('GET', 'file/' + photo)).status, (await call('GET', 'file/' + photo, { token: other })).status, (await call('GET', 'file/' + photo, { token: waiting })).status], [401, 401, 200])
  assert.deepEqual((await call('GET', 'daily?day=2026-12-22', { token: 'owner-key' })).data.rows, [{ name: 'Night_Owl', tokens: 700, accepted: 700, usd: 0.01, tasks: 1 }])
  assert.equal((await call('GET', 'daily', { token })).status, 401)
})

test('the owner records money given toward servers', async () => {
  const { call, join } = site(), token = await join('Patron')
  assert.equal((await call('POST', 'gifts', { token, body: { name: 'Patron', cents: 500 } })).status, 401)
  assert.equal((await call('POST', 'gifts', { token: 'owner-key', body: { name: 'Nobody', cents: 500 } })).status, 400)
  await call('POST', 'gifts', { token: 'owner-key', body: { name: 'Patron', cents: 500 } })
  await call('POST', 'gifts', { token: 'owner-key', body: { name: 'Patron', cents: 250 } })
  assert.equal((await call('GET', 'board?period=month&by=cents')).data.rows[0].cents, 750)
  assert.equal((await call('GET', 'people/Patron')).data.work.length, 2)
})

test('accepted work earns coins that buy an emblem and clothes', async () => {
  const { call, join } = site(), token = await join('Shopper')
  assert.equal((await call('POST', 'buy', { token, body: { item: 'emblem-lantern' } })).status, 402)
  await call('POST', 'gifts', { token: 'owner-key', body: { name: 'Shopper', cents: 150 } })
  assert.deepEqual((await call('GET', 'me', { token })).data.coins, { earned: 150, spent: 0, left: 150, owned: [] })
  assert.equal((await call('POST', 'buy', { token, body: { item: 'emblem-nothing' } })).status, 404)
  assert.equal((await call('POST', 'buy', { token, body: { item: 'emblem-lantern' } })).data.left, 100)
  assert.equal((await call('POST', 'buy', { token, body: { item: 'emblem-lantern' } })).status, 409)
  assert.equal((await call('POST', 'buy', { token, body: { item: 'top-jacket' } })).status, 402)
  assert.equal((await call('POST', 'wear', { token, body: { emblem: 'emblem-teapot' } })).status, 400)
  assert.equal((await call('POST', 'wear', { token, body: { hat: 'emblem-lantern' } })).status, 400)
  assert.equal((await call('POST', 'wear', { token, body: { emblem: 'emblem-lantern' } })).status, 200)
  assert.equal((await call('GET', 'board?period=all&by=cents')).data.rows[0].look, '{"emblem":"emblem-lantern"}')
})

test('the chat has three rooms, and a new person is greeted in the Welcome room', async () => {
  const { call, join } = site(), a = await join('Ah_Ming'), b = await join('Ah_Fong')
  const welcome = (await call('GET', 'chat?channel=welcome')).data
  assert.deepEqual(welcome.messages.map(m => [m.name, m.auto, m.text]), [['Ah_Ming', 1, 'joined'], ['Ah_Fong', 1, 'joined']])
  assert.deepEqual((await call('GET', 'chat')).data.messages, [])
  await call('POST', 'chat', { token: a, body: { text: 'How do I start the helper?', channel: 'help' }, at: '2026-12-23T10:05:00.000Z' })
  await call('POST', 'chat', { token: b, body: { text: 'Good morning', channel: 'no such room' }, at: '2026-12-23T10:06:00.000Z' })
  const help = (await call('GET', 'chat?channel=help')).data
  assert.deepEqual([help.channel, help.messages.map(m => m.text)], ['help', ['How do I start the helper?']])
  assert.deepEqual((await call('GET', 'chat?channel=anything')).data.messages.map(m => [m.text, m.auto]), [['Good morning', 0]])
  assert.deepEqual(help.newest, { welcome: '2026-12-23T10:00:00.000Z', help: '2026-12-23T10:05:00.000Z', anything: '2026-12-23T10:06:00.000Z' })
})

test('contributors chat, and the owner can hide a message or block a person', async () => {
  const { call, join } = site(), a = await join('Ah_Ming'), b = await join('Ah_Fong')
  assert.equal((await call('POST', 'chat', { body: { text: 'hello' } })).status, 401)
  assert.equal((await call('POST', 'chat', { token: a, body: { text: ' ' } })).status, 400)
  const first = (await call('POST', 'chat', { token: a, body: { text: 'Who remembers the well on Lung Chun Road?' } })).data
  await call('POST', 'chat', { token: b, body: { text: 'I do.' }, at: '2026-12-23T10:01:00.000Z' })
  assert.deepEqual((await call('GET', 'chat')).data.messages.map(m => m.name), ['Ah_Ming', 'Ah_Fong'])
  for (let i = 0; i < 3; i++) await call('POST', 'chat', { token: a, body: { text: 'again' } })
  assert.equal((await call('POST', 'chat', { token: a, body: { text: 'again' } })).status, 429)
  assert.equal((await call('POST', 'moderate', { token: a, body: { message: first.id } })).status, 401)
  await call('POST', 'moderate', { token: 'owner-key', body: { message: first.id } })
  assert.equal((await call('GET', 'chat')).data.messages.length, 4)
  await call('POST', 'moderate', { token: 'owner-key', body: { name: 'Ah_Ming' } })
  assert.deepEqual((await call('GET', 'chat')).data.messages.map(m => m.text), ['I do.'])
  assert.equal((await call('POST', 'chat', { token: a, body: { text: 'back' }, at: '2026-12-23T11:00:00.000Z' })).status, 403)
})

test('a rental keeps its internal ID and gets a robot with its public creature name', async () => {
  const { call, join } = site()
  const nick = '(vast-astra-kr) Elephangaroo', avatar = 'face:robot:' + nick
  const body = { vast_id: '68507273', country: 'KR', nick }
  const register = fields => call('POST', 'machines', { token: 'owner-key', body: { ...body, ...fields } })
  assert.equal((await call('POST', 'machines', { body })).status, 401)
  const made = await register()
  assert.equal(made.status, 201)
  assert.deepEqual([made.data.name, made.data.nick, made.data.avatar], ['vast-68507273-kr', nick, avatar])
  const again = await register()
  assert.equal(again.status, 200)
  assert.deepEqual([again.data.nick, again.data.avatar], [nick, avatar])
  assert.equal((await register({ vast_id: '68507258' })).status, 409)
  for (const bad of ['(vast-astra-us) Elephangaroo', '(vast-other-kr) Kitty', '(vast-astra-kr) <svg>']) {
    assert.equal((await register({ nick: bad })).status, 400)
  }
  const older = await register({ vast_id: '123456', country: 'pl', nick: 'Vast Poland (Sonnet) - Axolotl' })
  assert.match(older.data.nick, /^\(vast-sonnet-pl\) [A-Z][a-z]+$/)
  assert.equal(older.data.avatar, 'face:robot:' + older.data.nick)
  await call('POST', 'working', { token: 'owner-key', body: { source: older.data.nick, agents: 1, doing: 'Building a sign' } })
  const { reports, who } = (await call('GET', 'working')).data
  assert.deepEqual([reports[0].pic, who[0].pic], [older.data.avatar, older.data.avatar])
  const user = await join('vast-12345-kr')
  assert.equal((await register({ vast_id: '12345', nick: '(vast-astra-kr) Puffaroo' })).status, 409)
  assert.equal((await call('POST', 'profile', { token: user, body: { nick: '(vast-astra-kr) Fox' } })).status, 400)
})

test('the Vast fleet stops new Codex work at 7% left without taking back a task or affecting other contributors', async () => {
  const { call, join } = site()
  const machine = async id => (await call('POST', 'machines', {
    token: 'owner-key', body: { vast_id: id, country: 'kr' },
  })).data.key
  const first = await machine('68507273'), second = await machine('68507274'), other = await join('Local_Artist')
  const next = (token, at, tool = 'codex') => call('POST', 'claim', { token, at, body: { tools: [tool] } })
  const reset = '2026-12-26T10:00:00.000Z'
  const report = async (token, used, tool = 'codex', name = 'seven_day') => {
    const limits = { [tool]: [{ name, used, resets: Date.parse(reset) / 1000 }] }
    assert.equal((await call('POST', 'alive', { token, body: { limits } })).status, 200)
  }
  for (const title of ['First sign', 'Side door', 'Water pipe', 'Tea shop']) {
    await call('POST', 'tasks', { token: 'owner-key', body: { title, brief: 'Check the lettering and hinges.' } })
  }
  await report(other, 99)
  await report(second, 100, 'codex', 'five_hour')
  await report(first, 95, 'claude')
  await report(first, 92)
  const held = await next(first)
  assert.equal(held.status, 200)
  await report(first, 93)
  assert.equal((await next(first)).data.id, held.data.id)
  const blocked = await next(second)
  assert.equal(blocked.status, 429)
  assert.match(blocked.data.error, /7%.*weekly Codex/)
  await report(first, 94)
  assert.equal((await next(second)).status, 429)
  assert.equal((await next(other)).status, 200)
  assert.equal((await next(await machine('68507275'), undefined, 'claude')).status, 200)
  assert.equal((await next(second, reset)).status, 200)
})

test('an active Astra rental gets its robot on the next claim without changing its key', async () => {
  const { call, env } = site()
  const nick = '(vast-astra-kr) Elephangaroo', avatar = 'face:robot:' + nick
  const token = (await call('POST', 'machines', { token: 'owner-key', body: { vast_id: '68507273', country: 'kr' } })).data.key
  const row = () => env.DB.prepare("select token_hash, id, nick, avatar from contributors where name='vast-68507273-kr'").first()
  await env.DB.prepare("update contributors set avatar='face:f7' where name='vast-68507273-kr'").run()
  const before = await row()
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Fix a sign', brief: 'Correct the lettering on the tea shop sign.' } })
  const held = await call('POST', 'claim', { token, body: { tools: ['codex'] } })
  assert.equal(held.status, 200)
  const after = await row()
  assert.deepEqual([after.id, after.token_hash, after.nick, after.avatar], [before.id, before.token_hash, nick, avatar])
  const { reports, who } = (await call('GET', 'working')).data
  assert.deepEqual([reports[0].source, reports[0].pic, who[0].name, who[0].pic], [nick, avatar, nick, avatar])
  assert.equal((await call('GET', 'me', { token })).status, 200)
})

test('the city counts accepted tasks by UTC review day, outstanding work and completed CPU jobs once', async () => {
  const { call, join, env } = site()
  const counts = async at => (await call('GET', 'task-counts', { at })).data
  const today = '2026-12-23T00:00:00.000Z', before = '2026-12-22T23:59:59.999Z'
  assert.deepEqual(await counts(), { day: '2026-12-23', done: 0, pending: 0 })
  await join('Task_Counter')
  const run = (sql, ...args) => env.DB.prepare(sql).bind(...args).run()
  for (const state of ['open', 'claimed', 'submitted', 'stuck', 'accepted', 'closed']) {
    await run("insert into tasks(id,title,brief,state,created) values(?,'Private task','Private brief',?,?)", state, state, before)
  }
  // A retry, an old acceptance, and a rejected attempt must not inflate today's total.
  await run("insert into tasks(id,title,brief,state,created) values('old','Earlier','Details','accepted',?)", before)
  for (const [id, task, state, reviewed] of [['first', 'accepted', 'accepted', today], ['again', 'accepted', 'accepted', today],
    ['yesterday', 'old', 'accepted', before], ['retry', 'open', 'rejected', today], ['waiting', 'submitted', 'pending', null]]) {
    await run(`insert into contributions(id,contributor,kind,at,task,state,reviewed)
      select ?,id,'token',?,?,?,? from contributors limit 1`, id, before, task, state, reviewed)
  }
  for (const state of ['open', 'claimed', 'done', 'failed']) {
    await run(`insert into cpu_tasks(id,name,kind,recipe,requires,input,state,patience,attempts,created,updated)
      values(?,'Private','motion','motion','{}','{}',?,3,9,?,?)`, state, state, before, today)
  }
  assert.deepEqual(await counts(), { day: '2026-12-23', done: 2, pending: 6 })
  assert.deepEqual(await counts('2026-12-24T00:00:00.000Z'), { day: '2026-12-24', done: 0, pending: 6 })
})

test('the website serves just the two public city counts without a session or a game release', async () => {
  const { env } = site(), path = '/api/contribute/task-counts'
  const routes = readFileSync(new URL('../../wrangler.site.jsonc', import.meta.url), 'utf8')
  assert.ok(routes.includes('"kowloon.joncastillo.dev' + path + '"'))
  await env.DB.prepare("insert into tasks(id,title,brief,created) values('a','Private','Details','2026-12-01')").run()
  const get = endpoint => siteWorker.fetch(new Request('https://kowloon.joncastillo.dev' + endpoint), {
    DB: env.DB, GAME: { fetch: () => assert.fail('Counts should not require the game') },
  })
  const response = await get(path)
  assert.equal(response.status, 200)
  const result = await response.json()
  assert.match(result.day, /^\d{4}-\d{2}-\d{2}$/)
  assert.deepEqual(result, { day: result.day, done: 0, pending: 1 })
  assert.equal((await get('/api/contribute/tasks')).status, 401)
})

test('the game can ask how many agents are at work', async () => {
  const { call, join } = site()
  const count = async at => (await call('GET', 'working', { at })).data.agents
  assert.equal(await count(), 0)
  assert.equal((await call('POST', 'working', { body: { source: 'b1', agents: 3 } })).status, 401)
  await call('POST', 'working', { token: 'owner-key', body: { source: 'b1', agents: 3 } })
  await call('POST', 'working', { token: 'owner-key', body: { source: 'clinic', agents: 2 } })
  await call('POST', 'working', { token: 'owner-key', body: { source: 'b1', agents: 4 } })
  assert.equal(await count(), 6)
  // A contributor's agent counts for the hour after it takes a task.
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Fix a sign', brief: 'Correct the lettering on the tea shop sign.' } })
  assert.equal((await call('POST', 'claim', { token: await join('Night_Shift'), body: { tools: ['claude'] } })).status, 200)
  assert.equal(await count(), 7)
  // The names behind that number, for the pills on the contribute page.
  assert.deepEqual((await call('GET', 'working')).data.who.map(one => one.name + ':' + one.agents), ['b1:4', 'clinic:2', 'Night_Shift:1'])
  assert.equal(await count('2026-12-23T10:04:00.000Z'), 7)
  assert.equal(await count('2026-12-23T10:06:00.000Z'), 1)
  assert.equal(await count('2026-12-23T11:01:00.000Z'), 0)
  await call('POST', 'working', { token: 'owner-key', body: { source: 'clinic', agents: 2 } })
  // Zero clears a session at once. The other session and the contributor's agent remain.
  await call('POST', 'working', { token: 'owner-key', body: { source: 'clinic', agents: 0 } })
  assert.equal(await count(), 5)
  // A report may say what the source is doing. The time moves when the words or their state change, not on a plain count.
  const said = async (body, at) => (await call('POST', 'working', { token: 'owner-key', at, body })).data
  await said({ source: 'vast-1', agents: 1, doing: 'the clinic couch at Building 1' }, '2026-12-23T10:01:00.000Z')
  await said({ source: 'vast-1', agents: 1 }, '2026-12-23T10:03:00.000Z')
  let reports = (await call('GET', 'working', { at: '2026-12-23T10:03:30.000Z' })).data.reports
  assert.deepEqual(reports.map(row => [row.source, row.doing, row.done, row.at.slice(11, 16)]),
    [['vast-1', 'the clinic couch at Building 1', false, '10:01'], ['Night_Shift', 'the task "Fix a sign"', false, '10:00']])
  // Done stops the source counting, and the finished work stays listed with its time.
  assert.equal((await said({ source: 'vast-1', agents: 1, doing: 'the clinic couch at Building 1', done: true }, '2026-12-23T10:20:00.000Z')).at.slice(11, 16), '10:20')
  const later = (await call('GET', 'working', { at: '2026-12-23T10:21:00.000Z' })).data
  assert.deepEqual([later.agents, later.reports[0].done, later.reports[0].at.slice(11, 16)], [1, true, '10:20'])
})

test('a contributor shows under a nickname and a picture, and their computer says what it does', async () => {
  const { call, join } = site(), token = await join('Night_Shift'), other = await join('Day_Shift')
  const set = async (body, who = token) => call('POST', 'profile', { token: who, body })
  // A nickname is not the username. It must be free, well formed and not a name the project keeps.
  assert.deepEqual([(await set({ nick: 'x' })).status, (await set({ nick: 'Vast-123' })).status, (await set({ nick: 'day_shift' })).status, (await set({})).status], [400, 400, 409, 400])
  const me = (await set({ nick: '  Auntie   Lam ' })).data
  assert.deepEqual([me.name, me.nick, me.shown], ['Night_Shift', 'Auntie Lam', 'Auntie Lam'])
  assert.equal((await set({ nick: 'auntie lam' }, other)).status, 409)
  // Until a picture is chosen, the cartoon comes from the record, not from the username.
  assert.match(me.pic, /^face:[0-9a-f]{8}$/)
  assert.equal((await set({ face: 'f7' })).data.pic, 'face:f7')
  assert.equal((await set({ face: '<svg>' })).status, 400)
  // A colour for speech bubbles comes from the offered list, and shows wherever the person speaks.
  assert.equal(me.colour, '')
  const colour = me.colours[4]
  assert.deepEqual([(await set({ colour })).data.colour, (await set({ colour: '#000000' })).status, (await set({ colour: 'red' })).status], [colour, 400, 400])
  await call('POST', 'chat', { token, body: { text: 'Good evening' } })
  assert.equal((await call('GET', 'chat')).data.messages[0].colour, colour)
  // The person's own picture waits for the owner. Until then only they can open it, and others still see the cartoon.
  const sent = await call('POST', 'avatar', { token, form: fields({ image: png }) })
  assert.equal(sent.status, 201)
  const name = sent.data.avatar_new
  assert.deepEqual([(await call('GET', 'file/' + name)).status, (await call('GET', 'file/' + name, { token })).status, (await call('GET', 'file/' + name, { token: other })).status], [401, 200, 401])
  assert.deepEqual((await call('GET', 'avatars', { token: 'owner-key' })).data, [{ name: 'Night_Shift', nick: 'Auntie Lam', avatar_new: name }])
  assert.equal((await call('GET', 'me', { token })).data.pic, 'face:f7')
  assert.equal((await call('POST', 'avatars', { token: 'owner-key', body: { name: 'Night_Shift', accept: true } })).status, 200)
  assert.deepEqual([(await call('GET', 'me', { token })).data.pic, (await call('GET', 'file/' + name)).status], [name, 200])
  assert.equal((await call('POST', 'avatars', { token: 'owner-key', body: { name: 'Night_Shift', accept: true } })).status, 404)
  // The bubbles in the game show the nickname and picture, and what the computer is doing with its task.
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Fix a sign', brief: 'Correct the lettering on the tea shop sign.' } })
  assert.deepEqual((await call('GET', 'tasks', { token: 'owner-key' })).data.states, { open: 1 })
  const task = (await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data
  assert.deepEqual([(await call('POST', 'step', { token, body: { task: task.id, step: 'dance' } })).status, (await call('POST', 'step', { token: other, body: { task: task.id, step: 'claude' } })).status], [400, 404])
  await call('POST', 'step', { token, at: '2026-12-23T10:02:00.000Z', body: { task: task.id, step: 'claude' } })
  const report = async at => (await call('GET', 'working', { at })).data.reports[0]
  assert.deepEqual(await report('2026-12-23T10:03:00.000Z'), { source: 'Auntie Lam', pic: name, colour, doing: 'the task "Fix a sign" (Claude is at work)', done: false, at: '2026-12-23T10:02:00.000Z' })
  await call('POST', 'submit', { token, at: '2026-12-23T10:09:00.000Z', form: fields({ task: task.id, model: 'claude-sonnet-5-6', tokens: '900', link: pr }) })
  assert.deepEqual(await report('2026-12-23T10:10:00.000Z'), { source: 'Auntie Lam', pic: name, colour, doing: 'the task "Fix a sign"', done: true, at: '2026-12-23T10:09:00.000Z' })
  // Chat names the nickname too. An emptied nickname goes back to the username.
  await call('POST', 'chat', { token, body: { text: 'Hello from the night shift' } })
  assert.deepEqual((({ name, shown, pic }) => [name, shown, pic])((await call('GET', 'chat')).data.messages[0]), ['Night_Shift', 'Auntie Lam', name])
  assert.equal((await set({ nick: '' })).data.shown, 'Night_Shift')
})

test('everyone who asks within a minute gets one shared answer about who is working', async () => {
  const { call, env } = site(), kept = new Map()
  // What Cloudflare's edge store does, in small: keep an answer under its address and hand back copies.
  // Like the real store, it hands the copy back saying a browser may keep it for four hours.
  const copy = answer => answer && new Response(answer.clone().body, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=14400' } })
  globalThis.caches = { default: { match: async key => copy(kept.get(key.url)), put: async (key, answer) => void kept.set(key.url, answer) } }
  try {
    const agents = async () => (await call('GET', 'working')).data.agents
    assert.equal(await agents(), 0)
    await call('POST', 'working', { token: 'owner-key', body: { source: 'b1', agents: 3 } })
    // The kept answer is given again without reading the database. Once the store lets go of it, the new count shows.
    assert.deepEqual([await agents(), kept.size], [0, 1])
    // A browser is still told to keep it for one minute only.
    assert.equal((await contribute(new Request('https://x/api/contribute/working'), env)).headers.get('cache-control'), 'public, max-age=60')
    kept.clear()
    assert.equal(await agents(), 3)
  } finally { delete globalThis.caches }
})

test('ways to give are listed only when the owner has set some', async () => {
  const closed = site()
  assert.equal((await closed.call('GET', 'info')).data.give, null)
  const open = site()
  open.env.CONTRIBUTE_GIVE = { currency: 'USD', amounts: [5, 10], methods: [{ label: 'PayPal', url: 'https://paypal.me/example/{amount}USD' }] }
  assert.equal((await open.call('GET', 'info')).data.give.methods[0].label, 'PayPal')
})

test('the service stays closed until its storage is connected', async () => {
  const found = await contribute(new Request('https://x/api/contribute/board'), {})
  assert.equal(found.status, 503)
})

test('the owner publishes the list of rented machines and anyone reads it', async () => {
  const { call } = site()
  assert.deepEqual((await call('GET', 'fleet')).data, { at: null, machines: [] })
  const list = { at: '2026-12-24T07:00:00Z', machines: [{ id: 1, place: 'France', sessions: [{ model: 'fable', minutes: 12 }] }] }
  assert.equal((await call('PUT', 'fleet', { body: list })).status, 401)
  assert.equal((await call('PUT', 'fleet', { token: 'owner-key', body: { machines: 'none' } })).status, 400)
  assert.equal((await call('PUT', 'fleet', { token: 'owner-key', body: list })).status, 201)
})

test('what the owner says when sending a try back reaches the next helper, and the owner\'s key reads a picture on record', async () => {
  const { call, env } = site()
  env.BACKUP_KEY = 'tx2-key'
  const machine = (await call('POST', 'machines', { token: 'owner-key', body: { vast_id: '1', country: 'pl' } })).data.key
  const lamp = { key: 'lamp', title: 'Lamp', group: 'Shops and alley', status: 'Processing', note: 'Drawn by ground/kwong-ming/lamps.ts.', shots: [] }
  const offer = () => call('PUT', 'work/board', { token: 'tx2-key', body: { items: [lamp], tasks: [] } })
  await offer()
  const held = (await call('POST', 'claim', { token: machine, body: { tools: ['claude'] } })).data
  assert.doesNotMatch(held.brief, /Sent back by the owner/)
  const form = fields({ task: held.id, model: 'claude-sonnet-5-6', tokens: '900', summary: 'Sharper edges.\nchecked 60\nscore 70', patch: new Blob(['diff --git a/a.ts b/a.ts\n']) })
  const sent = (await call('POST', 'submit', { token: machine, form })).data
  assert.equal((await call('GET', 'unmerged', { token: 'owner-key' })).data[0].source, 'board:lamp')
  await call('POST', 'merged', { token: 'owner-key', body: { id: sent.id, unfit: 'Sent back by the owner: the shade is a flat colour' } })
  await offer()
  const next = (await call('POST', 'claim', { token: machine, body: { tools: ['claude'] } })).data
  assert.match(next.brief, /Sent back by the owner: the shade is a flat colour\. Put that right first\./)
  // A picture on record: the owner's key may read it, a stranger may not.
  const name = 'shot/' + 'ab'.repeat(32)
  assert.equal((await call('GET', name)).status, 401)
  assert.notEqual((await call('GET', name, { token: 'owner-key' })).status, 401)
})

test('a helper at its AI limit says so on the page, and keeps its task past the usual time', async () => {
  const { call, join } = site(), token = await join('Limit_Helper')
  await call('POST', 'helper', { token, body: { beyond_weekly: true } })
  assert.equal((await call('GET', 'me', { token })).data.beyond_weekly, true)
  const resets = Math.floor(Date.now() / 1000) + 3 * 86400
  await call('POST', 'alive', { token, body: { limit: { kind: 'week', resets } } })
  const seen = (await call('GET', 'queue', { token })).data.limited
  assert.deepEqual(seen.map(one => [one.kind, one.yours]), [['week', true]])
  await call('POST', 'alive', { token, body: { limit: { kind: '', resets: 0 } } })
  assert.deepEqual((await call('GET', 'queue', { token })).data.limited, [])
})

test('completed attempts retain evidence, scores and credit after a submission retry', async () => {
  const { call, join, env } = site(), token = await join('Attempt_Tester')
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Rework the lantern', brief: 'Check shape', previous: '/before.jpg' } })
  const { data: task } = await call('POST', 'claim', { token, body: { tools: ['claude'] } })
  const send = () => call('POST', 'submit', { token, form: fields({
    task: task.id, model: 'claude-sonnet-4-6', tokens: 120, outcome: 'no-update', summary: 'checked 50\nscore 53.6', image: png,
  }) })
  const { status, data: first } = await send()
  assert.equal(status, 201)
  assert.deepEqual((await send()).data, first)
  await env.DB.prepare('update contributions set previous=null where id=?').bind(first.id).run()
  const { data } = await call('GET', 'mine', { token })
  const [result] = data.work
  assert.deepEqual([result.previous, result.before_score, result.result_score, result.no_update], ['/before.jpg', 50, 53.6, true])
  assert.match(result.current, /^[0-9a-f]{32}\.png$/)
  assert.equal(data.earned_tokens.left, 500)
  const [recent] = (await call('GET', 'queue', { token })).data.helper.renders
  assert.equal(recent.src, '/api/contribute/file/' + result.current)
  assert.equal(recent.pick, 'rejected')
  assert.equal(recent.score, 53.6)
  assert.equal((await call('GET', 'file/' + result.current, { token })).status, 200)
  assert.equal((await call('GET', 'file/' + result.current)).status, 401)
})

test('private picked-task feedback is timed, ordered, and tied to the current draft', async () => {
  const { call, join } = site(), token = await join('Feedback_Tester'), other = await join('Other_Tester')
  await call('POST', 'helper', { token, body: { mode: 'manual' } })
  const { data: task } = await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Rework a voice line', brief: 'Check delivery', kind: 'narration' } })
  await call('POST', 'pick', { token, body: { task: task.id, pick: true } })
  const claim = await call('POST', 'claim', { token, body: { tools: ['claude'] } })
  assert.equal(claim.data.interactive, true)
  const ask = (stage, at) => call('POST', 'question', { token, at, form: fields({ task: task.id, stage, draft: 'Draft line' }) })
  const { data: accuracy } = await ask('accuracy')
  assert.equal(accuracy.until, '2026-12-23T16:00:00.000Z')
  assert.equal((await call('GET', 'question/active', { token: other })).data, null)
  assert.equal((await ask('changes')).status, 409)
  assert.equal((await call('POST', 'question/' + accuracy.id, { token: other, body: { choice: 'yes' } })).status, 404)
  await call('POST', 'question/' + accuracy.id, { token, body: { choice: 'change' } })
  const { data: changes } = await ask('changes', '2026-12-23T10:01:00.000Z')
  assert.equal(changes.until, '2026-12-23T16:00:00.000Z')
  assert.equal(changes.choices.length, 3)
  const answer = { choice: 'other', other: 'Soften the last syllable' }
  assert.equal((await call('POST', 'question/' + changes.id, { token, body: answer })).data.answer, answer.other)
  assert.equal((await call('POST', 'question/' + changes.id, { token, body: answer })).status, 409)
  assert.equal((await call('GET', 'question/active', { token })).data, null)
})

async function reviewDraft(mode, name = 'Review_Tester') {
  const { call, env, join, files } = site(), token = await join(name)
  const { data: task } = await call('POST', 'tasks', { token: 'owner-key', body: { title: 'A bell', brief: 'Check the sound', kind: 'narration' } })
  await call('POST', 'helper', { token, body: { mode } })
  await call('POST', 'pick', { token, body: { task: task.id, on: true } })
  const claim = async () => (await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data
  assert.equal((await claim()).interactive, mode === 'manual')
  const answer = async (stage, choice, at) => {
    const { data } = await call('POST', 'question', { token, form: fields({ task: task.id, stage, draft: 'Draft' }) })
    return call('POST', 'question/' + data.id, { token, body: { choice }, at })
  }
  const submit = (result = { outcome: 'no-update' }) => call('POST', 'submit', {
    token, form: fields({ task: task.id, model: 'sonnet', tokens: 20000, interactive_bonus: 999, ...result })
  })
  const wallet = async () => (await call('GET', 'me', { token })).data.earned_tokens
  return { env, call, join, files, token, task: task.id, answer, claim, submit, wallet }
}

test('automated helpers ignore a prior pick for feedback and never create a review', async () => {
  const { call, token, task } = await reviewDraft('auto')
  const post = await call('POST', 'question', { token, form: fields({ task, stage: 'accuracy' }) })
  assert.equal(post.status, 409)
  assert.equal((await call('GET', 'queue', { token })).data.pending_reviews, 0)
  assert.deepEqual((await call('GET', 'question/inbox', { token })).data.questions, [])
})

for (const link of [false, true]) test('each answer earns 10 immediately, including a ' + (link ? 'patch' : 'no-update'), async () => {
  const { env, call, token, answer, submit, wallet } = await reviewDraft('manual')
  assert.equal((await answer('accuracy', 'change')).data.credits, 10)
  assert.equal((await wallet()).interactive, 10)
  assert.equal((await answer('accuracy', 'yes')).status, 409)
  assert.equal((await answer('changes', 'skip')).data.credits, 10)
  assert.equal((await wallet()).interactive, 20)
  const result = await submit(link ? { link: 'https://github.com/shop/bell/pull/1' } : undefined)
  assert.ok(result.status < 300)
  assert.equal((await wallet()).interactive, 20)
  assert.equal((await wallet()).left, 521)
  assert.equal((await env.DB.prepare('select count(*) n from helper_questions').first()).n, 0)
  const read = path => siteWorker.fetch(new Request('https://x/api/contribute/' + path, { headers: { authorization: 'Bearer ' + token } }), env)
  const totals = await (await read('mine?summary=1')).json()
  assert.equal(totals.earned_tokens.left, 521)
  const { work } = await (await read('mine/work')).json()
  const receipt = work.find(item => item.kind === 'decision')
  assert.equal(receipt.interactive_bonus, 20)
  assert.equal(receipt.private, 1)
  assert.ok(!receipt.text)
  const job = work.find(item => item.kind === 'token')
  assert.equal(job.tokens, 20000)
  assert.equal(job.task_kind, 'narration')
  await env.DB.prepare("insert into owned(contributor,item,price,at) select id,'face:f202',21000,? from contributors where name=?")
    .bind('2026-12-22T00:00:00.000Z', 'Review_Tester').run()
  assert.equal((await call('POST', 'buy', { token, body: { item: 'face:f201' } })).data.left, 0)
})

test('a script-only account cannot earn decision credits', async () => {
  const { env, answer, submit, wallet } = await reviewDraft('manual')
  await env.DB.prepare('update contributors set user_id=null').run()
  assert.equal((await answer('accuracy', 'change')).data.credits, 0)
  assert.equal((await answer('changes', 'skip')).data.credits, 0)
  assert.ok((await submit()).status < 300)
  assert.equal((await wallet()).interactive, 0)
})

test('unfinished reviews expire after six hours, even after a restart or one accepted answer', async () => {
  const { env, call, token, task, wallet, join, files, submit } = await reviewDraft('manual')
  const next = await join('Next_Helper')
  await env.DB.prepare("update contributors set session='offline',seen='2026-12-23T10:00:00.000Z' where name='Review_Tester'").run()
  const ask = (stage, at) => call('POST', 'question', { token, at, form: fields({ task, stage, preview: png }) })
  const claim = (token, at) => call('POST', 'claim', { token, at, body: { tools: ['claude'] } })
  const at = '2026-12-23T10:20:00.000Z', end = '2026-12-23T16:20:00.000Z'
  const { data: first } = await ask('accuracy', at)
  assert.equal(first.until, end)
  assert.ok(files.has('questions/' + first.id))
  assert.equal((await call('GET', 'queue', { token, at })).data.pending_reviews, 1)
  assert.equal((await call('GET', 'question/inbox', { token: next, at })).data.questions.length, 0)
  assert.equal((await call('GET', 'question-media/' + first.id, { token: next, at })).status, 404)
  assert.equal((await claim(next, '2026-12-23T12:10:00.000Z')).status, 404)
  assert.equal((await call('POST', 'question/' + first.id, { token, at: '2026-12-23T12:15:00.000Z', body: { choice: 'change' } })).status, 200)
  const { data: followUp } = await ask('changes', '2026-12-23T12:16:00.000Z')
  assert.equal(followUp.until, end)
  assert.equal((await claim(next, '2026-12-23T16:19:59.999Z')).status, 404)
  assert.equal((await call('POST', 'question/' + followUp.id, { token, at: end, body: { choice: 'skip' } })).status, 409)
  assert.equal((await wallet()).interactive, 10)
  assert.equal((await call('GET', 'question/active', { token, at: end })).data, null)
  assert.equal((await call('GET', 'queue', { token, at: end })).data.picks.length, 0)
  assert.equal((await call('POST', 'alive', { token, at: end, body: { task } })).data.held, false)
  assert.equal((await claim(token, end)).status, 404)
  assert.ok((await submit()).status >= 400)
  assert.equal((await claim(next, end)).data.id, task)
  assert.ok(!files.has('questions/' + first.id))
  assert.equal((await call('GET', 'question/' + first.id, { token, at: end })).status, 404)
})

test('a queued draft switches to automatic submission after six hours', async () => {
  const { call, join, token, task, wallet } = await reviewDraft('manual')
  const rival = await join('Timeout_Rival')
  const at = '2026-12-23T10:20:00.000Z', end = '2026-12-23T16:20:00.000Z'
  const ask = await call('POST', 'question', { token, at, form: fields({ task, stage: 'accuracy', queued: '1' }) })
  assert.equal(ask.status, 201)
  const id = ask.data.id
  const resume = (account, stamp) => call('POST', 'question/resume', { token: account, at: stamp, body: { id } })
  assert.equal((await resume(token, at)).status, 409)
  assert.equal((await resume(rival, end)).status, 404)
  assert.equal((await call('POST', 'claim', { token: rival, at: end, body: { tools: ['claude'] } })).status, 404)
  assert.equal((await call('GET', 'question/inbox', { token, at: end })).data.questions.length, 0)
  assert.equal((await call('GET', 'question/reviews', { token, at: end })).data.reviews[0].timed_out, 1)
  assert.equal((await resume(token, end)).data.accuracy, 'Automatic continuation')
  assert.equal((await resume(token, end)).data.accuracy, 'Automatic continuation')
  assert.equal((await call('GET', 'queue', { token, at: end })).data.helper.mode, 'manual')
  assert.equal((await wallet()).interactive, 0)
  assert.equal((await call('POST', 'alive', { token, at: end, body: { task } })).data.held, true)
  const sent = await call('POST', 'submit', { token, at: end,
    form: fields({ task, model: 'sonnet', tokens: 200, outcome: 'no-update' }) })
  assert.ok(sent.status < 300)
  assert.equal((await wallet()).interactive, 0)
})

test('one interactive helper parks ten private drafts and finishes them out of order', async () => {
  const { call, join } = site(), token = await join('Ten_Reviews'), guest = await join('Other_Reviewer')
  await call('POST', 'helper', { token, body: { mode: 'manual' } })
  const claim = (slot = 0) => call('POST', 'claim', { token, body: { slot, tools: ['claude'], review_queue: true } })
  const review = (account = token) => call('GET', 'question/reviews', { token: account })
  const decisions = () => call('GET', 'question/inbox', { token })
  const send = (id, choice, other) => call('POST', 'question/' + id, { token, body: { choice, other } })
  const ids = [], drafts = []
  for (let i = 0; i < 11; i++) {
    const { data: job } = await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Bell ' + i, brief: 'Check a bell', kind: 'narration' } })
    await call('POST', 'pick', { token, body: { task: job.id, on: true } })
    ids.push(job.id)
  }
  for (const task of ids.slice(0, 10)) {
    const job = await claim()
    assert.equal(job.data.id, task)
    assert.equal(job.data.interactive, true)
    assert.equal((await claim()).data.id, task, 'a retry before creating a draft returns the same task')
    const ask = () => call('POST', 'question', { token, form: fields({ task, stage: 'accuracy', queued: '1',
      options: JSON.stringify(['Shorter', 'Softer', 'Louder']), draft: 'Listen', preview: png }) })
    const first = await ask()
    assert.equal(first.status, 201)
    assert.equal(first.data.id, (await ask()).data.id)
    drafts.push(first.data.id)
  }
  for (const slot of [0, 1, 9, 16]) assert.equal((await claim(slot)).data.wait, 'reviews')
  assert.equal((await decisions()).data.questions.length, 10)
  assert.equal((await call('GET', 'queue', { token })).data.pending_reviews, 10)
  assert.equal((await review(guest)).data.reviews.length, 0)
  assert.equal((await review()).data.reviews.length, 10)
  assert.equal((await send(drafts[5], 'yes', 'discard this text')).data.answer, 'Looks accurate')
  assert.equal((await send(drafts[5], 'yes')).status, 409)
  assert.equal((await send(drafts[2], 'unsure', 'No period recording')).data.answer, 'Not sure\nNo period recording')
  assert.equal((await send(drafts[7], 'change', 'The bell is too loud')).data.credits, 10)
  const pending = (await decisions()).data.questions
  assert.equal(pending.length, 8)
  const next = pending.find(question => question.stage === 'changes')
  assert.equal(next.task, ids[7])
  assert.equal(next.choices[1][1], 'Softer')
  assert.equal(next.preview, '/api/contribute/question-media/' + drafts[7])
  assert.equal((await send(next.id, '2')).data.credits, 10)
  const received = (await review()).data.reviews.find(row => row.task === ids[7])
  assert.equal(received.accuracy, 'Needs a correction\nThe bell is too loud')
  assert.equal(received.correction, 'Softer')
  assert.equal((await decisions()).data.questions.length, 7)
  assert.equal((await call('GET', 'me', { token })).data.earned_tokens.interactive, 40)
  const result = await call('POST', 'submit', { token,
    form: fields({ task: ids[5], model: 'sonnet', tokens: 200, outcome: 'no-update' }) })
  assert.ok(result.status < 300)
  assert.equal((await claim()).data.id, ids[10])
  assert.equal((await claim(1)).data.wait, 'reviews')
})

test('the interactive migration can run twice and a repeated task can earn only one bonus', async () => {
  const db = new DatabaseSync(':memory:')
  const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
  const migration = readFileSync(new URL('./migrations/2026-12-29-interactive-bonus.sql', import.meta.url), 'utf8')
  assert.ok(schema.includes(migration.trim()))
  db.exec(schema.replace(migration.trim(), ''))
  db.exec(migration)
  db.exec(migration)
  const { env, task, answer, submit, wallet } = await reviewDraft('manual')
  for (let pass = 0; pass < 2; pass++) {
    if (pass) {
      await env.DB.prepare("update tasks set state='claimed',contributor=(select id from contributors limit 1) where id=?").bind(task).run()
      await env.DB.prepare("insert into picks(task,contributor,at) select id,contributor,'2026-12-23' from tasks where id=?").bind(task).run()
    }
    assert.equal((await answer('accuracy', 'change')).status, 200)
    assert.equal((await answer('changes', 'skip')).status, 200)
    assert.ok((await submit({ link: 'https://github.com/shop/bell/pull/' + (pass + 1) })).status < 300)
    assert.equal((await wallet()).interactive, 20)
  }
})

test('the website serves translated object details before a game update, without dropping repeated visits', async () => {
  const { call, env } = site()
  const routes = readFileSync(new URL('../../wrangler.site.jsonc', import.meta.url), 'utf8')
  assert.ok(routes.includes('"kowloon.joncastillo.dev/api/contribute/object/*"'))
  assert.ok(!routes.includes('"kowloon.joncastillo.dev/api/contribute/object*"'))
  const words = { title: 'Mirror', languages: {
    en: [{ text: 'A wall mirror.' }, { text: 'The barber uses it.' }],
    fr: [{ text: 'En entrant.', trigger: 'On approach' }, { text: 'Un miroir.' }, { text: 'Le salon.' }],
  } }
  await call('PUT', 'object-catalogue', { token: 'owner-key', body: { 'shop/mirror': words } })
  const read = path => siteWorker.fetch(new Request('https://x/api/contribute/object/' + path), env)
  for (let i = 0; i < 2; i++) {
    const response = await read('shop%2Fmirror?language=fr')
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { title: 'Mirror', description: 'Un miroir.',
      narrations: [{ text: 'Le salon.' }], triggered: [{ text: 'En entrant.', trigger: 'On approach' }], contributors: [] })
  }
  assert.equal((await (await read('shop%2Fmirror?language=yue')).json()).description, 'A wall mirror.')
  assert.equal((await (await read('unknown')).json()).description, null)
  assert.equal((await read('bad%20key')).status, 400)
})

test('the public object card lists translated lines and credited profile colours', async () => {
  const { call, env, join } = site(), token = await join('Object_Tester')
  await call('POST', 'profile', { token, body: { face: 'f7', colour: '#ffb347' } })
  const catalogue = { lamp: { object: 'room/lamp', title: 'Lamp', description: 'A repaired brass lamp',
    languages: { en: [{ text: 'A brass lamp.' }, { text: 'It comes on at dusk.', trigger: 'On approach' }] } } }
  assert.equal((await call('PUT', 'object-catalogue', { token, body: catalogue })).status, 401)
  await call('PUT', 'object-catalogue', { token: 'owner-key', body: catalogue })
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Lamp', brief: 'Check finish', object: 'room/lamp' } })
  const { data: task } = await call('POST', 'claim', { token, body: { tools: ['claude'] } })
  await call('POST', 'submit', { token, form: fields({ task: task.id, model: 'sonnet', tokens: 4, outcome: 'no-update' }) })
  const { data } = await call('GET', 'object/lamp?language=yue')
  assert.equal(data.description, catalogue.lamp.description)
  assert.equal(data.narrations[0].text, 'A brass lamp.')
  assert.equal(data.triggered[0].trigger, 'On approach')
  assert.deepEqual(data.contributors, [{ shown: 'Object_Tester', pic: 'face:f7', colour: '#ffb347' }])
  await env.DB.prepare("update tasks set source='board:room/lamp' where id=?").bind(task.id).run()
  await env.DB.prepare('drop index tasks_object').run()
  await env.DB.prepare('alter table tasks drop column object_key').run()
  assert.deepEqual((await call('GET', 'object/lamp?language=yue')).data, data)
})

test('the avatar shop weights model tokens and requires ownership of premium choices', async () => {
  const { call, join, env } = site(), token = await join('Shop_Tester', 5000000)
  const set = body => call('POST', 'profile', { token, body })
  const buy = item => call('POST', 'buy', { token, body: { item } })
  assert.equal((await set({ face: 'f201' })).status, 403)
  assert.equal((await set({ colour: '#55c7ae' })).status, 403)
  await env.DB.prepare("insert into owned(contributor,item,price,at) select id,'face:f202',50000,? from contributors where name=?")
    .bind('2026-12-22T00:00:00.000Z', 'Shop_Tester').run()
  assert.equal((await buy('face:f202')).data.left, 450)
  assert.equal((await buy('face:f201')).status, 402)
  assert.equal((await set({ face: 'f7', colour: '#ffb347', background: 'courtyard' })).status, 200)
  async function contribution(model, tokens, at) {
    await call('POST', 'tasks', { token: 'owner-key', at, body: { title: model, brief: 'Work' } })
    const { data: task } = await call('POST', 'claim', { token, at, body: { tools: ['claude', 'codex'] } })
    await call('POST', 'submit', { token, at, form: fields({ task: task.id, model, tokens, outcome: 'no-update' }) })
  }
  await contribution('claude-sonnet-4-6', 200000)
  await contribution('claude-fable-5-2', 100001)
  await contribution('gpt-6.3-astra', 240000)
  assert.equal((await call('GET', 'me', { token })).data.earned_tokens.left, 505)
  assert.equal((await buy('face:f201')).data.left, 5)
  assert.equal((await buy('face:f201')).data.left, 5)
  assert.equal((await set({ face: 'f201' })).status, 200)
  assert.equal((await set({ background: 'lantern-loop' })).status, 403)
  const at = '2026-12-28T00:00:00.000Z'
  await contribution('claude-sonnet-4-6', 200000, at)
  await contribution('gpt-6.2-astra', 108000, at)
  await contribution('claude-sonnet-4-6', 3400000, at)
  const balance = (await call('GET', 'me', { token, at })).data.earned_tokens
  assert.equal(balance.left, 198)
  assert.equal((await buy('colour:#ffa193')).status, 402)
  await contribution('claude-fable-5-2', 10000, at)
  assert.equal((await buy('colour:#ffa193')).data.left, 0)
})

test('a captured free portrait can be equipped and a premium portrait requires purchase', async () => {
  const { call, join } = site()
  const token = await join('Captured_Avatar', 0)
  const set = face => call('POST', 'profile', { token, body: { face } })
  const buy = item => call('POST', 'buy', { token, body: { item } })
  assert.equal((await set('streetb11')).data.pic, 'face:streetb11')
  assert.equal((await set('candywrap')).status, 403)
  assert.equal((await buy('face:candywrap')).data.left, 0)
  assert.equal((await set('candywrap')).data.pic, 'face:candywrap')
  assert.equal((await buy('face:candywrap')).data.left, 0)
})

test('existing contributors can redeem one entry-level avatar through the website signup grant', async () => {
  const { call, env } = site(), at = '2026-12-28T00:00:00.000Z'
  const body = { username: 'Welcome_Tester', password: 'correct horse' }
  const signup = await call('POST', 'account/signup', { at: '2026-12-23T10:00:00.000Z', body })
  assert.equal(signup.status, 201)
  const cookie = signup.cookie
  const details = await call('GET', 'mine?summary=1', { cookie, at })
  assert.equal(details.data.earned_tokens.left, 500)
  assert.equal(details.data.earned_tokens.welcome, 500)
  assert.equal('work' in details.data, false)
  assert.ok(details.data.sums)
  const read = await siteWorker.fetch(new Request('https://x/api/contribute/me', { headers: { cookie } }), { DB: env.DB, ACCOUNTS: env.ACCOUNTS })
  assert.equal(read.status, 200)
  assert.equal(read.headers.get('cache-control'), 'no-store')
  assert.equal((await read.json()).earned_tokens.left, 500)
  const bought = await siteWorker.fetch(new Request('https://x/api/contribute/buy', {
    method: 'POST', headers: { cookie, origin: 'https://x', 'content-type': 'application/json' },
    body: JSON.stringify({ item: 'face:f201' }),
  }), { DB: env.DB, ACCOUNTS: env.ACCOUNTS })
  assert.equal(bought.status, 201)
  assert.equal((await bought.json()).left, 0)
  assert.equal((await call('POST', 'buy', { cookie, at, body: { item: 'face:f202' } })).status, 402)
  const login = await call('POST', 'account/login', { at, body: { login: body.username, password: body.password } })
  assert.equal((await call('GET', 'me', { cookie: login.cookie, at })).data.earned_tokens.left, 0)
})


test('a helper can enable Sonnet and Fable independently and receives the required model', async () => {
  const { call, join } = site(), token = await join('Model_Tester')
  const save = models => call('POST', 'helper', { token, body: { selected_models: models } })
  const claim = models => call('POST', 'claim', { token, body: { tools: ['claude'], models } })
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Fable rework', brief: 'Work', needs: 'claude', model: 'claude-fable-5-2' } })
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'Sonnet rework', brief: 'Work', needs: 'claude', model: 'sonnet' } })
  assert.deepEqual((await save(['sonnet'])).data.selected_models, ['sonnet'])
  const sonnet = (await claim(['sonnet', 'claude-fable-5-2'])).data
  assert.equal(sonnet.model, 'sonnet')
  await call('POST', 'release', { token, body: { task: sonnet.id } })
  await save(['claude-fable-5-2'])
  const fable = (await claim(['sonnet', 'claude-fable-5-2'])).data
  assert.equal(fable.model, 'claude-fable-5-2')
  await call('POST', 'release', { token, body: { task: fable.id } })
  await save([])
  assert.deepEqual((await call('GET', 'me', { token })).data.selected_models, [])
})

test('the active object exposes reference boxes, an original grade and scored revisions', async () => {
  const { call, join, env } = site(), token = await join('Object_Proof')
  env.BACKUP_KEY = 'tx2-key'
  const original = 'a'.repeat(64), later = 'b'.repeat(64), parent = 'c'.repeat(64), hidden = 'd'.repeat(64)
  const item = { key: 'kettle', title: 'Kettle', group: 'Shops and alley', status: 'Processing', note: 'Drawn by ground/kettle.ts.',
    shots: [{ id: original, stage: 'Original view', before: true, score: null }],
    refs: [{ id: parent, stage: 'Kettle reference', boxes: [[.1, .2, .3, .4]], source: 'https://example.test/kettle' },
      { id: hidden, stage: 'Private', private: true }],
  }
  const photos = new Uint8Array([0xff, 0xd8, 0x01, 0xff, 0xd9])
  assert.equal((await call('PUT', 'work/ref/' + parent, { token: 'tx2-key', bytes: photos })).status, 201)
  assert.equal((await call('GET', 'reference/' + parent)).status, 401)
  assert.equal((await call('GET', 'reference/' + parent, { token })).status, 200)
  assert.deepEqual((await call('GET', 'work/sent?kind=references', { token: 'tx2-key' })).data.references, [parent])
  const publish = () => call('PUT', 'work/board', { token: 'tx2-key', body: { items: [item], tasks: [] } })
  await publish()
  const { data: old } = await call('POST', 'claim', { token, body: { tools: ['claude'] } })
  const before = '/api/contribute/shot/' + original
  await env.DB.prepare('update tasks set previous=? where id=?').bind(before, old.id).run()
  await call('POST', 'submit', { token, form: fields({
    task: old.id, model: 'sonnet', tokens: 300, summary: 'checked 61\nscore 74', outcome: 'no-update', image: png,
  }) })
  item.shots.push({ id: later, stage: 'Revision 1', score: 67.5 })
  await publish()
  await call('POST', 'claim', { token, body: { tools: ['claude'] } })
  const { data: { helper: { doing } } } = await call('GET', 'queue', { token })
  assert.deepEqual(doing.references.map(({ id, boxes }) => [id, boxes]), [[parent, [[.1, .2, .3, .4]]]])
  assert.deepEqual(doing.versions.map(({ score }) => score), [61, 67.5, 74])
  assert.equal(doing.versions[0].before, true)
  assert.equal(doing.versions[2].pick, 'rejected')
  await call('DELETE', 'work/ref/' + parent, { token: 'tx2-key' })
  assert.equal((await call('GET', 'reference/' + parent, { token })).status, 404)

  const digest = Buffer.from(await crypto.subtle.digest('SHA-256', photos)).toString('hex')
  const sendRef = id => call('PUT', 'work/ref/' + id, { token: 'tx2-key', bytes: photos })
  assert.equal((await sendRef(digest)).status, 201)
  await call('POST', 'photos', { token, form: fields({
    image: new Blob([photos]), description: 'View of the alley in the late 1980s', source: 'Original print',
  }) })
  assert.equal((await call('GET', 'reference/' + digest, { token })).status, 404)
  assert.deepEqual((await sendRef(parent)).data, { kept: null })
})

test('task profiles follow a job through a pick, claim and reconnect and use available resources', async () => {
  const { call, join } = site(), token = await join('Machine_info')
  const add = requires => call('POST', 'tasks', { token: 'owner-key', body: { title: 'Test clip', brief: 'B', kind: 'motion', requires } })
  for (const bad of [{ gpu: true }, { gpu: false, vram: 3 }, { cores: -2 }, { disk: 'bad' }, { programs: ['bogus'] }]) {
    assert.equal((await add(bad)).status, 400)
  }
  const resources = { cores: 4, ram: 6, vram: 8, disk: 2, programs: ['blender'] }
  const { id } = (await add({ ...resources, vram: 7.5 })).data
  const expected = { ...resources, runner: 'assistant', gpu: true }
  assert.deepEqual((await call('GET', 'tasks', { token: 'owner-key' })).data.open[0].requires, expected)
  const request = (path, fields) => call('POST', path, { token, body: { tools: ['codex'], hardware: {
    ...resources, ram: 32, free: 6, vram: 24, vramFree: 8, ...fields
  } } })
  for (const fields of [{ cores: 3 }, { free: 5 }, { free: 0 }, { vramFree: 7 }, { vramFree: 0 }, { disk: 1 }, { programs: [] }]) {
    assert.equal((await request('claim', fields)).status, 404)
    const page = (await call('GET', 'queue', { token })).data.open[0]
    assert.deepEqual([page.fits, page.kind, page.requires], [false, 'motion', expected])
  }
  assert.deepEqual((await request('choices')).data.tasks, [{ id, title: 'Test clip', kind: 'motion', requires: expected }])
  for (let i = 0; i < 2; ++i) {
    const task = (await request('claim')).data
    assert.deepEqual([task.id, task.kind, task.requires], [id, 'motion', expected])
  }
  assert.deepEqual((await call('GET', 'queue', { token })).data.working[0].requires, expected)
})

test('the website checks the owner through the game binding and fails closed on unrelated pages', async () => {
  const { env, call } = site()
  delete env.CONTRIBUTE_ADMIN_KEY
  let checks = 0
  env.GAME = { fetch: async request => {
    ++checks
    assert.equal(new URL(request.url).pathname, '/api/contribute/refine')
    assert.equal(request.method, 'GET')
    return request.headers.get('authorization') === 'Bearer owner-key' ? Response.json({ tries: 3 }) : new Response('Home')
  } }
  assert.equal((await call('GET', 'tasks')).status, 401)
  assert.equal((await call('GET', 'tasks', { token: 'bad' })).status, 401)
  assert.equal((await call('GET', 'tasks', { token: 'owner-key' })).status, 200)
  assert.equal(checks, 2)
})

test('legacy task profiles are backfilled once and old publishers retain their hardware requests', async () => {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  const add = db.prepare("insert into tasks(id,title,brief,created,kind,requires) values(?, 'T', 'B', 'now', ?, ?)")
  add.run('held', 'rendering', '{"ram":0,"vram":0,"disk":0,"programs":[]}')
  db.exec("update tasks set state='claimed', model='astra', lease_until='later' where id='held'")
  const apply = () => db.exec(readFileSync(new URL('./migrations/2026-12-29-task-resources.sql', import.meta.url), 'utf8'))
  apply()
  add.run('old', 'reports', '{"ram":6,"vram":8,"programs":["blender"]}')
  add.run('new', 'reviews', '{}')
  apply()
  const read = id => db.prepare('select * from tasks where id=?').get(id)
  assert.deepEqual([read('held').state, read('held').model, read('held').lease_until], ['claimed', 'astra', 'later'])
  const base = { runner: 'assistant', cores: 1, ram: 1, gpu: false, vram: 0, disk: 2, programs: [] }
  assert.deepEqual(JSON.parse(read('held').requires), { ...base, cores: 2, ram: 4 })
  assert.deepEqual(JSON.parse(read('old').requires), { ...base, ram: 6, gpu: true, vram: 8, programs: ['blender'] })
  assert.deepEqual(JSON.parse(read('new').requires), base)
  db.close()
})

const walk = { name: 'testWalk', spec: { from: [0, 0, 0], keys: [{ at: [1, 1, 1], seconds: 1.2 }] } }
const spare = { recipes: ['soma-walk', 'bake-walk'], version: 1, quota: 5.76, used: 1.25, hardware: {
  cores: 2, ram: 15, free: 5, disk: 4, vram: 12, vramFree: 9, programs: ['python', 'onnxruntime', 'numpy', 'scipy']
} }
const fakeTrack = width => Array.from({ length: 4 }, () => Array.from({ length: 30 }, () => Array(width).fill(0)))
const trial = (index, total) => ({ action: 'submit', index, total,
  parts: { slide: total, jerk: 0, reach: 0, apart: 0, stride: 0, turn: 0, fast: 0, slow: 0 },
  spec: walk.spec, clip: { joints: fakeTrack(3), quats: fakeTrack(4) } })

async function cpuSite() {
  const service = site()
  const { call } = service
  const owner = (body, query = '') => call(body ? 'POST' : 'GET', 'compute/jobs' + query, { token: 'owner-key', body })
  const rental = async id => {
    const token = (await call('POST', 'machines', { token: 'owner-key', body: { vast_id: id, country: 'kr' } })).data.key
    const start = (at, session = 'run') => call('POST', 'claim', { token, at, body: { tools: ['codex'], session } })
    await start()
    const claim = (fields, at) => call('POST', 'compute/claim', { token, at, body: { ...spare, ...fields } })
    const update = ({ id, lease }, data, at) => call('POST', 'compute/update', { token, at, body: { id, lease, ...data } })
    return { token, start, claim, update }
  }
  return { ...service, owner, rental }
}

test('CPU work is owner-published, limited to active rentals and independent of assistant slots', async () => {
  const { call, join, owner, rental } = await cpuSite()
  const volunteer = await join('Works_At_Home')
  assert.equal((await call('POST', 'compute/jobs', { token: volunteer, body: walk })).status, 401)
  assert.equal((await call('GET', 'compute/jobs', { token: volunteer })).status, 401)
  assert.equal((await call('POST', 'compute/claim', { token: volunteer, body: spare })).status, 403)
  assert.equal((await owner({ name: '../input', spec: walk.spec })).status, 400)
  assert.equal((await owner({ name: 'test', spec: { ...walk.spec, command: 'echo' } })).status, 400)
  const saved = await owner(walk)
  assert.equal(saved.status, 201)
  assert.equal((await owner(walk)).data.added, false)
  const dashboard = (await call('GET', 'queue', { token: volunteer })).data
  assert.equal(dashboard.motions[0].waiting, 1)
  assert.equal(dashboard.open.length, 0)
  assert.ok(!JSON.stringify(dashboard).includes(saved.data.motion))
  assert.equal((await owner({ ...walk, spec: { keys: walk.spec.keys, from: walk.spec.from } })).data.added, false)
  assert.equal((await owner({ ...walk, command: 'unexpected' })).status, 400)
  await call('POST', 'tasks', { token: 'owner-key', body: { title: 'AI task', brief: 'B' } })
  const primary = await rental(8001)
  const result = (await primary.claim()).data.task
  assert.deepEqual([result.id, result.name, result.kind, result.requires.runner, result.requires.vram, result.requires.cores],
    [saved.data.motion, walk.name, 'motion', 'cpu', 0, 2])
  assert.equal((await primary.start()).data.title, 'AI task')
  const second = await rental(8002)
  assert.equal((await second.claim()).data.task, undefined)
  await owner({ ...walk, name: 'second' })
  assert.equal((await primary.claim()).data.task, undefined)
  const other = (await second.claim()).data.task
  assert.equal(other.name, 'second')
  assert.equal((await second.update(result, trial(0, 1))).status, 409)
  assert.equal((await primary.update(result, { action: 'pulse' })).status, 200)
  assert.equal((await primary.update(result, { action: 'release' })).data.state, 'open')
  assert.equal((await primary.start()).data.title, 'AI task')
  assert.equal((await primary.claim()).data.task.index, 0)
  const list = (await owner()).data
  assert.equal(list.tasks.length, 4)
  assert.ok(list.tasks.every(job => !('lease' in job)))
})

test('CPU capacity checks use the rental quota, free RAM, disk, runtime and a live session', async () => {
  const { call, owner, rental } = await cpuSite()
  const worker = await rental(8011)
  await owner(walk)
  for (const change of [{ quota: 2.6 }, { used: 4.5 }, { version: 2 }, { recipes: ['untrusted'] },
    ...[{ cores: 1 }, { free: 3 }, { disk: 2 }, { programs: ['python'] }].map(fields => ({ hardware: { ...spare.hardware, ...fields } }))]) {
    assert.ok((await worker.claim(change)).data.wait)
  }
  assert.equal((await worker.claim({ used: null })).status, 400)
  assert.equal((await worker.claim({}, '2026-12-23T10:06:00.000Z')).data.wait, 'inactive')
  const job = (await worker.claim()).data.task
  const limit = { codex: [{ name: 'seven_day', used: 93, resets: Date.parse('2026-12-25') / 1000 }] }
  await call('POST', 'alive', { token: worker.token, body: { limits: limit } })
  assert.equal((await worker.update(job, { action: 'pulse' })).data.wait, 'weekly-reserve')
  assert.equal((await (await rental(8012)).claim()).data.wait, 'weekly-reserve')
  assert.equal((await owner()).data.tasks.find(t => t.id === job.id).state, 'open')
})

test('the best motion survives a lease loss, retries and tiny gains and then goes to CPU baking', async () => {
  const { call, owner, rental, files } = await cpuSite()
  const worker = await rental(8021), helper = await rental(8022)
  const { motion, bake } = (await owner(walk)).data
  const job = (await worker.claim()).data.task
  const later = '2026-12-23T10:02:15.000Z'
  assert.equal((await worker.update(job, { ...trial(0, 0), clip: {} })).status, 400)
  assert.equal((await worker.update(job, trial(0, 1))).data.misses, 0)
  assert.equal((await worker.update(job, trial(0, 2))).status, 409)
  assert.equal((await worker.update(job, trial(1, 1))).data.misses, 1)
  assert.equal((await worker.update(job, trial(2, 2), later)).status, 409)
  await helper.start(later)
  const resumed = (await helper.claim({}, later)).data.task
  assert.deepEqual([resumed.id, resumed.best, resumed.index, resumed.misses], [motion, 1, 2, 1])
  const next = (index, score) => helper.update(resumed, trial(index, score), later)
  assert.equal((await next(2, 2)).data.misses, 2)
  assert.equal((await next(3, .99999)).data.misses, 0)
  assert.equal((await next(4, 2)).data.misses, 1)
  assert.equal((await next(5, .99999)).data.state, 'claimed')
  assert.equal((await next(6, 5)).data.state, 'done')
  assert.equal((await next(7, .1)).status, 409)
  assert.equal((await owner(null, '?result=' + motion)).data.index, 3)
  assert.equal([...files.keys()].filter(path => path.startsWith('work/cpu/')).length, 1)
  assert.equal((await call('GET', 'compute/jobs?result=' + motion, { token: worker.token })).status, 401)
  const bakeJob = (await helper.claim({ hardware: { ...spare.hardware, cores: 1, programs: ['python', 'numpy', 'scipy'] } }, later)).data.task
  assert.deepEqual([bakeJob.id, bakeJob.input.total, bakeJob.kind], [bake, .99999, 'validation'])
  const output = { action: 'submit', index: 0, total: .99999, table: Array.from({ length: 4 }, () => Array(23).fill(0)) }
  assert.equal((await helper.update(bakeJob, { ...output, total: 1 }, later)).status, 400)
  assert.equal((await helper.update(bakeJob, output, later)).data.state, 'done')
  assert.equal((await helper.claim({}, later)).data.wait, 'empty')
  assert.deepEqual((await owner(null, '?result=' + bake)).data.table, output.table)
  assert.deepEqual((await owner()).data.tasks.map(task => task.state), ['done', 'done'])
})

test('CPU refinements snapshot the owner setting and never score a failed or interrupted take', async () => {
  const { owner, rental, files } = await cpuSite()
  files.set('work/refine-settings.json', JSON.stringify({ tries: 5 }))
  await owner(walk)
  const worker = await rental(8031)
  const first = (await worker.claim()).data.task
  assert.equal(first.tries, 5)
  await worker.update(first, trial(0, 0))
  await worker.update(first, { action: 'error' })
  const job = (await worker.claim()).data.task
  assert.deepEqual([job.index, job.misses, job.best], [1, 0, 0])
  for (let i = 1; i <= 5; i++) {
    const result = (await worker.update(job, trial(i, i))).data
    assert.equal(result.state, i === 5 ? 'done' : 'claimed')
  }
})

test('old Linux rentals use their live container reading and retry on temporary pressure', async () => {
  const { call, rental } = await cpuSite()
  const worker = await rental(8051)
  const request = (slot, hardware) => call('POST', 'claim', { token: worker.token,
    body: { session: 'run', slot, tools: ['codex'], hardware: { os: 'Linux', ram: 16, free: 0, cores: 8, disk: 20, vram: 12, ...hardware } } })
  for (const title of ['A', 'B', 'C']) await call('POST', 'tasks', { token: 'owner-key', body: { kind: 'rendering', title, brief: 'B' } })
  assert.equal((await request(1)).status, 200)
  assert.equal((await request(2, { vramFree: 11 })).status, 429)
  await worker.claim({ hardware: { ...spare.hardware, free: 3 } })
  assert.equal((await request(2)).data.wait, 'capacity')
  await worker.claim()
  assert.equal((await request(2)).status, 200)
  assert.equal((await request(3)).status, 200)
})
test('resident recollection drafts stay private until explicit submission and carry a lower evidence weight', async () => {
  const { call, join } = site()
  const token = await join('Resident'), other = await join('Visitor')
  const admin = { token: 'owner-key' }
  const memory = { category: 'equipment', place: 'Upper workshop', period: '1985-1989',
    memory: 'A wooden treadle under a green workbench beside the doorway.' }
  assert.equal((await call('GET', 'recollections', { token })).data.available, false)
  assert.equal((await call('POST', 'recollections', { token, body: memory })).status, 503)
  assert.equal((await call('POST', 'recollections/worker/claim', admin)).data.job, null)
  assert.equal((await call('GET', 'recollections', { token })).data.available, true)
  const first = await call('POST', 'recollections', { token, body: memory })
  assert.equal(first.status, 201)
  assert.equal(first.data.evidenceWeight, 0.35)
  assert.equal(first.data.state, 'queued')
  const id = first.data.id
  assert.equal((await call('GET', 'recollections/draft?id=' + id, { token: other })).status, 404)
  assert.equal((await call('POST', 'recollections', { token: other, body: { parent: id, correction: 'Make it blue.' } })).status, 404)
  assert.equal((await call('POST', 'recollections/worker/claim', { token })).status, 401)
  const taken = await call('POST', 'recollections/worker/claim', admin)
  assert.equal(taken.data.job.id, id)
  assert.equal((await call('POST', 'recollections/worker/claim', admin)).data.job, null)
  const pngData = new Uint8Array(await png.arrayBuffer())
  const finish = (key, lease) => call('PUT', 'recollections/worker/image?' + new URLSearchParams({ id: key, lease, seed: 49721 }),
    { ...admin, bytes: pngData })
  assert.equal((await finish(id, 'stale')).status, 409)
  assert.equal((await finish(id, taken.data.job.claimed)).status, 200)
  assert.equal((await call('GET', 'recollections/image?id=' + id, { token })).status, 200)
  assert.equal((await call('GET', 'recollections/image?id=' + id, { token: other })).status, 404)
  assert.deepEqual((await call('GET', 'recollections/worker/submitted', admin)).data.submissions, [])

  const next = await call('POST', 'recollections', { token, body: { parent: id, correction: 'Make the treadle shorter.' } })
  assert.equal(next.status, 201)
  const revision = next.data.id
  const claimed = await call('POST', 'recollections/worker/claim', admin)
  assert.deepEqual(claimed.data.job.history.map(({ id, image }) => [id, image]), [[id, true], [revision, false]])
  assert.equal((await finish(revision, claimed.data.job.claimed)).status, 200)
  const send = consent => call('POST', 'recollections/submit?id=' + revision, { token, body: { consent } })
  assert.equal((await send(false)).status, 400)
  assert.equal((await send(true)).data.state, 'submitted')
  assert.equal((await send(true)).data.state, 'submitted')
  assert.deepEqual((await call('GET', 'recollections/worker/submitted', admin)).data.submissions.map(row => [row.id, row.seed]), [[revision, 49721]])
  assert.equal((await call('POST', 'recollections/worker/imported?id=' + revision, { ...admin, body: { asset: 'b'.repeat(24) } })).status, 200)
  assert.equal((await call('GET', 'recollections/draft?id=' + revision, { token })).data.state, 'imported')
  const inside = await call('POST', 'recollections', { token, body: {
    parent: revision, angle: 'inside', correction: 'Inside, the bench was to the left.',
  } })
  assert.equal(inside.status, 201)
  assert.deepEqual([inside.data.series, inside.data.angle, inside.data.evidenceWeight], [id, 'inside', 0.35])
  assert.equal((await call('POST', 'recollections', { token, body: {
    parent: revision, angle: 'main', correction: 'Alter the submitted picture.',
  } })).status, 409)
})

test('each contributor can raise the streak to ten and every discarded score is stored', async () => {
  const { call, join, env } = site(), token = await join('Patient_Helper')
  env.BACKUP_KEY = 'sender'
  const item = { key: 'cup', title: 'Cup', group: 'Shops', status: 'Processing', note: 'Drawn by cup.ts.' }
  const offer = async () => (await call('PUT', 'work/board', { token: 'sender', body: { items: [item] } })).data.offered
  const set = refine_limit => call('POST', 'helper', { token, body: { refine_limit } })
  for (const n of [2, 11, 4.5, '5']) assert.equal((await set(n)).status, 400)
  assert.equal((await set(10)).status, 200)
  assert.equal((await call('GET', 'queue', { token })).data.helper.refine_limit, 10)
  assert.equal((await call('GET', 'refine-rule')).data.tries, 3)
  for (const checked of [0, 0, 50, 50, 100, ...Array(10).fill(99)]) {
    assert.equal(await offer(), 1)
    const held = (await call('POST', 'claim', { token, body: { tools: ['claude'] } })).data
    assert.match(held.brief, /0 to 100/)
    const send = summary => call('POST', 'submit', { token, form: fields({
      task: held.id, model: 'sonnet', tokens: '100', outcome: 'no-update', summary
    }) })
    assert.equal((await send('checked -1\nscore 101')).status, 400)
    assert.equal((await send('checked ' + checked + '\nscore 0')).status, 201)
  }
  assert.equal(await offer(), 0)
  const [row] = (await call('GET', 'tries', { token: 'owner-key' })).data.objects
  assert.deepEqual([row.dry, row.best, row.limit, row.tries.length, row.tries[0].score], [10, 100, 10, 15, 0])
  const saved = await env.DB.prepare('select count(*) n from contributions where before_score is not null and result_score=0').first()
  assert.equal(saved.n, 15)
})

test('the signed in admin can change the Vast default from the dashboard', async () => {
  const { call, env } = site()
  const { cookie } = await call('POST', 'account/signup', { body: { username: 'Admin_Rules', password: 'correct horse' } })
  const token = (await call('POST', 'key', { cookie })).data.key
  env.KOWLOON_ADMIN_USER_ID = String((await env.DB.prepare("select user_id from contributors where name='Admin_Rules'").first()).user_id)
  assert.equal((await call('GET', 'queue', { cookie })).data.helper.project_rule, true)
  await call('POST', 'helper', { cookie, body: { refine_limit: 10 } })
  assert.equal((await call('GET', 'refine-rule')).data.tries, 10)
  await call('POST', 'helper', { token, body: { refine_limit: 4 } })
  assert.equal((await call('GET', 'refine-rule')).data.tries, 10)
  await call('POST', 'helper', { cookie, body: { refine_limit: 3 } })
  assert.equal((await call('GET', 'refine-rule')).data.tries, 3)
})

test('a former resident speaks without an account, only the owner listens, and the sender can remove it', async () => {
  const { call, files } = site(), origin = 'https://x'
  const sound = new Blob([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3, 4, 5, 6, 7, 8])])
  const sent = await call('POST', 'memories', { origin, form: fields({ sound, language: 'yue', place: 'Lung Chun Road', quote: '1' }) })
  assert.equal(sent.status, 201)
  assert.equal(files.size, 1)
  assert.equal((await call('GET', 'memories')).status, 401)
  assert.equal((await call('GET', 'memories/file?id=' + sent.data.id + '&name=' + sent.data.id + '.webm')).status, 401)
  assert.equal((await call('DELETE', 'memories?id=' + sent.data.id)).status, 401)
  const [row] = (await call('GET', 'memories', { token: 'owner-key' })).data.memories
  assert.deepEqual([row.language, row.place, row.quote, row.key_hash], ['yue', 'Lung Chun Road', 1, undefined])
  assert.equal((await call('GET', 'memories/file?id=' + row.id + '&name=' + row.id + '.webm', { token: 'owner-key' })).status, 200)
  assert.equal((await call('POST', 'memories/remove', { body: { id: row.id, key: 'guess' } })).status, 404)
  assert.equal((await call('POST', 'memories/remove', { body: sent.data })).status, 200)
  assert.equal(files.size, 0)
  assert.equal((await call('GET', 'memories', { token: 'owner-key' })).data.memories.length, 0)
})

test('a memory must say something, come from the page and stay within the daily limit', async () => {
  const { call } = site(), origin = 'https://x', text = 'We lived above the noodle shop'
  const send = (values, from = origin) => call('POST', 'memories', { origin: from, form: fields(values) })
  assert.equal((await send({ text: ' ' })).status, 400)
  assert.equal((await send({ sound: new Blob(['not a recording']) })).status, 415)
  assert.equal((await send({ text }, 'https://elsewhere.example')).status, 403)
  for (let n = 0; n < 20; n++) assert.equal((await send({ text })).status, 201)
  assert.equal((await send({ text })).status, 429)
})

const jpeg = (...more) => new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, ...more])])

test('photos of a former resident stay private, open for the owner and go when the memory is removed', async () => {
  const { call, files } = site(), origin = 'https://x', token = 'owner-key', form = fields({ show_photos: '1' })
  for (const n of [1, 2]) form.append('photo', jpeg(n))
  const sent = await call('POST', 'memories', { origin, form })
  assert.equal(sent.status, 201)
  const [row] = (await call('GET', 'memories', { token })).data.memories
  assert.deepEqual([row.photos.length, row.show_photos, row.trust, row.person], [2, 1, 'unchecked', 'unknown'])
  const photo = 'memories/file?id=' + row.id + '&name=' + row.photos[1].split('/')[1]
  assert.equal((await call('GET', photo)).status, 401)
  assert.equal((await call('GET', photo, { token })).status, 200)
  assert.equal((await call('GET', 'memories/file?id=' + row.id + '&name=other.jpg', { token })).status, 404)
  assert.equal((await call('POST', 'memories/remove', { body: sent.data })).status, 200)
  assert.equal(files.size, 0)
  assert.equal((await call('POST', 'memories', { origin, form: fields({ photo: png }) })).status, 415)
  const six = new FormData()
  for (let n = 0; n < 6; n++) six.append('photo', jpeg(n))
  assert.equal((await call('POST', 'memories', { origin, form: six })).status, 400)
})

test('a mark on a picture needs a pin and words, and looks right needs neither', async () => {
  const { call } = site(), origin = 'https://x', text = 'The tap was on the other side'
  const send = values => call('POST', 'memories', { origin, form: fields({ scene: 'water-taps', ...values }) })
  assert.equal((await send({ verdict: 'right' })).status, 201)
  assert.equal((await send({ verdict: 'wrong', text })).status, 400)
  assert.equal((await send({ verdict: 'wrong', text, x: '1001', y: '4' })).status, 400)
  assert.equal((await send({ verdict: 'wrong', x: '620', y: '410' })).status, 400)
  assert.equal((await send({ verdict: 'wrong', text, x: '620', y: '410' })).status, 201)
  const rows = (await call('GET', 'memories', { token: 'owner-key' })).data.memories.filter(row => row.verdict === 'wrong')
  assert.deepEqual(rows.map(row => [row.scene, row.x, row.y]), [['water-taps', 620, 410]])
})

test('only the owner can say how far a memory is trusted', async () => {
  const { call } = site(), token = 'owner-key'
  const { data: { id } } = await call('POST', 'memories', { origin: 'https://x', form: fields({ text: 'We lived on the sixth floor' }) })
  const judge = (trust, who) => call('POST', 'memories/trust?id=' + id, { token: who, body: { trust, note: 'Two photos agree' } })
  assert.equal((await judge('supported')).status, 401)
  assert.equal((await judge('certain', token)).status, 400)
  assert.equal((await judge('supported', token)).status, 200)
  const [row] = (await call('GET', 'memories', { token })).data.memories
  assert.deepEqual([row.trust, row.trust_note], ['supported', 'Two photos agree'])
})

test('a sender who fails the person check is kept but noted', async () => {
  const { call, env } = site(), real = globalThis.fetch, form = more => fields({ text: 'We lived above the noodle shop', ...more })
  assert.equal((await call('GET', 'memories/check')).data.siteKey, null)
  Object.assign(env, { TURNSTILE_SECRET: 'secret', TURNSTILE_SITE_KEY: 'public' })
  assert.equal((await call('GET', 'memories/check')).data.siteKey, 'public')
  globalThis.fetch = async (_, { body }) => Response.json({ success: JSON.parse(body).response === 'good' })
  try {
    for (const more of [{}, { 'cf-turnstile-response': 'bad' }, { 'cf-turnstile-response': 'good' }])
      assert.equal((await call('POST', 'memories', { origin: 'https://x', form: form(more) })).status, 201)
  } finally { globalThis.fetch = real }
  const people = (await call('GET', 'memories', { token: 'owner-key' })).data.memories.map(row => row.person).sort()
  assert.deepEqual(people, ['doubtful', 'doubtful', 'likely'])
})

test('the live database gains the same memory columns as a new one', () => {
  const read = name => readFileSync(new URL(name, import.meta.url), 'utf8'), columns = scripts => {
    const db = new DatabaseSync(':memory:')
    for (const script of scripts) db.exec(script)
    return db.prepare('pragma table_info(memories)').all().map(({ name, type, notnull, dflt_value }) => [name, type, notnull, dflt_value])
  }
  assert.deepEqual(columns([read('./migrations/2027-01-02-memories.sql'), read('./migrations/2027-01-02-memory-photos.sql')]), columns([read('./schema.sql')]))
})
