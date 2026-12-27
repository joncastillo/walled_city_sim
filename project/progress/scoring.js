import { renderStudies } from './studies'
import { wholeRating } from '../../tools/workflow/rating.js'
import './feedback'

// The ledger owns acceptance. A generation or diagnostic score never grants it.
export function scoringRows({ checklist, scores, logs, captures, generations }) {
  const rows = new Map(checklist.map(item => [item.key, { ...item, images: [] }]))
  function entry(key, name) {
    if (!rows.has(key)) rows.set(key, { key, name, state: 'Unreviewed', images: [] })
    return rows.get(key)
  }
  for (const [key, score] of Object.entries(scores)) {
    const row = entry(key, score.criterion)
    if (!row.accepted) row.result = score
  }
  for (const [key, record] of Object.entries(generations)) {
    const row = entry(key, record.name)
    row.name = record.name || row.name
    row.note = record.note
    row.date ||= record.date
    if (row.state === 'Unreviewed') row.state = record.state || 'Provisional'
    for (const [i, pass] of record.generations.entries()) {
      row.images.push({ image: pass.image, label: pass.note || 'Pass ' + (i + 1),
        score: pass.score, max: pass.max || row.result?.max || 100 })
    }
  }
  for (const log of logs) {
    const row = entry(log.key || log.id, log.object)
    for (const pass of log.passes) {
      row.images.push({
        image: pass.image, note: pass.note, label: 'Pass ' + pass.n,
        score: pass.score, max: pass.max || 100,
      })
    }
  }
  for (const capture of captures) {
    if (!generations[capture.key]?.generations.length) entry(capture.key, capture.label).images.push(capture)
  }
  for (const row of rows.values()) {
    row.images = row.images.filter((item, i, all) =>
      /^\/progress\/textures\/[a-z0-9-]+\.webp$/.test(item.image) &&
      all.findIndex(other => other.image === item.image) === i)
    row.legacy = row.state === 'Recheck' && !scores[row.key]
    row.check = !row.accepted && (row.result?.kind === 'check' || row.state === 'Done')
    row.scored = !row.legacy && row.result?.score != null
  }
  // Newest score first, then the unscored records, newest first.
  const when = row => String(row.result?.date || row.date || '')
  return [...rows.values()].sort((a, b) =>
    Number(b.scored) - Number(a.scored) || when(b).localeCompare(when(a)) || b.images.length - a.images.length)
}

function node(tag, classes, text) {
  const el = document.createElement(tag)
  el.className = classes
  if (text != null) el.textContent = text
  return el
}

function gallery(row, enlarge) {
  const strip = node('div', 'mt-3 flex flex-wrap gap-3')
  for (const pass of row.images) {
    const figure = node('figure', 'w-[calc(50%-0.4rem)] sm:w-40')
    const button = node('button', 'zoom border border-line hover:border-amber')
    const img = new Image()
    img.loading = 'lazy'
    img.src = pass.image
    img.alt = [row.key, pass.label, pass.note].filter(Boolean).join(' / ')
    button.onclick = () => enlarge(img.alt, [img])
    button.append(img)
    const rating = wholeRating(pass.score, pass.max)
    const caption = pass.label + (rating == null ? '' : ' (' + rating + '/100)')
    figure.append(button, node('figcaption', 'text-xs', caption))
    strip.append(figure)
  }
  return strip
}

export function prepareStudyArchive(enlarge) {
  const archive = document.getElementById('study-disclosure')
  archive.ontoggle = () => {
    if (!archive.open) return
    archive.ontoggle = null
    renderStudies(document.getElementById('study-board'), enlarge)
  }
}

export function renderScoring(data, scorecard, enlarge) {
  const rows = scoringRows(data)
  const get = id => document.getElementById(id)
  const list = get('score-list'), search = get('score-search'), filter = get('score-filter')
  const match = {
    all: () => true, images: row => row.images.length > 0, scored: row => row.scored,
    accepted: row => row.accepted, open: row => !row.accepted && !row.check,
    missing: row => !row.scored, legacy: row => row.legacy,
  }
  for (const [label, count] of [
    ['Records', rows.length],
    ['Scored', rows.filter(match.scored).length],
    ['Accepted', rows.filter(match.accepted).length],
  ]) {
    const tile = node('div', '', label)
    tile.append(node('strong', '', count))
    get('score-totals').append(tile)
  }

  function render() {
    const q = search.value.trim().toLowerCase()
    const shown = rows.filter(row => match[filter.value](row) &&
      [row.key, row.name, row.state, row.result?.criterion, row.result?.scorer].join(' ').toLowerCase().includes(q))
    get('score-count').textContent = shown.length
      ? shown.length + ' of ' + rows.length + ' shown. Select a thumbnail for the full image.'
      : 'No matching records. Try another search or filter.'
    list.replaceChildren()
    for (const row of shown) {
      const item = node('details', 'py-3')
      item.dataset.key = row.key
      item.append(node('summary', 'cursor-pointer text-base font-medium', row.name))
      const head = node('div', 'flex flex-wrap items-center gap-2 text-xs')
      const decision = row.accepted ? 'Accepted' : row.check ? 'Check only' : 'Not accepted yet'
      head.append(node('b', 'text-amber', row.key),
        node('span', row.accepted ? 'rounded bg-emerald-900 px-2 py-1 text-emerald-100' : 'rounded bg-panel px-2 py-1 text-ivory', decision),
        node('span', 'text-muted', row.state),
        node('span', 'ml-auto text-muted', row.date))
      const result = scorecard(row.key, row.result)
      if (row.legacy) result.prepend(node('div', 'mb-1 text-xs text-amber', 'Historical only / No current score'))
      if (!row.result) result.classList.add('lg:text-right')
      item.ontoggle = () => {
        if (!item.open) return
        item.ontoggle = null
        item.append(head, result)
        if (row.note) item.append(node('p', 'mt-1 text-sm text-muted', row.note))
        if (row.images.length) item.append(gallery(row, enlarge))
      }
      list.append(item)
    }
  }
  search.oninput = filter.onchange = render
  render()
}
