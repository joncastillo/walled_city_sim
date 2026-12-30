import { $, call, make, post, whoami } from './contributor.js'
import { showInfo } from './popup.js'
import { workspaceTabs } from './workspace-tabs.js'
import { INTERACTIVE_ANSWER_CREDITS } from '../tools/contribute/shop.js'
import { showHeaderAccount, showWaiting } from './site-header.js'

// Each helper slot can have a different draft. Keep unsent text and focus on
// refresh, and count only questions the signed-in contributor can answer.
export function helperFeedback() {
  const inbox = $('helper-feedback'), empty = $('feedback-empty')
  const active = new Map()
  let reading = false, generation = 0, current, notice
  const sent = $('feedback-sent')
  const tabs = $('review-nav')
  const highlight = workspaceTabs(tabs, show)

  function show(id) {
    current = id
    highlight(id)
    for (const [key, entry] of active) {
      entry.card.hidden = key !== id
      if (entry.card.hidden) entry.card.querySelector('audio')?.pause()
    }
  }

  function remove(id) {
    const entry = active.get(id)
    if (!entry) return
    entry.card.remove()
    entry.tab.remove()
    active.delete(id)
  }

  const clock = n => String(n).padStart(2, '0')

  function count() {
    tabs.hidden = !active.size
    if (active.size) show(active.has(current) ? current : active.keys().next().value)
    showWaiting(active.size)
    empty.hidden = active.size > 0
    empty.textContent = 'No decisions waiting. In Interactive mode, drafts from your helper appear here for review.'
  }

  function tick() {
    let expired = false
    for (const [id, entry] of active) {
      const left = Math.max(0, Math.ceil((entry.deadline - performance.now()) / 1000))
      entry.time.textContent = Math.floor(left / 3600) + ':' + clock(Math.floor(left / 60) % 60) + ':' + clock(left % 60) + ' left'
      if (!left && !entry.sending) {
        remove(id)
        expired = true
      }
    }
    if (expired) { count(); void refresh() }
  }

  function firstAvailableNumber() {
    const taken = new Set([...active.values()].map(entry => entry.number))
    let number = 1
    while (taken.has(number)) number++
    return number
  }

  function create(question) {
    const accuracy = question.stage === 'accuracy'
    const card = make('article', 'border-t border-white/15 pt-2')
    const bar = make('div', 'flex flex-wrap items-baseline justify-between gap-2')
    const title = make('h3', 'text-lg text-stone-100', question.title)
    const time = make('span', 'text-sm text-orange-200 tabular-nums')
    const number = firstAvailableNumber()
    const tab = make('button', 'review-tab', String(number))
    tab.type = 'button'
    tab.id = 'review-tab-' + question.id
    tab.dataset.show = question.id
    tab.title = question.title
    tab.setAttribute('role', 'tab')
    tab.setAttribute('aria-label', 'Draft ' + number + '. ' + question.title)
    card.id = 'review-' + question.id
    card.setAttribute('role', 'tabpanel')
    card.setAttribute('aria-labelledby', tab.id)
    tab.setAttribute('aria-controls', card.id)
    tabs.append(tab)
    const entry = { card, tab, number, time, sending: false }
    bar.append(title, time)
    const status = make('p', 'text-sm text-orange-200 empty:hidden')
    status.setAttribute('role', 'status')
    const prompt = make('h4', 'mt-3 font-semibold text-stone-100',
      accuracy ? 'Does the draft look accurate?' : 'Which change should your helper try?')
    const form = make('form', 'mt-3 grid gap-3')
    const buttons = make('div', accuracy ? 'accuracy-options' : 'flex flex-wrap gap-2')
    buttons.setAttribute('role', 'group')
    buttons.setAttribute('aria-label', prompt.textContent)
    const note = make('p', 'mt-1 text-sm text-stone-300',
      '+' + INTERACTIVE_ANSWER_CREDITS + ' Kowloon Credits per answer. The helper continues automatically after 6 hours.')

    async function send(choice, other) {
      if (entry.sending) return
      entry.sending = true
      for (const control of form.elements) control.disabled = true
      try {
        const reply = await post('question/' + question.id, { choice, other })
        generation++
        const moveFocus = card.contains(document.activeElement)
        remove(question.id)
        count()
        const earned = reply.credits ? '+' + reply.credits + ' Kowloon Credits. ' : ''
        if (moveFocus) active.get(current)?.tab.focus({ preventScroll: true })
        sent.textContent = earned + (accuracy && choice === 'change'
          ? 'Correction sent. Your helper will suggest changes.' : 'Feedback sent.')
        clearTimeout(notice)
        notice = setTimeout(() => { sent.textContent = '' }, 6000)
        if (reply.credits) whoami().then(person => { if (person) {
          showHeaderAccount(person)
          document.dispatchEvent(new CustomEvent('profile-saved', { detail: person }))
        } }).catch(() => {})
        void refresh()
      } catch (error) {
        entry.sending = false
        status.textContent = error.message
        if ([404, 409].includes(error.status)) void refresh()
        else {
          for (const control of form.elements) control.disabled = false
          other.disabled = field.hidden
        }
      }
    }

    const field = make('label', 'grid gap-1 text-sm text-stone-100')
    const label = make('span')
    const other = Object.assign(make('textarea', 'w-full rounded border border-white/20 bg-black/20 p-2 text-base'), {
      rows: 2, maxLength: 800, required: true, disabled: true,
    })
    field.hidden = true
    other.oninput = () => other.setCustomValidity('')
    field.append(label, other)
    const submit = Object.assign(make('button', 'action w-full justify-center', 'Send feedback'), { type: 'submit', disabled: true })
    const drafts = new Map()
    let selected
    function select(value, button) {
      if (selected) drafts.set(selected, other.value)
      selected = value
      for (const option of buttons.children) option.setAttribute('aria-pressed', String(option === button))
      field.hidden = !['change', 'unsure', 'other'].includes(value)
      other.disabled = field.hidden
      label.textContent = value === 'unsure' ? 'What makes you unsure?' : 'What needs correcting?'
      other.setCustomValidity('')
      other.value = drafts.get(value) || ''
      submit.disabled = entry.sending
    }
    const choices = accuracy ? question.choices : [...question.choices, ['other', 'Describe a change'], ['skip', 'Keep current draft']]
    for (const [value, text] of choices) {
      const button = Object.assign(make('button', 'ghost min-h-10', text), { type: 'button' })
      button.setAttribute('aria-pressed', 'false')
      button.onclick = () => select(value, button)
      buttons.append(button)
    }
    form.onsubmit = event => {
      event.preventDefault()
      if (!selected) return
      if (!field.hidden && !other.value.trim()) {
        other.setCustomValidity('Please enter a short explanation.')
        other.reportValidity()
        return
      }
      void send(selected, field.hidden ? undefined : other.value.trim())
    }
    form.append(buttons, field, submit)
    card.append(bar, note)
    if (question.preview && question.media?.startsWith('audio/')) {
      card.append(Object.assign(make('audio', 'mt-2 w-full'), { src: question.preview, controls: true, preload: 'metadata' }))
    } else if (question.preview) {
      card.append(Object.assign(make('img', 'mt-3 max-h-64 w-full rounded-lg object-contain'), {
        src: question.preview, alt: 'Current draft for ' + question.title,
      }))
    }
    if (question.draft) {
      const text = make('p', 'draft-text mt-2 max-w-none text-sm whitespace-pre-wrap', question.draft)
      const more = make('button', 'link draft-more underline', 'Read full draft')
      more.type = 'button'
      more.onclick = () => {
        const body = make('p', 'm-0 px-4 pb-4 text-sm break-words whitespace-pre-wrap', question.draft)
        showInfo({ id: 'draft-detail', title: question.title, body })
      }
      if (question.draft.length <= 75 && !question.draft.includes('\n')) more.classList.add('hidden')
      card.append(text, more)
    }
    card.append(prompt, form, status)
    inbox.append(card)
    active.set(question.id, entry)
    return entry
  }

  async function refresh() {
    if (document.hidden || $('mine').hidden || reading) return
    reading = true
    const before = generation
    try {
      const { questions } = await call('question/inbox')
      if (before !== generation) return
      const present = new Set(questions.map(item => item.id))
      for (const [id, entry] of active) if (!present.has(id) && !entry.sending) {
        remove(id)
      }
      for (const question of questions) {
        const item = active.get(question.id) || create(question)
        item.deadline = performance.now() + Math.max(0, Date.parse(question.until) - Date.parse(question.now))
      }
      count()
      tick()
    } catch {
      if (!active.size) empty.textContent = 'Your decisions could not be loaded. Retrying shortly.'
    } finally { reading = false }
  }
  void refresh()
  setInterval(tick, 1000)
  setInterval(refresh, 10000)
  document.addEventListener('visibilitychange', refresh)
  addEventListener('hashchange', () => { if (location.hash === '#tasks') void refresh() })
}
