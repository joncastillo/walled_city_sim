import { safeReference } from './evidence.js'

const shot = /^(?:\/api\/contribute\/shot\/)?([a-f0-9]{64})$/
const upload = /^[a-f0-9]{32}\.(?:jpg|png|webp)$/
const scope = `from contributions x join tasks t on t.id=x.task join contributors c on c.id=x.contributor
  where x.kind='token' and x.state in ('accepted','rejected') and x.private=0 and c.blocked=0`
const reviewed = `with reviewed as (
  select x.id,x.at,x.state,x.outcome,x.contributor,x.text,x.place,x.before_score,x.result_score,x.model,
    coalesce(x.previous,t.previous) before, coalesce(x.current,x.completed) after,
    t.title,t.kind,t.object_key,c.name username,
    case when t.source like 'board:%' then substr(t.source,7)
         when t.source like 'task:%' then substr(t.source,6)
         else coalesce(nullif(t.object_key,''),t.id) end object
  ${scope}
)`
const previewUrl = (id, side) => '/api/contribute/community/preview?id=' + encodeURIComponent(id) + '&side=' + side
const visibleResult = (row, who) => row.contributor === who.id || (row.state === 'accepted' && row.outcome !== 'no-update')
const image = value => upload.test(value || '') || shot.test(value || '')
const limit = (s, fallback, maximum) => /^\d+$/.test(s || '') ? Math.max(1, Math.min(maximum, Number(s))) : fallback
const offset = s => Math.max(0, Math.min(100000, Number.parseInt(s, 10) || 0))
const field = (url, key) => (url.searchParams.get(key) || '').trim().slice(0, 180)
const PAGE_HISTORY = 8

async function board(env) {
  const snapshot = await env.FILES.get('work/board.json')
  const data = snapshot ? await new Response(snapshot.body).json() : {}
  return new Map([...(data.tasks || []), ...(data.items || [])].map(item => [item.key, item]))
}

function generations(rows, who, mark) {
  return rows.map(row => ({
    id: row.id, at: row.at, username: row.username, model: row.model,
    before: image(row.before) ? previewUrl(row.id, 'before') : null,
    after: visibleResult(row, who) && image(row.after) ? previewUrl(row.id, 'after') : null,
    before_score: row.before_score ?? mark(row.text, 'checked'),
    score: row.result_score ?? mark(row.text, 'score'),
    not_kept: row.state === 'rejected' || row.outcome === 'no-update',
    details: row.state === 'accepted' || row.contributor === who.id ? row.text : null,
  }))
}

export async function community(request, env, who, mark, json, fail) {
  const url = new URL(request.url), object = field(url, 'object'), from = offset(url.searchParams.get('from'))
  if (url.pathname.endsWith('/preview')) {
    const side = field(url, 'side')
    if (side !== 'before' && side !== 'after') fail(404, 'Preview unavailable')
    const row = await env.DB.prepare(reviewed + ' select * from reviewed where id=?').bind(field(url, 'id')).first()
    if (!row || (side === 'after' && !visibleResult(row, who))) fail(404, 'Preview unavailable')
    const value = row[side]
    const named = shot.exec(value || '')
    const key = named ? 'work/shot/' + named[1] : upload.test(value || '') ? value : null
    if (!key) fail(404, 'Preview unavailable')
    // Reference uploads and their hashes must never be served as comparison screenshots.
    const digest = (named ? named[1] : key).slice(0, 32)
    const photo = await env.DB.prepare("select 1 from contributions where kind='photo' and image in (?,?,?) limit 1")
      .bind(digest + '.jpg', digest + '.png', digest + '.webp').first()
    if (photo) fail(404, 'Preview unavailable')
    const picture = await env.FILES.get(key)
    if (!picture) fail(404, 'Preview unavailable')
    const type = key.endsWith('.png') ? 'image/png' : key.endsWith('.webp') ? 'image/webp' : 'image/jpeg'
    return new Response(picture.body, { headers: { 'content-type': type, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } })
  }
  if (url.pathname.endsWith('/history')) {
    if (!object) fail(400, 'Choose an object')
    const { results } = await env.DB.prepare(reviewed + `
      select * from reviewed where object=? order by at desc,id desc limit ? offset ?`)
      .bind(object, PAGE_HISTORY + 1, from).all()
    return json({ generations: generations(results.slice(0, PAGE_HISTORY), who, mark), more: results.length > PAGE_HISTORY }, 200, 'private, no-store')
  }

  const size = limit(url.searchParams.get('limit'), 10, 100)
  const username = field(url, 'username'), metadata = field(url, 'metadata').split(/\s+/).filter(Boolean).slice(0, 8)
  const catalogue = await board(env)
  const described = [...catalogue].map(([key, item]) => [key, [item.title, item.group, item.note, item.status].filter(Boolean).join(' ').toLowerCase()])
  const conditions = metadata.map(() => `(instr(lower(title || ' ' || kind || ' ' || object || ' ' ||
    coalesce(place,'') || ' ' ||
    case when state='accepted' or contributor=? then coalesce(text,'') else '' end), lower(?))>0
    or object in (select value from json_each(?)))`)
  const search = metadata.length ? ' and ' + conditions.join(' and ') : ''
  const { results } = await env.DB.prepare(reviewed + `, matched as (
    select *,max(result_score) over (partition by object) top_score,
      row_number() over(partition by object order by at desc,id desc) position
    from reviewed where instr(lower(username),lower(?))>0${search}
  )
  select object,title,kind,place,top_score,at from matched where position=1
  order by top_score desc, at desc, object limit ? offset ?`)
    .bind(username, ...metadata.flatMap(word => [who.id, word,
      JSON.stringify(described.filter(([, detail]) => detail.includes(word.toLowerCase())).map(([key]) => key))]), size + 1, from).all()
  const page = results.slice(0, size)
  const { results: versions } = await env.DB.prepare(reviewed + `, ranked as (
    select *, row_number() over(partition by object order by at desc,id desc) position
    from reviewed where object in (select value from json_each(?))
  ) select * from ranked where position<=? order by object,position`)
    .bind(JSON.stringify(page.map(row => row.object)), PAGE_HISTORY + 1).all()
  const grouped = new Map()
  for (const row of versions) {
    if (!grouped.has(row.object)) grouped.set(row.object, [])
    grouped.get(row.object).push(row)
  }
  return json({ rows: page.map(row => {
    const item = catalogue.get(row.object), history = grouped.get(row.object) || []
    return {
      key: row.object, title: item?.title || row.title, kind: row.kind, place: row.place || item?.group || null,
      metadata: item?.note || null, status: item?.status || null, best_score: row.top_score,
      references: (item?.refs || []).map(safeReference).filter(Boolean),
      private_references: Math.max(0, Number(item?.private_ref_count) || 0) || (item?.refs || []).filter(ref => ref.private).length,
      generations: generations(history.slice(0, PAGE_HISTORY), who, mark), earlier: history.length > PAGE_HISTORY,
    }
  }), more: results.length > size, limit: size }, 200, 'private, no-store')
}
