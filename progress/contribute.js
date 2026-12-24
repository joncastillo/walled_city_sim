// The contributor page: sign in, send photos and reports, give, chat, shop and read the boards. See docs-project/contributors.md.
import { SLOTS, items } from '../tools-project/contribute/shop.js'
import { avatar, emblem, medal, readLook } from './avatar.js'
import { $, art, call, count, make, money, post, row, signInBox, signOut, whoami } from './contributor.js'
import { headerSign } from './helper-sign.js'
import { portrait, tint, tinted } from './portrait.js'
import { said } from '../apps-project/said.ts'

const say = text => { $('status').textContent = text }
let me = null, methods = null

// Lifetime giving earns a badge. Tokens make a builder, money makes a patron.
const TIERS = [['Jade', 1e9, 100000], ['Gold', 1e8, 25000], ['Silver', 1e7, 5000], ['Bronze', 1e6, 1000]]
function badges(tokens, cents) {
  const out = []
  const built = TIERS.find(tier => tokens >= tier[1]), gave = TIERS.find(tier => cents >= tier[2])
  if (built) out.push(make('span', 'tier tier-' + built[0].toLowerCase(), built[0] + ' builder'))
  if (gave) out.push(make('span', 'tier tier-' + gave[0].toLowerCase(), gave[0] + ' patron'))
  return out
}

// A nickname with its picture and emblem, as shown on boards, in chat and on a person's page.
function face(person, size = 28) {
  const box = make('span', 'who'), link = make('a', 'link', person.shown || person.name)
  link.href = '#' + encodeURIComponent(person.name)
  box.append(portrait(person.pic, size), link)
  const sign = emblem(readLook(person.look).emblem)
  if (sign) box.append(art(sign))
  return box
}

const BOARDS = [['tokens', item => count(item.tokens)], ['cents', item => money(item.cents)], ['help', item => count(item.photos + item.notes)]]
async function boards() {
  await Promise.all(BOARDS.map(async ([by, value]) => {
    const table = $('board-' + by)
    try {
      const { rows } = await call('board?period=' + $('period').value + '&by=' + by)
      table.replaceChildren()
      rows.forEach((item, index) => {
        const who = face(item)
        who.append(...badges(item.all_tokens, item.all_cents))
        row(table, [index < 3 ? art(medal(index + 1)) : String(index + 1), who, value(item)])
      })
      if (!rows.length) row(table, ['Nobody yet. Be the first.'])
    } catch (error) { say(error.message) }
  }))
}

// A stored upload is served by this site. The owner sets the before and finished addresses.
const address = value => /^[0-9a-f]{32}\.(jpg|png|webp)$/.test(value) ? '/api/contribute/file/' + value : value
function picture(label, value) {
  const figure = make('figure'), image = make('img', 'aspect-[8/5] w-full rounded bg-panel object-contain')
  image.src = address(value)
  image.alt = label
  image.loading = 'lazy'
  figure.append(image, make('figcaption', '', label))
  return figure
}

async function person() {
  const name = decodeURIComponent(location.hash.slice(1))
  // The section links on this page share the address with people's names.
  const section = !name || document.getElementById(name)
  $('person').hidden = Boolean(section)
  if (section) return
  try {
    const data = await call('people/' + encodeURIComponent(name))
    const all = data.totals.find(item => item.period === 'all') || { tokens: 0, cents: 0 }
    $('who').replaceChildren(portrait(data.pic, 56), data.shown || data.name, art(emblem(readLook(data.look).emblem, 28)), ...badges(all.tokens, all.cents))
    $('models').replaceChildren()
    if (data.models.length) row($('models'), ['Model', 'Tokens', 'Tasks'], 'th')
    for (const item of data.models) row($('models'), [item.model, count(item.tokens), count(item.tasks)])
    $('work').replaceChildren()
    for (const item of data.work) {
      const card = make('article', 'rounded border border-line p-4')
      const what = { token: count(item.tokens) + ' tokens, ' + item.model, photo: (item.private ? 'Private reference photo' : 'Reference photo') + (item.anonymize ? '' : ', faces may be used for the scene'),
        note: 'Report on ' + item.place, money: money(item.cents) + ' toward servers' }[item.kind]
      card.append(make('h3', 'text-amber', item.at.slice(0, 10) + ' - ' + what))
      if (item.text) card.append(make('p', 'whitespace-pre-wrap break-words', item.text))
      const shots = [['Previous', item.previous], ['Current', item.current], ['Completed', item.completed], ['Photo', item.image]].filter(pair => pair[1])
      if (shots.length) {
        const grid = make('div', 'mt-3 grid gap-3 sm:grid-cols-3')
        grid.append(...shots.map(pair => picture(...pair)))
        card.append(grid)
      }
      $('work').append(card)
    }
    if (!data.work.length) $('work').append(make('p', '', 'Nothing accepted yet.'))
    $('person').scrollIntoView()
  } catch (error) { say(error.message) }
}

// The header shows the person's helper while one is connected to the project.
const helperSign = () => me ? call('queue').then(view => headerSign($('helper-sign'), view.helper), () => {}) : void ($('helper-sign').hidden = true)
setInterval(() => document.hidden || helperSign(), 60000)

// The signed-in person's strip, the sign-in box and the shop buttons all follow one read of the account.
async function account() {
  try { me = await whoami() } catch (error) { me = null; say(error.message) }
  $('signin').hidden = Boolean(me)
  $('joined').hidden = !me
  for (const control of $('say').elements) control.disabled = !me
  $('say').elements.text.placeholder = me ? 'Write a message' : 'Sign in to chat'
  helperSign()
  if (me) {
    const mine = make('a', 'action', 'Your contributions'), set = make('a', 'link', 'Nickname and picture'), link = make('a', 'link', 'Public page'), out = make('button', 'ghost', 'Sign out')
    mine.href = './contributions.html'
    set.href = './contributions.html#settings'
    link.href = '#' + encodeURIComponent(me.name)
    out.onclick = () => signOut().then(account, error => say(error.message))
    // The two things a signed-in person reaches for sit together at the right edge.
    const right = make('span', 'ml-auto flex flex-wrap items-center gap-3')
    right.append(mine, out)
    $('joined').replaceChildren(portrait(me.pic, 48), make('span', 'font-serif text-xl', me.shown || me.name), set, link, right)
  } else signInBox($('signin'), account, say)
  shop()
  give()
}

function shop() {
  const look = readLook(me?.look), owned = me?.coins.owned || []
  $('purse').textContent = me ? 'You have ' + count(me.coins.left) + ' coins. Earned ' + count(me.coins.earned) + ', spent ' + count(me.coins.spent) + '.' : 'Sign in to earn coins.'
  $('goods').replaceChildren(...Object.entries(items).map(([name, item]) => {
    const card = make('div', 'good'), worn = look[item.slot] === name
    card.append(art(item.slot === 'emblem' ? emblem(name, 44) : avatar({ ...look, [item.slot]: name }, 56)), make('span', 'text-ivory', item.name))
    const button = make('button', 'ghost w-full', !owned.includes(name) ? count(item.price) + ' coins' : worn ? 'Take off' : 'Wear')
    button.disabled = !me || (!owned.includes(name) && me.coins.left < item.price)
    button.onclick = async () => {
      try {
        if (!owned.includes(name)) await post('buy', { item: name })
        else await post('wear', Object.fromEntries(SLOTS.map(slot => [slot, slot === item.slot ? (worn ? '' : name) : look[slot] || ''])))
        await account()
        if (!$('boards').hidden) boards()
      } catch (error) { say(error.message) }
    }
    card.append(button)
    return card
  }))
}

let heard = ''
async function chat() {
  if (document.hidden || $('chat').hidden) return
  try {
    const { messages } = await call('chat')
    const last = messages.at(-1)?.id || ''
    if (last === heard && $('messages').childElementCount) return
    heard = last
    $('messages').replaceChildren(...messages.map(item => {
      // One message: the picture, then a bubble with the nickname, the date and time, and the words.
      const line = make('div', 'flex max-w-full items-start gap-2'), bubble = make('div', 'min-w-0 rounded-2xl rounded-tl-sm bg-panel px-3 py-2')
      const head = make('div', 'flex flex-wrap items-baseline gap-x-2'), name = make('a', 'link text-sm font-semibold', item.shown || item.name)
      name.href = '#' + encodeURIComponent(item.name)
      head.append(name, make('time', 'text-xs text-muted', new Date(item.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })))
      const sign = emblem(readLook(item.look).emblem)
      if (sign) head.append(art(sign))
      tinted(bubble, name, tint(item))
      bubble.append(head, make('p', 'mt-1 break-words text-ivory', item.text))
      line.append(portrait(item.pic, 34), bubble)
      return line
    }))
    if (!messages.length) $('messages').append(make('p', 'mt-0', 'Nobody has said anything yet.'))
    $('messages').scrollTop = $('messages').scrollHeight
  } catch { /* The next poll tries again. */ }
}

// Amounts to choose, then each way to pay. A link carries the amount. An address is copied.
function give(set = methods) {
  methods = set
  if (!set) return
  // A gift is recorded under a name, so the giver signs in first.
  if (!me) return void $('give-ways').replaceChildren('Sign in at the top of the page first. Your gift is then recorded under your name.')
  const box = $('give-ways'), amounts = make('div', 'flex flex-wrap items-center gap-2'), ways = make('div', 'mt-3 flex flex-col gap-2')
  let amount = set.amounts?.[1] || set.amounts?.[0] || 10
  const custom = make('input', 'min-h-11 w-28 rounded border border-line bg-ink p-2 text-base')
  Object.assign(custom, { type: 'number', min: 1, placeholder: 'Other', ariaLabel: 'Other amount in ' + set.currency })
  const draw = () => {
    for (const button of amounts.querySelectorAll('button')) button.classList.toggle('bg-panel', Number(button.value) === amount)
    ways.replaceChildren(...set.methods.map(way => {
      const line = make('div', 'flex flex-wrap items-center gap-2')
      if (/^https:\/\//.test(way.url || '')) {
        const link = make('a', 'action', way.label + ': ' + set.currency + ' ' + amount)
        Object.assign(link, { href: way.url.replaceAll('{amount}', amount).replaceAll('{cents}', Math.round(amount * 100)), target: '_blank', rel: 'noopener' })
        line.append(link)
      } else if (way.address) {
        const copy = make('button', 'ghost', 'Copy')
        copy.onclick = () => navigator.clipboard.writeText(way.address).then(() => { copy.textContent = 'Copied' })
        line.append(make('span', 'text-ivory', way.label), make('code', '', way.address), copy)
      }
      if (way.note) line.append(make('span', 'text-sm text-muted', way.note))
      return line
    }))
  }
  for (const value of set.amounts || []) {
    const button = make('button', 'ghost', set.currency + ' ' + value)
    button.value = value
    button.onclick = () => { amount = value; custom.value = ''; draw() }
    amounts.append(button)
  }
  custom.oninput = () => { if (custom.value > 0) { amount = Number(custom.value); draw() } }
  amounts.append(custom)
  box.replaceChildren(amounts, ways)
  draw()
}

const joined = () => me || (say('Sign in first, at the top of the page.'), $('account').scrollIntoView({ block: 'center' }), false)
$('photo').onsubmit = async event => {
  event.preventDefault()
  if (!joined()) return
  try {
    await call('photos', { method: 'POST', body: new FormData(event.target) })
    event.target.reset()
    say('Photo sent. Thank you. It counts after review.')
  } catch (error) { say(error.message) }
}
$('note').onsubmit = async event => {
  event.preventDefault()
  if (!joined()) return
  try {
    await post('notes', Object.fromEntries(new FormData(event.target)))
    event.target.reset()
    say('Report sent. Thank you. It counts after review.')
  } catch (error) { say(error.message) }
}
$('say').onsubmit = async event => {
  event.preventDefault()
  try {
    await post('chat', { text: event.target.elements.text.value })
    event.target.reset()
    chat()
  } catch (error) { say(error.message) }
}
// The four ways to help and the chat are tabs. Each shows its own card, and the address remembers which one.
const TABS = ['tokens', 'photos', 'give', 'feedback', 'chat']
function tab(name) {
  if (!TABS.includes(name) || $('tab-' + name).disabled) return
  for (const id of TABS) {
    $(id).hidden = id !== name
    $('tab-' + id).setAttribute('aria-selected', String(id === name))
  }
  if (name === 'chat') { heard = ''; chat() }
}
for (const id of TABS) $('tab-' + id).onclick = () => { history.replaceState(null, '', '#' + id); tab(id); person() }
const opened = () => { tab(decodeURIComponent(location.hash.slice(1))); person() }
$('period').onchange = boards
addEventListener('hashchange', opened)
document.addEventListener('visibilitychange', chat)
setInterval(chat, 20000)

account()
if (!$('boards').hidden) boards()
opened()
chat()
// The giving plate stays greyed out until the owner has set a way to pay.
call('info').then(({ give: set }) => {
  $('tab-give').disabled = !set
  give(set)
  opened()
}).catch(() => {})
// How many agents work now, and what each last reported: what it is doing, whether that is done, and when.
const time = at => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
// The plus button shows who the agents at work are, and the minus button hides the names again.
function showWho(open) {
  $('who').hidden = !open
  Object.assign($('who-toggle'), { textContent: open ? '-' : '+', ariaExpanded: String(open), ariaLabel: open ? 'Hide the names of these agents' : 'Show the names of these agents', title: open ? 'Hide the names' : 'Show who they are' })
}
$('who-toggle').onclick = () => showWho($('who').hidden)
$('crew-open').onclick = () => $('crew').showModal()
$('crew-close').onclick = () => $('crew').close()
// A click on the dark area around the card closes it too.
$('crew').onclick = event => { if (event.target === $('crew')) $('crew').close() }

// What each agent last said, as small speech bubbles in the speaker's colour: the latest twenty, and twenty more
// each time "Show more" at the end of the list is pressed.
const SAID = 20
let showing = SAID
function drawSaid(reports) {
  $('doing').replaceChildren(...reports.slice(0, showing).map(item => {
    const line = make('li', 'flex items-start gap-2'), bubble = make('div', 'min-w-0 rounded-xl rounded-tl-sm bg-panel px-2.5 py-1.5 text-xs ' + (item.done ? 'text-muted' : 'text-ivory'))
    const pic = item.pic || item.source.toLowerCase(), name = make('span', 'font-semibold', item.source.charAt(0).toUpperCase() + item.source.slice(1))
    tinted(bubble, name, tint({ colour: item.colour, pic }))
    bubble.append(name, make('time', 'ml-2 text-muted', (item.done ? '' : 'since ') + time(item.at)),
      make('p', 'mt-0.5 break-words', said(item.doing, item.done)))
    line.append(portrait(pic, 22), bubble)
    return line
  }))
  if (reports.length <= showing) return
  const last = make('li', 'pl-8'), more = make('button', 'ghost min-h-8 px-3 text-xs', 'Show more')
  Object.assign(more, { type: 'button', onclick: () => { showing += SAID; drawSaid(reports) } })
  last.append(more)
  $('doing').append(last)
}

call('working?2').then(({ agents, who = [], reports = [] }) => {
  $('working').textContent = agents === 1 ? '1 AI agent is hard at work, building the Walled City!'
    : agents > 0 ? count(agents) + ' AI agents are hard at work, building the Walled City!' : 'No agent is at work right now. This is what they did last.'
  // The header button says how many are at work, and opens the card.
  $('crew-open').hidden = !(agents > 0) && !reports.length
  // A phone has room for "3 at work" only.
  $('crew-count').replaceChildren(...(agents > 0 ? [count(agents) + ' ', make('span', 'hidden sm:inline', agents === 1 ? 'AI agent ' : 'AI agents '), 'at work'] : ['Agents']))
  $('who-toggle').hidden = !who.length
  showWho(false)
  $('who').replaceChildren(...who.map(one => {
    const pill = make('span', 'inline-flex items-center gap-2 rounded-full border border-line bg-panel py-1 pr-3 pl-1 text-sm text-ivory')
    pill.append(portrait(one.pic || one.name.toLowerCase(), 22), one.name.charAt(0).toUpperCase() + one.name.slice(1) + (one.agents > 1 ? ' x' + one.agents : ''))
    return pill
  }))
  drawSaid(reports)
}).catch(() => {})
