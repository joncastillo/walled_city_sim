const get = (id) => document.getElementById(id)
const notes = {
  alley: 'Pooled light, uneven wear and fewer leaks replace repeated shutters and indoor rain.',
  barber:
    'The full-width counter blocked entry. The new layout has an open gate, two chairs and space to work behind them.',
  workshop: 'Tied flour sacks, a handwheel and uneven shelf stock replace the first repeated shapes.',
}
const buttons = document.querySelectorAll('#views button')
function select(key) {
  for (const btn of buttons) btn.setAttribute('aria-pressed', String(btn.dataset.key === key))
  for (const side of ['before', 'after']) {
    const ext = key === 'alley' && side === 'before' ? 'png' : 'jpg'
    get(side).src = './' + key + '-' + side + '.' + ext
    get(side).alt = key + ' ' + side + ' revision'
  }
  get('note').textContent = '17 Dec 2026. ' + notes[key]
}
for (const btn of buttons) btn.onclick = () => select(btn.dataset.key)
select('alley')
const number = (n) => n.toLocaleString('en-US')
function duration(seconds) {
  const minutes = Math.round(seconds / 60)
  return Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm'
}
const money = (n) => (n === null ? 'Unavailable' : '$' + n.toFixed(n < 1 ? 4 : 2))
function row(id, values) {
  const tr = get(id).insertRow()
  for (const value of values) tr.insertCell().textContent = value
}

async function load() {
  const data = await (await fetch('./summary.json')).json()
  get('edition').textContent = 'Development log / Revision ' + data.commits
  get('stamp').textContent = 'Recorded through ' + new Date(data.recorded).toUTCString()
  let total = 0,
    cost = 0
  for (const [name, m] of Object.entries(data.models)) {
    const tokens = m.cached + m.uncached + m.output
    row('models', [name, ...[m.uncached, m.cached, m.output, tokens].map(number), money(m.usd)])
    total += tokens
    cost += m.usd || 0
  }
  get('sum').textContent = number(total)
  get('price').textContent = money(cost)
  get('elapsed').textContent = duration(Object.values(data.days).reduce((n, d) => n + (d.seconds || 0), 0))
  for (const [date, d] of Object.entries(data.days).reverse())
    row('days', [date, duration(d.seconds || 0), number(d.tokens), money(d.usd)])
}
load().catch(() => (get('stamp').textContent = 'No usage snapshot is available for this build.'))
