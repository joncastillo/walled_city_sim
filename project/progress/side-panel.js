// The side panel on every page of the site: notes from the owner, what the AI agents are working on now, and the
// contributor chat. It builds itself, so a page only loads this file. The whole panel can be hidden and shown again,
// and each card can fold. The browser remembers deleted notes and previously read content.
// See docs/contributors.md.
import { emblem, readLook } from './avatar.js'
import { art, call, count, make, post, whoami } from './contributor.js'
import { openPerson } from './person-card.js'
import { portrait, tint, tinted } from './portrait.js'
import { NOTES } from './site-notes.js'
import { said } from '../apps/said.ts'
import { crossfade } from './view-transition.js'

const WORK_MS = 60000, CHAT_MS = 20000, SAID = 20
// The chat rooms: the name the service knows, the word on the tab and what the room is for.
const ROOMS = [['welcome', 'Welcome', 'New people are greeted here. Say hello.'], ['help', 'Help', 'Need help with the contributor tools or exploring the city? Ask here.'],
  ['anything', 'Anything', 'Talk about anything. Be kind. Messages are public and the owner removes spam.']]
const time = at => new Date(at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const newMark = () => make('small', 'rounded-full bg-amber px-2 py-0.5 text-[0.65rem] leading-none font-semibold text-ink uppercase', 'New')
function unreadIcon(label) {
  const icon = art('<svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M2.5 6h15v10h-15zM2.5 6l7.5 6 7.5-6" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="16.5" cy="4.5" r="2.6" fill="currentColor"/></svg>', 'inline-flex shrink-0 text-amber')
  icon.setAttribute('role', 'img')
  icon.setAttribute('aria-label', label)
  icon.title = label
  return icon
}

// What the browser remembers: which notes were closed and the newest thing seen in each part.
const remembered = new Map()
const kept = {
  get(key) {
    try { return localStorage.getItem('kowloon.side.' + key) ?? remembered.get(key) ?? '' }
    catch { return remembered.get(key) ?? '' }
  },
  set(key, value) {
    remembered.set(key, value)
    try { localStorage.setItem('kowloon.side.' + key, value) } catch { /* Keep the choice for this visit. */ }
  },
}

// Open by default only on wide screens. CSS also makes room beside the page
// when someone opens News on a tablet. A phone gets a full-screen reader.
const dock = matchMedia('(min-width: 41rem) and (min-height: 41rem), (min-width: 52rem)')
const wide = matchMedia('(min-width: 80rem)')
const preference = document.querySelector('.welcome-news') ? 'home-closed' : 'closed'
const autoOpen = () => wide.matches && (kept.get(preference) || (preference === 'closed' ? '0' : '1')) !== '1'
let open = autoOpen()
let automatic = open
const panel = Object.assign(make('aside', 'site-panel fixed z-40 flex flex-col overflow-hidden text-ivory'),
  { id: 'news-and-chat-panel' })
const panelBody = make('div', 'flex min-h-0 flex-1 flex-col items-stretch gap-3 overflow-y-auto overscroll-contain p-3')
const tab = make('button', 'plate plate-small header-sign news-toggle')
const tabIcon = art('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h18v12H9l-6 4V4zM7 8h10M7 12h6" /></svg>')
tab.style.setProperty('--paint', '#493322')
tab.style.setProperty('--at', '350px')
const tabMark = newMark()
// Each part tells the newest thing it holds. Its "New" mark shows until the person has had that part open.
const parts = []
const visible = one => open && !one.body.hidden
const fresh = one => one.latest > kept.get('seen.' + one.name)
// A note the person has neither closed nor had in view counts as new too.
const stamp = text => { let sum = 5381; for (const letter of text) sum = (sum * 33 + letter.codePointAt(0)) >>> 0; return sum.toString(36) }
const sign = note => stamp(note.title + note.words)
const unread = note => ![kept.get('closed.' + note.id), kept.get('shown.' + note.id)].includes(sign(note))

function marks() {
  const unreadNews = NOTES.some(unread)
  for (const one of parts) {
    if (visible(one) && one.latest) kept.set('seen.' + one.name, one.latest)
    one.mark.hidden = one.name === 'news' ? !unreadNews : !fresh(one)
  }
  tab.toggleAttribute('data-unread-news', unreadNews)
  tabMark.hidden = !parts.some(fresh) && !unreadNews
}

function placeNews() {
  document.documentElement.classList.toggle('with-side', open && dock.matches)
  document.documentElement.classList.toggle('news-reader', open && !dock.matches)
  if (open && !dock.matches && !panel.contains(document.activeElement)) hide.focus({ preventScroll: true })
}

function show(next) {
  open = next
  if (wide.matches) kept.set(preference, open ? '0' : '1')
  panel.hidden = !open
  tab.setAttribute('aria-expanded', String(open))
  tab.hidden = open
  placeNews()
  marks()
  if (open) for (const one of parts) one.refresh()
}

function movePanel(next) {
  automatic = false
  return crossfade(() => {
    show(next)
    if (next) hide.focus()
    else tab.focus({ preventScroll: true })
  }, { slideNews: true })
}

// ---- The owner's notes. A closed note can be restored and comes back when its words change.
const closedNotes = new Set(NOTES.filter(note => kept.get('closed.' + note.id) === sign(note)).map(note => note.id))
const readingUnread = new Set()
const noteCards = new Map()
const notes = make('div', 'grid gap-3')
const noNotes = make('p', 'mt-2 text-sm text-muted')
const noteFilters = make('div', 'mb-3 grid grid-cols-2 gap-2')
noteFilters.setAttribute('role', 'group')
noteFilters.setAttribute('aria-label', 'Filter news and messages')
let noteView = NOTES.some(unread) ? 'unread' : 'read'
const unreadFilter = filterNotes('unread')
const readFilter = filterNotes('read')
noteFilters.append(unreadFilter, readFilter)
const restoreNotes = Object.assign(make('button', 'ghost mb-2 min-h-9 text-sm', 'Restore deleted items'), { type: 'button' })

function filterNotes(view) {
  return Object.assign(make('button', 'ghost min-h-9 px-2 text-sm aria-pressed:border-amber aria-pressed:bg-ink'), {
    type: 'button',
    onclick: () => crossfade(() => {
      if (view !== noteView) readingUnread.clear()
      noteView = view
      drawNotes()
    }),
  })
}

function drawNotes() {
  let unreadCount = 0, readCount = 0, visibleCount = 0
  for (const note of NOTES) {
    if (!noteCards.has(note.id)) {
      const card = noteCard(note)
      noteCards.set(note.id, card)
      notes.append(card)
    }
    const card = noteCards.get(note.id)
    const isUnread = unread(note)
    const deleted = closedNotes.has(note.id)
    if (!deleted) {
      if (isUnread) unreadCount++
      else readCount++
    }
    // A note opened from Unread stays visible until the reader finishes and collapses it.
    card.hidden = deleted || (noteView === 'read' ? isUnread : !isUnread && !readingUnread.has(note.id))
    if (!card.hidden) visibleCount++
  }
  unreadFilter.textContent = 'Unread (' + count(unreadCount) + ')'
  readFilter.textContent = 'Read (' + count(readCount) + ')'
  unreadFilter.setAttribute('aria-pressed', String(noteView === 'unread'))
  readFilter.setAttribute('aria-pressed', String(noteView === 'read'))
  notes.hidden = !visibleCount
  noNotes.hidden = Boolean(visibleCount)
  noNotes.textContent = noteView === 'unread' ? 'No unread items.' : 'No read items yet.'
  restoreNotes.hidden = !closedNotes.size
}

restoreNotes.onclick = () => crossfade(() => {
  const restored = NOTES.filter(note => closedNotes.has(note.id))
  for (const id of closedNotes) kept.set('closed.' + id, '')
  closedNotes.clear()
  noteView = restored.some(unread) ? 'unread' : 'read'
  drawNotes()
  marks()
  notes.querySelector('article:not([hidden]) h3 button')?.focus()
})

function disclosure(heading, title, body, changed, settled) {
  const button = make('button', 'flex min-h-8 w-full items-center justify-between gap-2 text-left', title)
  const arrow = art('<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>')
  button.append(arrow)
  button.type = 'button'
  button.setAttribute('aria-controls', body.id)
  const describe = open => {
    button.setAttribute('aria-expanded', String(open))
    arrow.classList.toggle('rotate-180', open)
    body.inert = !open
  }
  const setOpen = open => {
    body.hidden = !open
    describe(open)
  }
  const folded = { height: '0px', marginBlockStart: '0px', overflow: 'hidden' }
  const measure = () => ({
    height: body.getBoundingClientRect().height + 'px',
    marginBlockStart: getComputedStyle(body).marginBlockStart,
    overflow: 'hidden',
  })
  let slide
  setOpen(false)
  button.onclick = () => {
    const next = button.getAttribute('aria-expanded') === 'false'
    const from = body.hidden ? folded : measure()
    slide?.cancel()
    if (!body.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOpen(next)
      changed(next)
      settled?.(next)
      return
    }
    body.hidden = false
    describe(next)
    const animation = body.animate([from, next ? measure() : folded], {
      duration: 220, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both',
    })
    slide = animation
    animation.onfinish = () => {
      if (slide !== animation) return
      setOpen(next)
      slide = null
      animation.cancel()
      settled?.(next)
    }
    changed(next)
  }
  heading.append(button)
  return setOpen
}

function noteCard(note) {
  const box = make('article', 'rounded-md border border-line bg-ink p-2'), head = make('div', 'flex items-center gap-2'), close = make('button', 'ghost min-h-8 shrink-0 px-2 text-xs', 'Delete')
  const words = make('div', 'mt-2 max-w-none text-sm leading-relaxed text-muted')
  const marker = unreadIcon('Unread item')
  marker.hidden = !unread(note)
  words.id = 'side-note-' + note.id
  words.innerHTML = note.words
  const heading = make('h3', 'eyebrow min-w-0 flex-1')
  const setOpen = disclosure(heading, note.title, words, expanded => {
    if (expanded) {
      if (noteView === 'unread' && unread(note)) readingUnread.add(note.id)
      kept.set('shown.' + note.id, sign(note))
      marker.hidden = true
      drawNotes()
    }
    marks()
  }, expanded => {
    if (expanded) return
    const focused = box.contains(document.activeElement)
    readingUnread.delete(note.id)
    drawNotes()
    if (focused && box.hidden) (noteView === 'read' ? readFilter : unreadFilter).focus({ preventScroll: true })
  })
  Object.assign(close, { type: 'button', ariaLabel: 'Delete ' + note.title + ' from your panel', onclick: () => crossfade(() => {
    kept.set('closed.' + note.id, sign(note))
    closedNotes.add(note.id)
    readingUnread.delete(note.id)
    setOpen(false)
    drawNotes()
    restoreNotes.focus()
    marks()
  }) })
  head.append(heading, marker, close)
  box.append(head, words)
  return box
}

// ---- One part of the panel: a heading, a "New" mark and a button that folds its body away.
// refresh() reads the part again. It runs when the part comes into view and then on a timer.
function part(name, title, refresh, expanded = false) {
  const mark = name === 'news' ? unreadIcon('Unread news and messages') : newMark()
  const one = { name, latest: '', mark, body: make('div', 'mt-2'), refresh: () => { if (visible(one) && !document.hidden) refresh?.(one) } }
  const box = make('section', 'rounded-lg border border-line bg-panel p-3'), head = make('div', 'flex items-center gap-2')
  one.body.id = 'side-' + name
  one.title = make('h2', 'min-w-0 flex-1 font-display text-lg')
  const setOpen = disclosure(one.title, title, one.body, next => {
    marks()
    if (next) one.refresh()
  })
  setOpen(expanded)
  head.append(one.title, one.mark)
  box.append(head, one.body)
  panelBody.append(box)
  parts.push(one)
  return one
}

// A name that opens the person's public card.
function nameButton(person, classes) {
  const button = make('button', 'link text-left font-semibold ' + classes, person.shown || person.name)
  Object.assign(button, { type: 'button', onclick: () => openPerson(person.name) })
  return button
}

// ---- Being worked on now: how many agents work, and what each last said, as small speech bubbles in the speaker's
// colour. The newest twenty show, and twenty more each time "Show more" is pressed.
function workPart() {
  const activeCard = make('section', 'rounded-md border border-line bg-ink p-2')
  const updatesCard = make('section', 'rounded-md border border-line bg-ink p-2')
  const headline = make('p', 'mt-0 max-w-none text-sm text-orange-200'), online = make('ul', 'mt-1 flex flex-wrap gap-1'), list = make('ul', 'mt-2 max-h-72 space-y-1.5 overflow-y-auto pr-1')
  const empty = make('p', 'mt-1 max-w-none text-sm text-muted', 'No agent updates yet.')
  activeCard.append(make('h3', 'eyebrow mb-2', 'Agents at Work'), headline, online)
  updatesCard.append(make('h3', 'eyebrow', 'Agent Updates'), empty, list)
  let showing = SAID
  // Who is online: one tiny pill for each helper, with its picture and nickname. A helper that runs several agents
  // shows how many.
  function pills(who) {
    online.hidden = !who.length
    online.replaceChildren(...who.map(person => {
      const pill = make('li', 'flex max-w-full items-center gap-1 rounded-full border border-line bg-ink py-px pr-1.5 pl-px text-[10px] leading-4 text-ivory')
      pill.append(portrait(person.pic, 14), make('span', 'truncate', person.name + (person.agents > 1 ? ' x' + person.agents : '')))
      return pill
    }))
  }
  function bubbles(reports) {
    empty.hidden = Boolean(reports.length)
    list.hidden = !reports.length
    list.replaceChildren(...reports.slice(0, showing).map(item => {
      const line = make('li', 'flex items-start gap-2'), bubble = make('div', 'min-w-0 rounded-xl rounded-tl-sm bg-ink px-2.5 py-1.5 text-xs ' + (item.done ? 'text-muted' : 'text-ivory'))
      const pic = item.pic || item.source.toLowerCase(), name = make('span', 'font-semibold', item.source.charAt(0).toUpperCase() + item.source.slice(1))
      tinted(bubble, name, tint({ colour: item.colour, pic }))
      bubble.append(name, make('time', 'ml-2 text-muted', (item.done ? '' : 'since ') + time(item.at)), make('p', 'mt-0.5 break-words', said(item.doing, item.done)))
      line.append(portrait(pic, 22), bubble)
      return line
    }))
    if (reports.length <= showing) return
    const last = make('li', 'pl-8'), more = make('button', 'ghost min-h-8 px-3 text-xs', 'Show more')
    Object.assign(more, { type: 'button', onclick: () => { showing += SAID; bubbles(reports) } })
    last.append(more)
    list.append(last)
  }
  const one = part('work', 'Being worked on now', async () => {
    const { agents = 0, who = [], reports = [] } = await call('working?2').catch(() => ({}))
    headline.textContent = agents === 1 ? '1 AI agent is building the Walled City.' : agents > 0 ? count(agents) + ' AI agents are building the Walled City.' : 'No agent is at work right now.'
    pills(who)
    bubbles(reports)
    one.latest = reports[0]?.at || ''
    marks()
  }, true)
  one.body.classList.add('grid', 'gap-2')
  one.body.append(activeCard, updatesCard)
  return one
}

// ---- The contributor chat, in three rooms. A room with something unread has a dot on its tab.
function chatPart() {
  let me = null, room = ROOMS.some(([id]) => id === kept.get('room')) ? kept.get('room') : 'anything', heard = ''
  let drawnRoom = room
  const tabs = make('div', 'flex gap-1'), about = make('p', 'mt-2 max-w-none text-xs'), list = make('div', 'mt-2 flex max-h-80 min-h-24 flex-col items-start gap-2 overflow-y-auto pr-1')
  const form = make('form', 'mt-2 flex gap-2'), words = make('input', 'min-h-10 min-w-0 flex-1 rounded border border-line bg-ink p-2 text-sm'), send = make('button', 'ghost min-h-10', 'Send')
  const signIn = Object.assign(make('a', 'link mt-2 block text-xs', 'Sign in on Your contributions to chat'), { href: '/progress/contributions.html' }), trouble = make('p', 'mt-1 max-w-none text-xs text-amber')
  Object.assign(words, { name: 'text', required: true, maxLength: 300, ariaLabel: 'Message' })
  list.setAttribute('aria-live', 'polite')
  tabs.setAttribute('role', 'tablist')
  form.append(words, send)

  // One message: the picture, then a bubble with the nickname, the date and time, and the words.
  // The service's own greeting for a new person is a single quiet line.
  function line(item) {
    if (item.auto) {
      const row = make('div', 'flex flex-wrap items-center gap-x-1.5 text-xs text-muted')
      row.append(portrait(item.pic, 22), nameButton(item, 'text-xs'), make('span', '', 'joined the project. Welcome!'), make('time', '', time(item.at)))
      return row
    }
    const row = make('div', 'flex max-w-full items-start gap-2'), bubble = make('div', 'min-w-0 rounded-2xl rounded-tl-sm bg-ink px-3 py-2'), head = make('div', 'flex flex-wrap items-baseline gap-x-2')
    const name = nameButton(item, 'text-sm'), emblemArt = emblem(readLook(item.look).emblem)
    head.append(name, make('time', 'text-xs text-muted', time(item.at)))
    if (emblemArt) head.append(art(emblemArt))
    tinted(bubble, name, tint(item))
    bubble.append(head, make('p', 'mt-1 max-w-none break-words text-sm text-ivory', item.text))
    row.append(portrait(item.pic, 30), bubble)
    return row
  }

  function drawTabs(newest = {}) {
    tabs.replaceChildren(...ROOMS.map(([id, label]) => {
      const button = make('button', 'ghost min-h-8 flex-1 px-2 text-xs' + (id === room ? ' border-amber bg-ink text-amber' : ''), label)
      Object.assign(button, { type: 'button', ariaSelected: String(id === room), onclick: () => {
        if (id === room) return
        room = id
        kept.set('room', id)
        heard = ''
        read()
      } })
      button.setAttribute('role', 'tab')
      if (id !== room && (newest[id] || '') > kept.get('room.' + id)) button.append(make('span', 'ml-1.5 inline-block size-2 rounded-full bg-amber align-middle'))
      return button
    }))
    about.textContent = ROOMS.find(([id]) => id === room)[2]
  }

  async function read() {
    const requested = room, data = await call('chat?channel=' + requested).catch(() => null)
    if (requested !== room || (data && data.channel !== room)) return
    const switched = drawnRoom !== requested
    if (!data && !switched) return
    const draw = () => {
      if (requested !== room) return
      drawTabs(data?.newest)
      if (!data) {
        list.replaceChildren(make('p', 'mt-0 text-sm', 'This chat room could not be loaded.'))
        return
      }
      const last = data.messages.at(-1)
      if (last) kept.set('room.' + room, last.at)
      one.latest = Object.values(data.newest || {}).sort().at(-1) || ''
      marks()
      if ((last?.id || 'none') === heard) return
      heard = last?.id || 'none'
      const rows = data.messages.length ? data.messages.map(line) : [make('p', 'mt-0 text-sm', 'Nobody has said anything here yet.')]
      list.replaceChildren(...rows)
      list.scrollTop = list.scrollHeight
    }
    drawnRoom = requested
    if (switched) crossfade(draw)
    else draw()
  }

  form.onsubmit = async event => {
    event.preventDefault()
    try {
      await post('chat', { text: words.value, channel: room })
      form.reset()
      trouble.textContent = ''
      read()
    } catch (error) { trouble.textContent = error.message }
  }
  // Only a signed-in person can write. Everyone can read.
  function account() {
    words.disabled = send.disabled = !me
    words.placeholder = me ? 'Write a message' : 'Sign in to chat'
    signIn.hidden = Boolean(me)
  }
  const one = part('chat', 'Contributor chat', read, true)
  one.body.append(tabs, about, list, form, trouble, signIn)
  drawTabs()
  account()
  whoami().then(found => { me = found; account() }, () => {})
  return one
}

// ---- Put it together.
const head = make('div', 'flex shrink-0 items-center gap-2 border-b border-line px-3 py-2')
const hide = make('button', 'ghost min-h-9 px-3 text-sm', 'Close')
Object.assign(hide, { type: 'button', ariaLabel: 'Close news and chat', onclick: () => movePanel(false) })
head.append(make('h2', 'flex-1 font-display text-xl text-amber', 'News and chat'), hide)
panel.setAttribute('aria-label', 'News, work in progress and chat')
panel.append(head, panelBody)
drawNotes()
Object.assign(tab, {
  type: 'button', title: 'News and chat', ariaLabel: 'News and chat',
  onclick: () => movePanel(true),
})
tab.setAttribute('aria-controls', panel.id)
tab.append(tabIcon, make('span', 'site-header-short-label', 'News'), tabMark)
const headerNews = document.querySelector('[data-header-news]')
headerNews?.insertBefore(tab, headerNews.querySelector('[aria-label="Log out"]'))
document.body.append(panel)
const news = part('news', 'News and Messages')
news.body.append(noteFilters, restoreNotes, noNotes, notes)
const work = workPart(), chat = chatPart()
show(open)
dock.addEventListener('change', () => {
  if (automatic && open && !dock.matches) show(false)
  else placeNews()
})
wide.addEventListener('change', () => {
  if (!open && autoOpen()) {
    automatic = true
    show(true)
  }
})
panel.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !event.defaultPrevented) movePanel(false)
})
setInterval(work.refresh, WORK_MS)
setInterval(chat.refresh, CHAT_MS)
document.addEventListener('visibilitychange', () => { work.refresh(); chat.refresh() })
