// The signed-in person's own page: what they sent, pictures of the improvement, tokens by UTC day and the weekly budget.
// See docs-project/contributors.md.
import { emblem, readLook } from './avatar.js'
import { $, afterGoogle, art, call, count, make, money, post, row, signInBox, signOut } from './contributor.js'
import { FACES, portrait, square, stored } from './portrait.js'

const say = text => { $('status').textContent = text }
const dollars = usd => 'US$' + Number(usd).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const STATES = { pending: ['Waiting for review', 'text-amber'], accepted: ['Accepted', 'text-ivory'], rejected: ['Not used', 'text-muted'] }
const PERIODS = [['day', 'Today'], ['month', 'This month'], ['year', 'This year'], ['all', 'All time']]

// An upload that still waits for review is served only to its sender, who is known by the session cookie.
function picture(label, value) {
  const figure = make('figure'), image = make('img', 'aspect-[8/5] w-full rounded bg-panel object-contain')
  image.alt = label
  if (/^[0-9a-f]{32}\.(jpg|png|webp)$/.test(value)) image.src = '/api/contribute/file/' + value
  else if (/^(https:\/\/|\/)/.test(value)) image.src = value
  figure.append(image, make('figcaption', '', label))
  return figure
}

// What the agent that checked a report found.
const CHECKED = { fixed: 'An AI agent checked this and sent a fix. The fix waits for review.', right: 'An AI agent checked this and found it right. The work is queued.',
  wrong: 'An AI agent checked this against the project sources and found it mistaken.', unsure: 'An AI agent could not tell. A person will look at it.' }

function card(item) {
  const box = make('article', 'rounded border border-line p-4'), [state, tone] = STATES[item.state] || [item.state, 'text-muted']
  const what = { token: item.title || 'Agent task', photo: (item.private ? 'Private reference photo' : 'Reference photo') + (item.anonymize ? ', faces anonymized' : ''),
    note: 'Report on ' + item.place, money: money(item.cents) + ' toward servers' }[item.kind]
  const head = make('h3', 'flex flex-wrap items-baseline gap-x-3 text-amber', item.at.slice(0, 10) + ' - ' + what)
  head.append(make('span', 'text-sm ' + tone, state))
  box.append(head)
  if (item.kind === 'token') box.append(make('p', 'mt-1 text-sm', count(item.tokens) + ' tokens with ' + item.model + (item.cost ? ', about ' + dollars(item.cost) + ' at list prices' : '')))
  if (CHECKED[item.triage]) box.append(make('p', 'mt-1 text-sm text-muted', CHECKED[item.triage]))
  if (item.text) box.append(make('p', 'whitespace-pre-wrap break-words', item.text))
  const shots = [['Before', item.previous], ['Your result', item.current], ['Finished', item.completed], ['Photo', item.image]].filter(pair => pair[1])
  if (shots.length) {
    const grid = make('div', 'mt-3 grid gap-3 sm:grid-cols-3')
    grid.append(...shots.map(pair => picture(...pair)))
    box.append(grid)
  }
  return box
}

function draw(data) {
  const out = make('button', 'ghost', 'Sign out'), page = make('a', 'link', 'Public page')
  page.href = './contribute.html#' + encodeURIComponent(data.name)
  out.onclick = () => signOut().then(load, error => say(error.message))
  $('who').replaceChildren(portrait(data.pic, 56), make('span', 'font-serif text-2xl', data.shown), art(emblem(readLook(data.look).emblem, 28)),
    make('span', 'text-sm text-muted', 'Signed in as ' + data.name), page, out)

  // Settings: the nickname, a cartoon to choose, or the person's own picture.
  if (document.activeElement !== $('nick')) $('nick').value = data.nick
  $('faces').replaceChildren(...FACES.map((seed, index) => {
    const chosen = data.pic === 'face:' + seed, button = make('button', 'rounded-full border-2 p-0.5 ' + (chosen ? 'border-amber' : 'border-transparent hover:border-line'))
    Object.assign(button, { type: 'button', ariaLabel: 'Picture ' + (index + 1), ariaPressed: String(chosen) })
    button.append(portrait('face:' + seed, 44))
    button.onclick = () => post('profile', { face: seed }).then(() => { say('Picture saved.'); load() }, error => say(error.message))
    return button
  }))
  $('own-state').replaceChildren(...(data.avatar_new ? [portrait(data.avatar_new, 44), 'Sent. Others see it once the owner has checked it.']
    : stored(data.pic) ? [portrait(data.pic, 44), 'Your own picture is in use. Pick a cartoon to change back.'] : []))

  $('sums').replaceChildren(...PERIODS.map(([name, label]) => {
    const sum = data.sums[name], tile = make('div', 'rounded border border-line p-3')
    tile.append(make('div', 'eyebrow', label), make('div', 'mt-1 font-serif text-3xl tabular-nums', count(sum.tokens)),
      make('div', 'mt-1 text-sm text-muted', count(sum.accepted) + ' accepted'), make('div', 'text-sm text-muted', dollars(sum.usd) + ' at list prices, ' + count(sum.tasks) + (sum.tasks === 1 ? ' task' : ' tasks')))
    return tile
  }))

  const form = $('budget').elements
  form.kind.value = data.weekly_usd ? 'usd' : data.weekly_cap ? 'tokens' : 'none'
  form.tokens.value = data.weekly_cap || ''
  form.usd.value = data.weekly_usd || ''
  $('spent').textContent = 'Used this week: ' + count(data.used_this_week) + ' tokens, about ' + dollars(data.usd_this_week) + ' at list prices. ' +
    (data.weekly_usd ? 'Your budget is ' + dollars(data.weekly_usd) + ' a week.' : data.weekly_cap ? 'Your budget is ' + count(data.weekly_cap) + ' tokens a week.' : 'You set no limit.')

  const suits = data.hardware.agents || 0, pick = $('agents').elements.agents
  pick.replaceChildren(...[0, 1, 2, 3, 4, 5, 6, 8, 12, 16].map(n => Object.assign(make('option', '', n ? String(n) : 'Automatic' + (suits ? ' (' + suits + ' on your computer)' : '')), { value: n })))
  if (![...pick.options].some(option => Number(option.value) === data.agents)) pick.append(Object.assign(make('option', '', String(data.agents)), { value: data.agents }))
  pick.value = data.agents
  $('suits').textContent = (suits ? 'The helper found that your computer suits ' + suits + (suits === 1 ? ' agent' : ' agents') + ' at once. ' : 'The helper works out what your computer suits the first time it runs. ') +
    (data.agents > suits && suits ? 'You chose more than that, so the computer may slow down.' : '')

  $('days').replaceChildren()
  if (data.days.length) row($('days'), ['Day (UTC)', 'Tokens', 'Accepted', 'List price', 'Tasks'], 'th')
  for (const day of data.days) row($('days'), [day.day, count(day.tokens), count(day.accepted), dollars(day.usd), count(day.tasks)])
  if (!data.days.length) row($('days'), ['No tokens yet. Start with the steps on the Ways to help page.'])

  $('work').replaceChildren(...data.work.map(card))
  if (!data.work.length) $('work').append(make('p', '', 'Nothing sent yet.'))

  const has = data.hardware
  $('computer').textContent = has.os ? has.os + ', ' + has.cores + ' cores, ' + has.ram + ' GB memory, ' + (has.gpu ? has.gpu + ' with ' + has.vram + ' GB' : 'no NVIDIA graphics card') +
    ', ' + has.disk + ' GB free disk. Programs: ' + (has.programs.join(', ') || 'none') + '. Tasks that need more than this are not handed to you.'
    : 'The helper notes what your computer has when it takes its first task. Tasks that need more are not handed to you.'
}

async function load() {
  let data = null
  try { data = await call('mine') } catch (error) { if (error.status !== 401) say(error.message) }
  $('signin').hidden = Boolean(data)
  $('mine').hidden = !data
  if (data) draw(data)
  else if (!afterGoogle($('signin'), load, say)) signInBox($('signin'), load, say)
}

$('budget').onsubmit = async event => {
  event.preventDefault()
  const form = event.target.elements, kind = form.kind.value, amount = Number(kind === 'usd' ? form.usd.value : form.tokens.value)
  if (kind !== 'none' && !(amount > 0)) return say('Type an amount above zero, or choose No limit.')
  try {
    await post('cap', kind === 'usd' ? { weekly_usd: amount } : kind === 'tokens' ? { weekly_cap: amount } : {})
    say('Budget saved.')
    load()
  } catch (error) { say(error.message) }
}
$('agents').onsubmit = async event => {
  event.preventDefault()
  try {
    await post('agents', { agents: Number(event.target.elements.agents.value) })
    say('Saved. The helper uses it the next time it starts.')
    load()
  } catch (error) { say(error.message) }
}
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
    say('Picture sent. Others see it once the owner has checked it.')
    load()
  } catch (error) { say(error.message || 'That file could not be read as a picture.') }
  event.target.value = ''
}
$('make-key').onclick = async () => {
  try {
    const made = await post('key', {})
    // The whole line, ready to paste, so nobody has to put the pieces together.
    $('shown-key').value = 'python contribute.py --key ' + made.key
    $('shown-key').hidden = $('copy-key').hidden = false
    say('Copy the line now and paste it where you run the helper. It is not shown again.')
  } catch (error) { say(error.message) }
}
$('copy-key').onclick = () => navigator.clipboard.writeText($('shown-key').value).then(() => { $('copy-key').textContent = 'Copied' })

load()
