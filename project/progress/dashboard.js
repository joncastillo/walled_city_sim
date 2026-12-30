// The dashboard steers the helper, shows the task queue, and displays the work board with scored tries.
// See docs/contributors.md.
import { $, call, count, make, post } from './contributor.js'
import { limitWords, usageTools } from './helper-sign.js'
import { showHeaderHelper } from './site-header.js'
import { helperFeedback } from './helper-feedback.js'
import { drawMotions } from './motion-queue.js'
import { bindHelperControls } from './helper-controls.js'
import { crossfade } from './view-transition.js'
import { wholeRating } from '../../tools/workflow/rating.js'

const time = at => new Date(at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })
const grade = score => {
  const rating = wholeRating(score)
  return rating == null ? 'Not scored yet' : rating + ' / 100'
}
let say = () => {}
// The kinds of task in the order the helper takes them, with what each means in plain words.
const KINDS = [['rendering', 'Rendering', 'Pictures and 3D models of the things in the city'], ['characters', 'Characters', 'Faces, and how people move'],
  ['motion', 'Motion', 'How people walk and handle things'], ['validation', 'Checks', 'Checking generated work'],
  ['narration', 'Narration', 'Lines Mei says about a place or a thing'], ['reports', 'Visitor reports', 'Checking and fixing what visitors told us'],
  ['reviews', 'Reviews', "Reading another contributor's work before it goes into the game"],
  ['map', 'New places', 'Adding streets and buildings to the map'], ['list', 'Lists', 'Organising work'], ['other', 'Other', 'Everything else']]
// The groups the person opened or closed by hand stay that way when the list is read again.
const groupOpen = {}

// A big button that is one of several choices. The chosen one is lit.
function choice(title, words, chosen, act) {
  const button = make('button', 'min-w-0 rounded border-2 p-2.5 text-left sm:p-3 ' +
    (chosen ? 'border-amber bg-panel' : 'border-line hover:border-muted'))
  Object.assign(button, { type: 'button', ariaPressed: String(chosen), onclick: act })
  button.append(make('span', 'block font-display text-base sm:text-lg ' + (chosen ? 'text-amber' : ''), title),
    make('span', 'mt-1 block text-xs text-muted sm:text-sm', words))
  return button
}

const change = (path, body, animate = false) => post(path, body).then(() => refresh(animate), error => say(error.message))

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
  const state = JSON.stringify([helper.selected_models, helper.reserve, helper.weekly_cap, helper.weekly_usd, helper.ready, helper.beyond_weekly])
  if ($('helper-settings').dataset.state === state) return
  $('helper-settings').dataset.state = state
  const set = body => change('helper', body)
  const selected = helper.selected_models || []
  const models = make('div', 'flex flex-wrap items-center gap-2')
  models.append(make('span', 'w-full text-sm text-muted sm:w-44', 'Which AI to use'))
  for (const [model, label, tool] of [['sonnet', 'Claude Sonnet', 'claude'], ['claude-fable-5-2', 'Claude Fable', 'claude'], ['codex', 'Codex (GPT Astra)', 'codex']]) {
    const on = selected.includes(model), unavailable = Array.isArray(helper.ready) && !helper.ready.includes(tool)
    const reason = unavailable ? AI_NAMES[tool] + ' was not found or signed in on your helper computer.' : ''
    const wrap = Object.assign(make('span'), { title: reason })
    const style = on ? 'border-amber bg-amber font-semibold text-ink' : 'border-line hover:bg-panel'
    const button = make('button', 'min-h-9 rounded-full border px-3 text-sm ' + style + (unavailable ? ' opacity-40' : ''), label)
    Object.assign(button, { type: 'button', disabled: unavailable, ariaPressed: String(on), ariaLabel: reason ? label + '. ' + reason : label,
      onclick: () => set({ selected_models: on ? selected.filter(item => item !== model) : [...selected, model] }) })
    wrap.append(button)
    models.append(wrap)
  }
  const limit = helper.weekly_cap ? 'tokens' : helper.weekly_usd ? 'usd' : 'none'
  const limits = pills('Weekly limit', [['none', 'No limit'], ['tokens', 'AI tokens'], ['usd', 'Equivalent US$']], limit, kind =>
    set({ weekly_cap: kind === 'tokens' ? helper.weekly_cap || 1000000 : 0, weekly_usd: kind === 'usd' ? helper.weekly_usd || 5 : 0 }))
  if (limit !== 'none') {
    const amount = Object.assign(make('input', 'min-h-9 w-32 rounded border border-line bg-ink px-2 text-sm'), { type: 'number', min: 1, value: limit === 'tokens' ? helper.weekly_cap : helper.weekly_usd, ariaLabel: limit === 'tokens' ? 'Tokens each week' : 'US dollars each week' })
    const save = Object.assign(make('button', 'ghost min-h-9', 'Save'), { type: 'button', onclick: () => set(limit === 'tokens' ? { weekly_cap: amount.value, weekly_usd: 0 } : { weekly_cap: 0, weekly_usd: amount.value }) })
    limits.append(amount, save, make('span', 'text-sm text-muted', 'a week'))
  }
  $('helper-settings').replaceChildren(
    models,
    limits,
    pills('Keep for yourself', helper.reserves.map(share => [share, share ? share + '%' : 'Share all for this week']), helper.reserve, reserve => set({ reserve })),
    beyondWeekly(helper, set),
    make('p', 'mt-0 max-w-none text-sm', 'The helper rests when your AI has less than that share of its own allowance left. Changes apply from the next task.'))
}

// What happens at the weekly limit of the person's AI. A 5-hour limit is waited out when it resets within the hour.
function beyondWeekly(helper, set) {
  const box = Object.assign(make('input'), { type: 'checkbox', checked: helper.beyond_weekly, onchange: () => set({ beyond_weekly: box.checked }) })
  const label = make('label', 'flex items-start gap-2 text-sm')
  label.append(box, make('span', '', 'Use beyond weekly limits (wait to reset). The helper sits idle until Claude or Codex answers again. Unticked, it stops and hands its task back, and a rented machine is destroyed.'))
  return label
}

// A dial with a needle: how much of the person's own AI allowance is left. Red is nearly empty, green is plenty.
const WINDOWS = { five_hour: 'in this 5-hour window', seven_day: 'this week' }
function dial(name, reading) {
  // The window with the least left decides. One that has started again since the reading counts as full.
  const live = (reading?.windows || []).map(one => ({ ...one, left: one.resets && Date.parse(one.resets) < Date.now() ? 100 : 100 - one.used })).sort((a, b) => a.left - b.left)[0]
  if (!live) {
    const box = make('div', 'w-40 text-center')
    box.append(make('div', 'text-sm text-muted', 'Usage pending'), make('div', 'eyebrow', AI_NAMES[name]))
    return box
  }
  const left = live.left, spot = share => [60 - 46 * Math.cos(Math.PI * share), 62 - 46 * Math.sin(Math.PI * share)].map(n => n.toFixed(1)).join(' ')
  const arc = (from, to, colour) => '<path d="M' + spot(from) + ' A46 46 0 0 1 ' + spot(to) + '" fill="none" stroke="' + colour + '" stroke-width="9" />'
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(share => '<line x1="60" y1="24" x2="60" y2="29" stroke="#101010" stroke-width="1.5" transform="rotate(' + (share * 180 - 90) + ' 60 62)" />').join('')
  const box = make('div', 'w-40 text-center')
  box.innerHTML = '<svg viewBox="0 0 120 72" width="150" class="mx-auto" aria-hidden="true">' + arc(0, 0.2, '#d9534f') + arc(0.2, 0.5, '#e8b04a') + arc(0.5, 1, '#6fd08c') + ticks
    + '<g class="needle" style="transform-origin:60px 62px;transform:rotate(-90deg);transition:transform 1.2s cubic-bezier(.3,1.4,.5,1)"><path d="M58.6 62 L60 20 L61.4 62 Z" fill="#f4f1ea" /></g>'
    + '<circle cx="60" cy="62" r="5" fill="#f4f1ea" /><circle cx="60" cy="62" r="2" fill="#101010" /></svg>'
  // The needle swings from empty to its place, like a meter that is switched on.
  requestAnimationFrame(() => requestAnimationFrame(() => { box.querySelector('.needle').style.transform = 'rotate(' + (left * 1.8 - 90) + 'deg)' }))
  box.append(make('div', 'font-display text-2xl tabular-nums', left + '% left'), make('div', 'eyebrow', AI_NAMES[name]))
  box.append(make('div', 'text-sm text-muted', (WINDOWS[live.name] || live.name) + (live.resets && live.left < 100 ? ', new on ' + new Date(live.resets).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) : '')))
  box.title = AI_NAMES[name] + ' said this after its last task.'
  return box
}

// One dial for each AI the person lets work.
function dials(helper) {
  const tools = usageTools(helper), state = JSON.stringify([tools, helper.limits])
  if ($('helper-dials').dataset.state === state) return
  $('helper-dials').dataset.state = state
  $('helper-dials').replaceChildren(...tools.map(name => dial(name, helper.limits?.[name])))
}

// When this run of the helper began. The clock on the card counts from it, once a second.
let began = null
function clock() {
  const seconds = began ? Math.max(0, Math.floor((Date.now() - began) / 1000)) : 0, two = n => String(n).padStart(2, '0')
  $('helper-clock').textContent = Math.floor(seconds / 3600) + ':' + two(Math.floor(seconds / 60) % 60) + ':' + two(seconds % 60)
}

function helperCard(helper) {
  const { mode, paused, online, lost, doing, stopping, stopped } = helper
  const card = $('helper'), changedMode = card.dataset.mode !== mode
  card.dataset.mode = mode
  const light = lost ? 'animate-pulse bg-[#ff6b5e]' : paused ? 'bg-amber' : doing ? 'animate-pulse bg-[#6fd08c]' : online ? 'bg-[#6fd08c]' : 'bg-line'
  $('helper-light').className = 'h-4 w-4 shrink-0 rounded-full ' + light
  const own = helper.limit
  $('helper-state').textContent = stopping ? 'Stop requested. Waiting for the helper to exit.'
    : stopped ? 'Stopped. Launch the helper to start a new run.'
    : own ? limitWords(own) : lost ? 'Lost its connection. "' + doing.title + '" is kept for ' + helper.keeps + ' more minutes. Check the internet on that computer.'
    : doing ? 'Working on: ' + doing.title + (doing.step ? ' (' + doing.step + ')' : '')
    : !online ? 'Not running. Start it with the steps below.'
    : paused ? 'Paused.'
    : helper.shortfall ? 'Waiting for a task that fits. ' + helper.shortfall + '.'
    : mode === 'manual' ? 'Running. Waiting for a task from your list.' : 'Running, waiting for a task.'
  const pause = $('helper-pause')
  pause.textContent = bindHelperControls(helper, $('helper-controls'), pause, $('helper-stop'), change)
  $('helper-mode').replaceChildren(
    choice('Automated', 'Picks are optional. Your helper tries them in order, then follows the project queue.', mode === 'auto',
      () => change('helper', { mode: 'auto' }, true)),
    choice('Interactive', 'Your helper only takes tasks you pick. It waits when your list runs out.', mode === 'manual',
      () => change('helper', { mode: 'manual' }, true)))
  // While a helper runs, the card shows it at work, how long this run has lasted and what it has given so far.
  // The steps to start one show while none runs, or when the person asks for them.
  helperSettings(helper)
  const rule = $('refine-rule')
  const floor = helper.refine_min || 3
  const limit = Math.max(floor, helper.refine_limit || 3)
  if (rule.dataset.value !== floor + '/' + limit) {
    rule.dataset.value = floor + '/' + limit
    const options = Array.from({ length: 8 }, (_, i) => [i + 3, String(i + 3), i + 3 < floor])
    rule.replaceChildren(pills('Checks without improvement', options, limit, n => change('helper', { refine_limit: n })),
      make('span', 'block mt-2', 'Keep the best version after this many consecutive ties or losses. ' +
        (helper.project_rule ? 'This sets the project default, including Vast.' :
          'For shared objects the highest requested limit applies.')))
    rule.hidden = false
  }
  drawEvidence(online || lost ? doing : null)
  drawRenders(helper.renders || [], online && doing)
  $('helper-live').hidden = !online || stopping
  $('show-steps-line').hidden = !online
  if (stopping || !online) began = null
  $('keep').hidden = online && !$('keep').dataset.wanted
  if (!online && !$('keep').dataset.touched) $('keep').open = mode !== 'manual'
  if (changedMode) card.dispatchEvent(new Event('helper-mode'))
  if (!online || stopping) return
  began = helper.since ? Date.now() - (helper.ran || 0) * 1000 : null
  clock()
  $('helper-tokens').textContent = count(helper.tokens)
  $('helper-tasks').textContent = helper.tasks === 1 ? '1 task sent' : helper.tasks + ' tasks sent'
  dials(helper)
}

function taskCard(task, mode) {
  // A task for another model than the helper is set to is dimmed and cannot be picked.
  const can = task.picked || (task.fits && task.yours !== false)
  const box = make('article', 'flex flex-col gap-2 rounded border p-4 ' + (task.picked ? 'border-amber' : 'border-line') + (can ? '' : ' opacity-50'))
  const more = make('details', 'm-0 text-sm text-muted'), button = make('button', task.picked ? 'ghost self-start' : 'film-pick min-h-11 self-start',
    task.picked ? 'On your list. Remove' : mode === 'manual' ? 'Do this one' : 'Do this one next')
  more.append(make('summary', 'cursor-pointer', 'What the task says'), make('p', 'mt-2 whitespace-pre-wrap break-words', task.brief + (task.brief.length >= 600 ? '...' : '')))
  Object.assign(button, { type: 'button', disabled: !can, onclick: () => change('pick', { task: task.id, on: !task.picked }) })
  box.append(make('h3', 'text-ivory', task.title))
  if (task.model) box.append(make('p', 'mt-0 text-xs text-amber', 'Model: ' + task.model))
  else if (task.needs !== 'any') box.append(make('p', 'mt-0 text-xs text-muted', 'For ' + (task.needs === 'claude' ? 'Claude Code' : 'Codex') + ' only'))
  const need = task.requires
  if (need) {
    const card = need.gpu ? need.vram + ' GiB free VRAM' : 'No GPU required'
    const tools = need.programs.length ? ' / ' + need.programs.join(', ') : ''
    box.append(make('p', 'mt-0 text-xs text-muted', need.cores + (need.cores === 1 ? ' CPU core' : ' CPU cores') +
      ' / ' + need.ram + ' GiB RAM / ' + need.disk + ' GiB disk / ' + card + tools))
  }
  if (task.yours === false) box.append(make('p', 'mt-0 text-xs text-muted', 'Your helper is set to another model.'))
  if (!task.fits) box.append(make('p', 'mt-0 text-xs text-muted', task.shortfall ? task.shortfall + '.' : 'Check the task requirements against your helper computer.'))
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
  $('picks-hint').textContent = !picks.length ? 'Open a group under Tasks waiting and press "Do this one".'
    : (mode === 'manual' ? 'Your helper works through your available picks in order.' : 'Your available picks come first, in this order.') + ' A task that is finished, by you or by anyone else, leaves the list by itself.'
}

// The film shows a shelf. Use a real task that fits this helper instead of
// promising that a specific object or a draft image will be available.
function guidePick(view, tasks) {
  const guide = $('pick-guide')
  guide.hidden = view.helper.mode !== 'manual'
  if (guide.hidden) return
  const picks = view.picks || []
  const current = picks.find(task => task.by === 'you')
  const available = tasks.find(task => task.fits && task.yours !== false && !task.picked)
  const sample = $('pick-example')
  sample.hidden = Boolean(picks.length) || !available
  const title = current ? 'Working on your pick' : picks.length ? 'Your picks' : 'Waiting for your picks'
  if ($('pick-title').textContent !== title) $('pick-title').textContent = title
  $('pick-state').textContent = current ? current.title + '. Watch for a draft to review.'
    : picks.length ? 'Your helper takes available picks in order. You can add more below.'
    : available ? 'Pick this task or browse the list. Your helper starts when it is running and free.'
    : tasks.length ? 'None of the tasks shown fit your current settings. Check the requirements or filters.'
    : view.open.length ? 'No tasks match your filters.' : 'No contributor tasks are waiting.'
  const key = sample.hidden ? '' : JSON.stringify(available)
  if (sample.dataset.task !== key) {
    sample.dataset.task = key
    sample.replaceChildren(...(sample.hidden ? [] : [taskCard(available, 'manual')]))
  }
}

// What the service last said, so that typing in the filter box draws the list again without asking anew.
let seen = null

const taskModel = task => task.model || 'No specific model'

function drawQueue(view) {
  const typed = $('queue-filter').value.toLowerCase().split(/\s+/).filter(Boolean)
  drawMotions(view.motions, typed)
  const select = $('queue-model'), model = select.value
  const models = [...new Set(view.open.map(taskModel).concat(model || []))].sort()
  if (models.join('\n') !== select.dataset.models) {
    select.replaceChildren(new Option('All models', ''), ...models.map(name => new Option(name, name)))
    select.value = model
    select.dataset.models = models.join('\n')
  }
  const filtering = Boolean(typed.length || model)
  const shown = view.open.filter(task => (!model || taskModel(task) === model) &&
    typed.every(word => (task.title + ' ' + task.brief).toLowerCase().includes(word)))
  guidePick(view, shown)
  const waits = view.open.length
  $('queue-count').textContent = filtering ? count(shown.length) + ' of ' + count(waits) + ' tasks'
    : count(waits) + (waits === 1 ? ' task available' : ' tasks available')
  // A task whose words are open stays open when the list is read again.
  const opened = new Set([...$('queue').querySelectorAll('article details[open]')].map(box => box.parentElement.dataset.id))
  $('queue').replaceChildren(...KINDS.filter(([kind]) => shown.some(task => task.kind === kind)).map(([kind, name, words]) => {
    const tasks = shown.filter(task => task.kind === kind)
    const group = make('details'), head = make('summary', 'cursor-pointer px-4 py-3 hover:bg-panel'), grid = make('div', 'grid gap-3 border-t border-line p-4 md:grid-cols-2')
    head.append(make('span', 'font-display text-xl text-ivory', name), make('span', 'ml-3 text-sm tabular-nums text-amber', tasks.length + (tasks.length === 1 ? ' task' : ' tasks')), make('span', 'ml-3 text-sm text-muted', words))
    grid.append(...tasks.map(task => {
      const box = taskCard(task, view.helper.mode)
      box.dataset.id = task.id
      box.querySelector('details').open = opened.has(task.id)
      return box
    }))
    group.append(head, grid)
    group.dataset.kind = kind
    // A group starts open when the person picks tasks by hand, or has picked one in it.
    group.open = filtering || (groupOpen[kind] ?? (view.helper.mode === 'manual' || tasks.some(task => task.picked)))
    head.onclick = () => { groupOpen[kind] = !group.open }
    return group
  }))
  $('queue').hidden = !shown.length
  $('queue-hint').textContent = !waits ? 'No contributor tasks are waiting.'
    : !shown.length ? 'No contributor tasks match these filters.'
    : view.helper.mode === 'manual' ? 'Choose "Do this one" to add a task to your list.'
    : 'Want to give a task priority? Choose "Do this one next" to add it after your earlier picks.'
}

async function refresh(animate = false) {
  let view
  try { view = await call('queue') } catch {
    $('queue-hint').textContent = 'Tasks could not be loaded. The page will try again shortly.'
    return
  }
  view.helper.limit = (view.limited || []).find(one => one.yours)
  const eligible = view.open.filter(task => task.yours !== false && (view.helper.mode !== 'manual' || task.picked))
  if (!eligible.some(task => task.fits)) view.helper.shortfall = eligible[0]?.shortfall
  const draw = () => {
    helperCard(view.helper)
    showHeaderHelper(view.helper, change)
    picksList(view.picks || [], view.helper.mode)
    seen = view
    drawQueue(view)
  }
  if (animate === true) await crossfade(draw)
  else draw()
}

// Which pictures this person marked as bad, and how many people marked each. Read once, when the page opens.
let marked = new Set(), marks = {}
async function flags() {
  const mine = await call('flags').catch(() => ({ mine: [], counts: {} }))
  marked = new Set(mine.mine)
  marks = mine.counts
}

function drawRenders(shots, doing) {
  const box = $('helper-renders-box'), strip = $('helper-renders')
  const visual = ['rendering', 'characters', 'motion', 'map'].includes(doing?.kind)
  box.hidden = !shots.length && !visual
  $('helper-capture-note').hidden = !visual
  const key = JSON.stringify(shots)
  if (strip.dataset.shots === key) return
  strip.dataset.shots = key
  strip.hidden = !shots.length
  strip.replaceChildren(...shots.map(shot => shotCard(shot, {})))
}

function drawEvidence(item) {
  const versions = item?.versions || [], references = item?.references || []
  const box = $('helper-versions-box'), strip = $('helper-versions'), photos = $('helper-references')
  box.hidden = !(versions.length || references.length)
  $('helper-versions-list').hidden = !versions.length
  $('helper-references-box').hidden = !references.length
  const key = JSON.stringify([item?.title, versions, references])
  if (box.dataset.evidence === key) return
  box.dataset.evidence = key
  strip.replaceChildren(...versions.map(shot => shotCard(shot, item)))
  photos.replaceChildren(...references.map(referenceCard))
}

function cutoutBoxes(boxes = []) {
  return boxes.map(([x, y, w, h]) => {
    const outline = make('span', 'absolute border-2 border-amber shadow-[0_0_0_1px_#000]')
    Object.assign(outline.style, { left: 100 * x + '%', top: 100 * y + '%', width: 100 * w + '%', height: 100 * h + '%' })
    return outline
  })
}

export function zoom(src, label, boxes) {
  const picture = $('zoom-picture')
  picture.src = src
  picture.alt = label
  $('zoom-words').textContent = label
  $('zoom-boxes').replaceChildren(...cutoutBoxes(boxes))
  $('zoom').showModal()
}

export function referenceCard(ref) {
  const box = make('figure', 'w-56 shrink-0')
  const badge = ref.boxes.length ? 'Reference photo with cutout outlined' : 'Reference photo'
  const label = badge + ': ' + ref.stage
  const button = Object.assign(make('button', 'relative block w-full cursor-zoom-in rounded bg-panel p-0'), {
    type: 'button', ariaLabel: label, onclick: () => zoom(ref.src, label, ref.boxes),
  })
  button.append(Object.assign(make('img', 'block h-auto w-full rounded'), { src: ref.src, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' }))
  const marks = make('span', 'pointer-events-none absolute inset-0')
  marks.setAttribute('aria-hidden', 'true')
  marks.append(...cutoutBoxes(ref.boxes))
  button.append(marks)
  const caption = make('figcaption', 'mt-1 text-xs text-muted', ref.stage)
  if (ref.basis === 'resident-recollection') caption.append(' / Supporting evidence only')
  if (ref.source) caption.append(Object.assign(make('a', 'link ml-2', 'Source'), { href: ref.source, target: '_blank', rel: 'noopener noreferrer' }))
  box.append(button, caption)
  return box
}

function shotCard(shot, item) {
  const box = make('figure', 'w-44 shrink-0'), bad = marked.has(shot.id)
  const label = shot.before ? 'Original' : { pending: 'In review', accepted: 'Accepted', best: 'Best so far', rejected: 'Not kept' }[shot.pick] || ''
  const words = [shot.stage, shot.view].filter(Boolean).join(' / ') || 'Revision'
  const desc = [item.title, words, grade(shot.score), label].filter(Boolean).join(' / ')
  // Older Workers returned the board shot's ID without its URL.
  const boardShot = /^[0-9a-f]{64}$/.test(shot.id || '')
  const src = shot.src || (boardShot ? '/api/contribute/shot/' + shot.id : '')
  const placeholder = text => make('div', 'grid aspect-[4/3] place-items-center rounded bg-panel text-xs text-muted', text)
  if (src) {
    const button = Object.assign(make('button', 'block w-full cursor-zoom-in rounded bg-panel p-0'), {
      type: 'button', ariaLabel: desc, onclick: () => zoom(src, desc),
    })
    button.append(Object.assign(make('img', 'block aspect-[4/3] w-full object-contain'), {
      src, alt: '', loading: 'lazy', onerror: () => button.replaceWith(placeholder('Screenshot could not be loaded')),
    }))
    box.append(button)
  } else box.append(placeholder('No screenshot saved'))
  const caption = make('figcaption', 'mt-2 text-xs text-muted')
  const colour = shot.pick === 'rejected' ? 'text-[#ff8a80]' : 'text-ivory'
  caption.append(make('strong', 'mr-2 text-sm tabular-nums ' + colour, grade(shot.score)),
    label ? make('span', 'rounded bg-panel px-1 text-amber', label) : '',
    make('span', 'block', words), shot.at ? make('span', 'block', time(shot.at) + (shot.by ? ', ' + shot.by : '')) : '',
    shot.issues ? make('span', 'block', 'Found: ' + shot.issues) : '')
  box.append(caption)
  if (shot.flag ?? boardShot) {
    const mark = Object.assign(make('button', 'mt-1 text-xs ' + (bad ? 'text-[#ff8a80]' : 'link'),
      bad ? 'You marked this as bad. Undo' : 'Mark as bad'), { type: 'button', ariaPressed: String(bad) })
    mark.onclick = () => post('flag', { shot: shot.id, bad: !bad, what: item.title + ' / ' + words }).then(() => {
      if (bad) marked.delete(shot.id)
      else marked.add(shot.id)
      marks[shot.id] = (marks[shot.id] || 0) + (bad ? -1 : 1)
      box.replaceWith(shotCard(shot, item))
    }, error => say(error.message))
    if (marks[shot.id] > 0) caption.append(make('span', 'block', marks[shot.id] + (marks[shot.id] === 1 ? ' person marked this as bad' : ' people marked this as bad')))
    box.append(mark)
  }
  return box
}

export function dashboard(report) {
  say = report
  helperFeedback(report)
  $('keep').addEventListener('toggle', event => { if (event.isTrusted) $('keep').dataset.touched = '1' })
  $('show-steps').onclick = () => { Object.assign($('keep'), { hidden: false, open: true }).dataset.wanted = '1'; $('keep').scrollIntoView({ block: 'nearest' }) }
  setInterval(clock, 1000)
  $('browse-tasks').onclick = () => {
    $('queue-filter').focus({ preventScroll: true })
    $('queue-filter').scrollIntoView({ block: 'center' })
  }
  $('queue-filter').oninput = () => seen && drawQueue(seen)
  $('queue-model').onchange = () => seen && drawQueue(seen)
  flags()
  $('zoom-close').onclick = () => $('zoom').close()
  $('zoom').onclick = event => { if (event.target === $('zoom')) $('zoom').close() }
  setInterval(() => document.hidden || refresh(), 20000)
  return refresh()
}
