// The welcome page: the popups for a report, a photo and a gift, the person's own link in the header, and the walk clip.
// The side panel with the notes, the work in progress and the chat is side-panel.js. See docs-project/contributors.md.
import { $, call, make, post, whoami } from './contributor.js'
import { portrait } from './portrait.js'

let me = null, methods = null

// ---- Popups. A plate that names a popup opens it. The Close button and a click on the dark area around it close it.
for (const plate of document.querySelectorAll('[data-opens]')) plate.onclick = () => $(plate.dataset.opens).showModal()
for (const box of document.querySelectorAll('dialog.pop')) {
  box.querySelector('[data-close]').onclick = () => box.close()
  box.onclick = event => { if (event.target === box) box.close() }
}

// Send a form to the service. The line under the form says how it went.
async function send(form, deliver, thanks) {
  const status = form.querySelector('[role=status]')
  if (!me) return void (status.textContent = 'Sign in first, on Your contributions.')
  try {
    await deliver()
    form.reset()
    status.textContent = thanks
  } catch (error) { status.textContent = error.message }
}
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
  if (me) $('me').replaceChildren(portrait(me.pic, 28), make('span', 'hidden sm:inline', me.shown || me.name))
  $('me').title = me ? 'Your contributions' : 'Sign in on Your contributions'
  give()
}

// Old links to the "Ways to help" page, which this page replaced, land here with the name of one of its parts.
function oldLink() {
  const popup = { '#feedback': 'report', '#photos': 'album', '#give': 'give' }[location.hash]
  if (['#tokens', '#account'].includes(location.hash)) location.replace('/progress/contributions.html')
  else if (popup && !document.querySelector('[data-opens=' + popup + ']').disabled) $(popup).showModal()
}

account()
oldLink()
// The giving plate stays greyed out until the owner has set a way to pay.
call('info').then(({ give: set }) => {
  $('plate-give').disabled = !set
  give(set)
  oldLink()
}).catch(() => {})

// The clip moves only while the pointer is over its link, or the link has keyboard focus.
const link = $('walk'), clip = link.querySelector('video')
const play = () => clip.play().catch(() => {}), stop = () => clip.pause()
link.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') play() })
link.addEventListener('pointerleave', stop)
link.addEventListener('focus', play)
link.addEventListener('blur', stop)
