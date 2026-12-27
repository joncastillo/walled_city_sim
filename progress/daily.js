// The day-by-day board: a bar per day. Picking a day shows its events and game renders.
import { tokenCount } from './usage.js'

const get = id => document.getElementById(id)
const base = import.meta.env.DEV ? '/progress/data/daily/' : '/progress/daily/'

function el(tag, classes = '', text) {
  const node = document.createElement(tag)
  node.className = classes
  if (text != null) node.textContent = text
  return node
}

const money = day => day.usd ? '$' + day.usd.toFixed(2) + ' (equivalent API price)' : day.tokens ? 'cost unpriced' : ''
const title = date => new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

function figure(shot, caption, enlarge) {
  const box = el('figure', 'm-0')
  const button = el('button', 'zoom border border-line hover:border-amber')
  const image = new Image()
  image.loading = 'lazy'
  image.src = base + shot.img
  image.alt = caption
  button.onclick = () => enlarge(caption, [image])
  button.append(image)
  const label = el('figcaption', 'mt-1 text-xs text-muted', caption)
  if (shot.by) {
    const credit = el('div', 'mt-1')
    credit.append(el('span', 'inline-block rounded-full border border-line bg-panel px-2 py-1 text-ivory', shot.by))
    label.append(credit)
  }
  box.append(button, label)
  return box
}

function list(heading, lines, open, pageSize) {
  const box = el('details', 'mt-4 border-t border-line pt-3')
  box.open = open
  box.append(el('summary', 'font-semibold', heading + ' (' + lines.length + ')'))
  const items = el('ul', 'mt-2 list-disc pl-5 text-sm')
  const append = (start, end) => {
    for (const line of lines.slice(start, end)) items.append(el('li', 'mt-1', line))
  }
  if (!pageSize) {
    append(0, lines.length)
    box.append(items)
    return box
  }
  const frame = el('div', 'frame mt-2 px-3 py-2')
  frame.tabIndex = 0
  frame.setAttribute('role', 'region')
  frame.setAttribute('aria-label', heading)
  frame.append(items)
  box.append(frame)
  let shown = Math.min(pageSize, lines.length)
  append(0, shown)
  if (shown < lines.length) {
    const controls = el('div', 'mt-2 flex items-center gap-3')
    const more = el('button', 'rounded border border-line px-3 py-1 text-sm hover:border-amber', 'Load more')
    const count = el('span', 'text-xs text-muted')
    count.setAttribute('role', 'status')
    const updateCount = () => { count.textContent = 'Showing ' + shown + ' of ' + lines.length }
    updateCount()
    more.onclick = () => {
      const end = Math.min(shown + pageSize, lines.length)
      append(shown, end)
      shown = end
      updateCount()
      if (shown === lines.length) {
        frame.focus()
        more.remove()
      }
    }
    controls.append(more, count)
    box.append(controls)
  }
  return box
}

function showDay(panel, date, day, usage, enlarge) {
  const head = el('h2', 'mt-5 font-serif text-2xl', title(date))
  const facts = [day.done.length + ' tasks and tries finished', day.commits.length + ' commits', day.renders + ' renders']
  if (usage) facts.push(tokenCount(usage.tokens) + ' tokens', money(usage))
  panel.replaceChildren(head, el('p', 'text-sm text-muted', facts.filter(Boolean).join(' / ')))
  if (day.shots.length) {
    const grid = el('div', 'mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4')
    for (const shot of day.shots)
      grid.append(figure(shot, shot.title + (shot.score == null ? '' : ' (' + shot.score + '/100)'), enlarge))
    panel.append(grid)
  } else panel.append(el('p', 'mt-3 text-sm text-muted', 'No renders were recorded in the scene database on this day.'))
  if (day.done.length) panel.append(list('Finished tasks', day.done, true, 50))
  if (day.commits.length) panel.append(list('Changes', day.commits, !day.done.length))
}

function scores(board, enlarge) {
  const box = el('div', 'mb-8')
  const scored = board.scores
  const mean = scored.reduce((n, s) => n + 100 * s.score / s.max, 0) / scored.length
  box.append(el('h2', 'font-serif text-2xl', 'Latest scores'),
    el('p', 'text-sm text-muted', scored.length + ' subjects, mean ' + mean.toFixed(1) + ' / 100. Newest first. A score is not acceptance.'))
  const grid = el('div', 'mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4')
  for (const s of scored.filter(s => s.img))
    grid.append(figure(s, s.score + ' / ' + s.max + ' - ' + s.title + ' - ' + s.date, enlarge))
  box.append(grid)
  const rest = scored.filter(s => !s.img)
  if (rest.length) box.append(list('Scores without a picture', rest.map(s => s.date + ' / ' + s.title + ' / ' + s.score + ' / ' + s.max), false))
  box.append(el('h2', 'mt-8 font-serif text-2xl', 'Earlier scoring'))
  document.querySelector('[data-panel="scoring"]').prepend(box)
}

export async function mountDaily(usage, enlarge) {
  const board = await fetch(base + 'days.json').then(r => r.ok ? r.json() : null).catch(() => null)
  if (!board) return
  const dates = Object.keys(board.days).sort()
  const activity = date => board.days[date].done.length + board.days[date].commits.length
  const most = Math.max(...dates.map(activity), 1)
  const chart = el('div', 'mt-5 flex items-end gap-1 overflow-x-auto border-b border-line pb-1')
  chart.setAttribute('aria-label', 'Activity by day')
  const panel = el('div')
  function pick(date) {
    for (const bar of chart.children) bar.setAttribute('aria-pressed', String(bar.dataset.date === date))
    showDay(panel, date, board.days[date], usage?.[date], enlarge)
  }
  for (const date of dates) {
    const bar = el('button', 'flex min-w-12 flex-1 flex-col items-center justify-end gap-1 rounded-t px-1 pt-1 text-xs text-muted aria-pressed:bg-panel aria-pressed:text-ivory')
    bar.dataset.date = date
    bar.title = title(date) + ': ' + board.days[date].done.length + ' tasks, ' + board.days[date].commits.length + ' commits'
    const column = el('span', 'block w-full rounded-t bg-amber')
    column.style.height = Math.max(4, Math.round(110 * activity(date) / most)) + 'px'
    bar.append(el('span', '', activity(date)), column, el('span', 'whitespace-nowrap', title(date).replace(/ \d{4}$/, '')))
    bar.onclick = () => pick(date)
    chart.append(bar)
  }
  const host = get('tracker')
  host.replaceChildren(el('h2', 'mt-4 font-serif text-2xl', 'Daily tracker'),
    el('p', 'text-sm text-muted', 'Tasks finished and changes made each day (UTC). Select a day.'), chart, panel)
  pick(dates.at(-1))
  chart.scrollLeft = chart.scrollWidth
  scores(board, enlarge)
}
