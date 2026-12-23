// The signed-in person's own page: what they sent, pictures of the improvement, tokens by UTC day and the weekly budget.
// See docs-project/contributors.md.
import { avatar, emblem, readLook } from './avatar.js'
import { $, art, call, count, key, make, money, post, row, signIn, signOut } from './contributor.js'

const say = text => { $('status').textContent = text }
const dollars = usd => 'US$' + Number(usd).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const STATES = { pending: ['Waiting for review', 'text-amber'], accepted: ['Accepted', 'text-ivory'], rejected: ['Not used', 'text-muted'] }
const PERIODS = [['day', 'Today'], ['month', 'This month'], ['year', 'This year'], ['all', 'All time']]

// An upload that still waits for review is served only to its sender, so it is fetched with the key.
function picture(label, value) {
  const figure = make('figure'), image = make('img', 'aspect-[8/5] w-full rounded bg-panel object-contain')
  image.alt = label
  if (/^[0-9a-f]{32}\.(jpg|png|webp)$/.test(value)) {
    fetch('/api/contribute/file/' + value, { headers: { authorization: 'Bearer ' + key() } })
      .then(found => found.ok ? found.blob() : Promise.reject(new Error()))
      .then(blob => { image.src = URL.createObjectURL(blob) }, () => { image.alt = label + ' (not available)' })
  } else if (/^(https:\/\/|\/)/.test(value)) image.src = value
  figure.append(image, make('figcaption', '', label))
  return figure
}

function card(item) {
  const box = make('article', 'rounded border border-line p-4'), [state, tone] = STATES[item.state] || [item.state, 'text-muted']
  const what = { token: item.title || 'Agent task', photo: item.private ? 'Private reference photo' : 'Reference photo',
    note: 'Report on ' + item.place, money: money(item.cents) + ' toward servers' }[item.kind]
  const head = make('h3', 'flex flex-wrap items-baseline gap-x-3 text-amber', item.at.slice(0, 10) + ' - ' + what)
  head.append(make('span', 'text-sm ' + tone, state))
  box.append(head)
  if (item.kind === 'token') box.append(make('p', 'mt-1 text-sm', count(item.tokens) + ' tokens with ' + item.model + (item.cost ? ', about ' + dollars(item.cost) + ' at API prices' : '')))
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
  const show = make('button', 'ghost', 'Show sign-in key'), out = make('button', 'ghost', 'Sign out'), page = make('a', 'link', 'Public page')
  page.href = './contribute.html#' + encodeURIComponent(data.name)
  show.onclick = () => { $('keep').hidden = !$('keep').hidden; $('shown-key').value = key() }
  out.onclick = () => { signOut(); load() }
  $('who').replaceChildren(art(avatar(data.look, 56)), make('span', 'font-serif text-2xl', data.name), art(emblem(readLook(data.look).emblem, 28)),
    make('span', 'text-amber', count(data.coins.left) + ' coins'), page, show, out)

  $('sums').replaceChildren(...PERIODS.map(([name, label]) => {
    const sum = data.sums[name], tile = make('div', 'rounded border border-line p-3')
    tile.append(make('div', 'eyebrow', label), make('div', 'mt-1 font-serif text-3xl tabular-nums', count(sum.tokens)),
      make('div', 'mt-1 text-sm text-muted', count(sum.accepted) + ' accepted'), make('div', 'text-sm text-muted', dollars(sum.usd) + ' at API prices, ' + count(sum.tasks) + (sum.tasks === 1 ? ' task' : ' tasks')))
    return tile
  }))

  const form = $('budget').elements
  form.kind.value = data.weekly_usd ? 'usd' : data.weekly_cap ? 'tokens' : 'none'
  form.tokens.value = data.weekly_cap || ''
  form.usd.value = data.weekly_usd || ''
  $('spent').textContent = 'Used this week: ' + count(data.used_this_week) + ' tokens, about ' + dollars(data.usd_this_week) + ' at API prices. ' +
    (data.weekly_usd ? 'Your budget is ' + dollars(data.weekly_usd) + ' a week.' : data.weekly_cap ? 'Your budget is ' + count(data.weekly_cap) + ' tokens a week.' : 'You set no limit.')

  const suits = data.hardware.agents || 0, pick = $('agents').elements.agents
  pick.replaceChildren(...[0, 1, 2, 3, 4, 5, 6, 8, 12, 16].map(n => Object.assign(make('option', '', n ? String(n) : 'Automatic' + (suits ? ' (' + suits + ' on your computer)' : '')), { value: n })))
  if (![...pick.options].some(option => Number(option.value) === data.agents)) pick.append(Object.assign(make('option', '', String(data.agents)), { value: data.agents }))
  pick.value = data.agents
  $('suits').textContent = (suits ? 'The script found that your computer suits ' + suits + (suits === 1 ? ' agent' : ' agents') + ' at once. ' : 'The script works out what your computer suits the first time it runs. ') +
    (data.agents > suits && suits ? 'You chose more than that, so the computer may slow down.' : '')

  $('days').replaceChildren()
  if (data.days.length) row($('days'), ['Day (UTC)', 'Tokens', 'Accepted', 'API price', 'Tasks'], 'th')
  for (const day of data.days) row($('days'), [day.day, count(day.tokens), count(day.accepted), dollars(day.usd), count(day.tasks)])
  if (!data.days.length) row($('days'), ['No tokens yet. Run the script from the Ways to help page.'])

  $('work').replaceChildren(...data.work.map(card))
  if (!data.work.length) $('work').append(make('p', '', 'Nothing sent yet.'))

  const has = data.hardware
  $('computer').textContent = has.os ? has.os + ', ' + has.cores + ' cores, ' + has.ram + ' GB memory, ' + (has.gpu ? has.gpu + ' with ' + has.vram + ' GB' : 'no NVIDIA graphics card') +
    ', ' + has.disk + ' GB free disk. Programs: ' + (has.programs.join(', ') || 'none') + '. Tasks that need more than this are not handed to you.'
    : 'The script reports what your computer has when it takes its first task. Tasks that need more are not handed to you.'
}

async function load() {
  $('signin').hidden = Boolean(key())
  $('mine').hidden = !key()
  $('keep').hidden = true
  if (!key()) return
  try { draw(await call('mine')) } catch (error) {
    say(error.message)
    $('signin').hidden = false
    $('mine').hidden = true
  }
}

$('signin').onsubmit = async event => {
  event.preventDefault()
  try {
    await signIn(event.target.elements.key.value)
    event.target.reset()
    say('')
    load()
  } catch (error) { say(error.message) }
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
    say('Saved. The script uses it the next time it starts.')
    load()
  } catch (error) { say(error.message) }
}
$('copy-key').onclick = () => navigator.clipboard.writeText(key()).then(() => { $('copy-key').textContent = 'Copied' })

// The script opens this page with the key after the # sign, which is never sent to the server.
const given = new URLSearchParams(location.hash.slice(1)).get('key')
if (given) {
  history.replaceState(null, '', location.pathname)
  signIn(given).catch(error => say(error.message)).finally(load)
} else load()
