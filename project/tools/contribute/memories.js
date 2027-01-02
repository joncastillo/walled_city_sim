// What former residents tell, show and mark on /progress/lived-there.html. They need no account.
// Recordings and photos are private: only the owner can list or open them. The sender holds a key that removes them again.
import { MOST, TYPES, markOf, photosOf, soundOf } from './memory-parts.js'
import { personCheck, siteKey } from './memory-person.js'

const ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const LANGUAGES = ['yue', 'en'], TRUST = ['unchecked', 'plausible', 'supported', 'contradicted']
// A picture that looks right is one press, so a person may send more of those than memories.
const A_PERSON = 20, RIGHT_A_PERSON = 60, A_DAY = 400, DOUBTFUL_A_DAY = 100

const files = row => [row.sound, ...JSON.parse(row.photos || '[]')].filter(Boolean)
const typeOf = file => TYPES[file.split('.').pop()]

async function limit(env, from, day, mark, person, count) {
  const late = 'Daily limit reached. Please come back tomorrow', right = mark.verdict === 'right'
  await count(env, (right ? 'memory-right:' : 'memory:') + from + ':' + day, right ? RIGHT_A_PERSON : A_PERSON, late)
  // Doubtful ones have their own small share, so a flood leaves room for real people.
  const doubtful = person === 'doubtful'
  await count(env, (doubtful ? 'memories-doubtful:' : right ? 'memories-right:' : 'memories:') + day, doubtful ? DOUBTFUL_A_DAY : A_DAY, late)
}

async function send(request, env, now, { json, fail, clean, count, sha, imageType }) {
  if (request.headers.get('origin') !== new URL(request.url).origin) fail(403, 'Wrong origin')
  if (!(Number(request.headers.get('content-length')) <= MOST)) fail(413, 'That is too much at once')
  const form = await request.formData().catch(() => fail(400, 'Send the memory as a form'))
  const text = clean(form.get('text'), 4000), mark = markOf(form, fail)
  const sound = await soundOf(form, fail), photos = await photosOf(form, { fail, imageType })
  if (!sound && !photos.length && mark.verdict !== 'right' && text.length < 3) fail(400, 'Speak or write a memory first')
  // The address is kept only as a hash that changes each day, to stop floods and to see many sent by one person.
  const day = now.slice(0, 10), from = (await sha(day + ' ' + (request.headers.get('cf-connecting-ip') || ''))).slice(0, 32)
  const person = await personCheck(env, form.get('cf-turnstile-response'))
  await limit(env, from, day, mark, person, count)
  const id = crypto.randomUUID(), key = crypto.randomUUID(), name = 'memories/' + id
  const parts = [...sound ? [{ ...sound, file: name + '.' + sound.type }] : [],
    ...photos.map((photo, n) => ({ ...photo, file: name + '-' + (n + 1) + '.jpg' }))]
  const digest = parts.length ? await sha(parts[0].bytes) : text ? await sha(text) : ''
  const row = { id, at: now, language: LANGUAGES.includes(form.get('language')) ? form.get('language') : 'en', text,
    place: clean(form.get('place'), 200), period: clean(form.get('period'), 80), name: clean(form.get('name'), 80),
    contact: clean(form.get('contact'), 120), quote: +(form.get('quote') === '1'), sound: sound ? parts[0].file : null,
    photos: JSON.stringify(parts.filter(part => part.type === 'jpg').map(part => part.file)),
    show_photos: +(photos.length > 0 && form.get('show_photos') === '1'), ...mark, sender: from, digest, person, key_hash: await sha(key) }
  try {
    for (const { file, bytes, type } of parts) await env.FILES.put(file, bytes, { httpMetadata: { contentType: TYPES[type] } })
    await env.DB.prepare(`insert into memories(${Object.keys(row)}) values(${Object.keys(row).map(() => '?')})`).bind(...Object.values(row)).run()
  } catch (error) {
    for (const { file } of parts) await env.FILES.delete(file)
    throw error
  }
  return json({ id, key }, 201)
}

async function remove(env, row, { json }) {
  for (const file of files(row)) await env.FILES.delete(file)
  await env.DB.prepare('delete from memories where id=?').bind(row.id).run()
  return json({ removed: true })
}

const find = (env, id) => ID.test(id || '') ? env.DB.prepare('select * from memories where id=?').bind(id).first() : null

// 'own' stops anyone but the owner.
export async function memoryRoute(request, env, now, action, own, helpers) {
  const { json, fail, clean, sha } = helpers
  if (!env.FILES) fail(503, 'Memories are not open yet')
  const query = new URL(request.url).searchParams, id = query.get('id')
  const owned = async () => {
    await own()
    return await find(env, id) ?? fail(404, 'Memory not found')
  }
  switch (request.method + ' ' + action) {
    case 'GET /check': return json({ siteKey: siteKey(env) })
    case 'POST ': return send(request, env, now, helpers)
    case 'POST /remove': {
      const body = await request.json().catch(() => null), row = await find(env, body?.id)
      if (!row || typeof body.key !== 'string' || await sha(body.key) !== row.key_hash) fail(404, 'Memory not found')
      return remove(env, row, helpers)
    }
    case 'GET ': {
      await own()
      const { results } = await env.DB.prepare('select * from memories order by at desc limit 200').all()
      return json({ memories: results.map(({ key_hash, ...row }) => ({ ...row, photos: JSON.parse(row.photos) })) })
    }
    case 'GET /file': {
      const row = await owned(), name = files(row).find(file => file.endsWith('/' + query.get('name')))
      const file = name && await env.FILES.get(name)
      if (!file) fail(404, 'File not found')
      return new Response(file.body, { headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-type': typeOf(name) } })
    }
    case 'POST /trust': {
      await owned()
      const body = await request.json().catch(() => null)
      if (!TRUST.includes(body?.trust)) fail(400, 'Use ' + TRUST.join(', '))
      await env.DB.prepare('update memories set trust=?,trust_note=? where id=?').bind(body.trust, clean(body.note, 500), id).run()
      return json({ id, trust: body.trust })
    }
    case 'DELETE ': return remove(env, await owned(), helpers)
    default: fail(404, 'Unknown memory action')
  }
}
