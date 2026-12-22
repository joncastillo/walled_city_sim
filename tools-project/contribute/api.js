// Public contributor service: join, send photos and notes, claim agent tasks, and read the boards.
// Nothing counts until the owner accepts it. See docs-project/contributors.md.
import { periods, periodOf, weekStart } from './periods.js'

const json = (body, status = 200, cache = 'no-store') => Response.json(body, { status, headers: { 'cache-control': cache } })
const fail = (status, error) => { throw Object.assign(new Error(error), { status }) }
const clean = (value, max) => String(value ?? '').trim().slice(0, max)
const hex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('')
const sha = async data => hex(await crypto.subtle.digest('SHA-256', typeof data === 'string' ? new TextEncoder().encode(data) : data))
const bearer = request => (request.headers.get('authorization') || '').replace(/^Bearer /, '')
const mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }
const BASES = ['lived', 'visited', 'researched']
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
  await count(env, 'join:' + (request.headers.get('cf-connecting-ip') || 'local') + ':' + now.slice(0, 10), 5, 'Too many new accounts today')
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
  return pending(env, who, now, 'photo', { text, source, place: clean(form.get('place'), 120), image: await keep(env, form.get('image')) })
}

async function note(request, env, who, now) {
  const body = await request.json().catch(() => ({}))
  const text = clean(body.text, 2000), place = clean(body.place, 120)
  if (!place || text.length < 20) fail(400, 'Name the place and say what should change in at least 20 characters')
  if (!BASES.includes(body.basis)) fail(400, 'Set basis to lived, visited or researched')
  const source = clean(body.source, 500)
  if (!source) fail(400, 'Say when you lived or visited there, or cite your research')
  return pending(env, who, now, 'note', { text, place, basis: body.basis, source, link: clean(body.at, 200) })
}

async function used(env, who, now) {
  const row = await env.DB.prepare("select coalesce(sum(tokens),0) n from contributions where contributor=? and kind='token' and state<>'rejected' and at>=?")
    .bind(who.id, weekStart(now)).first()
  return row.n
}

async function claim(request, env, who, now) {
  const body = await request.json().catch(() => ({}))
  const tools = ['claude', 'codex'].filter(tool => (body.tools || []).includes(tool))
  if (!tools.length) fail(400, 'List the tools you have: claude, codex or both')
  if (who.weekly_cap && await used(env, who, now) >= who.weekly_cap) fail(409, 'Your weekly token cap is reached')
  const held = await env.DB.prepare("select id,title,brief,previous,lease_until from tasks where contributor=? and state='claimed' and lease_until>?").bind(who.id, now).first()
  if (held) return json(held)
  const until = new Date(Date.parse(now) + LEASE_HOURS * 36e5).toISOString()
  const task = await env.DB.prepare("update tasks set state='claimed', contributor=?, lease_until=? where id=(select id from tasks where (state='open' or (state='claimed' and lease_until<=?)) and needs in ('any'" + ",?".repeat(tools.length) + ") order by created limit 1) returning id,title,brief,previous,lease_until")
    .bind(who.id, until, now, ...tools).first()
  return task ? json(task) : json({ error: 'No open task fits right now' }, 404)
}

async function submit(request, env, who, now) {
  const form = await request.formData()
  const task = await env.DB.prepare("select * from tasks where id=? and contributor=? and state='claimed'").bind(clean(form.get('task'), 40), who.id).first()
  if (!task) fail(404, 'Claim the task first')
  const tokens = Math.floor(Number(form.get('tokens'))), model = clean(form.get('model'), 60), link = clean(form.get('link'), 300)
  if (!(tokens > 0) || tokens > 2e9 || !model) fail(400, 'Report the model and the tokens used')
  if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/.test(link)) fail(400, 'Link the GitHub pull request')
  const current = form.get('image') ? await keep(env, form.get('image')) : null
  await env.DB.prepare("update tasks set state='submitted' where id=?").bind(task.id).run()
  return pending(env, who, now, 'token', { task: task.id, model, tokens, link, text: clean(form.get('summary'), 2000), previous: task.previous, current })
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
  if (!period || !['tokens', 'tasks', 'photos', 'notes', 'cents'].includes(by)) fail(400, 'Unknown board')
  const { results } = await env.DB.prepare('select c.name, t.tokens, t.tasks, t.photos, t.notes, t.cents from totals t join contributors c on c.id=t.contributor where t.period=? and t.' + by + '>0 order by t.' + by + ' desc, c.name limit 50').bind(period).all()
  return json({ period, by, rows: results }, 200, 'public, max-age=60')
}

const SHOWN = 'id,kind,at,model,tokens,cents,text,place,basis,link,image,previous,current,completed'
async function person(name, env) {
  const who = await env.DB.prepare('select id,name,created from contributors where name=? and blocked=0').bind(name).first()
  if (!who) fail(404, 'No contributor has that name')
  const [totals, models, work] = await Promise.all([
    env.DB.prepare('select period,tokens,tasks,photos,notes,cents from totals where contributor=?').bind(who.id).all(),
    env.DB.prepare("select model, sum(tokens) tokens, count(*) tasks from contributions where contributor=? and kind='token' and state='accepted' group by model order by tokens desc").bind(who.id).all(),
    env.DB.prepare('select ' + SHOWN + " from contributions where contributor=? and state='accepted' order by at desc limit 30").bind(who.id).all(),
  ])
  return json({ name: who.name, since: who.created, totals: totals.results, models: models.results, work: work.results }, 200, 'public, max-age=60')
}

// Uploaded images stay private until the owner accepts them.
async function fileOf(name, request, env) {
  const open = await env.DB.prepare("select 1 from contributions where state='accepted' and (image=? or current=?)").bind(name, name).first()
  if (!open) owner(request, env)
  const found = await env.FILES.get(name)
  if (!found) fail(404, 'No such file')
  return new Response(found.body, { headers: { 'content-type': mime[name.split('.').pop()] || 'application/octet-stream',
    'cache-control': open ? 'public, max-age=86400' : 'no-store', 'x-content-type-options': 'nosniff' } })
}

export async function contribute(request, env, now = new Date().toISOString()) {
  const url = new URL(request.url), path = url.pathname.replace('/api/contribute/', ''), route = request.method + ' ' + path
  try {
    if (!env.DB || !env.FILES) fail(503, 'Contributions are not open yet')
    if (route === 'POST join') return await join(request, env, now)
    if (route === 'GET board') return await board(url, env, now)
    if (request.method === 'GET' && path.startsWith('people/')) return await person(decodeURIComponent(path.slice(7)), env)
    if (request.method === 'GET' && path.startsWith('file/')) return await fileOf(path.slice(5), request, env)
    if (route === 'POST tasks') return owner(request, env), await addTask(request, env, now)
    if (route === 'GET info') return json({ give: env.CONTRIBUTE_GIVE_URL || null }, 200, 'public, max-age=300')
    if (route === 'POST gifts') return owner(request, env), await gift(request, env, now)
    if (route === 'POST review') return owner(request, env), await review(request, env, now)
    if (route === 'GET pending') {
      owner(request, env)
      return json((await env.DB.prepare("select x.*, c.name from contributions x join contributors c on c.id=x.contributor where x.state='pending' order by x.at limit 100").all()).results)
    }
    const who = await member(request, env)
    if (route === 'GET me') return json({ name: who.name, weekly_cap: who.weekly_cap, used_this_week: await used(env, who, now) })
    if (route === 'POST photos') return await photo(request, env, who, now)
    if (route === 'POST notes') return await note(request, env, who, now)
    if (route === 'POST claim') return await claim(request, env, who, now)
    if (route === 'POST submit') return await submit(request, env, who, now)
    fail(404, 'Unknown address')
  } catch (error) {
    if (!error.status) throw error
    return json({ error: error.message }, error.status)
  }
}
