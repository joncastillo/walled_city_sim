// Welcome page dialogs for downloads, memories, reports, photos and gifts.
// The side panel with the notes, the work in progress and the chat is side-panel.js. See docs/contributors.md.
import { $, call, make, post, whoami } from './contributor.js'
import { residentRecollections } from './recollections.js'
import { sectionScroll } from './section-scroll.js'

let me = null, methods = null

// ---- Popups. A plate that names a popup opens it. The Close button and a click on the dark area around it close it.
for (const plate of document.querySelectorAll('[data-opens]')) plate.onclick = () => $(plate.dataset.opens).showModal()
for (const box of document.querySelectorAll('dialog.pop')) {
  box.querySelector('[data-close]').onclick = () => box.close()
  box.onclick = event => { if (event.target === box) box.close() }
}

const dialogs = { '#memory': 'memory', '#feedback': 'report', '#photos': 'album', '#give': 'give' }
sectionScroll(document.querySelector('.home-frame'), dialogs)
// A shared link opens a dialog once. Re-entering the card should leave it closed.
for (const [hash, id] of Object.entries(dialogs)) {
  $(id).addEventListener('close', () => {
    if (location.hash === hash) history.replaceState(history.state, '', '#help')
  })
}

// Send a form to the service. The line under the form says how it went.
async function send(form, deliver, thanks) {
  const status = form.querySelector('[role=status]')
  if (!me) return void (status.textContent = 'Sign in first, on Your contributions.')
  try {
    await deliver()
    form.reset()
    status.textContent = thanks
  } catch (error) {
    status.textContent = error.message
    if (error.status === 401) await account()
  }
}
const memory = $('memory-form')
const shareMemory = memory.querySelector('[type=submit]')
memory.onsubmit = async event => {
  event.preventDefault()
  if (shareMemory.disabled) return
  const fields = Object.fromEntries([...new FormData(memory)].map(([key, value]) => [key, value.trim()]))
  if (!fields.place || !fields.source || fields.text.length < 20) {
    memory.querySelector('[role=status]').textContent = 'Include a place, a rough date and at least 20 characters about what you remember.'
    return
  }
  shareMemory.disabled = true
  await send(memory, () => post('notes', { ...fields, category: 'scene', basis: 'lived' }),
    'Thank you for sharing your memory. You can follow its review in Your contributions.')
  shareMemory.disabled = !me
}
memory.oninput = () => { memory.querySelector('[role=status]').textContent = '' }
// Signing in from a separate tab keeps the draft here.
window.addEventListener('focus', () => {
  if (!me && ($('memory').open || $('recollection').open)) void account().then(refreshRecollection)
})

$('note').onsubmit = event => {
  event.preventDefault()
  send(event.target, () => post('notes', Object.fromEntries(new FormData(event.target))), 'Report sent. Thank you. It counts after review.')
}
$('photo').onsubmit = event => {
  event.preventDefault()
  const form = event.target, body = new FormData(form)
  body.set('private', form.elements.namedItem('private').checked ? '1' : '0')
  body.set('use_faces', form.elements.namedItem('disallow_faces').checked ? '0' : '1')
  body.delete('disallow_faces')
  send(form, () => call('photos', { method: 'POST', body }), 'Photo sent. Thank you. It counts after review.')
}

// ---- Giving. Amounts to choose, then each way to pay. A link carries the amount. An address is copied.
function give(set = methods) {
  methods = set
  if (!set) return
  // A gift is recorded under a name, so the giver signs in first.
  if (!me) return void $('give-ways').replaceChildren()
  const amounts = make('div', 'flex flex-wrap items-center gap-2'), ways = make('div', 'mt-3 flex flex-col gap-2')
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
    Object.assign(button, { type: 'button', value, onclick: () => { amount = value; custom.value = ''; draw() } })
    amounts.append(button)
  }
  custom.oninput = () => { if (custom.value > 0) { amount = Number(custom.value); draw() } }
  amounts.append(custom)
  $('give-ways').replaceChildren(amounts, ways)
  draw()
}

// ---- Who is here. A signed-in person sees their picture in the header. Signing in happens on Your contributions.
async function account() {
  me = await whoami().catch(() => null)
  for (const line of document.querySelectorAll('[data-signin]')) line.hidden = Boolean(me)
  shareMemory.disabled = !me
  give()
}

// Old links to the "Ways to help" page, which this page replaced, land here with the name of one of its parts.
function oldLink() {
  const popup = dialogs[location.hash]
  if (['#tokens', '#account'].includes(location.hash)) location.replace('/progress/contributions.html')
  else if (popup && !document.querySelector('[data-opens=' + popup + ']').disabled) $(popup).showModal()
}

const refreshRecollection = residentRecollections(() => me)
account()
oldLink()
window.addEventListener('hashchange', oldLink)
// The giving plate stays greyed out until the owner has set a way to pay.
call('info').then(({ give: set }) => {
  $('plate-give').disabled = !set
  $('giving-closed').hidden = Boolean(set)
  // Keep the hint reachable from a keyboard even before a payment method is configured.
  $('plate-give').parentElement.tabIndex = set ? -1 : 0
  give(set)
  if (location.hash === '#give') oldLink()
}).catch(() => {})
