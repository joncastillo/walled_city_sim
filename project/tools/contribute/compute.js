// Only installed recipes can run. The queue never supplies commands, file
// paths, Python source, credentials or model weights to the rental.
import { fits, machine, requirements } from './resources.js'

const json = (data, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
const fail = (status, error) => { throw Object.assign(new Error(error), { status }) }
const version = 1
const leaseDate = now => new Date(Date.parse(now) + 120000).toISOString()
const recipes = new Map([
  ['soma-walk', { kind: 'motion', cores: 2, ram: 2, disk: 1, programs: ['python', 'numpy', 'scipy', 'onnxruntime'] }],
  ['bake-walk', { kind: 'validation', cores: 1, ram: 1, disk: 1, programs: ['python', 'numpy', 'scipy'] }]
])

async function payload(request, max) {
  if (Number(request.headers.get('content-length')) > max) fail(413, 'CPU task data too large')
  const bytes = await request.arrayBuffer()
  if (bytes.byteLength > max) fail(413, 'CPU task data too large')
  let body
  try { body = JSON.parse(new TextDecoder().decode(bytes)) } catch { fail(400, 'Send JSON') }
  if (!body || Array.isArray(body) || typeof body !== 'object') fail(400, 'Send an object')
  return body
}

const tuple = (value, size) => Array.isArray(value) && value.length === size && value.every(Number.isFinite)
const only = (obj, keys) => obj && typeof obj === 'object' && !Array.isArray(obj) && Object.keys(obj).every(k => keys.includes(k))
const pose = data => data === undefined || (only(data, ['lean', 'crouch', 'head', 'turn']) && Object.values(data).every(Number.isFinite))
const route = spec => only(spec, ['from', 'body', 'keys']) && tuple(spec.from, 3) && pose(spec.body) &&
  Array.isArray(spec.keys) && spec.keys.length >= 1 && spec.keys.length <= 8 &&
  spec.keys.every(step => only(step, ['at', 'seconds', 'speed', 'body']) && tuple(step.at, 3) &&
    Number.isFinite(step.seconds) && step.seconds > 0 && step.seconds <= 10 &&
    (step.speed === undefined || Number.isFinite(step.speed)) && pose(step.body))

// Use an input identity so repeated publishing cannot reset a motion's
// consecutive misses or start another copy of the same work.
async function identity(input) {
  const canonical = JSON.stringify([version, input], (_key, value) =>
    value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.keys(value).sort().map(k => [k, value[k]])) : value)
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical))
  return [...new Uint8Array(data)].map(n => n.toString(16).padStart(2, '0')).join('')
}

// The owner can recover both result IDs from a saved request even after
// it falls off the recent jobs list. This has no effect on the queue.
export async function cpuKeys(name, spec) {
  const motion = await identity(['soma-walk', name, spec])
  return { motion, bake: await identity(['bake-walk', motion]) }
}

export async function publishCpu(request, env, now, { tries }) {
  const job = await payload(request, 16384)
  const { name, spec } = job
  if (!only(job, ['name', 'spec']) || typeof name !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,59}$/.test(name) || !route(spec)) fail(400, 'Send a named walking route')
  const { motion, bake } = await cpuKeys(name, spec)
  function add(id, recipe, input, parent) {
    const profile = recipes.get(recipe)
    return env.DB.prepare(`insert into cpu_tasks(id,name,kind,recipe,requires,input,parent,patience,created,updated)
      values(?,?,?,?,?,?,?,?,?,?) on conflict(id) do nothing`)
      .bind(id, name, profile.kind, recipe, JSON.stringify(requirements(profile.kind, profile, 'cpu')), JSON.stringify(input),
        parent, tries, now, now)
  }
  const [added] = await env.DB.batch([add(motion, 'soma-walk', spec, null), add(bake, 'bake-walk', {}, motion)])
  return json({ motion, bake, added: !!added.meta.changes }, added.meta.changes ? 201 : 200)
}

async function result(env, key) {
  const file = key && await env.FILES.get(key)
  if (!file) fail(404, 'No saved take')
  return new Response(file.body).json()
}

export async function cpuStatus(request, env) {
  const params = new URL(request.url).searchParams
  if (params.has('result')) {
    const task = await env.DB.prepare('select result from cpu_tasks where id=?').bind(params.get('result')).first()
    return json(await result(env, task?.result))
  }
  const [jobs, meters] = await Promise.all([
    env.DB.prepare(`select t.id,t.name,t.kind,t.recipe,t.requires,t.state,t.parent,t.attempts,t.misses,t.patience,t.best,
      t.errors,t.lease_until,t.updated,c.name as helper from cpu_tasks t left join contributors c on c.id=t.contributor
      order by t.updated desc, t.id limit 500`).all(),
    env.DB.prepare(`select c.name as helper,m.seen,m.status,m.hardware from cpu_capacity m
      join contributors c on c.id=m.contributor order by m.seen desc limit 100`).all()
  ])
  return json({ tasks: jobs.results.map(t => ({ ...t, requires: JSON.parse(t.requires) })),
    machines: meters.results.map(m => ({ ...m, hardware: JSON.parse(m.hardware) })) })
}

async function report(env, who, now, status, hardware) {
  await env.DB.prepare(`insert into cpu_capacity(contributor,seen,status,hardware) values(?,?,?,?)
    on conflict(contributor) do update set seen=excluded.seen, status=excluded.status, hardware=excluded.hardware`)
    .bind(who.id, now, status, JSON.stringify(hardware)).run()
}

function available(body) {
  const has = machine(body.hardware)
  const used = body.used, quota = body.quota
  if (![quota, used, has.cores, has.ram, has.free, has.disk].every(n => Number.isFinite(n) && n >= 0) ||
    quota > 4096 || used > 4096) fail(400, 'A fresh capacity sample is required')
  // The worker also checks the host load and maintains a larger reserve when
  // the primary task is busy. Never lend the last CPU or last two GiB.
  return { ...has, quota, used, cores: Math.max(0, Math.min(has.cores, Math.floor(quota - used - 1))),
    free: Math.max(0, has.free - 2), disk: Math.max(0, has.disk - 2) }
}

const clearLease = 'lease=null,lease_until=null,session=null'
const owns = "id=? and contributor=? and lease=? and state='claimed' and lease_until>?"
const stale = () => fail(409, 'CPU lease or attempt no longer current')

export async function claimCpu(request, env, who, now, blocked) {
  const body = await payload(request, 4096)
  const has = available(body)
  const ready = new Set(Array.isArray(body.recipes) && body.version === version ? body.recipes : [])
  const wait = async reason => {
    await report(env, who, now, reason, has)
    return json({ wait: reason })
  }
  if (blocked) return wait(blocked)
  if (!has.cores || !has.free || !has.disk) return wait('capacity')
  if (!ready.size) return wait('runtime')
  // Reclaim the next numbered take after an interruption. Expiry never
  // advances the trial count, drops a saved best or frees an AI slot.
  await env.DB.prepare(`update cpu_tasks set state='open',contributor=null,${clearLease}
    where state='claimed' and lease_until<=?`).bind(now).run()
  const open = await env.DB.prepare(`select t.id,t.recipe,t.requires from cpu_tasks t
    left join cpu_tasks p on p.id=t.parent where t.state='open' and (t.parent is null or p.state='done')
    order by t.attempts desc,t.created,t.id`).all()
  for (const task of open.results) {
    const need = JSON.parse(task.requires)
    if (!ready.has(task.recipe) || !recipes.has(task.recipe) || need.runner !== 'cpu' || need.vram || need.gpu || !fits(need, has)) continue
    const row = await env.DB.prepare(`update cpu_tasks set state='claimed',contributor=?,session=?,lease=?,lease_until=?,updated=?
      where id=? and state='open' and not exists (select 1 from cpu_tasks where contributor=? and state='claimed')
      and exists (select 1 from contributors where id=? and session=? and paused=0 and blocked=0) returning *`)
      .bind(who.id, who.session, crypto.randomUUID(), leaseDate(now), now, task.id, who.id, who.id, who.session).first()
    if (!row) continue
    const parent = row.parent && await env.DB.prepare('select result from cpu_tasks where id=?').bind(row.parent).first()
    const input = parent ? await result(env, parent.result) : JSON.parse(row.input)
    await report(env, who, now, row.recipe, has)
    return json({ task: { id: row.id, kind: row.kind, recipe: row.recipe, name: row.name, requires: need,
      input, lease: row.lease, index: row.attempts, best: row.best, misses: row.misses, tries: row.patience } })
  }
  return wait(open.results.length ? 'no-fit' : 'empty')
}

const tracks = (frames, width) => Array.isArray(frames) && frames.length >= 4 && frames.length <= 512 &&
  frames.every(frame => Array.isArray(frame) && frame.length === 30 && frame.every(v => tuple(v, width)))

function take(row, body, improved) {
  if (!Number.isFinite(body.total) || body.total < 0) fail(400, 'A finite motion fault score is required')
  const parts = ['slide', 'jerk', 'reach', 'apart', 'stride', 'turn', 'fast', 'slow']
  if (!only(body.parts, parts) || !parts.every(k => Number.isFinite(body.parts[k]) && body.parts[k] >= 0) ||
    Math.abs(Object.values(body.parts).reduce((sum, x) => sum + x, 0) - body.total) > .0041) {
    fail(400, 'Invalid motion score breakdown')
  }
  if (!improved) return null
  const original = JSON.parse(row.input), { spec, clip } = body
  if (!route(spec) || spec.keys.length !== original.keys.length ||
    JSON.stringify([spec.from, spec.keys.at(-1).at]) !== JSON.stringify([original.from, original.keys.at(-1).at]) ||
    !tracks(clip?.joints, 3) || !tracks(clip?.quats, 4) || clip.joints.length !== clip.quats.length) {
    fail(400, 'Invalid motion track or endpoints')
  }
  return { name: row.name, index: row.attempts, total: body.total, parts: body.parts, spec,
    clip: { joints: clip.joints, quats: clip.quats } }
}

async function baked(env, row, body) {
  const parent = await env.DB.prepare("select best,result from cpu_tasks where id=? and state='done'").bind(row.parent).first()
  const source = await result(env, parent?.result)
  if (!Array.isArray(body.table) || body.table.length !== source.clip.joints.length ||
    !body.table.every(frame => tuple(frame, 23)) || !Number.isFinite(body.total) || Math.abs(body.total - parent.best) > 1e-8) {
    fail(400, 'The baked frames do not match the retained motion')
  }
  return { name: row.name, table: body.table, total: body.total, source: row.parent }
}

export async function updateCpu(request, env, who, now, blocked) {
  const body = await payload(request, 2 ** 21)
  if (typeof body.id !== 'string' || typeof body.lease !== 'string') fail(400, 'A CPU lease is required')
  const args = [body.id, who.id, body.lease, now]
  const row = await env.DB.prepare('select * from cpu_tasks where ' + owns).bind(...args).first()
  if (!row) stale()
  const wait = blocked || (who.session !== row.session ? 'stopped' : null)
  if (wait || body.action === 'release' || body.action === 'error') {
    const errors = row.errors + Number(!wait && body.action === 'error')
    // Infrastructure failures need attention. They never count against the motion.
    const state = errors >= 3 ? 'failed' : 'open'
    const changed = await env.DB.prepare(`update cpu_tasks set state=?,errors=?,contributor=null,${clearLease},updated=?
      where ${owns} and attempts=?`).bind(state, errors, now, ...args, row.attempts).run()
    if (!changed.meta.changes) stale()
    return json({ state, wait })
  }
  if (body.action === 'pulse') {
    const changed = await env.DB.prepare('update cpu_tasks set lease_until=? where ' + owns).bind(leaseDate(now), ...args).run()
    if (!changed.meta.changes) stale()
    return json({ state: 'claimed' })
  }
  if (body.action !== 'submit') fail(400, 'Unknown CPU action')
  if (body.index !== row.attempts) stale()
  const improved = row.best == null || body.total < row.best
  const baking = row.recipe === 'bake-walk'
  const save = baking ? await baked(env, row, body) : take(row, body, improved)
  const best = improved ? body.total : row.best
  const misses = improved ? 0 : row.misses + 1
  const done = baking || misses >= row.patience
  const state = done ? 'done' : 'claimed'
  // Write a private, unique object first. A retry or a stale worker can never
  // overwrite another machine's best before winning the conditional update.
  const file = save ? 'work/cpu/' + row.id + '/' + crypto.randomUUID() + '.json' : row.result
  if (save) await env.FILES.put(file, JSON.stringify(save), { httpMetadata: { contentType: 'application/json' } })
  const changed = await env.DB.prepare(`update cpu_tasks set state=?,attempts=attempts+1,misses=?,best=?,result=?,errors=0,
    updated=?,${done ? clearLease : 'lease_until=?'} where ${owns} and attempts=?`)
    .bind(state, misses, best, file, now, ...(done ? [] : [leaseDate(now)]), ...args, row.attempts).run()
  if (!changed.meta.changes) {
    if (save) await env.FILES.delete(file)
    stale()
  }
  if (save && row.result) await env.FILES.delete(row.result).catch(() => {})
  return json({ state, index: row.attempts + 1, best, misses, tries: row.patience })
}
