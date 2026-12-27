// A contributor's public card in a popup: who they are, what they gave by model, and their accepted work.
// A name in the chat opens it. See docs-project/contributors.md.
import { emblem, readLook } from './avatar.js'
import { art, call, count, make, money, row } from './contributor.js'
import { profilePortrait } from './avatar-shop.js'

// Lifetime giving earns a badge. Tokens make a builder, money makes a patron.
const TIERS = [['Jade', 1e9, 100000], ['Gold', 1e8, 25000], ['Silver', 1e7, 5000], ['Bronze', 1e6, 1000]]
function badges(tokens, cents) {
  const out = []
  const built = TIERS.find(tier => tokens >= tier[1]), gave = TIERS.find(tier => cents >= tier[2])
  if (built) out.push(make('span', 'tier tier-' + built[0].toLowerCase(), built[0] + ' builder'))
  if (gave) out.push(make('span', 'tier tier-' + gave[0].toLowerCase(), gave[0] + ' patron'))
  return out
}

// A stored upload is served by this site. The owner sets the before and finished addresses.
const address = value => /^[0-9a-f]{32}\.(jpg|png|webp)$/.test(value) ? '/api/contribute/file/' + value : value
function picture(label, value) {
  const figure = make('figure'), image = make('img', 'aspect-[8/5] w-full rounded bg-panel object-contain')
  Object.assign(image, { src: address(value), alt: label, loading: 'lazy' })
  figure.append(image, make('figcaption', '', label))
  return figure
}

// One accepted piece of work: the day, what it was, its words and its pictures.
function workCard(item) {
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
  return card
}

// The popup is made the first time a name is pressed, and used again after that.
let card = null
function popup() {
  if (card) return card
  const box = make('dialog', 'pop w-[min(760px,94vw)]'), head = make('div', 'flex items-start gap-3'), close = make('button', 'ghost min-h-9 shrink-0', 'Close')
  card = { box, who: make('h2', 'flex flex-1 flex-wrap items-center gap-2 font-display text-2xl'), models: make('table', 'mt-3'), work: make('div', 'mt-4 grid max-h-[60vh] gap-4 overflow-y-auto pr-1') }
  const table = make('div', 'scroll')
  table.append(card.models)
  Object.assign(close, { type: 'button', onclick: () => box.close() })
  // A click on the dark area around the card closes it too.
  box.onclick = event => { if (event.target === box) box.close() }
  head.append(card.who, close)
  box.append(head, table, card.work)
  document.body.append(box)
  return card
}

export async function openPerson(name) {
  const { box, who, models, work } = popup()
  who.replaceChildren(name)
  models.replaceChildren()
  work.replaceChildren(make('p', 'mt-0', 'Reading...'))
  if (!box.open) box.showModal()
  try {
    const data = await call('people/' + encodeURIComponent(name))
    const all = data.totals.find(item => item.period === 'all') || { tokens: 0, cents: 0 }
    who.replaceChildren(profilePortrait(data), data.shown || data.name, art(emblem(readLook(data.look).emblem, 28)), ...badges(all.tokens, all.cents))
    if (data.models.length) row(models, ['Model', 'Tokens', 'Tasks'], 'th')
    for (const item of data.models) row(models, [item.model, count(item.tokens), count(item.tasks)])
    work.replaceChildren(...(data.work.length ? data.work.map(workCard) : [make('p', 'mt-0', 'Nothing accepted yet.')]))
  } catch (error) { work.replaceChildren(make('p', 'mt-0', error.message)) }
}
