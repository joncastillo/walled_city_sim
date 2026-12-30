// The public build reads only the aggregate counts for approved editions.
import { wholeRating } from '../../tools/workflow/rating.js'
const media = id => id && '/__scene/' + id
function el(tag, text, classes = '') {
  const item = document.createElement(tag)
  item.className = classes
  if (text != null) item.textContent = text
  return item
}

function totals(c) {
  const grid = el('div', null, 'grid grid-cols-2 gap-2 my-4 md:grid-cols-3')
  for (const [label, n, total] of [
    ['Inspection passes', c.inspected, c.applicable], ['Photos saturated', c.saturated, c.photos],
    ['Cutouts processed', c.processed, c.cutouts], ['Objects refined', c.refined, c.objects],
    ['Mean checker score ('+ c.graded +' graded)', c.quality, 100], ['Independent acceptance', c.accepted, c.objects],
  ]) {
    const tile = el('div', null, 'rounded border border-line bg-panel p-3')
    tile.append(el('div', label, 'text-xs text-muted'), el('strong', total && n != null ? n + ' / ' + total : 'N/A', 'text-xl'))
    grid.append(tile)
  }
  return grid
}

function record(row) {
  const line = el('div', null, 'border-t border-line py-3 break-words text-sm')
  line.append(el('strong', row.id || row.cutout), el('span', '  ' + [row.description, row.status, row.reason,
    row.next_action, row.maker, row.note, row.agent, row.blocker, row.test, row.origin, row.cutout, row.character, row.checker, row.kind === "scores" ? row.source : null, row.kind === 'objects' ? null : wholeRating(row.score), row.detail].filter(v => v != null).join(' / ')))
  if (row.created) line.append(el('time', row.created + ' UTC', 'block text-xs text-muted'))
  if (row.kind === 'run_views') {
    line.append(el('div', [row.run, row.owners, row.accepted ? "Acceptance recorded" : "Acceptance pending", row.agent && 'Working / ' + row.agent].filter(Boolean).join(' / '), 'text-muted'))
    const metrics = el('div', null, 'grid grid-cols-3 gap-2 my-2')
    for (const [label,value] of [['Latest', row.latest], ['Current best', row.best], ['Integrated', row.integrated]]) {
      const tile = el('div', label, 'rounded bg-panel p-2 text-xs')
      tile.append(el('strong', wholeRating(value) ?? '--', 'block text-lg text-amber'))
      metrics.append(tile)
    }
    line.append(metrics, el('div', 'Reference / latest attempt / retained', 'text-xs text-muted'))
  }
  if (row.kind === 'integrated')
    line.append(el('div', [row.valid ? 'Merged' : 'Superseded', row.revision,
      row.draws + ' draws', row.triangles + ' triangles'].join(' / '), 'text-muted'))
  if (row.kind === 'benchmarks') {
    line.append(el('div', [row.platform, row.build, row.route, row.device, row.created].join(' / ')))
    line.append(el('strong', row.fps + ' FPS / p50 ' + row.p50 + ' ms / p95 ' + row.p95 +
      ' ms / worst ' + row.worst + ' ms', row.status === 'passed' ? 'text-emerald-300' : 'text-amber'))
  }
  if (row.kind === 'color_findings')
    line.append(el('div', row.cutout + ' / previous best ' + (wholeRating(row.best) ?? '--') + ' / ' + row.created, 'text-amber'))
  if (row.kind === 'escalations') {
    line.append(el('div', row.cutout + ' / ' + row.strategy + ' / best ' +
      (wholeRating(row.best) ?? '--') + ' / trial ' + (wholeRating(row.result) ?? 'pending'), 'text-amber'))
  }
  if (row.grades) line.append(el('div', Object.entries(JSON.parse(row.grades))
    .map(([name, grade]) => name + ' ' + grade + '/100').join(' / '), 'text-muted'))
  if (row.kind === 'objects') {
    const metrics = el('div', null, 'mt-2 flex flex-wrap gap-2 text-xs')
    for (const text of [
      'Checker ' + (wholeRating(row.score) ?? '--') + ' / 100',
      row.processed + ' / ' + row.views + ' cutouts processed',
      row.tries + ' checks',
      row.views === 1 ? row.dry + ' without improvement' : null,
    ]) if (text) metrics.append(el('span', text, 'rounded bg-panel px-2 py-1 text-amber'))
    line.append(metrics)
    if (row.views > 1) {
      const counts = el('details')
      counts.append(el('summary', 'Checks without improvement by cutout'))
      for (const [cutout, n] of Object.entries(row.dry_by_cutout)) counts.append(el('div', cutout + ' / ' + n))
      line.append(counts)
    }
  }
  if (row.vision_description) line.append(el('div', 'Vision / ' + row.vision_description, 'text-muted'))
  if (row.picture_text) {
    const info = el('details')
    info.append(el('summary', 'Text in this picture'), el('div', row.picture_text, 'whitespace-pre-line break-words text-muted'))
    line.append(info)
  }
  if (row.url) {
    const link = el('a', row.url, 'block text-amber')
    link.href = row.url
    line.append(link)
  }
  if (row.origin && 'inspected' in row)
    line.append(el('div', row.inspected + '/' + row.applicable + ' passes / ' + (row.notes || 'No inspection notes')))
  const strip = el('div', null, 'flex flex-wrap gap-2')
  const cast = row.kind === 'cast_rounds' ? JSON.parse(row.evidence) : null
  const pictures = cast ? Object.values(cast) : row.kind === 'run_views' ? [row.reference, row.render, row.baseline]
    : [row.baseline, row.before, row.reference, row.preview || row.render || row.asset]
  for (const id of pictures.filter(Boolean)) {
    const preview = el(row.kind === 'audio' ? 'audio' : (row.kind === 'motions' || cast?.motion === id) ? 'video' : 'img', null, 'max-w-full max-h-48')
    preview.controls = true
    preview.loading = 'lazy'
    preview.preload = 'none'
    preview.src = media(id)
    preview.alt = row.description || row.id
    if (cast) {
      const figure = el('figure')
      figure.append(preview, el('figcaption', Object.keys(cast).find(k => cast[k] === id)))
      strip.append(figure)
    } else strip.append(preview)
  }
  line.append(strip)
  return line
}

export function workflowPanel(panel, data, json, display) {
  panel.replaceChildren(totals(data.counts))
  if (!display) return
  if (import.meta.env.DEV) {
    const tools = el('nav', null, 'flex flex-wrap gap-4 mt-3 text-amber text-sm')
    tools.setAttribute('aria-label', 'Private review tools')
    for (const [name, path] of [['Reference images', 'references'], ['Object review', 'object-review']]) {
      const link = el('a', name, 'underline')
      link.href = '/tools/' + path + '/'
      tools.append(link)
    }
    panel.append(tools)
  }
  const controls = el('div', null, 'flex flex-wrap gap-2 my-4')
  const body = el('div')
  panel.append(el('p', 'Project spend $' + data.spent.toFixed(2) + ' / ' +
    (data.settings.spending_limit || 'no cap') + '   |   ' + data.counts.stalled + ' stalled cutouts', 'text-sm text-amber'), controls, body)
  const settings = el('details')
  settings.append(el('summary', 'Scene settings'), el('pre', JSON.stringify({ ...data.settings, refine:data.refine_settings }, null, 2), 'overflow-auto text-xs'))
  panel.append(settings)
  const categories = { run_views:'Run comparisons', actions:'Run activity', cast_rounds:'Character checks', integrated:'Merged reviews', agents:'Agents', tasks:'Tasks and blockers', runs:'Runs', photos:'Research and refinement evidence',
    objects:'Objects', pending_checks:'Awaiting checker', benchmarks:'Route performance', color_findings:'Scene color history', escalations:'Refinement trials', scores:'Score history', reviews:'Reviews', characters:'Characters', motions:'Motion previews',
    audio:'Audio', lighting:'Lighting', progress:'Activity', cutouts:'Cutouts' }
  const stages = { run_views:'refine', cast_rounds:'characters', integrated:'refine', photos:'research', objects:'cutouts|refine', characters:'characters', motions:'motion', audio:'audio', lighting:'lighting',
    pending_checks:'refine', benchmarks:'optimize', color_findings:'refine', escalations:'refine', scores:'refine', cutouts:'cutouts|refine' }
  const rows = Object.keys(categories).flatMap(kind => (data[kind] || []).map(r => ({
    workflow:kind === 'photos' ? r.origin : stages[kind], ...r, kind, source:r.kind,
    run:kind === 'runs' ? r.id : r.run,
    status:kind === 'photos' ? r.saturated ? 'saturated' : r.inspected ? 'inspected' : 'pending' : r.status,
    agent:kind === 'agents' ? r.id : r.worker || r.agent || (kind === 'run_views' ? null : r.maker), object:kind === 'objects' ? r.id : r.object || r.target || r.objects,
  })))
  const filters = {}
  async function refresh() {
    const saved = Object.entries(filters).map(([field, select]) => [field, select.value])
    const next = await json('/__scene/report?scene=' + encodeURIComponent(filters.scene.value))
    if (next) {
      workflowPanel(panel, next, json, display)
      for (const [field,value] of saved) {
        const control = panel.querySelector('select[aria-label="' + field + '"]')
        if (control && [...control.options].some(o => o.value === value)) control.value = value
      }
      panel.querySelector('select[aria-label="run"]').onchange()
    }
  }
  for (const field of ['scene','run','workflow','agent','origin','status','object']) {
    const select = el('select', null, 'max-w-full rounded border border-line bg-panel p-2 text-sm')
    select.setAttribute('aria-label', field)
    const values = field === 'scene' ? data.scenes : [...new Set(rows.flatMap(row => String(row[field] ?? '').split('|')).filter(Boolean))].sort()
    if (field !== 'scene') select.add(new Option('All / ' + field, ''))
    for (const value of values) select.add(new Option(value, value))
    if (field === 'scene') select.value = data.scene
    select.onchange = field === 'scene' ? refresh : draw
    filters[field] = select
    controls.append(select)
  }
  const reload = el('button', 'Refresh', 'text-amber')
  reload.onclick = refresh
  controls.append(reload)
  function draw() {
    body.replaceChildren()
    const visible = rows.filter(r => Object.entries(filters).every(([key, select]) =>
      key === 'scene' || !select.value || String(r[key] ?? '').split('|').includes(select.value)))
    for (const [kind,label] of Object.entries(categories)) {
      const items = visible.filter(row => row.kind === kind)
      if (!items.length || kind === 'cutouts') continue
      const section = el('details', null, 'py-2 border-b border-line')
      section.append(el('summary', label + ' (' + items.length + ')', 'cursor-pointer'))
      section.ontoggle = () => {
        if (section.open && section.childElementCount === 1) section.append(...items.map(record))
      }
      if (filters.run.value && ['run_views','actions','cast_rounds'].includes(kind)) section.open = true
      body.append(section)
    }
    const studies = visible.filter(r => r.kind === 'cutouts' && !r.people).map(c => ({
      ...JSON.parse(c.legacy || '{}'), ...c, box:JSON.parse(c.box), object:c.description, state:c.status,
      photo:media(c.reference), sample:media(c.candidate || c.sample), cutout:media(c.asset), stale:false, grader:null, score:null,
      saturated:data.photos.find(p => p.id === c.photo)?.saturated, working:Boolean(c.worker),
    }))
    display({ studies, refine_settings:data.refine_settings })
  }
  draw()
}
