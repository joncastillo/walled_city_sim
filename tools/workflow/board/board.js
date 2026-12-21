import './board.css'
import { groups, history } from './history.js'

function el(tag, cls, text) {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text != null) node.textContent = text
  return node
}
function button(text, label, action) {
  const b = el('button', '', text)
  b.type = 'button'
  b.title = label
  b.setAttribute('aria-label', label)
  b.onclick = action
  return b
}
function select(label, choices, value, change) {
  const s = el('select')
  s.setAttribute('aria-label',label)
  for (const [k,v] of choices) s.add(new Option(v,k))
  s.value = value
  s.onchange = () => change(s.value)
  return s
}
const format = day => new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB',
  { day:'numeric', month:'short', year:'numeric', timeZone:'UTC' })

async function json(path) {
  try {
    const r = await fetch(path,{cache:'no-store'})
    return r.ok ? await r.json() : null
  } catch { return null }
}

export async function mountBoard(root, { scene, fallback, enlarge }) {
  root.classList.add('day-board')
  let data, source, selected, workflow = ''
  async function refresh() {
    const live = import.meta.env.DEV && await json('/__scene/daily?scene=' + encodeURIComponent(scene))
    if (live && (live.events.length || Object.keys(live.brief).length || live.photos.some(p => p.day) || !fallback)) {
      data = live
      source = 'Private / UTC'
    } else {
      const saved = await json('/progress/daily-' + encodeURIComponent(scene) + '.json')
      data = saved || await fallback?.() || { events:[], photos:[], links:[] }
      if (live) data.indexing = live.indexing
      source = saved ? 'Published / UTC' : fallback ? 'Archive' : 'No published data'
    }
    workflow = data.events.some(e => e.workflow === workflow) ? workflow : ''
    draw()
  }
  function choose(day) {
    selected = day
    draw()
  }
  function draw() {
    const log = history(data, workflow)
    const days = log.dates
    const day = days.some(d => d.day === selected) ? selected : days.at(-1)?.day
    const index = days.findIndex(d => d.day === day)
    const { buckets, total, photos, active, results } = log.at(day)
    const head = el('div','db-head')
    const heading = el('div')
    heading.append(el('small','',source),el('h2','','Daily progress'))
    if (data.brief) {
      const { location, year, accuracy } = data.brief
      heading.append(el('div','db-place',[location,year,accuracy].filter(v => v != null).join(' / ')))
    }
    head.append(heading)
    const workflows = [...new Set(data.events.map(e => e.workflow))]
    if (workflows.length > 1) head.append(select('Workflow', [['','All workflows'],...workflows.map(w => [w,w])],
      workflow, w => { workflow = w; choose(null) }))
    if (days.length) {
      const prev = button('<','Previous day with activity',() => choose(days[index-1].day))
      const next = button('>','Next day with activity',() => choose(days[index+1].day))
      prev.disabled = index < 1
      next.disabled = index === days.length - 1
      const nav = el('div','db-nav')
      nav.append(prev,select('Report date',days.map(d => [d.day,format(d.day)]).reverse(),day,choose),next)
      head.append(nav)
    }
    head.append(button('Refresh','Reload daily progress',refresh))
    root.replaceChildren(head)
    if (data.indexing && Object.keys(data.indexing).length) {
      const queue = el('details','db-index')
      const summary = el('summary','','Shared index')
      for (const [kind,stats] of Object.entries(data.indexing)) {
        const total = stats.ready + stats.pending + stats.working + stats.retrying + stats.failed
        const label = el('label','',kind + ' ' + stats.ready + '/' + total)
        const bar = el('progress')
        bar.max = total
        bar.value = stats.ready
        label.append(bar)
        summary.append(label)
        queue.append(el('div','',kind + ' / ' + stats.pending + ' pending / ' + stats.working +
          ' active / ' + stats.retrying + ' retrying / ' + stats.failed + ' failed ' + (stats.error || '')))
      }
      queue.prepend(summary)
      root.append(queue)
    }
    const elements = data.brief?.elements
    if (Array.isArray(elements) && elements.length) {
      const brief = el('details','db-brief')
      brief.append(el('summary','','Requested elements (' + elements.length + ')'))
      for (const item of elements.filter(e => e?.name)) brief.append(el('span','',item.name + ' / ' + item.basis))
      root.append(brief)
    }
    if (!days.length) root.append(el('p','','No dated work yet.'))
    const grid = el('div','db-grid')
    if (days.length) {
      const overview = el('div','db-overview')
      const ring = el('div','db-ring')
      let end = 0
      const stops = Object.keys(groups).map(k => {
        const start = end
        end += buckets[k].length / (total || 1) * 100
        return 'var(--db-' + k + ') ' + start + '% ' + end + '%'
      })
      if (total) ring.style.background = 'conic-gradient(' + stops.join(',') + ')'
      const center = el('div')
      center.append(el('strong','',total),el('small','','Tasks'))
      ring.append(center)
      const plot = el('div','db-plot')
      const size = root.clientWidth && root.clientWidth < 580 ? 5 : 14
      const start = Math.max(0,Math.min(index - Math.floor(size/2),days.length - size))
      const windowDays = days.slice(start,start + size)
      const peak = Math.max(1,...windowDays.map(d => d.tasks.size + d.photos.size))
      const bars = el('div','db-bars')
      for (const d of windowDays) {
        const b = button('',format(d.day) + ' / ' + d.tasks.size + ' tasks / ' + d.photos.size + ' photos',() => choose(d.day))
        b.setAttribute('aria-pressed',String(d.day === day))
        for (const set of [d.photos,d.tasks]) {
          const bar = el('i')
          bar.style.height = set.size / peak * 60 + 'px'
          b.append(bar)
        }
        b.append(el('span','',d.day.slice(-2)))
        bars.append(b)
      }
      plot.append(el('small','','Activity / ' + windowDays[0].day + ' to ' + windowDays.at(-1).day),bars)
      const key = el('div','db-key')
      key.append(el('span','',active.tasks.size + ' tasks updated'),el('span','',active.photos.size + ' photos added or linked'))
      plot.append(key)
      overview.append(ring,plot)
      root.append(overview)
      for (const [k,title] of Object.entries(groups)) {
        const col = el('section','db-col')
        col.style.setProperty('--tone','var(--db-' + k + ')')
        const h = el('h3','',title)
        h.append(el('strong','',buckets[k].length))
        col.append(h)
        if (!buckets[k].length) col.append(el('div','db-empty','None'))
        for (const task of buckets[k]) {
          const item = el('details')
          const summary = el('summary','',task.description)
          const meta = [task.note || task.workflow,task.status === 'stalled' && 'Stalled',task.agent].filter(Boolean)
          summary.append(el('small','',meta.join(' / ')))
          item.append(summary,el('div','',task.day + (task.blocker ? ' / ' + task.blocker : '')))
          const result = results.get(task.task)
          if (task.status === 'done' && result?.day === task.day) item.append(el('div','',result.detail))
          for (const p of photos.filter(p => p.related.includes(task)))
            item.append(thumbnail(p,enlarge))
          col.append(item)
        }
        grid.append(col)
      }
    }
    if (photos.length) {
      const strip = el('div','db-film')
      for (const p of photos) strip.append(thumbnail(p,enlarge))
      root.append(el('h3','db-label','References / ' + photos.length),strip)
    }
    if (days.length) root.append(grid)
  }
  await refresh()
}

function thumbnail(p,enlarge) {
  const title = p.description || 'Reference'
  const img = el('img')
  img.alt = title
  img.loading = 'lazy'
  img.src = p.src
  const b = button('',title,() => enlarge(title,[img]))
  b.className = 'db-thumb'
  b.append(img,el('span','',title))
  if (p.featured) b.append(el('small','','This day'))
  return b
}
