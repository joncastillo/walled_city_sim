import { crossfade } from './view-transition.js'
import { preparePopup } from './popup.js'

const get = (id) => document.getElementById(id)
export function tokenCount(tokens) {
  if (tokens < 1e6) return tokens.toLocaleString('en-US', { maximumFractionDigits: 0 })
  const millions = (tokens / 1e6).toFixed(2)
  // Promote counts that would otherwise display as 1000.00M.
  return Number(millions) < 1000 ? millions + 'M' : (tokens / 1e9).toFixed(3) + 'B'
}
const makers = { openai: 'OpenAI', anthropic: 'Anthropic' }
function duration(seconds) {
  const minutes = Math.round(seconds / 60)
  return Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm'
}
function money(entry) {
  if (!entry) return '-'
  if (entry.unpriced && entry.unpriced === entry.tokens) return 'Unavailable'
  return '$' + entry.usd.toFixed(entry.usd < 1 ? 4 : 2) + ' (equivalent API price)'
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
    tokens.textContent = tokenCount(sum.tokens)
    cost.textContent = 'AI tokens, ' + money(sum)
    card.append(name, tokens, cost)
    get('families').append(card)
  }
}
function row(id, values) {
  const tr = get(id).insertRow()
  for (const value of values) tr.insertCell().textContent = value
}

const shortDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

function chartNode(tag, classes, text) {
  const node = document.createElement(tag)
  node.className = classes
  if (text != null) node.textContent = text
  return node
}

function dayChart(days) {
  const host = get('usage-day-chart')
  if (!days.length) {
    host.textContent = 'No daily usage recorded.'
    return
  }
  const selected = chartNode('p', 'text-sm text-muted')
  selected.setAttribute('role', 'status')
  const peak = days.reduce((max, [, day]) => Math.max(max, day.tokens), 1)
  const unit = 10 ** Math.floor(Math.log10(Math.max(1, peak / 4)))
  const tick = Math.ceil(peak / (4 * unit)) * unit
  const scale = chartNode('div', 'relative usage-plot-height shrink-0 text-right text-xs tabular-nums text-muted')
  for (let i = 4; i >= 0; i--) {
    const mark = chartNode('span', 'absolute right-0 -translate-y-1/2 whitespace-nowrap', tokenCount(i * tick))
    mark.style.top = (4 - i) * 25 + '%'
    scale.append(mark)
  }
  scale.style.minWidth = tokenCount(4 * tick).length * 0.7 + 'ch'
  scale.setAttribute('aria-hidden', 'true')
  const plot = chartNode('div', 'flex min-w-0 flex-1 gap-1 overflow-x-auto pt-1')
  const chart = chartNode('div', 'flex items-start gap-2')
  scale.classList.add('mt-1')
  chart.append(scale, plot)
  host.replaceChildren(selected, chart)
  let current
  function pick(bar) {
    current?.setAttribute('aria-pressed', 'false')
    bar.setAttribute('aria-pressed', 'true')
    selected.textContent = bar.title
    current = bar
  }
  for (const [date, day] of days) {
    const bar = chartNode('button', 'min-w-9 flex-1 rounded text-xs text-muted hover:bg-panel focus-visible:outline-amber aria-pressed:text-ivory')
    bar.type = 'button'
    bar.title = date + ' UTC | ' + tokenCount(day.tokens) + ' AI tokens'
    bar.setAttribute('aria-label', bar.title)
    bar.setAttribute('aria-pressed', 'false')
    const meter = chartNode('span', 'usage-meter usage-plot-height flex items-end justify-center border-b border-line')
    const column = chartNode('span', 'block w-3/4 rounded-t bg-amber/60')
    column.style.height = (day.tokens / (4 * tick)) * 100 + '%'
    meter.append(column)
    bar.append(meter, chartNode('span', 'block py-1', shortDay.format(new Date(date + 'T00:00:00Z'))))
    bar.onclick = () => crossfade(() => pick(bar))
    plot.append(bar)
  }
  if (plot.lastElementChild) pick(plot.lastElementChild)
  plot.scrollLeft = plot.scrollWidth
}

export function renderUsage(data) {
  get('stamp').textContent = 'Recorded through ' + new Date(data.recorded).toUTCString()
  const sum = { tokens: 0, usd: 0, unpriced: 0 }
  const models = Object.entries(data.models).sort((a, b) => b[1].usd - a[1].usd)
  for (const [name, m] of models) {
    const counts = [m.uncached, m.write5m, m.write1h, m.cached, m.output, m.tokens]
    row('models', [name, makers[m.provider], ...counts.map(tokenCount), money(m)])
    for (const key in sum) sum[key] += m[key]
  }
  familyCards(models)
  get('sum').textContent = tokenCount(sum.tokens)
  get('price').textContent = sum.tokens && sum.tokens === sum.unpriced ? 'Unavailable' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 2 }).format(sum.usd)
  get('elapsed').textContent = duration(Object.values(data.days).reduce((n, d) => n + (d.seconds || 0), 0))
  const running = { tokens: 0, usd: 0, unpriced: 0 }
  const days = Object.entries(data.days).sort()
  dayChart(days.slice(-14))
  const totals = days.map(([date, d]) => {
    for (const key in running) running[key] += d[key]
    return [date, duration(d.seconds || 0), tokenCount(d.tokens), money(d.providers.openai),
      money(d.providers.anthropic), money(d), money(running)]
  })
  for (const day of totals.reverse()) row('days', day)
}

const details = preparePopup(get('usage-details'))
get('usage-view').onclick = () => details.showModal()
