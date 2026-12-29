import { $, call, count, make } from './contributor.js'
import { portrait } from './portrait.js'
import { openPerson } from './person-card.js'
import './leaderboard.css'

const groups = document.querySelectorAll('#leaderboard [data-audience]')
const metric = $('leader-by'), period = $('leader-period'), rows = $('leader-rows')
const status = $('leader-status'), retry = $('leader-retry'), more = $('leader-more')
const measures = {
  tokens: { value: row => row.tokens, unit: 'AI token' },
  tasks: { value: row => row.tasks, unit: 'task' },
  help: { value: row => row.photos + row.notes, unit: 'photo or report', plural: 'photos and reports' },
}
let audience = 'people', request, results = [], visible = 5

function render() {
  const measure = measures[metric.value]
  const list = results.slice(0, visible)
  let rank = 0, last = null
  rows.replaceChildren(...list.map((person, index) => {
    const total = measure.value(person)
    if (total !== last) rank = index + 1
    last = total
    const name = person.shown || person.name
    const item = make('li'), link = make('button', 'leader-row')
    const number = make('span', 'leader-rank', count(rank))
    number.dataset.rank = rank
    number.setAttribute('aria-label', 'Rank ' + rank)
    const label = make('span', 'leader-name', name)
    label.title = name
    const units = total === 1 ? measure.unit : measure.plural || measure.unit + 's'
    const score = make('span', 'leader-score', count(total))
    score.append(make('span', '', units))
    link.type = 'button'
    link.onclick = () => openPerson(person.name)
    link.append(number, portrait(person.pic, 36), label, score)
    item.append(link)
    return item
  }))
  more.hidden = list.length >= results.length
  more.textContent = 'Show ' + Math.min(10, results.length - list.length) + ' more'
  const when = period.value === 'all' ? '' : ' (UTC)'
  status.textContent = results.length
    ? 'Showing ' + list.length + ' of ' + (results.length === 50 ? 'the top ' : '') + results.length + when + '. Select a name to see their work.'
    : 'No ' + metric.selectedOptions[0].textContent.toLowerCase() + ' for this group and period' + when + '.'
}

async function load() {
  request?.abort()
  const controller = request = new AbortController()
  const params = new URLSearchParams({ period: period.value, by: metric.value, audience })
  retry.hidden = more.hidden = true
  rows.replaceChildren()
  status.textContent = 'Loading rankings...'
  try {
    const result = await call('board?' + params, { signal: controller.signal })
    if (controller !== request) return
    results = result.rows
    visible = 5
    render()
  } catch {
    if (controller !== request) return
    status.textContent = 'Rankings are temporarily unavailable.'
    retry.hidden = false
  }
}

for (const button of groups) button.onclick = () => {
  if (audience === button.dataset.audience) return
  audience = button.dataset.audience
  for (const other of groups) other.setAttribute('aria-pressed', String(other === button))
  load()
}
more.onclick = () => {
  const first = visible
  visible += 10
  render()
  rows.children[first]?.querySelector('button').focus()
}
metric.onchange = period.onchange = retry.onclick = load
load()
