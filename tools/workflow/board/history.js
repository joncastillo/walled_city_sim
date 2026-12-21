export const groups = { working:'Current', open:'Pending', blocked:'Blocked', done:'Completed' }

export function archive(checklist, studies) {
  const status = { Working:'working', Blocked:'blocked', Defective:'blocked', Verified:'done', Done:'done' }
  const events = checklist.filter(r => r.state !== 'Superseded' && /^\d{4}-\d\d-\d\d/.test(r.date))
    .map(r => ({ task:r.key, description:r.name, status:status[r.state] || 'open',
      day:r.date.slice(0,10), workflow:'archive', note:r.state }))
    .sort((a,b) => a.day.localeCompare(b.day))
  const photos = new Map()
  for (const row of studies) {
    if (row.photo) photos.set(row.photo, { id:row.photo, src:row.photo, description:row.photoName })
  }
  return { events, photos:[...photos.values()], links:[] }
}

export function history(data, workflow = '') {
  const events = data.events.filter(e => !workflow || e.workflow === workflow)
  const tasks = new Set(events.map(e => e.task))
  const links = data.links.filter(l => tasks.has(l.task))
  const days = new Map()
  function add(day, key, value) {
    if (!day) return
    if (!days.has(day)) days.set(day, { day, tasks:new Set(), photos:new Set() })
    days.get(day)[key].add(value)
  }
  for (const e of events) add(e.day, 'tasks', e.task)
  for (const l of links) add(l.day, 'photos', l.photo)
  if (!workflow) for (const p of data.photos) add(p.day, 'photos', p.id)
  const dates = [...days.values()].sort((a,b) => a.day.localeCompare(b.day))
  return { dates, at(day) {
    const latest = new Map()
    for (const e of events) if (e.day <= day) latest.set(e.task,e)
    const results = new Map()
    for (const r of data.results || []) {
      if (r.day <= day) results.set(r.task,r)
    }
    const buckets = Object.fromEntries(Object.keys(groups).map(k => [k,[]]))
    const attached = new Map()
    for (const link of links) {
      if (link.day > day) continue
      if (!attached.has(link.photo)) attached.set(link.photo, new Set())
      attached.get(link.photo).add(link.task)
    }
    const active = days.get(day)
    const photos = data.photos.filter(p => workflow ? attached.has(p.id) :
      !p.day || p.day <= day || attached.has(p.id)).map(p => {
      const related = [...(attached.get(p.id) || [])].map(id => latest.get(id)).filter(Boolean)
      const featured = active?.photos.has(p.id) || related.some(e => e.day === day)
      return { ...p, related, featured }
    }).sort((a,b) => Number(b.featured) - Number(a.featured))
    for (const e of [...latest.values()].reverse()) {
      const key = e.status === 'stalled' ? 'blocked' : e.status
      const group = Object.hasOwn(buckets,key) ? buckets[key] : buckets.open
      group.push(e)
    }
    for (const rows of Object.values(buckets)) rows.sort((a,b) => b.day.localeCompare(a.day))
    return { buckets, total:latest.size, photos, active, results }
  } }
}
