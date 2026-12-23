// Public contributor service: join, send photos and notes, claim agent tasks, and read the boards.
// Nothing counts until the owner accepts it. See docs-project/contributors.md.
import { periods, periodOf, weekStart } from './periods.js'
import { EARNED, SLOTS, items } from './shop.js'

const json = (body, status = 200, cache = 'no-store') => Response.json(body, { status, headers: { 'cache-control': cache } })
const fail = (status, error) => { throw Object.assign(new Error(error), { status }) }
const clean = (value, max) => String(value ?? '').trim().slice(0, max)
const hex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('')
const sha = async data => hex(await crypto.subtle.digest('SHA-256', typeof data === 'string' ? new TextEncoder().encode(data) : data))
const bearer = request => (request.headers.get('authorization') || '').replace(/^Bearer /, '')
const mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', patch: 'text/plain; charset=utf-8' }
const CATEGORIES = ['bug', 'scene', 'dialog'], BASES = ['lived', 'visited', 'researched']
const LEASE_HOURS = 6

function imageType(bytes) {
  const b = new Uint8Array(bytes.slice(0, 12)), text = String.fromCharCode(...b)
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg'
  if (text.startsWith('\x89PNG')) return 'png'
  if (text.startsWith('RIFF') && text.endsWith('WEBP')) return 'webp'
}

async function keep(env, file) {
  if (!file || typeof file === 'string') fail(400, 'Attach an image')
  if (file.size > 8 * 2 ** 20) fail(413, 'The image is over 8 MB')
  const bytes = await file.arrayBuffer(), type = imageType(bytes)
  if (!type) fail(415, 'Use a JPEG, PNG or WebP image')
  const name = (await sha(bytes)).slice(0, 32) + '.' + type
  await env.FILES.put(name, bytes, { httpMetadata: { contentType: mime[type] } })
  return name
}

// The changes an agent made, as one git patch. Only the owner can read it.
async function keepPatch(env, file) {
  if (file.size > 20 * 2 ** 20) fail(413, 'The patch is over 20 MB')
  const bytes = await file.arrayBuffer()
  if (!bytes.byteLength) fail(400, 'The patch is empty')
  const name = (await sha(bytes)).slice(0, 32) + '.patch'
  await env.FILES.put(name, bytes, { httpMetadata: { contentType: 'text/plain; charset=utf-8' } })
  return name
}

async function count(env, key, most, message) {
  const row = await env.DB.prepare('insert into limits(key,n) values(?,1) on conflict(key) do update set n=n+1 returning n').bind(key).first()
  if (row.n > most) fail(429, message)
}

async function member(request, env) {
  const token = bearer(request)
  const row = token && await env.DB.prepare('select * from contributors where token_hash=?').bind(await sha(token)).first()
  if (!row) fail(401, 'Join first, then send your token')
  if (row.blocked) fail(403, 'This account is blocked')
  return row
}

function owner(request, env) {
  if (!env.CONTRIBUTE_ADMIN_KEY || bearer(request) !== env.CONTRIBUTE_ADMIN_KEY) fail(401, 'Owner only')
}

async function join(request, env, now) {
  const body = await request.json().catch(() => ({}))
  const name = clean(body.name, 30)
  if (!/^[A-Za-z0-9][A-Za-z0-9 _-]{1,29}$/.test(name)) fail(400, 'Use 2 to 30 letters, digits, spaces, dashes or underscores')
  await count(env, 'join:' + (request.headers.get('cf-connecting-ip') || 'local') + ':' + now.slice(0, 10), 20, 'Too many new accounts today')
  if (await env.DB.prepare('select 1 from contributors where name=?').bind(name).first()) fail(409, 'That name is taken')
  const token = crypto.randomUUID() + crypto.randomUUID(), id = crypto.randomUUID()
  await env.DB.prepare('insert into contributors(id,name,token_hash,weekly_cap,created) values(?,?,?,?,?)')
    .bind(id, name, await sha(token), Math.max(0, Math.floor(Number(body.weekly_cap) || 0)), now).run()
  return json({ name, token, note: 'Keep this token. It is shown once.' }, 201)
}

async function pending(env, who, now, kind, fields) {
  await count(env, 'send:' + who.id + ':' + now.slice(0, 10), 40, 'Daily limit reached. Thank you, try again tomorrow')
  const id = crypto.randomUUID(), names = Object.keys(fields)
  await env.DB.prepare('insert into contributions(id,contributor,kind,at,' + names.join(',') + ') values(?,?,?,?' + ',?'.repeat(names.length) + ')')
    .bind(id, who.id, kind, now, ...names.map(name => fields[name] ?? null)).run()
  return json({ id, state: 'pending' }, 201)
}

async function photo(request, env, who, now) {
  const form = await request.formData()
  const text = clean(form.get('description'), 2000), source = clean(form.get('source'), 500)
  if (text.length < 20) fail(400, 'Describe what the photo shows in at least 20 characters')
  if (!source) fail(400, 'Say where the photo came from and who took it')
  // A private photo guides the work but is never shown or served to the public.
  return pending(env, who, now, 'photo', { text, source, place: clean(form.get('place'), 120), image: await keep(env, form.get('image')), private: form.get('private') ? 1 : 0 })
}

async function note(request, env, who, now) {
  const body = await request.json().catch(() => ({}))
  const text = clean(body.text, 2000), place = clean(body.place, 120)
  if (!place || text.length < 20) fail(400, 'Name the place and say what should change in at least 20 characters')
  // The page sends only a basis, so a missing category follows from it.
  const category = body.category ?? (body.basis === 'bug' ? 'bug' : 'scene')
  if (!CATEGORIES.includes(category)) fail(400, 'Set category to bug, scene or dialog')
  const source = clean(body.source, 500), basis = category === 'scene' ? body.basis : null
  if (category === 'scene' && !BASES.includes(basis)) fail(400, 'Set basis to lived, visited or researched')
  if (category === 'scene' && !source) fail(400, 'Say when you lived or visited there, or cite your research')
  // Where Mei stood in the game, so the owner can walk to the spot.
  const spot = name => Number.isFinite(body[name]) && Math.abs(body[name]) < 1e5 ? body[name] : null
  return pending(env, who, now, 'note', { text, place, category, basis, source, x: spot('x'), y: spot('y'), z: spot('z'), facing: spot('facing') })
}

async function used(env, who, now) {
  const row = await env.DB.prepare("select coalesce(sum(tokens),0) n from contributions where contributor=? and kind='token' and state<>'rejected' and at>=?")
    .bind(who.id, weekStart(now)).first()
  return row.n
}

// Coins come from accepted work. Buying an emblem or clothes spends them.
async function purse(env, who) {
  const [earned, owned] = await Promise.all([
    env.DB.prepare('select ' + EARNED + " n from totals where period='all' and contributor=?").bind(who.id).first(),
    env.DB.prepare('select item, price from owned where contributor=?').bind(who.id).all(),
  ])
  const spent = owned.results.reduce((sum, row) => sum + row.price, 0)
  return { earned: earned?.n || 0, spent, left: (earned?.n || 0) - spent, owned: owned.results.map(row => row.item) }
}

async function buy(request, env, who, now) {
  const name = clean((await request.json().catch(() => ({}))).item, 40), item = Object.hasOwn(items, name) && items[name]
  if (!item) fail(404, 'The shop has no such item')
  if (await env.DB.prepare('select 1 from owned where contributor=? and item=?').bind(who.id, name).first()) fail(409, 'You already own it')
  // One statement checks the balance and records the sale, so two quick clicks cannot overspend.
  const done = await env.DB.prepare('insert into owned(contributor,item,price,at) select ?,?,?,? where coalesce((select ' + EARNED + " from totals where period='all' and contributor=?),0) - coalesce((select sum(price) from owned where contributor=?),0) >= ?")
    .bind(who.id, name, item.price, now, who.id, who.id, item.price).run()
  if (!done.meta.changes) fail(402, 'Not enough coins yet')
  return json(await purse(env, who), 201)
}

async function wear(request, env, who) {
  const body = await request.json().catch(() => ({})), { owned } = await purse(env, who), look = {}
  for (const slot of SLOTS) {
    const name = body[slot]
    if (!name) continue
    if (!Object.hasOwn(items, name) || items[name].slot !== slot || !owned.includes(name)) fail(400, 'Buy it first: ' + clean(name, 40))
    look[slot] = name
  }
  await env.DB.prepare('update contributors set look=? where id=?').bind(JSON.stringify(look), who.id).run()
  return json({ look })
}

async function claim(request, env, who, now) {
  const body = await request.json().catch(() => ({}))
  const tools = ['claude', 'codex'].filter(tool => (body.tools || []).includes(tool))
  if (!tools.length) fail(400, 'List the tools you have: claude, codex or both')
  if (who.weekly_cap && await used(env, who, now) >= who.weekly_cap) fail(409, 'Your weekly token cap is reached')
  const held = await env.DB.prepare("select id,title,brief,needs,previous,lease_until from tasks where contributor=? and state='claimed' and lease_until>?").bind(who.id, now).first()
  if (held) return json(held)
  const until = new Date(Date.parse(now) + LEASE_HOURS * 36e5).toISOString()
  const task = await env.DB.prepare("update tasks set state='claimed', contributor=?, lease_until=? where id=(select id from tasks where (state='open' or (state='claimed' and lease_until<=?)) and needs in ('any'" + ",?".repeat(tools.length) + ") order by created limit 1) returning id,title,brief,needs,previous,lease_until")
    .bind(who.id, until, now, ...tools).first()
  return task ? json(task) : json({ error: 'No open task fits right now' }, 404)
}

async function submit(request, env, who, now) {
  const form = await request.formData()
  const task = await env.DB.prepare("select * from tasks where id=? and contributor=? and state='claimed'").bind(clean(form.get('task'), 40), who.id).first()
  if (!task) fail(404, 'Claim the task first')
  const tokens = Math.floor(Number(form.get('tokens'))), model = clean(form.get('model'), 60), link = clean(form.get('link'), 300)
  if (!(tokens > 0) || tokens > 2e9 || !model) fail(400, 'Report the model and the tokens used')
  const file = form.get('patch'), sent = file && typeof file !== 'string'
  if (link ? !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/.test(link) : !sent) fail(400, 'Attach the patch or link the GitHub pull request')
  const patch = sent ? await keepPatch(env, file) : null
  const current = form.get('image') ? await keep(env, form.get('image')) : null
  await env.DB.prepare("update tasks set state='submitted' where id=?").bind(task.id).run()
  return pending(env, who, now, 'token', { task: task.id, model, tokens, link: link || null, patch, text: clean(form.get('summary'), 2000), previous: task.previous, current })
}

// Hand a claimed task back, for example when the agent changed nothing.
async function release(request, env, who) {
  const body = await request.json().catch(() => ({}))
  const done = await env.DB.prepare("update tasks set state='open', contributor=null, lease_until=null where id=? and contributor=? and state='claimed'").bind(clean(body.task, 40), who.id).run()
  if (!done.meta.changes) fail(404, 'You do not hold that task')
  return json({ task: body.task, state: 'open' })
}

async function review(request, env, now) {
  const body = await request.json().catch(() => ({}))
  const row = await env.DB.prepare("select * from contributions where id=? and state='pending'").bind(clean(body.id, 40)).first()
  if (!row) fail(404, 'No pending contribution has that ID')
  const state = body.accept ? 'accepted' : 'rejected'
  const done = await env.DB.prepare("update contributions set state=?, completed=?, reviewed=? where id=? and state='pending'")
    .bind(state, clean(body.completed, 300) || null, now, row.id).run()
  if (!done.meta.changes) fail(409, 'Already reviewed')
  const batch = []
  if (row.task) batch.push(env.DB.prepare('update tasks set state=?, contributor=?, lease_until=null where id=?')
    .bind(body.accept ? 'accepted' : 'open', body.accept ? row.contributor : null, row.task))
  const add = [row.kind === 'token' ? row.tokens : 0, +(row.kind === 'token'), +(row.kind === 'photo'), +(row.kind === 'note')]
  if (body.accept) for (const period of periods(row.at)) batch.push(env.DB.prepare('insert into totals(period,contributor,tokens,tasks,photos,notes) values(?,?,?,?,?,?) on conflict(period,contributor) do update set tokens=tokens+excluded.tokens, tasks=tasks+excluded.tasks, photos=photos+excluded.photos, notes=notes+excluded.notes')
    .bind(period, row.contributor, ...add))
  if (batch.length) await env.DB.batch(batch)
  return json({ id: row.id, state })
}

// The owner records a gift after the payment service confirms it. No card details pass through this site.
async function gift(request, env, now) {
  const body = await request.json().catch(() => ({}))
  const who = await env.DB.prepare('select id from contributors where name=?').bind(clean(body.name, 30)).first()
  const cents = Math.floor(Number(body.cents))
  if (!who || !(cents > 0)) fail(400, 'Give a contributor name and the amount in US cents')
  const id = crypto.randomUUID()
  await env.DB.batch([
    env.DB.prepare("insert into contributions(id,contributor,kind,state,at,cents,text,reviewed) values(?,?,'money','accepted',?,?,?,?)")
      .bind(id, who.id, now, cents, clean(body.note, 200) || null, now),
    ...periods(now).map(period => env.DB.prepare('insert into totals(period,contributor,cents) values(?,?,?) on conflict(period,contributor) do update set cents=cents+excluded.cents').bind(period, who.id, cents)),
  ])
  return json({ id }, 201)
}

async function addTask(request, env, now) {
  const body = await request.json().catch(() => ({}))
  const title = clean(body.title, 120), brief = clean(body.brief, 6000), needs = ['claude', 'codex'].includes(body.needs) ? body.needs : 'any'
  if (!title || !brief) fail(400, 'A task needs a title and a brief')
  const id = crypto.randomUUID()
  await env.DB.prepare('insert into tasks(id,title,brief,needs,previous,created) values(?,?,?,?,?,?)').bind(id, title, brief, needs, clean(body.previous, 300) || null, now).run()
  return json({ id }, 201)
}

async function board(url, env, now) {
  const kind = url.searchParams.get('period') || 'week', by = url.searchParams.get('by') || 'tokens'
  const period = periodOf(kind, now)
  // help ranks photos and reports together.
  const rank = { tokens: 't.tokens', tasks: 't.tasks', photos: 't.photos', notes: 't.notes', cents: 't.cents', help: 't.photos+t.notes' }[by]
  if (!period || !rank) fail(400, 'Unknown board')
  // The all-time sums decide each person's reward badge, whichever period is shown.
  const { results } = await env.DB.prepare("select c.name, c.look, t.tokens, t.tasks, t.photos, t.notes, t.cents, a.tokens all_tokens, a.cents all_cents from totals t join contributors c on c.id=t.contributor join totals a on a.contributor=t.contributor and a.period='all' where t.period=? and c.blocked=0 and " + rank + '>0 order by ' + rank + ' desc, c.name limit 50').bind(period).all()
  return json({ period, by, rows: results }, 200, 'public, max-age=60')
}

const SHOWN = 'id,kind,at,model,tokens,cents,text,place,category,basis,link,image,previous,current,completed,private'
async function person(name, env) {
  const who = await env.DB.prepare('select id,name,look,created from contributors where name=? and blocked=0').bind(name).first()
  if (!who) fail(404, 'No contributor has that name')
  const [totals, models, work] = await Promise.all([
    env.DB.prepare('select period,tokens,tasks,photos,notes,cents from totals where contributor=?').bind(who.id).all(),
    env.DB.prepare("select model, sum(tokens) tokens, count(*) tasks from contributions where contributor=? and kind='token' and state='accepted' group by model order by tokens desc").bind(who.id).all(),
    env.DB.prepare('select ' + SHOWN + " from contributions where contributor=? and state='accepted' order by at desc limit 30").bind(who.id).all(),
  ])
  for (const row of work.results) if (row.private) row.image = row.text = row.place = null
  return json({ name: who.name, look: who.look, since: who.created, totals: totals.results, models: models.results, work: work.results }, 200, 'public, max-age=60')
}

// Contributors talk to each other here. Messages show at once, so the owner can hide one or block a person.
async function chat(env) {
  const { results } = await env.DB.prepare('select m.id, c.name, c.look, m.at, m.text from chat m join contributors c on c.id=m.contributor where m.hidden=0 and c.blocked=0 order by m.at desc limit 60').all()
  return json({ messages: results.reverse() })
}

async function speak(request, env, who, now) {
  const text = clean((await request.json().catch(() => ({}))).text, 300)
  if (!text) fail(400, 'Write a message first')
  await count(env, 'chat:' + who.id + ':' + now.slice(0, 16), 4, 'Slow down a little')
  await count(env, 'chat:' + who.id + ':' + now.slice(0, 10), 100, 'Daily message limit reached')
  const id = crypto.randomUUID()
  await env.DB.prepare('insert into chat(id,contributor,at,text) values(?,?,?,?)').bind(id, who.id, now, text).run()
  return json({ id }, 201)
}

async function moderate(request, env) {
  const body = await request.json().catch(() => ({}))
  if (body.message) await env.DB.prepare('update chat set hidden=1 where id=?').bind(clean(body.message, 40)).run()
  if (body.name) await env.DB.prepare('update contributors set blocked=? where name=?').bind(body.unblock ? 0 : 1, clean(body.name, 30)).run()
  return json({ done: true })
}

// Uploaded images stay private until the owner accepts them. Private photos and patches stay private for good.
async function fileOf(name, request, env) {
  const open = await env.DB.prepare("select 1 from contributions where state='accepted' and private=0 and (image=? or current=?)").bind(name, name).first()
  if (!open) owner(request, env)
  const found = await env.FILES.get(name)
  if (!found) fail(404, 'No such file')
  return new Response(found.body, { headers: { 'content-type': mime[name.split('.').pop()] || 'application/octet-stream',
    'cache-control': open ? 'public, max-age=86400' : 'no-store', ...(name.endsWith('.patch') && { 'content-disposition': 'attachment; filename="' + name + '"' }), 'x-content-type-options': 'nosniff' } })
}

// How to give money: amounts and payment methods, set as CONTRIBUTE_GIVE in wrangler.jsonc.
function give(env) {
  try {
    const set = typeof env.CONTRIBUTE_GIVE === 'string' ? JSON.parse(env.CONTRIBUTE_GIVE) : env.CONTRIBUTE_GIVE
    return set?.methods?.length ? set : null
  } catch { return null }
}

export async function contribute(request, env, now = new Date().toISOString()) {
  const url = new URL(request.url), path = url.pathname.replace('/api/contribute/', ''), route = request.method + ' ' + path
  try {
    if (!env.DB || !env.FILES) fail(503, 'Contributions are not open yet')
    if (route === 'POST join') return await join(request, env, now)
    if (route === 'GET board') return await board(url, env, now)
    if (route === 'GET chat') return await chat(env)
    if (route === 'POST moderate') return owner(request, env), await moderate(request, env)
    if (request.method === 'GET' && path.startsWith('people/')) return await person(decodeURIComponent(path.slice(7)), env)
    if (request.method === 'GET' && path.startsWith('file/')) return await fileOf(path.slice(5), request, env)
    if (route === 'POST tasks') return owner(request, env), await addTask(request, env, now)
    if (route === 'GET info') return json({ give: give(env) }, 200, 'public, max-age=300')
    if (route === 'POST gifts') return owner(request, env), await gift(request, env, now)
    if (route === 'POST review') return owner(request, env), await review(request, env, now)
    if (route === 'GET pending') {
      owner(request, env)
      return json((await env.DB.prepare("select x.*, c.name from contributions x join contributors c on c.id=x.contributor where x.state='pending' order by x.at limit 100").all()).results)
    }
    const who = await member(request, env)
    if (route === 'GET me') return json({ name: who.name, look: who.look, weekly_cap: who.weekly_cap, used_this_week: await used(env, who, now), coins: await purse(env, who) })
    if (route === 'POST buy') return await buy(request, env, who, now)
    if (route === 'POST wear') return await wear(request, env, who)
    if (route === 'POST photos') return await photo(request, env, who, now)
    if (route === 'POST notes') return await note(request, env, who, now)
    if (route === 'POST claim') return await claim(request, env, who, now)
    if (route === 'POST submit') return await submit(request, env, who, now)
    if (route === 'POST release') return await release(request, env, who)
    if (route === 'POST chat') return await speak(request, env, who, now)
    if (route === 'POST cap') {
      const cap = Math.max(0, Math.floor(Number((await request.json().catch(() => ({}))).weekly_cap) || 0))
      await env.DB.prepare('update contributors set weekly_cap=? where id=?').bind(cap, who.id).run()
      return json({ name: who.name, weekly_cap: cap })
    }
    fail(404, 'Unknown address')
  } catch (error) {
    if (!error.status) throw error
    return json({ error: error.message }, error.status)
  }
}
