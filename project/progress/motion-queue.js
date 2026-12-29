import { $, count, make } from './contributor.js'

const labels = [
  ['waiting', 'waiting'], ['running', 'running'], ['pending', 'awaiting a check'],
  ['checking', 'being checked'], ['checked', 'checked in 24h'], ['failed', 'need attention']
]
function totals(groups) {
  return labels.map(([key, text]) => {
    const n = groups.reduce((t, group) => t + group[key], 0)
    return n ? count(n) + ' ' + (key === 'failed' && n === 1 ? 'needs attention' : text) : ''
  }).filter(Boolean)
}

export function drawMotions(groups = [], typed = []) {
  const box = $('motion-work')
  box.hidden = !groups.length
  if (!groups.length) return
  const matches = groups.filter(g => {
    const words = ('motion cpu ' + g.title + ' ' + totals([g]).join(' ')).toLowerCase()
    return typed.every(word => words.includes(word))
  })
  $('motion-count').replaceChildren(...totals(groups).map(text => make('span', 'rounded bg-panel px-2 py-1', text)))
  const list = $('motion-rows')
  const items = matches.map(group => {
    const line = make('li', 'flex flex-wrap justify-between gap-x-3 gap-y-1 py-2')
    const values = make('span', 'flex flex-wrap gap-x-3 tabular-nums text-muted')
    values.append(...totals([group]).map(text => make('span', '', text)))
    line.append(make('span', 'text-ivory', group.title), values)
    return line
  })
  list.replaceChildren(...(items.length ? items : [make('li', 'py-2 text-muted', 'No motion matches this search.')]))
  if (typed.length && matches.length) box.open = true
}
