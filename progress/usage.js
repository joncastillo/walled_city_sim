const get = (id) => document.getElementById(id)
const number = (n) => n.toLocaleString('en-US')
const makers = { openai: 'OpenAI', anthropic: 'Anthropic' }
function duration(seconds) {
  const minutes = Math.round(seconds / 60)
  return Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm'
}
function money(entry) {
  if (!entry) return '-'
  if (entry.unpriced && entry.unpriced === entry.tokens) return 'Unavailable'
  const text = '$' + entry.usd.toFixed(entry.usd < 1 ? 4 : 2)
  return text
}
// One card for each model family, so the page says who did the work and not only how much there was.
const families = [['Claude Sonnet', /sonnet/], ['Claude Fable', /fable/], ['Claude Opus', /opus/], ['Claude Haiku', /haiku/], ['GPT Astra', /astra/], ['Other models', /./]]
function familyCards(models) {
  const sums = new Map(families.map(([name]) => [name, { tokens: 0, usd: 0, unpriced: 0 }]))
  for (const [name, m] of models) {
    const sum = sums.get(families.find(([, match]) => match.test(name))[0])
    for (const key in sum) sum[key] += m[key]
  }
  for (const [name, sum] of sums) {
    if (!sum.tokens) continue
    const card = document.createElement('div'), tokens = document.createElement('strong'), cost = document.createElement('span')
    tokens.textContent = (sum.tokens / 1e6).toLocaleString('en-US', { maximumFractionDigits: 0 }) + ' M'
    cost.textContent = 'tokens, est. ' + money(sum)
    card.append(name, tokens, cost)
    get('families').append(card)
  }
}
function row(id, values) {
  const tr = get(id).insertRow()
  for (const value of values) tr.insertCell().textContent = value
}

export function renderUsage(data) {
  get('edition').textContent = data.commits + ' commits'
  get('stamp').textContent = 'Recorded through ' + new Date(data.recorded).toUTCString()
  const sum = { tokens: 0, usd: 0, unpriced: 0 }
  const models = Object.entries(data.models).sort((a, b) => b[1].usd - a[1].usd)
  for (const [name, m] of models) {
    const counts = [m.uncached, m.write5m, m.write1h, m.cached, m.output, m.tokens]
    row('models', [name, makers[m.provider], ...counts.map(number), money(m)])
    for (const key in sum) sum[key] += m[key]
  }
  familyCards(models)
  get('sum').textContent = number(sum.tokens)
  get('price').textContent = money(sum)
  get('elapsed').textContent = duration(Object.values(data.days).reduce((n, d) => n + (d.seconds || 0), 0))
  const running = { tokens: 0, usd: 0, unpriced: 0 }
  const days = Object.entries(data.days).sort().map(([date, d]) => {
    for (const key in running) running[key] += d[key]
    return [date, duration(d.seconds || 0), number(d.tokens), money(d.providers.openai),
      money(d.providers.anthropic), money(d), money(running)]
  })
  for (const day of days.reverse()) row('days', day)
}
