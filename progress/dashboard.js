// The dashboard on the contributions page. It steers the helper on the person's computer, shows the tasks that wait
// and who works on what, and shows the work board: a small picture of every try with its score.
// See docs-project/contributors.md.
import { $, call, count, make, post } from './contributor.js'
import { headerSign, helperArt, helperNow, helperState } from './helper-sign.js'
import { portrait } from './portrait.js'

const time = at => new Date(at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
// Scores show as 0.0% to 100.0% with one decimal. A try without a score says so.
const grade = score => score === null || score === undefined ? 'Unscored' : Number(score).toFixed(1) + '%'
let say = () => {}
// The kinds of task in the order the helper takes them, with what each means in plain words.
const KINDS = [['rendering', 'Rendering', 'Pictures and 3D models of the things in the city'], ['characters', 'Characters', 'Faces, and how people move'],
  ['narration', 'Narration', 'Lines Mei says about a place or a thing'], ['reports', 'Visitor reports', 'Checking and fixing what visitors told us'],
  ['reviews', 'Reviews', "Reading another contributor's work before it goes into the game"],
  ['map', 'New places', 'Adding streets and buildings to the map'], ['other', 'Other', 'Everything else']]
// The groups the person opened or closed by hand stay that way when the list is read again.
const groupOpen = {}

// A big button that is one of several choices. The chosen one is lit.
function choice(title, words, chosen, act) {
  const button = make('button', 'rounded border-2 p-4 text-left ' + (chosen ? 'border-amber bg-panel' : 'border-line hover:border-muted'))
  Object.assign(button, { type: 'button', ariaPressed: String(chosen), onclick: act })
  button.append(make('span', 'block font-serif text-xl ' + (chosen ? 'text-amber' : ''), title), make('span', 'mt-1 block text-sm text-muted', words))
  return button
}

const change = (path, body) => post(path, body).then(refresh, error => say(error.message))

// A row of small buttons where one is chosen. A choice that cannot work yet is dimmed and cannot be pressed.
function pills(label, options, chosen, act) {
  const row = make('div', 'flex flex-wrap items-center gap-2')
  row.append(make('span', 'w-full text-sm text-muted sm:w-44', label))
  for (const [value, words, off] of options) {
    const pill = make('button', 'min-h-9 rounded-full border px-3 text-sm ' + (value === chosen ? 'border-amber bg-amber font-semibold text-ink' : 'border-line hover:bg-panel') + (off ? ' cursor-not-allowed opacity-40' : ''), words)
    Object.assign(pill, { type: 'button', disabled: Boolean(off), ariaPressed: String(value === chosen), onclick: () => act(value) })
    row.append(pill)
  }
  return row
}

// The helper's part of the settings card: which AI works, with which Claude model, the weekly limit, and how much
// of the person's own allowance stays untouched. The helper reads these before each task, so a change needs no restart.
const AI_NAMES = { claude: 'Claude Code', codex: 'Codex' }
function helperSettings(helper) {
  // Drawn again only after a change, so a number being typed is not wiped by the next reading.
  const state = JSON.stringify([helper.tools, helper.model, helper.reserve, helper.weekly_cap, helper.weekly_usd, helper.ready])
  if ($('helper-settings').dataset.state === state) return
  $('helper-settings').dataset.state = state
  const set = body => change('helper', body), missing = tool => Boolean(helper.ready) && !helper.ready.includes(tool)
  const limit = helper.weekly_cap ? 'tokens' : helper.weekly_usd ? 'usd' : 'none'
  const limits = pills('Weekly limit', [['none', 'No limit'], ['tokens', 'Tokens'], ['usd', 'US dollars']], limit, kind =>
    set({ weekly_cap: kind === 'tokens' ? helper.weekly_cap || 1000000 : 0, weekly_usd: kind === 'usd' ? helper.weekly_usd || 5 : 0 }))
  if (limit !== 'none') {
    const amount = Object.assign(make('input', 'min-h-9 w-32 rounded border border-line bg-ink px-2 text-sm'), { type: 'number', min: 1, value: limit === 'tokens' ? helper.weekly_cap : helper.weekly_usd, ariaLabel: limit === 'tokens' ? 'Tokens each week' : 'US dollars each week' })
    const save = Object.assign(make('button', 'ghost min-h-9', 'Save'), { type: 'button', onclick: () => set(limit === 'tokens' ? { weekly_cap: amount.value, weekly_usd: 0 } : { weekly_cap: 0, weekly_usd: amount.value }) })
    limits.append(amount, save, make('span', 'text-sm text-muted', 'a week'))
  }
  $('helper-settings').replaceChildren(
    pills('Which AI works', [['claude', 'Claude Code', missing('claude')], ['codex', 'Codex', missing('codex')], ['both', 'Both, in turns', missing('claude') || missing('codex')]], helper.tools, tools => set({ tools })),
    pills('Claude model', helper.models.map(model => [model, model[0].toUpperCase() + model.slice(1), missing('claude')]), helper.model, model => set({ model })),
    limits,
    pills('Keep for yourself', helper.reserves.map(share => [share, share ? share + '%' : 'Nothing']), helper.reserve, reserve => set({ reserve })),
    make('p', 'mt-0 max-w-none text-sm', 'The helper rests when your AI has less than that share of its own allowance left. Changes apply from the next task.'))
}

// A dial with a needle: how much of the person's own AI allowance is left. Red is nearly empty, green is plenty.
// Without a reading the dial is dimmed and the needle rests at empty.
const WINDOWS = { five_hour: 'in this 5-hour window', seven_day: 'this week' }
function dial(name, reading) {
  // The window with the least left decides. One that has started again since the reading counts as full.
  const live = (reading?.windows || []).map(one => ({ ...one, left: one.resets && Date.parse(one.resets) < Date.now() ? 100 : 100 - one.used })).sort((a, b) => a.left - b.left)[0]
  const left = live ? live.left : null, spot = share => [60 - 46 * Math.cos(Math.PI * share), 62 - 46 * Math.sin(Math.PI * share)].map(n => n.toFixed(1)).join(' ')
  const arc = (from, to, colour) => '<path d="M' + spot(from) + ' A46 46 0 0 1 ' + spot(to) + '" fill="none" stroke="' + colour + '" stroke-width="9" />'
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(share => '<line x1="60" y1="24" x2="60" y2="29" stroke="#101010" stroke-width="1.5" transform="rotate(' + (share * 180 - 90) + ' 60 62)" />').join('')
  const box = make('div', 'w-40 text-center' + (left === null ? ' opacity-40' : ''))
  box.innerHTML = '<svg viewBox="0 0 120 72" width="150" class="mx-auto" aria-hidden="true">' + arc(0, 0.2, '#d9534f') + arc(0.2, 0.5, '#e8b04a') + arc(0.5, 1, '#6fd08c') + ticks
    + '<g class="needle" style="transform-origin:60px 62px;transform:rotate(-90deg);transition:transform 1.2s cubic-bezier(.3,1.4,.5,1)"><path d="M58.6 62 L60 20 L61.4 62 Z" fill="#f4f1ea" /></g>'
    + '<circle cx="60" cy="62" r="5" fill="#f4f1ea" /><circle cx="60" cy="62" r="2" fill="#101010" /></svg>'
  // The needle swings from empty to its place, like a meter that is switched on.
  requestAnimationFrame(() => requestAnimationFrame(() => { box.querySelector('.needle').style.transform = 'rotate(' + ((left ?? 0) * 1.8 - 90) + 'deg)' }))
  box.append(make('div', 'font-serif text-2xl tabular-nums', left === null ? '--' : left + '% left'), make('div', 'eyebrow', AI_NAMES[name]))
  if (live) box.append(make('div', 'text-sm text-muted', (WINDOWS[live.name] || live.name) + (live.resets && live.left < 100 ? ', new on ' + new Date(live.resets).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : '')))
  box.title = left === null ? 'Shows after the first task ' + AI_NAMES[name] + ' does.' : AI_NAMES[name] + ' said this after its last task.'
  return box
}

// One dial for each AI the person lets work.
function dials(helper) {
  const state = JSON.stringify([helper.tools, helper.ready, helper.limits])
  if ($('helper-dials').dataset.state === state) return
  $('helper-dials').dataset.state = state
  const ready = helper.ready || Object.keys(helper.limits)
  $('helper-dials').replaceChildren(...Object.keys(AI_NAMES).filter(name => ready.includes(name) && [name, 'both'].includes(helper.tools)).map(name => dial(name, helper.limits[name])))
}

// When this run of the helper began. The clock on the card counts from it, once a second.
let began = null
function clock() {
  const seconds = began ? Math.max(0, Math.floor((Date.now() - began) / 1000)) : 0, two = n => String(n).padStart(2, '0')
  $('helper-clock').textContent = Math.floor(seconds / 3600) + ':' + two(Math.floor(seconds / 60) % 60) + ':' + two(seconds % 60)
}

function helperCard(helper) {
  const { mode, paused, online, doing } = helper
  const light = paused ? 'bg-amber' : doing ? 'animate-pulse bg-[#6fd08c]' : online ? 'bg-[#6fd08c]' : 'bg-line'
  $('helper-light').className = 'h-4 w-4 shrink-0 rounded-full ' + light
  $('helper-state').textContent = doing ? 'Working on: ' + doing.title + (doing.step ? ' (' + doing.step + ')' : '')
    : !online ? 'Not running. Start it with the steps below.'
    : paused ? 'Paused.'
    : mode === 'manual' ? 'Running. Pick a task below.' : 'Running, waiting for a task.'
  Object.assign($('helper-pause'), { textContent: paused ? 'Resume' : 'Pause', onclick: () => change('helper', { paused: !paused }) })
  Object.assign($('helper-cancel'), { hidden: !doing, onclick: () => change('cancel', {}) })
  $('helper-mode').replaceChildren(
    choice('Take tasks by itself', 'Works through the list, rendering first.', mode === 'auto', () => change('helper', { mode: 'auto' })),
    choice('I pick the tasks', 'Does only the tasks on your list of picked tasks.', mode === 'manual', () => change('helper', { mode: 'manual' })))
  // While a helper runs, the card shows it at work, how long this run has lasted and what it has given so far.
  // The steps to start one show while none runs, or when the person asks for them.
  helperSettings(helper)
  // Under the hammer: every version of the object in hand, the oldest first, each with its score. The strip is drawn
  // again only when the list changed, so a picture that is open or scrolled to stays put.
  const versions = online && doing ? doing.versions || [] : [], listed = versions.map(shot => shot.id).join()
  $('helper-versions-box').hidden = !versions.length
  if ($('helper-versions').dataset.listed !== listed) {
    $('helper-versions').dataset.listed = listed
    $('helper-versions').replaceChildren(...versions.map(shot => shotCard(shot, { title: doing.title })))
  }
  $('helper-live').hidden = !online
  $('keep').hidden = online && !$('keep').dataset.wanted
  if (!online && !$('keep').dataset.touched) $('keep').open = true
  if (!online) return
  // The picture is drawn again only when its state changed, so the hammer does not start over at every reading.
  if ($('helper-art').dataset.state !== helperState(helper)) {
    $('helper-art').dataset.state = helperState(helper)
    $('helper-art').replaceChildren(helperArt(helper, 76))
  }
  $('helper-now').textContent = helperNow(helper)
  began = helper.since ? Date.now() - (helper.ran || 0) * 1000 : null
  clock()
  $('helper-tokens').textContent = count(helper.tokens)
  $('helper-tasks').textContent = helper.tasks === 1 ? '1 task sent' : helper.tasks + ' tasks sent'
  dials(helper)
}

function taskCard(task, mode) {
  // A task for another model than the helper is set to is dimmed and cannot be picked.
  const can = task.fits && task.yours !== false
  const box = make('article', 'flex flex-col gap-2 rounded border p-4 ' + (task.picked ? 'border-amber' : 'border-line') + (can ? '' : ' opacity-50'))
  const more = make('details', 'm-0 text-sm text-muted'), button = make('button', task.picked ? 'ghost self-start' : 'action self-start',
    task.picked ? 'On your list. Remove' : mode === 'manual' ? 'Do this one' : 'Do this one next')
  more.append(make('summary', 'cursor-pointer', 'What the task says'), make('p', 'mt-2 whitespace-pre-wrap break-words', task.brief + (task.brief.length >= 600 ? '...' : '')))
  Object.assign(button, { type: 'button', disabled: !can, onclick: () => change('pick', { task: task.id, on: !task.picked }) })
  box.append(make('h3', 'text-ivory', task.title))
  if (task.model) box.append(make('p', 'mt-0 text-xs text-amber', 'Model: ' + task.model))
  else if (task.needs !== 'any') box.append(make('p', 'mt-0 text-xs text-muted', 'For ' + (task.needs === 'claude' ? 'Claude Code' : 'Codex') + ' only'))
  if (task.yours === false) box.append(make('p', 'mt-0 text-xs text-muted', 'Your helper is set to another model.'))
  if (!task.fits) box.append(make('p', 'mt-0 text-xs text-muted', 'Needs more than your computer has.'))
  box.append(more, button)
  return box
}

// One line of the person's list of picked tasks: its place in the order, the task, who works on it now, and a
// button that takes it off the list.
function pickLine(task, place) {
  const line = make('li', 'flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2'), drop = make('button', 'ghost min-h-9 px-3 text-xs', 'Remove')
  const state = task.by === 'you' ? 'Your helper is doing this now.' : task.by ? task.by + ' is doing this now.' : 'Waiting for your helper.'
  Object.assign(drop, { type: 'button', ariaLabel: 'Remove from your list: ' + task.title, onclick: () => change('pick', { task: task.id, on: false }) })
  line.append(make('span', 'w-6 text-right tabular-nums text-muted', place + '.'), make('span', 'min-w-0 flex-1 basis-60 text-ivory', task.title))
  if (task.model) line.append(make('span', 'text-xs text-amber', task.model))
  line.append(make('span', 'text-sm ' + (task.by === 'you' ? 'text-[#9fe0b0]' : 'text-muted'), state), drop)
  return line
}

// The list shows while the person picks the tasks, or has picked any.
function picksList(picks, mode) {
  $('picks-box').hidden = mode !== 'manual' && !picks.length
  $('picks').hidden = !picks.length
  $('picks').replaceChildren(...picks.map((task, index) => pickLine(task, index + 1)))
  $('picks-hint').textContent = !picks.length ? 'Nothing picked yet. Open a group under Tasks waiting and press "Do this one".'
    : (mode === 'manual' ? 'Your helper does these in this order.' : 'Your helper does these first, in this order.') + ' A task that is finished, by you or by anyone else, leaves the list by itself.'
}

async function refresh() {
  let view
  try { view = await call('queue') } catch { return }
  helperCard(view.helper)
  headerSign($('helper-sign'), view.helper)
  picksList(view.picks || [], view.helper.mode)
  // A task whose words are open stays open when the list is read again.
  const opened = new Set([...$('queue').querySelectorAll('article details[open]')].map(box => box.parentElement.dataset.id))
  $('queue').replaceChildren(...KINDS.filter(([kind]) => view.open.some(task => task.kind === kind)).map(([kind, name, words]) => {
    const tasks = view.open.filter(task => task.kind === kind)
    const group = make('details'), head = make('summary', 'cursor-pointer px-4 py-3 hover:bg-panel'), grid = make('div', 'grid gap-3 border-t border-line p-4 md:grid-cols-2')
    head.append(make('span', 'font-serif text-xl text-ivory', name), make('span', 'ml-3 text-sm tabular-nums text-amber', tasks.length + (tasks.length === 1 ? ' task' : ' tasks')), make('span', 'ml-3 text-sm text-muted', words))
    grid.append(...tasks.map(task => {
      const box = taskCard(task, view.helper.mode)
      box.dataset.id = task.id
      box.querySelector('details').open = opened.has(task.id)
      return box
    }))
    group.append(head, grid)
    group.dataset.kind = kind
    // A group starts open when the person picks tasks by hand, or has picked one in it.
    group.open = groupOpen[kind] ?? (view.helper.mode === 'manual' || tasks.some(task => task.picked))
    head.onclick = () => { groupOpen[kind] = !group.open }
    return group
  }))
  $('queue').hidden = !view.open.length
  $('queue-hint').textContent = !view.open.length ? 'No task is waiting right now.'
    : view.helper.mode === 'manual' ? 'Open a group and pick tasks.' : 'Rendering comes first, then the other groups in this order. Open a group to pick what comes next.'
  $('busy').replaceChildren(...view.working.map(row => {
    const line = make('li', 'flex items-start gap-2' + (row.yours ? ' text-ivory' : ' text-muted'))
    line.append(portrait(row.pic, 28), make('span', '', row.shown + (row.yours ? ' (you)' : '') + ' is working on ' + row.title + (row.step ? ' (' + row.step + ')' : '') + ', since ' + time(row.since)))
    return line
  }))
  if (!view.working.length) $('busy').append(make('li', 'text-muted', 'Nobody right now.'))
  ownMachines(new Set(view.working.map(row => row.shown))).catch(() => {})
}

// The project's own rented machines take their jobs from its batch queue, not from the tasks above, so the task list
// does not know them. The shared "who is at work" answer does. One line for each machine that reports now, with the
// newest thing it said it is doing. A machine already listed as holding a task is left out.
async function ownMachines(listed) {
  const crew = await (await fetch('/api/contribute/working')).json()
  const lines = crew.who.filter(one => !one.pic && !listed.has(one.name)).map(one => {
    const said = crew.reports.find(report => report.source === one.name)
    const line = make('li', 'flex items-start gap-2 text-muted own-machine')
    line.append(portrait(one.name, 28), make('span', '', one.name + (said && !said.done ? ' is working on ' + said.doing + ', since ' + time(said.at) : ' is between tasks')))
    return line
  })
  if (!lines.length) return
  // The list may have been drawn again while the answer was on its way: drop the lines of an earlier answer.
  $('busy').querySelectorAll('.own-machine').forEach(line => line.remove())
  if (!listed.size) $('busy').replaceChildren()
  $('busy').append(...lines)
}

// ---- The work board. It has two halves. "Your contributions" is what this person sent, drawn by contributions.js.
// "All contributors" is every object the project's agents are making: board.json comes from the project's own
// review records, with pictures of game renders only.
const HALVES = [['mine', 'Your contributions'], ['all', 'All contributors']]
const GROUPS = [['Processing', 'Being made'], ['Pending', 'Waiting'], ['Done', 'Done']]
// items is what has been read of the group that shows, counts is how many objects each group holds, more says whether older ones follow.
let items = [], counts = {}, more = false, marked = new Set(), marks = {}, showing = 'Processing', half = 'mine', published = false

// The two buttons that switch halves. "All contributors" stays greyed out until the project has published its board.
function drawHalves() {
  $('board-who').replaceChildren(...HALVES.map(([key, label]) => {
    const button = make('button', 'ghost disabled:cursor-not-allowed disabled:opacity-40' + (key === half ? ' border-amber bg-panel text-amber' : ''), label)
    Object.assign(button, { type: 'button', disabled: key === 'all' && !published, ariaPressed: String(key === half), onclick: () => { half = key; drawHalves() } })
    return button
  }))
  $('board-mine').hidden = half !== 'mine'
  $('board-all').hidden = half !== 'all'
}

function shotCard(shot, item) {
  const box = make('figure', 'w-44 shrink-0'), picture = make('img', 'aspect-[4/3] w-full cursor-zoom-in rounded bg-panel object-contain'), bad = marked.has(shot.id)
  const label = { accepted: 'Accepted', best: 'Best so far', rejected: 'Rejected' }[shot.pick] || (shot.before ? 'Before any change' : '')
  const words = [shot.stage, shot.view].filter(Boolean).join(' / ')
  Object.assign(picture, { src: '/api/contribute/shot/' + shot.id, alt: item.title + ': ' + words, loading: 'lazy' })
  picture.onclick = () => {
    $('zoom-picture').src = picture.src
    $('zoom-words').textContent = item.title + ' / ' + words + ' / ' + grade(shot.score) + (label ? ' / ' + label : '')
    $('zoom').showModal()
  }
  const mark = make('button', 'mt-1 text-xs ' + (bad ? 'text-[#ff8a80]' : 'link'), bad ? 'You marked this as bad. Undo' : 'Mark as bad')
  Object.assign(mark, { type: 'button', ariaPressed: String(bad) })
  mark.onclick = () => post('flag', { shot: shot.id, bad: !bad, what: item.title + ' / ' + words }).then(() => { bad ? marked.delete(shot.id) : marked.add(shot.id); marks[shot.id] = (marks[shot.id] || 0) + (bad ? -1 : 1); box.replaceWith(shotCard(shot, item)) }, error => say(error.message))
  const caption = make('figcaption', 'mt-1 text-xs text-muted')
  caption.append(make('span', 'mr-2 font-semibold tabular-nums ' + (shot.score === null ? '' : 'text-ivory'), grade(shot.score)), label ? make('span', 'mr-2 rounded bg-panel px-1 text-amber', label) : '', make('span', 'block truncate', words),
    shot.at ? make('span', 'block', time(shot.at) + (shot.by ? ', ' + shot.by : '')) : '', shot.issues ? make('span', 'block', 'Found: ' + shot.issues) : '', marks[shot.id] > 0 ? make('span', 'block', marks[shot.id] + (marks[shot.id] === 1 ? ' person marked this as bad' : ' people marked this as bad')) : '')
  box.append(picture, caption, mark)
  return box
}

function itemRow(item) {
  const box = make('details'), head = make('summary', 'cursor-pointer px-4 py-2 hover:bg-panel', item.title)
  const kept = item.shots.find(shot => shot.pick === 'accepted' || shot.pick === 'best')
  head.append(make('span', 'ml-3 text-sm text-muted', item.group || ''), make('span', 'ml-3 text-sm tabular-nums text-amber', kept ? grade(kept.score) : ''),
    make('span', 'ml-3 text-sm text-muted', item.shots.length === 1 ? '1 picture' : item.shots.length + ' pictures'),
    make('span', 'ml-3 text-sm text-muted', item.at ? (item.status === 'Done' ? 'done ' : '') + time(item.at) : ''))
  // The pictures are made when the row is first opened, so a closed row loads none.
  box.ontoggle = () => {
    if (!box.open || box.childElementCount > 1) return
    const strip = make('div', 'flex gap-3 overflow-x-auto border-t border-line p-4')
    strip.append(...(item.shots.length ? item.shots.map(shot => shotCard(shot, item)) : [make('p', 'mt-0 text-sm text-muted', 'No picture yet.')]))
    box.append(strip)
  }
  box.append(head)
  return box
}

// Draw the group that shows. Rows read with "Load next 50" are added below the ones already there, which stay as they are.
function drawBoard(added) {
  $('board-tabs').replaceChildren(...GROUPS.map(([status, label]) => {
    const button = make('button', 'ghost' + (status === showing ? ' border-amber bg-panel text-amber' : ''), label + ' (' + (counts[status] || 0) + ')')
    Object.assign(button, { type: 'button', ariaPressed: String(status === showing), onclick: () => board(status) })
    return button
  }))
  if (added) $('board-list').append(...added.map(itemRow))
  else $('board-list').replaceChildren(...items.map(itemRow))
  if (!items.length) $('board-list').append(make('p', 'text-muted', 'Nothing here right now.'))
  Object.assign($('board-more'), { hidden: !more, onclick: () => board(showing, items.length) })
}

// Read one group of the board: its newest fifty objects, or the fifty after the ones already read.
async function board(status = showing, from = 0) {
  try {
    const data = await call('work?status=' + status + '&from=' + from)
    items = from ? [...items, ...data.items] : data.items
    showing = status
    counts = data.counts
    more = data.more
    if (!published) {
      const mine = await call('flags').catch(() => ({ mine: [], counts: {} }))
      marked = new Set(mine.mine)
      marks = mine.counts
      published = true
      drawHalves()
    }
    drawBoard(from ? data.items : null)
  } catch { /* "All contributors" stays greyed out until the project publishes its board. */ }
}

export function dashboard(report) {
  say = report
  $('keep').addEventListener('toggle', event => { if (event.isTrusted) $('keep').dataset.touched = '1' })
  $('show-steps').onclick = () => { Object.assign($('keep'), { hidden: false, open: true }).dataset.wanted = '1'; $('keep').scrollIntoView({ block: 'nearest' }) }
  setInterval(clock, 1000)
  drawHalves()
  $('zoom-close').onclick = () => $('zoom').close()
  $('zoom').onclick = event => { if (event.target === $('zoom')) $('zoom').close() }
  refresh()
  setInterval(() => document.hidden || refresh(), 20000)
  board()
}
