// The Scoring tab: every component that carries a score or pictures, whether it has been accepted, and its generations.
// A component is accepted only when the ledger calls it Verified or Done; a self-score never accepts anything.
import extra from './scoring.json'

const logs = Object.values(import.meta.glob('./objects/*.json', { eager: true, import: 'default' }))

function components(checklist, scores, notes) {
  const all = new Map()
  const get = (key, fields) => {
    if (!all.has(key)) all.set(key, { key, generations: [], ...fields })
    return all.get(key)
  }
  for (const item of checklist) {
    if (item.state === 'Superseded' || /^Q\d/.test(item.key)) continue
    get(item.key, { name: item.name, state: item.state, date: item.date, result: item.result })
  }
  for (const [key, entry] of Object.entries(extra)) {
    const c = get(key, { state: entry.state || 'Provisional', date: entry.date })
    c.name = entry.name
    c.note = entry.note
    c.generations.push(...entry.generations)
  }
  // Pictures published with the progress notes belong to the IDs on their Score line.
  for (const [path, text] of Object.entries(notes).sort()) {
    const ids = text.match(/^Score: (.+)$/m)?.[1].split(',').map(id => id.trim().split(' ')[0])
    const picture = text.match(/!\[[^\]]*\]\((\/progress\/textures\/[a-z0-9-]+\.webp)\)/)?.[1]
    if (!ids || !picture) continue
    for (const id of ids) {
      const c = all.get(id)
      // The hand-made list above is complete where it exists.
      if (c && !extra[id]) c.generations.push({ image: picture, note: path.split('/').pop().slice(0, 10) })
    }
  }
  for (const c of all.values()) c.result = scores[c.key] || c.result
  // Surfaces from the texture loop, which have their own pass logs.
  for (const log of logs) {
    all.set('object-' + log.id, {
      key: log.id, name: log.object, state: log.status === 'reviewed' ? 'Visually reviewed' : 'Pending review',
      result: log.score == null ? null : { criterion: 'Texture similarity', scorer: 'Texture loop', score: log.score, max: 100 },
      generations: log.passes.filter(p => p.image).map(p => ({ image: p.image, score: p.score, note: 'Pass ' + p.n })),
    })
  }
  return [...all.values()]
}

function element(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text != null) node.textContent = text
  return node
}

function card(c, scorecard, enlarge) {
  const accepted = ['Verified', 'Done'].includes(c.state)
  const article = element('article', 'border-t border-line py-5')
  const head = element('div', 'flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1')
  const short = c.name.length > 90 ? c.name.split(/[:.;] | \(/)[0].replace(/^(.{90})\s.*$/, '$1...') : c.name
  const title = element('h3', 'm-0 text-base font-semibold', c.key + '  ' + short)
  const scored = c.result?.score != null
  const value = element('strong', 'text-xl text-amber', scored ? c.result.score + ' / ' + c.result.max : 'Not scored')
  head.append(title, value)
  const badge = element('p', 'mt-1 text-sm ' + (accepted ? 'text-amber' : 'text-muted'),
    (accepted ? 'Accepted' : 'Not accepted') + ' (' + c.state + ')')
  article.append(head, badge)
  if (c.note) article.append(element('p', 'mt-1 text-sm text-muted', c.note))
  if (scored) article.append(scorecard(c.key, c.result))
  if (c.generations.length) {
    const row = element('div', 'mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-6')
    for (const g of c.generations) {
      const label = [g.note, g.score != null ? String(g.score) : ''].filter(Boolean).join(': ')
      const figure = element('figure', 'm-0')
      const button = element('button', 'block w-full cursor-zoom-in')
      const image = element('img', 'aspect-square w-full rounded border border-line object-cover')
      image.loading = 'lazy'
      image.src = g.image
      image.alt = c.key + ' ' + (label || 'capture')
      button.append(image)
      button.onclick = () => enlarge(image.alt, [image])
      figure.append(button, element('figcaption', 'mt-1 text-xs text-muted', label))
      row.append(figure)
    }
    article.append(row)
  }
  return article
}

export function renderScoring(root, { checklist, scores, notes, scorecard, enlarge }) {
  if (root.childElementCount) return
  const all = components(checklist, scores, notes).sort((a, b) =>
    Number(b.result?.score != null) - Number(a.result?.score != null) || b.generations.length - a.generations.length || String(b.date || '').localeCompare(String(a.date || '')))
  const accepted = c => ['Verified', 'Done'].includes(c.state)
  const shown = c => c.result?.score != null || c.generations.length
  const groups = [
    ['Accepted', all.filter(c => accepted(c) && shown(c)), true],
    ['Not accepted yet', all.filter(c => !accepted(c) && shown(c)), true],
    ['No score or picture yet', all.filter(c => !shown(c)), false],
  ]
  for (const [title, items, open] of groups) {
    const group = element('details', 'mt-6')
    group.open = open
    group.append(element('summary', 'cursor-pointer font-serif text-2xl', title + ' (' + items.length + ')'))
    for (const c of items) group.append(card(c, scorecard, enlarge))
    root.append(group)
  }
}
