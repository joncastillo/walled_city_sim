// Memories of former residents, spoken or written, from /progress/lived-there.html. They need no account.
// A recording is private: only the owner can list or play it. The sender holds a key that removes the memory again.
const ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const LANGUAGES = ['yue', 'en']
const MOST = 12 * 2 ** 20, A_PERSON = 20, A_DAY = 400
const SOUNDS = { webm: 'audio/webm', m4a: 'audio/mp4', ogg: 'audio/ogg' }

// Judge a recording by its first bytes, because the sender can claim any type.
function soundType(bytes) {
  const b = new Uint8Array(bytes.slice(0, 12)), text = String.fromCharCode(...b)
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'webm'
  if (text.slice(4, 8) === 'ftyp') return 'm4a'
  if (text.startsWith('OggS')) return 'ogg'
}

async function send(request, env, now, { json, fail, clean, count, sha }) {
  if (request.headers.get('origin') !== new URL(request.url).origin) fail(403, 'Wrong origin')
  if (!(Number(request.headers.get('content-length')) <= MOST)) fail(413, 'The recording is too long')
  const form = await request.formData().catch(() => fail(400, 'Send the memory as a form'))
  const text = clean(form.get('text'), 4000), sound = form.get('sound')
  const spoken = sound && typeof sound !== 'string' && sound.size > 0
  if (!spoken && text.length < 3) fail(400, 'Speak or write a memory first')
  if (spoken && sound.size > MOST) fail(413, 'The recording is too long')
  const bytes = spoken ? await sound.arrayBuffer() : null, kind = spoken ? soundType(bytes) : null
  if (spoken && !kind) fail(415, 'Use a WebM, MP4 or Ogg recording')
  // The address is kept only as a hash that changes each day, to stop floods.
  const day = now.slice(0, 10), from = await sha(day + ' ' + (request.headers.get('cf-connecting-ip') || ''))
  await count(env, 'memory:' + from.slice(0, 32) + ':' + day, A_PERSON, 'Daily limit reached. Please come back tomorrow')
  await count(env, 'memories:' + day, A_DAY, 'Daily limit reached. Please come back tomorrow')
  const id = crypto.randomUUID(), key = crypto.randomUUID(), file = spoken ? 'memories/' + id + '.' + kind : null
  const language = LANGUAGES.includes(form.get('language')) ? form.get('language') : 'en'
  if (file) await env.FILES.put(file, bytes, { httpMetadata: { contentType: SOUNDS[kind] } })
  try {
    await env.DB.prepare(`insert into memories(id,at,language,text,place,period,name,contact,quote,sound,key_hash)
      values(?,?,?,?,?,?,?,?,?,?,?)`).bind(id, now, language, text, clean(form.get('place'), 200), clean(form.get('period'), 80),
      clean(form.get('name'), 80), clean(form.get('contact'), 120), +(form.get('quote') === '1'), file, await sha(key)).run()
  } catch (error) {
    if (file) await env.FILES.delete(file)
    throw error
  }
  return json({ id, key }, 201)
}

async function remove(env, row, { json }) {
  if (row.sound) await env.FILES.delete(row.sound)
  await env.DB.prepare('delete from memories where id=?').bind(row.id).run()
  return json({ removed: true })
}

const find = (env, id) => ID.test(id || '') ? env.DB.prepare('select * from memories where id=?').bind(id).first() : null

// 'own' stops anyone but the owner.
export async function memoryRoute(request, env, now, action, own, helpers) {
  const { json, fail, sha } = helpers
  if (!env.FILES) fail(503, 'Memories are not open yet')
  const id = new URL(request.url).searchParams.get('id')
  switch (request.method + ' ' + action) {
    case 'POST ': return send(request, env, now, helpers)
    case 'POST /remove': {
      const body = await request.json().catch(() => null), row = await find(env, body?.id)
      if (!row || typeof body.key !== 'string' || await sha(body.key) !== row.key_hash) fail(404, 'Memory not found')
      return remove(env, row, helpers)
    }
    case 'GET ': {
      await own()
      const { results } = await env.DB.prepare(`select id,at,language,text,place,period,name,contact,quote,sound
        from memories order by at desc limit 200`).all()
      return json({ memories: results })
    }
    case 'GET /sound': {
      await own()
      const row = await find(env, id), file = row?.sound && await env.FILES.get(row.sound)
      if (!file) fail(404, 'Recording not found')
      return new Response(file.body, { headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
        'content-type': SOUNDS[row.sound.split('.').pop()] } })
    }
    case 'DELETE ': {
      await own()
      const row = await find(env, id)
      if (!row) fail(404, 'Memory not found')
      return remove(env, row, helpers)
    }
    default: fail(404, 'Unknown memory action')
  }
}
