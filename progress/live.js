// "Work happening now" on the progress page: who is at work and the newest results of the project's rented machines.
// Both lists come from the contributor service and are public: words and scores, no pictures.
//   /api/contribute/working  who reports now, and what each machine says it is doing (report.py sends it)
//   /api/contribute/news     the newest finished tries (post_progress.py sends it)
const REFRESH_MS = 120000, SHOWN = 30
const make = (tag, classes, text) => Object.assign(document.createElement(tag), { className: classes || '', textContent: text ?? '' })
const read = url => fetch(url, { cache: 'no-store' }).then(found => found.ok ? found.json() : null).catch(() => null)
const time = at => new Date(at).toLocaleString('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

// One line for a machine: its name and what it said it is doing.
function crewLine(one, reports) {
  const said = reports.find(report => report.source === one.name)
  return make('li', '', one.name + (said && !said.done ? ': ' + said.doing + ', since ' + time(said.at) : ': between tasks'))
}

// One finished try: when, who, what, the scores and what changed.
function newsLine(row) {
  const line = make('li', 'border-t border-line pt-3')
  const scores = [row.checked != null ? 'check of the try before ' + row.checked : '', row.own != null ? 'own score ' + row.own : ''].filter(Boolean).join(', ')
  line.append(make('p', 'm-0 text-ivory', row.title), make('p', 'm-0 text-xs text-muted', [time(row.at), row.by, row.group, scores].filter(Boolean).join(' / ')))
  if (row.changed) line.append(make('p', 'mt-1 mb-0 text-sm text-muted', 'Changed: ' + row.changed))
  if (row.weakest) line.append(make('p', 'm-0 text-sm text-muted', 'Still weakest: ' + row.weakest))
  return line
}

async function draw(box) {
  const [crew, news] = await Promise.all([read('/api/contribute/working'), read('/api/contribute/news')])
  const machines = (crew?.who || []).filter(one => !one.pic), results = news?.items || []
  if (!machines.length && !results.length) return
  box.hidden = false
  box.querySelector('[data-crew-count]').textContent = machines.length === 1 ? '1 machine is at work' : machines.length + ' machines are at work'
  box.querySelector('[data-crew]').replaceChildren(...machines.map(one => crewLine(one, crew.reports || [])))
  box.querySelector('[data-news]').replaceChildren(...(results.length ? results.slice(0, SHOWN).map(newsLine) : [make('li', 'text-muted', 'No finished try yet.')]))
  box.querySelector('[data-news-at]').textContent = news?.at ? 'List made ' + time(news.at) + '. Scores are out of 100 and are the machine\'s own.' : ''
}

const box = document.getElementById('live')
if (box) {
  draw(box)
  setInterval(() => draw(box), REFRESH_MS)
}
