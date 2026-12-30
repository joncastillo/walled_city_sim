// The day-by-day board: a bar per day. Picking a day shows its events and game renders.
import { tokenCount } from './usage.js'
import { publicStudies } from './studies.js'
import { crossfade } from './view-transition.js'
import { wholeRating } from '../../tools/workflow/rating.js'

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

const pill = text => el('span', 'rounded-full border border-line bg-panel px-2 py-1 text-xs text-ivory', text)

function figure(shot, caption, enlarge, showContributors = true) {
  const box = el('figure', 'm-0')
  const button = el('button', 'zoom relative border border-line hover:border-amber')
  const image = new Image()
  image.loading = 'lazy'
  image.src = shot.src || base + shot.img
  image.alt = caption
  button.onclick = () => enlarge(caption, [image])
  button.append(image)
  if (Array.isArray(shot.box) && shot.box.length === 4 && shot.box.every(n => Number.isFinite(n) && n >= 0 && n <= 1)) {
    const [x, y, width, height] = shot.box
    const mark = el('span', 'pointer-events-none absolute border-2 border-amber')
    Object.assign(mark.style, { left: x * 100 + '%', top: y * 100 + '%', width: width * 100 + '%', height: height * 100 + '%' })
    button.append(mark)
  }
  const label = el('figcaption', 'mt-1 text-xs text-muted', caption)
  const contributors = shot.contributors?.length ? shot.contributors : shot.by ? [shot.by] : []
  if (showContributors && contributors.length) {
    const credit = el('div', 'mt-1 flex flex-wrap gap-1')
    credit.append(...contributors.map(pill))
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
  const head = el('h2', 'mt-5 font-display text-2xl', title(date))
  const facts = [day.done.length + ' tasks and tries finished', day.commits.length + ' commits', day.renders + ' renders']
  if (usage) facts.push(tokenCount(usage.tokens) + ' AI tokens', money(usage))
  panel.replaceChildren(head, el('p', 'text-sm text-muted', facts.filter(Boolean).join(' / ')))
  if (day.shots.length) {
    const grid = el('div', 'mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4')
    for (const shot of day.shots) {
      const rating = wholeRating(shot.score, shot.max ?? 100)
      grid.append(figure(shot, shot.title + (rating == null ? '' : ' (' + rating + '/100)'), enlarge))
    }
    panel.append(grid)
  } else panel.append(el('p', 'mt-3 text-sm text-muted', 'No renders were recorded in the scene database on this day.'))
  if (day.done.length) panel.append(list('Finished tasks', day.done, true, 50))
  if (day.commits.length) panel.append(list('Changes', day.commits, !day.done.length))
}

function scoringCard(update, date, reference, enlarge) {
  const item = el('div', 'mt-3')
  if (update.img) {
    const caption = update.at ? 'Render from ' + title(date) : 'Render used for this score'
    item.append(figure(update, caption, enlarge, false))
  }
  const current = update.current || (update.score == null ? null : update)
  const rating = current && wholeRating(current.score, current.max ?? 100)
  const score = rating == null ? '' : (current.own ? "Maker's score " : 'Current score ') + rating + ' / 100'
  item.append(el('p', 'mt-2 text-sm font-semibold text-ivory', score || 'Score pending'))
  if (current?.date && current.date !== date) item.append(el('span', 'text-xs text-muted', 'Score recorded ' + title(current.date)))

  const badges = el('div', 'mt-2 flex flex-wrap gap-1')
  const contributors = update.contributors?.length ? update.contributors : update.by ? [update.by] : []
  const facts = [update.status || 'Status unrecorded', ...contributors.map(name => 'Contributor: ' + name)]
  if (update.model) facts.push('Model: ' + update.model)
  if (current?.checker && !current.own) facts.push('Checker: ' + current.checker)
  badges.append(...facts.map(pill))
  item.append(badges)

  if (reference?.photo || reference?.cutout) {
    const photos = el('div', 'mt-3 grid grid-cols-2 gap-2')
    if (reference.photo) photos.append(figure({ src: reference.photo, box: reference.box }, 'Reference photo', enlarge))
    if (reference.cutout) photos.append(figure({ src: reference.cutout }, 'Reference cutout', enlarge))
    item.append(photos)
  }
  return item
}

function scores(board, enlarge) {
  const box = get('daily-scoring'), references = new Map()
  const dates = get('score-date')
  const results = el('div', 'grid gap-2')
  const activity = el('p', 'mb-3 mt-0 text-sm')
  const selected = el('p', 'eyebrow mb-2')
  selected.setAttribute('aria-live', 'polite')
  const more = el('button', 'ghost mt-3', 'Load more updates')
  const pageSize = 12
  const days = Object.keys(board.days).filter(date => {
    const day = board.days[date]
    return day.activity?.events || day.scoring?.length || day.shots.length || board.scores.some(score => score.date === date)
  }).sort().reverse()
  let shown = pageSize, date = days[0]
  box.replaceChildren(selected, activity, results, more)
  dates.replaceChildren(...days.map(day => new Option(title(day), day)))
  dates.disabled = !days.length
  if (!days.length) {
    box.replaceChildren(el('p', 'text-sm', 'No dated scoring updates are available.'))
    return
  }
  dates.onchange = () => {
    date = dates.value
    shown = pageSize
    get('score-scroll').scrollTop = 0
    render()
  }

  async function showUpdate(update, day, details) {
    const ref = update.reference
    if (ref?.scene && !references.has(ref.scene)) references.set(ref.scene, publicStudies(ref.scene))
    const studies = ref?.scene ? await references.get(ref.scene) : null
    const reference = studies?.find(study => study.id === ref.id)
    details.append(scoringCard(update, day, reference, enlarge))
  }

  function render(append = false) {
    selected.textContent = title(date)
    const activityDate = date, day = board.days[activityDate]
    const updates = day.scoring || (day.shots.length ? day.shots : board.scores.filter(score => score.date === activityDate))
    activity.hidden = !day.activity
    if (day.activity) {
      const { events, started, finished } = day.activity
      activity.textContent = `${events} task events · ${started} tasks started · ${finished} tasks finished`
    }
    if (!append) results.replaceChildren()
    if (!updates.length) results.replaceChildren(el('p', 'm-0 text-sm', 'No scores recorded for this date.'))
    results.append(...updates.slice(results.childElementCount, shown).map(update => {
      const details = el('details', 'site-card m-0 min-w-0 px-4 py-3')
      details.append(el('summary', 'cursor-pointer font-semibold', update.title))
      details.ontoggle = () => {
        if (!details.open) return
        details.ontoggle = null
        showUpdate(update, activityDate, details)
      }
      return details
    }))
    more.hidden = shown >= updates.length
  }
  more.onclick = () => { shown += pageSize; render(true) }
  render()
}

export async function mountDaily(usage, enlarge, { publicLog = false } = {}) {
  const read = path => fetch(path).then(response => response.ok ? response.json() : null).catch(() => null)
  const [archive, live] = await Promise.all([
    read(base + 'days.json'), publicLog && read('/progress/scene-progress.json'),
  ])
  if (!archive && !live) {
    get('daily-scoring').textContent = 'The scoring archive is unavailable.'
    return
  }
  const board = archive || { days: {}, scores: [] }
  for (const [date, { scoring, ...activity }] of Object.entries(live?.days || {})) {
    const day = board.days[date] ||= { shots: [], scoring: [] }
    const earlier = day.scoring || day.shots
    const stamps = new Set(earlier.map(entry => entry.title + '\\n' + (entry.current?.score ?? entry.score)))
    day.scoring = [...earlier, ...scoring.filter(entry => !stamps.has(entry.title + '\\n' + entry.score))]
    day.activity = activity
  }
  scores(board, enlarge)
  const updated = live?.generated || archive?.generated
  if (updated) {
    const source = el('p', 'mb-3 mt-0 text-xs', (live ? 'Scene database updated ' : 'Release snapshot from ') + new Date(updated).toLocaleString())
    get('daily-scoring').prepend(source)
  }
  if (publicLog) return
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
    bar.onclick = () => crossfade(() => pick(date))
    chart.append(bar)
  }
  const host = get('tracker')
  host.replaceChildren(el('h2', 'mt-4 font-display text-2xl', 'Daily tracker'),
    el('p', 'text-sm text-muted', 'Tasks finished and changes made each day (UTC). Select a day.'), chart, panel)
  if (dates.length) pick(dates.at(-1))
  chart.scrollLeft = chart.scrollWidth
}
