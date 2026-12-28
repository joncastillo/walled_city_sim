// The signed-in person's own page: what they sent, pictures of the improvement, and tokens by UTC day.
// See docs/contributors.md.
import { emblem, readLook } from './avatar.js'
import { $, afterGoogle, art, call, count, make, money, post, row, signInBox, signOut } from './contributor.js'
import { portrait, square, stored } from './portrait.js'
import { drawShop, profilePortrait } from './avatar-shop.js'
import { dashboard, zoom } from './dashboard.js'
import { showHeaderAccount } from './site-header.js'
import { crossfade } from './view-transition.js'
import { wholeRating } from '../../tools/workflow/rating.js'

// Messages show at the top of the page, and inside the settings card while it is open.
const say = text => { $('status').textContent = $('settings-status').textContent = text }
const dollars = usd => 'US$' + Number(usd).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const STATES = { pending: ['Waiting for review', 'text-amber'], accepted: ['Accepted', 'text-ivory'], rejected: ['Not used', 'text-muted'] }
const PERIODS = [['day', 'Today'], ['month', 'This month'], ['year', 'This year'], ['all', 'All time']]

const frame = 'aspect-[8/5] w-full rounded border border-line bg-panel'
const hoverPreview = make('div', 'pointer-events-none fixed inset-auto m-0 overflow-hidden rounded border border-line bg-panel shadow-lg')
hoverPreview.setAttribute('popover', 'manual')
hoverPreview.setAttribute('aria-hidden', 'true')
document.body.append(hoverPreview)

function previewImage(button, src) {
  if (!hoverPreview.showPopover || !matchMedia('(hover: hover)').matches) return
  const bounds = button.getBoundingClientRect(), width = Math.min(400, innerWidth - 24)
  const left = Math.max(12, Math.min(bounds.left, innerWidth - width - 12))
  const height = width * 5 / 8
  const top = bounds.top - height - 8 >= 12 ? bounds.top - height - 8 : Math.min(bounds.bottom + 8, innerHeight - height - 12)
  Object.assign(hoverPreview.style, { left: left + 'px', top: Math.max(12, top) + 'px', width: width + 'px' })
  hoverPreview.replaceChildren(Object.assign(make('img', 'block aspect-[8/5] w-full object-contain'), { src, alt: '' }))
  hoverPreview.showPopover()
}

function picture(label, value, score = null, noUpdate = false, scored = false) {
  const figure = make('figure', 'min-w-0'), caption = make('figcaption', 'mt-1 text-sm text-ivory', label)
  const src = stored(value) ? '/api/contribute/file/' + value : /^[0-9a-f]{64}$/.test(value || '') ? '/api/contribute/shot/' + value
    : typeof value === 'string' && /^(https:\/\/|\/(?![\/\\]))/.test(value) ? value : ''
  const placeholder = words => make('div', frame + ' grid place-items-center p-2 text-center text-xs text-muted', words)
  if (src) {
    const button = Object.assign(make('button', 'block w-full cursor-zoom-in'), { type: 'button', ariaLabel: 'Enlarge ' + label })
    button.onpointerenter = event => { if (event.pointerType === 'mouse') previewImage(button, src) }
    button.onpointerleave = () => hoverPreview.hidePopover?.()
    button.onclick = () => { hoverPreview.hidePopover?.(); zoom(src, label) }
    const image = make('img', frame + ' block object-contain')
    image.onerror = () => { hoverPreview.hidePopover?.(); button.replaceWith(placeholder('Screenshot could not be loaded')) }
    Object.assign(image, { alt: '', loading: 'lazy', src })
    button.append(image)
    figure.append(button)
  } else figure.append(placeholder('No screenshot saved'))
  if (scored) {
    const rating = wholeRating(score)
    const grade = rating == null ? 'Not scored yet' : rating + '%'
    const tone = score == null ? 'text-muted' : noUpdate ? 'text-[#ef9a9a]' : 'text-[#e9bf79]'
    caption.append(make('span', 'block text-xs tabular-nums ' + tone, grade))
  }
  figure.append(caption)
  return figure
}

function changeNotes(text) {
  const notes = make('details', 'm-0 overflow-visible')
  const icon = Object.assign(make('summary', 'grid size-11 list-none place-items-center rounded border border-line text-base hover:bg-panel', 'i'),
    { ariaLabel: 'Change notes', title: 'Change notes' })
  let pinned = false
  notes.onpointerenter = event => { if (event.pointerType === 'mouse') notes.open = true }
  notes.onpointerleave = () => { if (!pinned) notes.open = false }
  icon.onclick = event => { event.preventDefault(); pinned = !pinned; notes.open = pinned }
  notes.append(icon, make('p', 'mt-2 max-w-none whitespace-pre-wrap break-words text-sm', text))
  return notes
}

// What the agent that checked a report found.
const CHECKED = { fixed: 'An AI agent checked this and sent a fix. The fix waits for review.', right: 'An AI agent checked this and found it right. The work is queued.',
  wrong: 'An AI agent checked this against the project sources and found it mistaken.', unsure: 'An AI agent could not tell. A person will look at it.' }

// One line for each thing sent. A click opens it to show the details and pictures.
function card(item) {
  const box = Object.assign(make('details'), { id: 'sent-' + item.id })
  const [state, tone] = item.no_update ? ['No update kept', 'text-[#ff8a80]'] : STATES[item.state] || [item.state, 'text-muted']
  const what = { token: item.title || 'Agent task', photo: (item.private ? 'Private reference photo' : 'Reference photo') + (item.anonymize ? '' : ', faces may be used for the scene'),
    note: 'Report on ' + item.place, money: money(item.cents) + ' toward servers' }[item.kind]
  const head = make('summary', 'cursor-pointer px-4 py-2 text-amber hover:bg-panel', item.at.slice(0, 10) + ' - ' + what)
  head.append(make('span', 'ml-3 text-sm ' + tone, state))
  if (item.kind === 'token') head.append(make('span', 'ml-3 text-sm text-muted tabular-nums', count(item.tokens) + ' tokens'))
  box.dataset.search = [head.textContent, item.model, item.text].filter(Boolean).join(' ').toLowerCase()
  box.append(head)
  box.ontoggle = () => {
    if (!box.open) return
    box.ontoggle = null
    box.append(workDetail(item))
  }
  return box
}

function workDetail(item) {
  const body = make('div', 'border-t border-line p-4')
  const token = item.kind === 'token', result = item.current || item.completed
  const shots = []
  if (token) {
    shots.push(picture('Original', item.previous, item.before_score, false, true),
      picture('Revision 1', result, item.result_score, item.no_update, true))
    if (item.current && item.completed && item.completed !== item.current) shots.push(picture('Final', item.completed))
  } else if (item.image) shots.push(picture('Photo', item.image))
  if (shots.length) {
    const grid = make('div', 'mb-3 grid grid-cols-2 gap-3 sm:justify-start sm:grid-cols-[repeat(auto-fit,minmax(0,9rem))]')
    grid.append(...shots)
    body.append(grid)
  }
  if (token) {
    const usage = make('p', 'mt-0 text-sm', count(item.tokens) + ' tokens with ' + item.model)
    if (item.cost) usage.append(make('span', 'block text-xs text-muted', 'About ' + dollars(item.cost) + ' in equivalent API costs (estimate only)'))
    body.append(usage)
    if (item.text) body.append(changeNotes(item.text))
  }
  // A fix that was accepted is in the game. The agent's own words follow when it left any.
  const checked = item.triage === 'fixed' && item.state === 'accepted' ? 'An AI agent checked this and fixed it.' : CHECKED[item.triage]
  if (checked) body.append(make('p', 'mt-0 text-sm text-muted', checked + (item.triage_note ? ' It said: ' + item.triage_note : '')))
  // The verdict with its evidence: what was checked, who read the work, and the commit it went into the game with.
  if (item.review_note) {
    const why = item.state === 'accepted' ? 'Why it was accepted' : item.state === 'rejected' ? 'Why it was refused. The task is open again for someone to redo.' : 'Why it still waits'
    body.append(make('h4', 'text-sm font-semibold text-ivory', why), make('p', 'mt-1 max-w-none whitespace-pre-wrap break-words text-sm', item.review_note))
  }
  if (item.commit_sha) {
    const change = Object.assign(make('a', 'link mt-2 inline-block text-sm', 'See the change on GitHub'), { href: 'https://github.com/joncastillo/walled_city_sim/commit/' + item.commit_sha, target: '_blank', rel: 'noopener' })
    body.append(change)
  }
  if (!token && item.text) body.append(make('p', 'whitespace-pre-wrap break-words', item.text))
  if (!body.children.length) body.append(make('p', 'mt-0 text-sm text-muted', 'Nothing more to show.'))
  return body
}

let profile, freeOnly = false, workLoaded = false, workOffset = 0, workReading = false, statsReading = false, statsReady = false

function filterWork() {
  const words = $('work-filter').value.trim().toLowerCase().match(/\S+/g) || []
  const cards = [...$('work').children]
  for (const box of cards) box.hidden = !words.every(word => box.dataset.search.includes(word))
  $('work-hint').textContent = !cards.length ? 'Nothing sent yet.'
    : cards.every(box => box.hidden) ? 'No loaded contributions match. Try another search or load older entries.' : ''
}

async function loadWork(reset) {
  if (!profile || workReading) return
  const name = profile.name
  workReading = $('work-refresh').disabled = $('work-more').disabled = true
  $('work-hint').textContent = 'Loading contributions...'
  try {
    const { work, more } = await call('mine/work?from=' + (reset ? 0 : workOffset))
    if (profile?.name !== name) return
    const list = $('work')
    if (reset) { list.replaceChildren(); workOffset = 0 }
    list.append(...work.filter(item => !$('sent-' + item.id)).map(card))
    workOffset += work.length
    workLoaded = true
    $('work-more').hidden = !more
    filterWork()
  } catch (error) {
    if (profile?.name === name) $('work-hint').textContent = error.message
  } finally {
    workReading = $('work-refresh').disabled = $('work-more').disabled = false
  }
}

$('work-filter').oninput = () => { if (workLoaded) filterWork() }
$('work-refresh').onclick = () => loadWork(true)
$('work-more').onclick = () => loadWork(false)

function draw(data) {
  showHeaderAccount(data)
  profile = data
  const identity = make('div', 'min-w-0'), name = make('div', 'flex flex-wrap items-center gap-2')
  name.append(make('span', 'font-display text-xl break-words sm:text-2xl', data.shown), art(emblem(readLook(data.look).emblem, 20)))
  const session = make('div', 'mt-1 flex flex-wrap items-center gap-x-3 gap-y-1')
  session.append(make('span', 'text-xs text-muted', 'Signed in as ' + data.name))
  identity.append(name, session)
  $('who').replaceChildren(profilePortrait(data), identity)

  // Settings: the nickname, a cartoon to choose, or the person's own picture.
  if (document.activeElement !== $('nick')) $('nick').value = data.nick
  $('own-state').replaceChildren(...(data.avatar_new ? [portrait(data.avatar_new, 44), 'Sent. Others see it once the owner has checked it.']
    : stored(data.pic) ? [portrait(data.pic, 44), 'Your own picture is in use. Pick a cartoon to change back.'] : []))
}

function drawStats(data) {
  $('sums').replaceChildren(...PERIODS.map(([name, label]) => {
    const sum = data.sums[name], tile = make('div', 'rounded border border-line p-3')
    tile.append(make('div', 'eyebrow', label), make('div', 'mt-1 font-display text-3xl tabular-nums', count(sum.tokens)),
      make('div', 'mt-1 text-sm text-muted', count(sum.accepted) + ' accepted'),
      make('div', 'text-sm text-muted', dollars(sum.usd) + ' equivalent API costs'),
      make('div', 'text-sm text-muted', count(sum.tasks) + (sum.tasks === 1 ? ' task' : ' tasks')))
    return tile
  }))

  // The same figures for each AI model. A token of one model is not worth a token of another, so they are not added up.
  $('models').replaceChildren()
  if (data.models.length) row($('models'), ['Model', 'Tokens', 'Accepted', 'Equivalent API cost', 'Tasks'], 'th')
  for (const one of data.models) row($('models'), [one.model, count(one.tokens), count(one.accepted), dollars(one.usd), count(one.tasks)])
  $('days').replaceChildren()
  if (data.days.length) row($('days'), ['Day (UTC)', 'Model', 'Tokens', 'Accepted', 'Equivalent API cost', 'Tasks'], 'th')
  for (const day of data.days) row($('days'), [day.day, day.model, count(day.tokens), count(day.accepted), dollars(day.usd), count(day.tasks)])
  if (!data.days.length) row($('days'), ['No tokens yet. Start the helper with the steps above.'])

  const has = data.hardware
  $('computer').textContent = has.os ? has.os + ', ' + has.cores + ' cores, ' + has.ram + ' GB memory, ' + (has.gpu ? has.gpu + ' with ' + has.vram + ' GB' : 'no NVIDIA graphics card') +
    ', ' + has.disk + ' GB free disk. Programs: ' + (has.programs.join(', ') || 'none') + '. Tasks that need more are not handed to you.'
    : 'Shown once the helper has taken its first task.'
}

async function loadStats() {
  if (!profile || statsReading || statsReady) return
  const name = profile.name
  statsReading = true
  try {
    const data = await call('mine?summary=1')
    if (profile?.name === name) { drawStats(data); statsReady = true }
  } catch (error) {
    if (profile?.name === name) say(error.message)
  } finally { statsReading = false }
}

$('computer-details').ontoggle = () => { if ($('computer-details').open) loadStats() }

let started = false
function openShop(starter) {
  if (!profile) return
  freeOnly = starter
  $('shop-status').textContent = ''
  drawShop(profile, freeOnly, saveLook)
  if (!$('avatar-shop').open) $('avatar-shop').showModal()
}

function openAvatarLink() {
  if (!profile || location.hash !== '#avatars') return false
  const selected = $('tabs').querySelector('[aria-selected="true"]')?.dataset.show
  history.replaceState(null, '', location.pathname + location.search + (selected ? '#' + selected : ''))
  openShop(false)
  return true
}

async function saveLook(data) {
  await load()
  if ($('avatar-shop').open) drawShop({ ...profile, ...data }, freeOnly, saveLook)
  $('shop-status').textContent = 'Look saved.'
}

$('close-shop').onclick = () => $('avatar-shop').close()

async function load(newAccount = false) {
  let data = null
  try { data = await call('me') } catch (error) { if (error.status !== 401) say(error.message) }
  if (profile?.name !== data?.name) {
    workLoaded = statsReady = false
    workOffset = 0
    for (const id of ['work', 'sums', 'models', 'days', 'computer', 'work-hint']) $(id).replaceChildren()
    $('work-more').hidden = true
    $('work-filter').value = ''
    $('computer-details').open = false
  }
  $('admin-tab').hidden = data?.admin !== true
  $('tabs').toggleAttribute('data-admin', data?.admin === true)
  $('signin').hidden = $('intro').hidden = Boolean(data)
  $('mine').hidden = !data
  if (data) { draw(data); if (newAccount === true) openShop(!data.earned_tokens?.welcome) }
  else { profile = null; showHeaderAccount(null) }
  // The dashboard starts once, the first time the person is known to be signed in.
  if (data && !started) { started = true; dashboard(say) }
  // A link that ends in #settings opens the card once.
  if (data && location.hash === '#settings') {
    history.replaceState(null, '', location.pathname)
    $('settings').showModal()
  }
  else if (data && !openAvatarLink()) tabs()
  else if (!data && !afterGoogle($('signin'), load, say)) signInBox($('signin'), load, say)
}

$('open-settings').onclick = () => { say(''); $('settings').showModal() }
$('log-out').onclick = () => signOut().then(load, error => say(error.message))
$('open-earnings-shop').onclick = () => openShop(false)
$('close-settings').onclick = () => $('settings').close()
$('profile').onsubmit = async event => {
  event.preventDefault()
  try {
    const saved = await post('profile', { nick: $('nick').value })
    say(saved.nick ? 'Saved. Others now see you as ' + saved.nick + '.' : 'Saved. Others now see your username.')
    load()
  } catch (error) { say(error.message) }
}
$('own-picture').onchange = async event => {
  const [chosen] = event.target.files
  if (!chosen) return
  try {
    const form = new FormData()
    form.append('image', await square(chosen), 'picture')
    await call('avatar', { method: 'POST', body: form })
    $('shop-status').textContent = 'Picture sent. Others see it once the owner has checked it.'
    await load()
  } catch (error) { say(error.message || 'That file could not be read as a picture.') }
  event.target.value = ''
}
// The steps differ by computer. Windows has a starter to double-click: it fetches the newest helper and asks for the
// key, so the page shows the key alone and nobody types a command. A Mac or Linux takes one line in Terminal that
// fetches the newest helper into the folder kowloon-helper and starts it with the key.
let windows = /win/i.test(navigator.platform || navigator.userAgent), key = ''
function steps() {
  for (const part of document.querySelectorAll('[data-os]')) part.hidden = (part.dataset.os === 'win') !== windows
  $('other-os').textContent = windows ? 'Steps for a Mac or Linux' : 'Steps for Windows'
  // On a Mac or Linux the whole line, ready to paste, so nobody has to put the pieces together.
  const line = 'mkdir -p ~/kowloon-helper && cd ~/kowloon-helper && curl -fsSL ' + location.origin + '/contribute.py -o contribute.py && python3 contribute.py start --key '
  if (key) $('shown-key').value = windows ? key : line + key
}
$('other-os').onclick = () => { windows = !windows; steps() }
steps()
$('make-key').onclick = async () => {
  try {
    const made = await post('key', {})
    key = made.key
    steps()
    $('shown-key').hidden = $('copy-key').hidden = false
    say(windows ? 'Copy the key now. The starter asks for it. It is not shown again.' : 'Copy the line now and paste it in Terminal. It is not shown again.')
  } catch (error) { say(error.message) }
}
$('copy-key').onclick = () => navigator.clipboard.writeText($('shown-key').value).then(() => { $('copy-key').textContent = 'Copied' })

// The address names the open tab so a link can open it and Back returns to the previous tab.
const TABS = ['helper', 'stats', 'contributions', 'tasks', 'admin']
const tasks = document.querySelector('[data-tab="tasks"]')
function showTasks(showing) {
  tasks.hidden = showing !== 'tasks' && (showing !== 'helper' || $('helper').dataset.mode !== 'manual')
}

function tabs() {
  const requested = location.hash.slice(1)
  const allowed = TABS.includes(requested) && (requested !== 'admin' || profile?.admin === true)
  const showing = allowed ? requested : TABS[0]
  $('helper').hidden = showing !== 'helper' && showing !== 'tasks'
  for (const panel of document.querySelectorAll('[data-tab]')) panel.hidden = panel.dataset.tab !== showing
  showTasks(showing)
  for (const button of $('tabs').children) {
    const on = button.dataset.show === showing
    button.className = 'ghost' + (on ? ' border-amber bg-panel text-amber' : '')
    button.setAttribute('aria-selected', String(on))
    button.onclick = () => { location.hash = button.dataset.show }
  }
  if (showing === 'contributions' && !workLoaded) loadWork(true)
  if (showing === 'stats') loadStats()
}
$('helper').addEventListener('helper-mode', () => showTasks($('tabs').querySelector('[aria-selected="true"]')?.dataset.show))
addEventListener('hashchange', () => { if (!openAvatarLink()) crossfade(tabs) })
tabs()

load()
