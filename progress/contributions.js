// The signed-in person's own page: what they sent, pictures of the improvement, and tokens by UTC day.
// See docs-project/contributors.md.
import { emblem, readLook } from './avatar.js'
import { $, afterGoogle, art, call, count, make, money, post, row, signInBox, signOut } from './contributor.js'
import { portrait, square, stored } from './portrait.js'
import { drawShop, profilePortrait } from './avatar-shop.js'
import { dashboard } from './dashboard.js'
import { showHeaderAccount } from './site-header.js'

// Messages show at the top of the page, and inside the settings card while it is open.
const say = text => { $('status').textContent = $('settings-status').textContent = text }
const dollars = usd => 'US$' + Number(usd).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const STATES = { pending: ['Waiting for review', 'text-amber'], accepted: ['Accepted', 'text-ivory'], rejected: ['Not used', 'text-muted'] }
const PERIODS = [['day', 'Today'], ['month', 'This month'], ['year', 'This year'], ['all', 'All time']]

// An upload that still waits for review is served only to its sender, who is known by the session cookie.
function picture(label, value, score = null, noUpdate = false, scored = false) {
  const figure = make('figure'), image = make('img', 'aspect-[8/5] w-full rounded bg-panel object-contain')
  image.alt = label
  image.loading = 'lazy'
  if (/^[0-9a-f]{32}\.(jpg|png|webp)$/.test(value)) image.src = '/api/contribute/file/' + value
  else if (/^(https:\/\/|\/)/.test(value)) image.src = value
  const caption = make('figcaption', 'mt-1 text-sm', label)
  if (scored) {
    const grade = score == null ? 'Unscored' : score + ' / 100'
    caption.append(make('strong', 'ml-2 tabular-nums ' + (noUpdate ? 'text-[#ff8a80]' : 'text-ivory'), grade))
  }
  figure.append(image, caption)
  return figure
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
  const body = make('div', 'border-t border-line p-4')
  if (item.kind === 'token') body.append(make('p', 'mt-0 text-sm', count(item.tokens) + ' tokens with ' + item.model + (item.cost ? ', about ' + dollars(item.cost) + ' at list prices' : '')))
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
  if (item.text) body.append(make('p', 'whitespace-pre-wrap break-words', item.text))
  const token = item.kind === 'token'
  const result = item.current || item.completed
  const shots = [
    ['Before', item.previous, item.before_score, false, token],
    [item.no_update ? 'Generated attempt' : 'After', result, item.result_score, item.no_update, token],
    ['Finished', item.current && item.completed !== item.current ? item.completed : null],
    ['Photo', item.image],
  ].filter(pair => pair[1])
  if (shots.length) {
    const grid = make('div', 'mt-3 grid gap-3 sm:grid-cols-2')
    grid.append(...shots.map(pair => picture(...pair)))
    body.append(grid)
  }
  if (token && (item.previous || item.no_update || item.result_score != null) && !result) {
    const grade = item.result_score == null ? 'Unscored' : item.result_score + ' / 100'
    body.append(make('p', 'mt-3 text-sm ' + (item.no_update ? 'text-[#ff8a80]' : 'text-muted'), 'Result screenshot unavailable. ' + grade))
  }
  if (!body.children.length) body.append(make('p', 'mt-0 text-sm text-muted', 'Nothing more to show.'))
  box.append(head, body)
  return box
}

// Rows read with "Load next 50", and whether still older ones follow.
let older = [], olderMore = null, profile, freeOnly = false

function draw(data) {
  showHeaderAccount(data)
  const out = make('button', 'ghost', 'Sign out')
  out.onclick = () => signOut().then(load, error => say(error.message))
  profile = data
  const change = Object.assign(make('button', 'ghost', 'Change'), { type: 'button', onclick: () => openShop(false) })
  $('who').replaceChildren(profilePortrait(data), change, make('span', 'font-serif text-2xl', data.shown), art(emblem(readLook(data.look).emblem, 28)),
    make('span', 'text-sm text-muted', 'Signed in as ' + data.name), out)

  // Settings: the nickname, a cartoon to choose, or the person's own picture.
  if (document.activeElement !== $('nick')) $('nick').value = data.nick
  $('own-state').replaceChildren(...(data.avatar_new ? [portrait(data.avatar_new, 44), 'Sent. Others see it once the owner has checked it.']
    : stored(data.pic) ? [portrait(data.pic, 44), 'Your own picture is in use. Pick a cartoon to change back.'] : []))

  $('sums').replaceChildren(...PERIODS.map(([name, label]) => {
    const sum = data.sums[name], tile = make('div', 'rounded border border-line p-3')
    tile.append(make('div', 'eyebrow', label), make('div', 'mt-1 font-serif text-3xl tabular-nums', count(sum.tokens)),
      make('div', 'mt-1 text-sm text-muted', count(sum.accepted) + ' accepted'), make('div', 'text-sm text-muted', dollars(sum.usd) + ' at list prices, ' + count(sum.tasks) + (sum.tasks === 1 ? ' task' : ' tasks')))
    return tile
  }))

  // The same figures for each AI model. A token of one model is not worth a token of another, so they are not added up.
  $('models').replaceChildren()
  if (data.models.length) row($('models'), ['Model', 'Tokens', 'Accepted', 'List price', 'Tasks'], 'th')
  for (const one of data.models) row($('models'), [one.model, count(one.tokens), count(one.accepted), dollars(one.usd), count(one.tasks)])
  $('days').replaceChildren()
  if (data.days.length) row($('days'), ['Day (UTC)', 'Model', 'Tokens', 'Accepted', 'List price', 'Tasks'], 'th')
  for (const day of data.days) row($('days'), [day.day, day.model, count(day.tokens), count(day.accepted), dollars(day.usd), count(day.tasks)])
  if (!data.days.length) row($('days'), ['No tokens yet. Start the helper with the steps above.'])

  // A line the person opened stays open when the page reads its data again.
  const opened = new Set([...$('work').children].filter(box => box.open).map(box => box.id))
  // The newest fifty are read again each time. Older rows the person loaded stay below them.
  const rows = [...new Map([...data.work, ...older].map(item => [item.id, item])).values()]
  $('work').replaceChildren(...rows.map(item => Object.assign(card(item), { open: opened.has('sent-' + item.id) })))
  if (!rows.length) $('work').append(make('p', '', 'Nothing sent yet.'))
  Object.assign($('work-more'), { hidden: !(olderMore ?? data.more), onclick: async () => {
    try {
      const next = await call('mine/work?from=' + rows.length)
      older = [...older, ...next.work]
      olderMore = next.more
      draw(data)
    } catch (error) { say(error.message) }
  } })

  const has = data.hardware
  $('computer').textContent = has.os ? has.os + ', ' + has.cores + ' cores, ' + has.ram + ' GB memory, ' + (has.gpu ? has.gpu + ' with ' + has.vram + ' GB' : 'no NVIDIA graphics card') +
    ', ' + has.disk + ' GB free disk. Programs: ' + (has.programs.join(', ') || 'none') + '. Tasks that need more are not handed to you.'
    : 'Shown once the helper has taken its first task.'
}

let started = false
function openShop(starter) {
  if (!profile) return
  freeOnly = starter
  $('shop-status').textContent = ''
  drawShop(profile, freeOnly, saveLook)
  if (!$('avatar-shop').open) $('avatar-shop').showModal()
}

async function saveLook(data) {
  await load()
  if ($('avatar-shop').open) drawShop({ ...profile, ...data }, freeOnly, saveLook)
  $('shop-status').textContent = 'Look saved.'
}

$('close-shop').onclick = () => $('avatar-shop').close()

async function load(newAccount = false) {
  let data = null
  try { data = await call('mine') } catch (error) { if (error.status !== 401) say(error.message) }
  $('signin').hidden = $('intro').hidden = Boolean(data)
  $('mine').hidden = !data
  if (data) { draw(data); if (newAccount === true) openShop(true) }
  else showHeaderAccount(null)
  // The dashboard starts once, the first time the person is known to be signed in.
  if (data && !started) { started = true; dashboard(say) }
  // A link that ends in #settings opens the card once.
  if (data && location.hash === '#settings') {
    history.replaceState(null, '', location.pathname)
    $('settings').showModal()
  }
  else if (!data && !afterGoogle($('signin'), load, say)) signInBox($('signin'), load, say)
}

$('open-settings').onclick = () => { say(''); $('settings').showModal() }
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

// The page in three tabs: the helper, the person's figures, and the tasks. The address names the tab that shows
// (#helper, #stats or #tasks), so a link can open one and Back returns to the tab before.
const TABS = ['helper', 'stats', 'tasks']
function tabs() {
  const showing = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : TABS[0]
  for (const panel of document.querySelectorAll('[data-tab]')) panel.hidden = panel.dataset.tab !== showing
  for (const button of $('tabs').children) {
    const on = button.dataset.show === showing
    button.className = 'ghost' + (on ? ' border-amber bg-panel text-amber' : '')
    button.setAttribute('aria-selected', String(on))
    button.onclick = () => { location.hash = button.dataset.show }
  }
}
addEventListener('hashchange', tabs)
tabs()

load()
