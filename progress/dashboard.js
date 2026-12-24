// The dashboard on the contributions page. It steers the helper on the person's computer, shows the tasks that wait
// and who works on what, and shows the work board: a small picture of every try with its score.
// See docs-project/contributors.md.
import { $, call, count, make, post } from './contributor.js'
import { headerSign, helperArt, helperState } from './helper-sign.js'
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
    : !online ? 'Not running on any computer right now. Start it with the steps below.'
    : paused ? 'Paused. Press Resume and it carries on.'
    : mode === 'manual' ? 'Running. Pick a task below and it starts within a minute.' : 'Running, and waiting for a task.'
  Object.assign($('helper-pause'), { textContent: paused ? 'Resume' : 'Pause', onclick: () => change('helper', { paused: !paused }) })
  $('helper-mode').replaceChildren(
    choice('Take tasks by itself', 'It works through the list, rendering first, until you press Pause.', mode === 'auto', () => change('helper', { mode: 'auto' })),
    choice('I pick the tasks', 'It does only the tasks you pick below, then waits for your next pick.', mode === 'manual', () => change('helper', { mode: 'manual' })))
  // While a helper runs, the card shows it at work, how long this run has lasted and what it has given so far.
  // The steps to start one show while none runs, or when the person asks for them.
  $('helper-live').hidden = !online
  $('keep').hidden = online && !$('keep').dataset.wanted
  if (!online && !$('keep').dataset.touched) $('keep').open = true
  if (!online) return
  // The picture is drawn again only when its state changed, so the hammer does not start over at every reading.
  if ($('helper-art').dataset.state !== helperState(helper)) {
    $('helper-art').dataset.state = helperState(helper)
    $('helper-art').replaceChildren(helperArt(helper, 76))
  }
  began = helper.since ? Date.now() - (helper.ran || 0) * 1000 : null
  clock()
  $('helper-tokens').textContent = count(helper.tokens)
  $('helper-tasks').textContent = (helper.tasks === 1 ? '1 task sent' : helper.tasks + ' tasks sent') + '. Tokens are counted when a task is sent.'
}

function taskCard(task, mode) {
  const box = make('article', 'flex flex-col gap-2 rounded border p-4 ' + (task.picked ? 'border-amber' : 'border-line') + (task.fits ? '' : ' opacity-50'))
  const more = make('details', 'm-0 text-sm text-muted'), button = make('button', task.picked ? 'ghost self-start' : 'action self-start',
    task.picked ? 'Picked. Let it go' : mode === 'manual' ? 'Do this one' : 'Do this one next')
  more.append(make('summary', 'cursor-pointer', 'What the task says'), make('p', 'mt-2 whitespace-pre-wrap break-words', task.brief + (task.brief.length >= 600 ? '...' : '')))
  Object.assign(button, { type: 'button', disabled: !task.fits, onclick: () => change('pick', { task: task.id, on: !task.picked }) })
  box.append(make('h3', 'text-ivory', task.title))
  if (task.needs !== 'any') box.append(make('p', 'mt-0 text-xs text-muted', 'For ' + (task.needs === 'claude' ? 'Claude Code' : 'Codex') + ' only'))
  if (!task.fits) box.append(make('p', 'mt-0 text-xs text-muted', 'Needs more than your computer has.'))
  box.append(more, button)
  return box
}

async function refresh() {
  let view
  try { view = await call('queue') } catch { return }
  helperCard(view.helper)
  headerSign($('helper-sign'), view.helper)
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
  $('queue-hint').textContent = !view.open.length ? 'No task is waiting right now. New ones are added as the project moves on.'
    : view.helper.mode === 'manual' ? 'Open a group and pick the tasks you want your helper to do.' : 'Your helper takes rendering tasks first, then the other groups in this order, oldest first. Open a group to pick one to be done next.'
  $('busy').replaceChildren(...view.working.map(row => {
    const line = make('li', 'flex items-start gap-2' + (row.yours ? ' text-ivory' : ' text-muted'))
    line.append(portrait(row.pic, 28), make('span', '', row.shown + (row.yours ? ' (you)' : '') + ' is working on ' + row.title + (row.step ? ' (' + row.step + ')' : '') + ', since ' + time(row.since)))
    return line
  }))
  if (!view.working.length) $('busy').append(make('li', 'text-muted', 'Nobody is working on a task from this list right now.'))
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
