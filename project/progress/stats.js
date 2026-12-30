import { count, make, row } from './contributor.js'
import { showInfo } from './popup.js'
import { tabbedViews } from './workspace-tabs.js'
import './stats.css'

const periodNames = [['day', 'Today'], ['month', 'This month'], ['year', 'This year'], ['all', 'All time']]
const dayName = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

function totals(data, measure) {
  const body = make('div', 'flex min-h-0 flex-col px-4 pb-4')
  const tabs = make('div', 'workspace-tabs workspace-subtabs mb-3')
  tabs.setAttribute('aria-label', 'Exact totals')
  const stack = make('div', 'min-h-0')
  for (const [name, label] of [['models', 'By AI model'], ['days', 'By day']]) {
    const tab = make('button', '', label)
    tab.type = 'button'
    tab.dataset.show = name
    tabs.append(tab)
    const section = make('section', 'overflow-auto overscroll-contain')
    section.id = name
    if (name === 'models') section.append(modelChart(data.models, measure))
    const table = make('table', 'mt-3 w-full')
    const byDay = name === 'days'
    const headings = ['Model', 'AI tokens', 'Accepted', 'API cost estimate', 'Tasks']
    if (byDay) headings.unshift('Day (UTC)')
    row(table, headings, 'th')
    for (const item of data[name]) {
      const values = [item.model, count(item.tokens), count(item.accepted), '$' + Number(item.usd).toFixed(2), count(item.tasks)]
      if (byDay) values.unshift(item.day)
      row(table, values)
    }
    section.append(table)
    stack.append(section)
  }
  tabbedViews(tabs, stack)
  const note = make('p', 'mt-3 text-sm', 'Estimates use US dollars. Your AI provider handles billing. Days are counted in UTC.')
  body.append(tabs, stack, note)
  showInfo({ id: 'stats-totals', title: 'Exact totals', body, width: 46 })
}

function modelChart(models, measure) {
  const chart = make('section', 'min-w-0')
  const max = Math.max(1, ...models.map(model => model[measure]))
  chart.append(make('h3', 'text-base', 'By AI model'), make('p', 'mt-1 text-xs', 'All time'))
  for (const model of models) {
    const line = make('div', 'mt-4 mb-1 flex justify-between gap-2 text-sm tabular-nums')
    line.append(make('span', 'min-w-0 break-words', model.model), make('span', 'text-stone-100', count(model[measure])))
    const track = make('div', 'h-2 rounded-full bg-white/10')
    const bar = make('div', 'h-full rounded-full bg-teal-200/80')
    bar.style.width = (100 * model[measure] / max) + '%'
    track.append(bar)
    chart.append(line, track)
  }
  return chart
}

// Daily totals and accepted counts are measured in tokens. Keep the model
// breakdown and API estimates separate from those volume comparisons.
export function drawCharts(root, data) {
  const header = make('div', 'flex flex-wrap items-center justify-between gap-3')
  const details = make('button', 'link min-h-10 text-sm underline', 'Exact totals')
  details.type = 'button'
  details.setAttribute('aria-haspopup', 'dialog')
  details.disabled = !data.days.length
  const switcher = make('div', 'flex gap-1 rounded-xl border border-white/15 bg-black/20 p-1')
  const summaries = make('div', 'stats-totals grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3')
  const history = make('div', 'stats-history grid min-w-0 items-start gap-6 md:grid-cols-[3fr_2fr]')
  const activity = make('section', 'min-w-0')
  const byModel = make('div', 'hidden min-w-0 md:block')
  history.append(activity, byModel)
  header.append(switcher, details)
  root.replaceChildren(header, summaries, history)

  function draw(measure) {
    const tokens = measure === 'tokens'
    const unit = tokens ? 'tokens' : 'tasks'
    for (const button of switcher.children) button.ariaPressed = String(button.value === measure)
    summaries.replaceChildren(...periodNames.map(([key, label]) => {
      const sum = data.sums[key]
      const tile = make('div', 'min-w-0 rounded-xl border border-white/10 bg-white/5 p-3')
      const n = sum[measure]
      const value = make('div', 'mt-1 text-2xl font-semibold text-stone-100 tabular-nums sm:text-3xl',
        n >= 100000 ? compact.format(n) : count(n))
      value.ariaLabel = value.title = count(n) + ' ' + unit
      tile.append(make('div', 'text-xs text-stone-300 sm:text-sm', label), value,
        make('span', 'text-xs text-stone-300', tokens ? compact.format(sum.accepted) + ' accepted' : compact.format(sum.tokens) + ' AI tokens'))
      return tile
    }))
    if (!data.days.length) {
      activity.replaceChildren(make('p', 'mt-0 text-sm', 'Once your helper shares work, its activity will appear here.'))
      byModel.replaceChildren()
      return
    }
    const rows = new Map()
    for (const row of data.days) rows.set(row.day, (rows.get(row.day) || 0) + row[measure])
    const last = Date.parse(data.days[0].day + 'T00:00:00Z')
    const days = Array.from({ length: 14 }, (_, i) => {
      const day = new Date(last - (13 - i) * 86400000)
      const value = rows.get(day.toISOString().slice(0, 10)) || 0
      return { label: dayName.format(day), value }
    })
    const top = Math.max(1, ...days.map(d => d.value))
    const chart = make('div', 'stats-days')
    const reading = make('output', 'block py-2 text-sm text-orange-200 tabular-nums')
    const buttons = days.map(({ label, value }, index) => {
      const detail = label + ' (UTC) / ' + count(value) + ' ' + unit
      const button = Object.assign(make('button'), { type: 'button', ariaLabel: detail, title: detail })
      const bar = make('span')
      bar.style.height = (100 * value / top) + '%'
      button.append(bar)
      button.onfocus = button.onclick = button.onpointerenter = () => {
        for (const item of chart.children) item.ariaPressed = String(item === button)
        reading.textContent = detail
      }
      button.onkeydown = event => {
        if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return
        event.preventDefault()
        buttons[index + (event.key === 'ArrowRight' ? 1 : -1)]?.focus()
      }
      return button
    })
    chart.append(...buttons)
    buttons.at(-1).onclick()
    const labels = make('div', 'mt-1 flex justify-between text-xs text-stone-300')
    for (const i of [0, 6, 13]) labels.append(make('span', '', days[i].label))
    activity.replaceChildren(make('h3', 'text-base', 'Daily activity'), reading, chart, labels)
    byModel.replaceChildren(modelChart(data.models, measure))
    details.onclick = () => totals(data, measure)
  }
  for (const [key, label] of [['tokens', 'AI tokens'], ['tasks', 'Tasks']]) {
    switcher.append(Object.assign(make('button', 'min-h-9 rounded-lg px-3 text-sm aria-pressed:bg-orange-200/20 aria-pressed:text-orange-100', label), {
      type: 'button', value: key, onclick: () => draw(key),
    }))
  }
  draw('tokens')
}
