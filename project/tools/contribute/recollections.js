const ANGLE = new Set(['main', 'inside', 'side', 'opposite'])
const CATEGORY = new Set(['scene', 'products', 'equipment'])
const ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const IMAGE_TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }
export const RECOLLECTION_WEIGHT = 0.35

export async function recollectionRoute(request, env, who, now, action, helpers) {
  const { json, fail, clean, count, imageType } = helpers
  if (!env.FILES) fail(503, 'Recollection pictures are unavailable')
  const url = new URL(request.url)
  const id = url.searchParams.get('id') || ''
  const db = env.DB
  const workerOnline = async () => {
    const recent = new Date(Date.parse(now) - 180000).toISOString()
    return Boolean(await db.prepare('select 1 from recollection_worker where id=1 and seen>=?').bind(recent).first())
  }
  const get = key => db.prepare('select * from recollections where id=?').bind(key).first()
  const mine = async key => {
    if (!ID.test(key)) fail(404, 'Draft not found')
    const row = await get(key)
    if (row?.contributor !== who.id) fail(404, 'Draft not found')
    return row
  }
  const picture = async row => {
    if (!row?.image) fail(404, 'Picture not found')
    const file = await env.FILES.get(row.image)
    if (!file) fail(404, 'Picture not found')
    return new Response(file.body, { headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff',
      'content-type': file.httpMetadata?.contentType || 'image/png' } })
  }
  const preview = row => ({
    id: row.id, series: row.series, angle: row.angle, category: row.category, place: row.place, period: row.period, memory: row.memory,
    state: row.state, image: row.image ? '/api/contribute/recollections/image?id=' + row.id : null,
    evidenceWeight: RECOLLECTION_WEIGHT,
  })
  const body = async () => (await request.json().catch(() => null)) ?? {}
  const change = async statement => {
    if (!(await statement.run()).meta.changes) fail(409, 'This draft changed. Refresh its status and try again.')
  }
  const revisions = async key => {
    const { results } = await db.prepare(`with recursive history(id,parent,correction,image,angle,depth) as (
      select id,parent,correction,image,angle,0 from recollections where id=?
      union all select p.id,p.parent,p.correction,p.image,p.angle,h.depth+1 from recollections p
      join history h on p.id=h.parent where h.depth<24)
      select id,correction,image,angle from history order by depth desc`).bind(key).all()
    return results.map(({ id, correction, image, angle }) => ({ id, correction, angle, image: Boolean(image) }))
  }
  switch (request.method + ' ' + action) {
    case 'GET ': {
      const { results } = await db.prepare('select * from recollections where contributor=? order by created desc,id desc limit 20')
        .bind(who.id).all()
      return json({ drafts: results.map(preview), available: await workerOnline() })
    }
    case 'GET /draft': return json(preview(await mine(id)))
    case 'GET /image': return picture(await mine(id))
    case 'POST ': {
      const input = await body()
      const parent = input.parent ? await mine(input.parent) : null
      const angle = input.angle || parent?.angle || 'main'
      const newAngle = parent && angle !== parent.angle
      const ready = parent && ['ready', 'failed'].includes(parent.state)
      const submitted = parent && ['submitted', 'imported'].includes(parent.state)
      if (!ANGLE.has(angle)) fail(400, 'Choose a valid view')
      if (parent && !ready && !(newAngle && submitted)) fail(409, 'This version can only be used for a different view')
      const category = parent?.category ?? input.category, place = parent?.place ?? clean(input.place, 120)
      const period = parent?.period ?? clean(input.period, 80), memory = parent?.memory ?? clean(input.memory, 2000)
      const correction = parent ? clean(input.correction, 1000) : ''
      if (!CATEGORY.has(category) || !place || !period || memory.length < 20 || (parent && correction.length < 3)) {
        fail(400, 'Choose a category, name the place and years, and describe what you remember or what should change')
      }
      if (!await workerOnline()) fail(503, 'The illustration worker is offline. You can still share a written memory.')
      await count(env, 'recollections:' + who.id + ':' + now.slice(0, 10), 12, 'Daily preview limit reached. You can refine this again tomorrow.')
      const key = crypto.randomUUID()
      await db.prepare("insert into recollections(id,contributor,parent,series,angle,category,place,period,memory,correction,state,created) values(?,?,?,?,?,?,?,?,?,?,'queued',?)")
        .bind(key, who.id, parent?.id ?? null, parent?.series ?? key, angle, category, place, period, memory, correction, now).run()
      return json(preview(await get(key)), 201)
    }
    case 'POST /submit': {
      const { consent } = await body()
      if (consent !== true) fail(400, 'Confirm that the reconstruction and its cutouts may be shared for review')
      const row = await mine(id)
      if (['submitted', 'imported'].includes(row.state)) return json(preview(row))
      await change(db.prepare("update recollections set state='submitted' where id=? and state='ready' and image is not null").bind(id))
      return json(preview(await get(id)))
    }
    case 'POST /worker/claim': {
      await db.prepare('insert into recollection_worker(id,seen) values(1,?) on conflict(id) do update set seen=excluded.seen')
        .bind(now).run()
      const expired = new Date(Date.parse(now) - 45 * 60 * 1000).toISOString()
      const row = await db.prepare(`update recollections set state='painting',claimed=?
        where id=(select id from recollections where state='queued' or (state='painting' and claimed<?)
        order by created limit 1) returning *`).bind(now, expired).first()
      if (!row) return json({ job: null })
      return json({ job: { ...row, history: await revisions(row.id) } })
    }
    case 'GET /worker/image': return picture(ID.test(id) ? await get(id) : null)
    case 'PUT /worker/image': {
      const row = ID.test(id) ? await get(id) : null
      const lease = url.searchParams.get('lease')
      if (row?.state !== 'painting' || row.claimed !== lease) fail(409, 'The draft lease is no longer active')
      if (Number(request.headers.get('content-length')) > 8 * 2 ** 20) fail(413, 'Picture is over 8 MB')
      const bytes = await request.arrayBuffer()
      if (bytes.byteLength > 8 * 2 ** 20) fail(413, 'Picture is over 8 MB')
      const seedText = url.searchParams.get('seed') || ''
      const seed = Number(seedText)
      if (!/^\d{1,10}$/.test(seedText) || seed > 0xffffffff) fail(400, 'A valid generation seed is required')
      const kind = imageType(bytes)
      if (!kind) fail(415, 'Expected a PNG, JPEG or WebP picture')
      const key = `recollections/${id}/${crypto.randomUUID()}.${kind}`
      await env.FILES.put(key, bytes, { httpMetadata: { contentType: IMAGE_TYPES[kind] } })
      try {
        await change(db.prepare("update recollections set image=?,seed=?,state='ready' where id=? and state='painting' and claimed=?").bind(key, seed, id, lease))
      } catch (error) {
        await env.FILES.delete(key)
        throw error
      }
      return json({ ready: true })
    }
    case 'POST /worker/fail': {
      const { lease } = await body()
      await change(db.prepare("update recollections set state='failed' where id=? and state='painting' and claimed=?").bind(id, lease ?? ''))
      return json({ failed: true })
    }
    case 'GET /worker/submitted': {
      const { results } = await db.prepare("select id,category,place,period,memory,seed,series,angle from recollections where state='submitted' order by created limit 20").all()
      const submissions = await Promise.all(results.map(async row => ({
        ...row, corrections: (await revisions(row.id)).map(note => note.correction).filter(Boolean),
      })))
      return json({ submissions })
    }
    case 'POST /worker/imported': {
      const { asset } = await body()
      if (!/^[a-f0-9]{24}$/.test(asset || '')) fail(400, 'A scene asset ID is required')
      await change(db.prepare("update recollections set state='imported',asset=? where id=? and state='submitted'").bind(asset, id))
      return json({ imported: true })
    }
    default: fail(404, 'Unknown recollection action')
  }
}
