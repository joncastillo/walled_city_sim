const get = (id) => document.getElementById(id)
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

export function renderUsage(data) {
  get('edition').textContent = data.commits + ' commits'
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
