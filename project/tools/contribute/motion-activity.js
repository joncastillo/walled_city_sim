// The public dashboard counts each walk once, from request through numerical
// check. Never return a job name, owner input, lease, worker or private score.
const categories = [
  ['mei-mum-', 'Mum at home'],
  ['mei-', 'Mei and the provisions shop'],
  ['mum-', 'Mum at home'],
  ['keung-', 'Uncle Keung'],
  ['salon-', 'Barber shop'],
  ['street-', 'Street life'],
  ['market-', 'Market stalls'],
  ['north-', 'North shops'],
  ['clinic-', 'Clinic'],
  ['operating-', 'Operating room'],
  ['dumpling-', 'Dumpling workshop'],
  ['brush', 'Brush workshop'],
  ['altar-', 'Altar room'],
  ['wrapping-', 'Sweet wrappers'],
  ['noodle-', 'Noodle workshop'],
  ['cycle-', 'Cycle repair'],
  ['lane-', 'Kwong Ming Street'],
  ['packing-', 'Packing workshop'],
  ['passage-', 'South passage'],
  ['home-roof-', 'Roof play'],
  ['metal-', 'Metal workshop'],
  ['butcher-', 'Butchers'],
  ['family-home-', 'Family flat']
]
const originals = new Set(['toCandle', 'toShelfA', 'toShelfB', 'toBack'])
function label(name) {
  if (originals.has(name)) return 'Uncle Keung'
  return categories.find(([prefix]) => name.startsWith(prefix))?.[1] ?? 'Other residents'
}

function phase(row, now) {
  const { motion, check, walking, baking } = row
  if (motion === 'failed' || check === 'failed') return 'failed'
  if (motion !== 'done') return motion === 'claimed' && walking > now ? 'running' : 'waiting'
  if (check === 'done') return 'checked'
  return check === 'claimed' && baking > now ? 'checking' : 'pending'
}

export async function motionActivity(env, now) {
  const since = new Date(Date.parse(now) - 86400000).toISOString()
  // Each check has exactly one parent, indexed by primary key. Ignore closed
  // work after a day, so the list doesn't grow with the archive.
  const { results } = await env.DB.prepare(`select m.name,m.state motion,m.lease_until walking,
    b.state as "check",b.lease_until baking from cpu_tasks b join cpu_tasks m on m.id=b.parent
    where b.recipe='bake-walk' and m.recipe='soma-walk'
    and (b.state not in ('done','failed') or b.updated>=?)
    and (m.state!='failed' or m.updated>=?)`).bind(since, since).all()
  const groups = new Map()
  for (const row of results) {
    const title = label(row.name)
    if (!groups.has(title)) groups.set(title, { title, waiting: 0, running: 0, pending: 0, checking: 0, checked: 0, failed: 0 })
    groups.get(title)[phase(row, now)]++
  }
  return [...groups.values()].sort((a, b) => a.title.localeCompare(b.title))
}
