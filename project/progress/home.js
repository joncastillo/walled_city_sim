// Welcome page dialogs for downloads, memories, reports, photos and gifts.
// The side panel with the notes, the work in progress and the chat is side-panel.js. See docs/contributors.md.
import { $, call, make, post, whoami } from './contributor.js'
import { residentRecollections } from './recollections.js'
import { sectionScroll } from './section-scroll.js'
import { evidenceForm } from './evidence-form.js'
import { buildGuide } from './build-guide.js'
import { projectIntro } from './project-intro.js'
import { laundry } from './laundry.js'
import { laneWalk } from './lane-walk.js'

let me = null, methods = null

const dialogs = {
  '#memory': 'memory', '#photos': 'memory', '#research': 'memory', '#feedback': 'report',
  '#moment': 'idea', '#narration': 'idea', '#bug': 'report', '#give': 'give',
}
const dialogTopics = {
  '#memory': '#memories', '#photos': '#memories', '#research': '#researcher', '#feedback': '#memories',
  '#moment': '#developer', '#narration': '#developer', '#bug': '#developer', '#give': '#servers',
  '#create': '#developer', '#other-ways': '#developer',
}
const cards = {
  '#leaderboard': '#credits', '#introduction': '#about', '#sources': '#about', '#built': '#about', '#streaming': '#about',
  '#memories': '#help', '#researcher': '#help', '#compute': '#help', '#developer': '#help', '#servers': '#help',
}
for (const [hash, topic] of Object.entries(dialogTopics)) cards[hash] = cards[topic]
sectionScroll(document.querySelector('.home-frame'), cards)
streetExample(document.querySelector('.stream-lane'))
laundry(document.querySelector('.laundry'))
buildGuide(document.querySelector('[data-topic="built"]'))
signExample(document.querySelector('.sign-example'))
projectTopics($('about'), '#introduction')
projectIntro(document.querySelector('.project-intro'))
projectTopics($('help'), '#memories')

function projectTopics(section, initial) {
  const links = section.querySelectorAll('.about-topics a')
  const panels = section.querySelectorAll('.about-panel')
  const buttons = section.querySelectorAll('.join-topics [data-choose]')
  for (const button of buttons) button.onclick = () => { location.hash = button.dataset.choose }
  function select() {
    const hash = dialogTopics[location.hash] || location.hash
    const topic = hash === '#' + section.id ? initial : hash
    if (cards[topic] !== '#' + section.id) return
    for (const link of links) {
      if (link.hash === topic) link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String('#' + button.dataset.choose === topic))
    for (const panel of panels) panel.inert = '#' + panel.dataset.topic !== topic
  }
  select()
  window.addEventListener('hashchange', select)
  section.addEventListener('cardchange', select)
}

function signExample(example) {
  const button = example.querySelector('button')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const label = example.querySelector('.sign-label')
  let timer
  function show(revised) {
    button.setAttribute('aria-pressed', String(revised))
    label.textContent = revised ? 'Revised sign' : 'Temporary sign'
  }
  const observer = new IntersectionObserver(([entry]) => {
    clearTimeout(timer)
    if (!entry.isIntersecting || entry.intersectionRatio < .5) return
    if (!reduced.matches && button.getAttribute('aria-pressed') === 'false') {
      timer = setTimeout(() => show(true), 1800)
    }
  }, { threshold: .5 })
  const panel = button.closest('.about-panel')
  function watch() {
    clearTimeout(timer)
    observer.disconnect()
    if (!panel.inert) observer.observe(button)
  }
  const changes = new MutationObserver(watch)
  changes.observe(panel, { attributes: true, attributeFilter: ['inert'] })
  watch()
  button.onclick = () => {
    changes.disconnect()
    observer.disconnect()
    clearTimeout(timer)
    show(button.getAttribute('aria-pressed') === 'false')
  }
}

// A schematic, facing right. The actual number of pieces depends on the device.
function streetExample(lane) {
  const slider = lane.querySelector('input')
  const blocks = []
  for (const side of ['north', 'south']) {
    const row = make('div', 'stream-row')
    row.ariaHidden = 'true'
    for (let i = 0; i <= Number(slider.max); i++) {
      const block = make('span')
      blocks.push({ block, index: i })
      row.append(block)
    }
    if (side === 'north') lane.prepend(row)
    else lane.append(row)
  }
  laneWalk(lane.parentElement.querySelector('canvas'), slider, (here, states) => {
    for (const { block, index } of blocks) {
      block.className = states[index]
      block.toggleAttribute('data-here', index === here)
    }
  })
}

// Only x64 Windows and Linux builds are published. Keep unknown platforms browser-only.
async function supportsUnreal() {
  const { userAgent, userAgentData } = navigator
  if (userAgentData?.mobile || /Android|Mobile|CrOS|iPhone|iPad|ARM|aarch64/i.test(userAgent)) return false
  if (!/Windows NT|Linux/i.test(userAgent)) return false
  const fallback = /Win64|WOW64|x86_64|amd64/i.test(userAgent)
  if (!userAgentData?.getHighEntropyValues) return fallback
  try {
    const { architecture, bitness } = await userAgentData.getHighEntropyValues(['architecture', 'bitness'])
    if (architecture && architecture !== 'x86') return false
    return bitness ? bitness === '64' : fallback
  } catch { return fallback }
}

supportsUnreal().then(supported => {
  document.querySelector('[data-opens="unreal-preview"]').hidden = !supported
})

// Existing /play links keep working. The welcome page offers both ways in.
document.querySelector('.city-explore').onclick = event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  $('entry').showModal()
  void account()
}

function openDialog(id, options = {}) {
  if (id === 'idea') prepareIdea(options.idea || 'moment')
  const research = $('help').querySelector('[data-topic="researcher"]:not([inert])')
  if (id === 'memory') evidence.open(options.basis || (research ? 'researched' : 'lived'))
  if (id === 'report') prepareNote(options.basis || (research ? 'researched' : 'lived'))
  $(id).showModal()
}
for (const plate of document.querySelectorAll('[data-opens]'))
  plate.onclick = () => openDialog(plate.dataset.opens, plate.dataset)
for (const box of document.querySelectorAll('dialog.pop')) {
  box.querySelector('[data-close]').onclick = () => box.close()
  box.onclick = event => { if (event.target === box) box.close() }
  box.addEventListener('close', () => {
    if (dialogs[location.hash] === box.id) history.replaceState(history.state, '', dialogTopics[location.hash])
  })
}

// Send a form to the service. The line under the form says how it went.
async function send(form, deliver, thanks) {
  const status = form.querySelector('[role=status]')
  if (!me) return void (status.textContent = 'Sign in first, on Your contributions.')
  if (form.hasAttribute('aria-busy')) return
  form.setAttribute('aria-busy', 'true')
  const button = form.querySelector('[type=submit]')
  button.disabled = true
  status.textContent = 'Sending...'
  try {
    await deliver()
    form.reset()
    status.textContent = thanks
    return true
  } catch (error) {
    status.textContent = error.message
    if (error.status === 401) await account()
  } finally {
    form.removeAttribute('aria-busy')
    button.disabled = !me
  }
}
const memory = $('memory-form')
const shareMemory = memory.querySelector('[type=submit]')
const evidence = evidenceForm(memory, send)
// Signing in from a separate tab keeps the draft here.
window.addEventListener('focus', () => {
  if (!me && ($('memory').open || $('recollection').open)) void account().then(refreshRecollection)
})

// Editors share a small form, but each type of writing keeps its own unsent draft.
const idea = $('idea-form'), submitIdea = idea.querySelector('[type=submit]')
const drafts = new Map()
let kind, sendingIdea = false
function prepareIdea(category) {
  kind = category
  const line = kind === 'narration'
  $('idea-title').textContent = line ? 'Write dialogue or narration' : 'Describe a moment'
  $('idea-question').textContent = line ? 'Who speaks and what do they say?' : 'What happens next?'
  idea.elements.text.placeholder = line ? 'Mei: "I can tell which shop is opening just by the sound of the shutter."' :
    'The shopkeeper props open the shutter, sees Mei and waves her over.'
  const draft = drafts.get(kind)
  for (const field of ['place', 'when', 'text']) idea.elements[field].value = draft?.[field] || ''
  idea.querySelector('[role=status]').textContent = ''
}
idea.oninput = () => {
  drafts.set(kind, Object.fromEntries(new FormData(idea)))
  idea.querySelector('[role=status]').textContent = ''
}
idea.onsubmit = async event => {
  event.preventDefault()
  if (submitIdea.disabled) return
  const category = kind, values = Object.fromEntries(new FormData(idea))
  sendingIdea = submitIdea.disabled = true
  const status = idea.querySelector('[role=status]')
  status.textContent = 'Sending...'
  try {
    await post('ideas', { ...values, category })
    drafts.delete(category)
    if (category === kind) {
      idea.reset()
      status.textContent = 'Thank you. You can follow your idea in Your contributions.'
    }
  } catch (error) {
    if (category === kind) status.textContent = error.message
    if (error.status === 401) await account()
  } finally {
    sendingIdea = false
    submitIdea.disabled = !me
  }
}
window.addEventListener('focus', () => {
  if (!me && document.querySelector(':is(#idea, #report, #give)[open]')) void account()
})

const note = $('note'), reports = new Map()
let reportType
function writingReport(writing) {
  $('report-options').hidden = writing
  $('report-fields').hidden = !writing
  $('report-back').hidden = reportType === 'bug'
  if ($('report').open) {
    const focus = writing ? note.elements.place : $('write-report')
    focus.focus()
  }
}
$('write-report').onclick = () => writingReport(true)
$('report-back').onclick = () => writingReport(false)
function prepareNote(basis, opening = true) {
  if (opening) {
    reportType = basis
    writingReport(reportType === 'bug')
    const draft = reports.get(reportType)
    for (const field of ['place', 'text', 'source']) note.elements[field].value = draft?.[field] || ''
    basis = draft?.basis || basis
  }
  note.elements.basis.value = basis
  const research = basis === 'researched', bug = basis === 'bug'
  $('report-title').textContent = bug ? 'Report a bug' : 'Flag an inaccurate detail'
  $('report-intro').textContent = research ? 'Describe the inaccurate detail and cite the source that supports your correction.' :
    bug ? 'Include your device, the version you used and what happened just before the problem.' :
    'Describe the detail and what you think should change.'
  note.elements.text.placeholder = research ? 'What should the reference change?' : bug ? 'What happened?' : 'What should change?'
  note.elements.text.setAttribute('aria-label', note.elements.text.placeholder)
  note.elements.source.required = research
  note.elements.source.placeholder = research ? 'Source, page or link' : bug ? 'Device and browser (optional)' : 'Years you were there (optional)'
  note.elements.source.setAttribute('aria-label', note.elements.source.placeholder)
  note.querySelector('[role=status]').textContent = ''
  note.querySelector('button[type=submit]').textContent = research ? 'Send finding' : 'Send report'
}
note.elements.basis.onchange = () => prepareNote(note.elements.basis.value, false)
note.oninput = () => {
  reports.set(reportType, Object.fromEntries(new FormData(note)))
  note.querySelector('[role=status]').textContent = ''
}
note.onsubmit = async event => {
  event.preventDefault()
  const type = reportType, fields = Object.fromEntries(new FormData(note))
  if (await send(note, () => post('notes', fields), 'Thank you. Your contribution is waiting for review.')) {
    reports.delete(type)
    note.elements.basis.value = fields.basis
  }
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
  const enter = $('contributor-entry')
  enter.href = me ? '/play' : '/progress/contributions.html#enter-city'
  $('inspect-entry').href = enter.href
  $('inspect-entry').textContent = me ? 'Flag it in the city' : 'Sign in and enter the city'
  enter.querySelector('span').textContent = me ? 'Continue as ' + (me.shown || me.name) + ' to report issues as you walk.' :
    'Sign in to point out details and report issues as you walk.'
  for (const line of document.querySelectorAll('[data-signin]')) line.hidden = Boolean(me)
  shareMemory.disabled = !me || memory.hasAttribute('aria-busy')
  submitIdea.disabled = !me || sendingIdea
  note.querySelector('[type=submit]').disabled = !me || note.hasAttribute('aria-busy')
  give()
}

// Old links to the "Ways to help" page, which this page replaced, land here with the name of one of its parts.
function oldLink() {
  const popup = dialogs[location.hash]
  if (['#tokens', '#account'].includes(location.hash)) location.replace('/progress/contributions.html')
  else if (popup && !document.querySelector('[data-opens=' + popup + ']')?.disabled) {
    const basis = { '#research': 'researched', '#bug': 'bug' }[location.hash]
    openDialog(popup, { basis, idea: location.hash.slice(1) })
  }
}

const refreshRecollection = residentRecollections(() => me)
account()
oldLink()
window.addEventListener('hashchange', oldLink)
// Server support is disabled on the Join page, even when payment methods are configured.
if (!$('plate-give').disabled) call('info').then(({ give: set }) => {
  $('plate-give').disabled = !set
  give(set)
}).catch(() => { $('plate-give').disabled = true })
