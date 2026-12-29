import { $, call, make, post } from './contributor.js'

export function helperFeedback(report) {
  const card = $('helper-feedback')
  let shown = '', deadline = 0, received = '', polling = false
  const trim = (seconds) => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  const tick = () => {
    if (!deadline || !$('feedback-time')) return
    const seconds = Math.max(0, Math.ceil((deadline - performance.now()) / 1000))
    $('feedback-time').textContent = trim(seconds)
    if (!seconds) {
      deadline = 0
      shown = ''
      card.hidden = true
      void refresh()
    }
  }

  function draw(question) {
    if (!question) {
      if (shown !== received) { shown = ''; card.hidden = true }
      return
    }
    if (question.id === shown || question.id === received) return
    shown = question.id
    deadline = performance.now() + Math.max(0, Date.parse(question.until) - Date.parse(question.now))
    const accuracy = question.stage === 'accuracy'
    const bar = make('div', 'flex flex-wrap items-baseline justify-between gap-2')
    const title = make('h2', 'font-display text-2xl text-ivory', accuracy ? 'Do you think this is accurate?' : 'What should change?')
    title.id = 'feedback-question'
    const time = make('span', 'rounded-full border border-line px-3 py-1 text-sm text-amber tabular-nums')
    time.id = 'feedback-time'
    time.setAttribute('aria-label', 'Time remaining')
    bar.append(title, time)
    const status = make('p', 'mb-0 text-sm text-amber')
    status.setAttribute('role', 'status')
    const draft = make('p', 'mt-2 max-w-none whitespace-pre-wrap text-sm text-muted', question.draft)
    const form = make('form', 'mt-3 grid gap-3')
    const buttons = make('div', 'flex flex-wrap gap-2')

    async function send(choice, other) {
      for (const control of form.elements) control.disabled = true
      try {
        await post('question/' + question.id, { choice, other })
        if (shown !== question.id) return
        received = question.id
        deadline = 0
        form.hidden = true
        status.textContent = accuracy ? 'Answer sent. The next question will appear here.' : choice === 'skip' ? 'Your helper will keep this draft.' : 'Feedback sent. Your helper will use it on this draft.'
        if (!accuracy) setTimeout(() => { if (shown === received && received === question.id) { shown = ''; card.hidden = true } }, 6000)
      } catch (error) {
        report(error.message)
        if (error.status === 409) { shown = ''; card.hidden = true; void refresh() }
        else for (const control of form.elements) control.disabled = false
      }
    }

    for (const [value, label] of question.choices) {
      buttons.append(Object.assign(make('button', 'ghost min-h-10', label), { type: 'button', onclick: () => send(value) }))
    }
    const other = Object.assign(make('textarea', 'w-full rounded border border-line bg-ink p-2 text-sm'), {
      placeholder: 'Something else', ariaLabel: 'Something else', rows: 2, maxLength: 800, required: true,
    })
    form.onsubmit = event => { event.preventDefault(); if (other.value.trim()) void send('other', other.value.trim()) }
    const actions = make('div', 'flex flex-wrap gap-2')
    actions.append(Object.assign(make('button', 'action w-fit', 'Send feedback'), { type: 'submit' }))
    if (!accuracy) actions.append(Object.assign(make('button', 'ghost', 'Keep current draft'), { type: 'button', onclick: () => send('skip') }))
    form.append(buttons, other, actions)
    card.replaceChildren(bar, make('p', 'mt-1 text-sm text-amber', question.title),
      make('p', 'mt-1 text-sm text-muted', 'Answer both questions within five minutes each for 10 extra Contributor Tokens on submission. You can keep the draft.'))
    if (question.preview && question.media?.startsWith('audio/')) {
      card.append(Object.assign(make('audio', 'mt-2 w-full'), { src: question.preview, controls: true, preload: 'metadata' }))
    } else if (question.preview) {
      card.append(Object.assign(make('img', 'mt-2 max-h-72 w-full rounded bg-ink object-contain'), {
        src: question.preview, alt: 'Current draft for ' + question.title,
      }))
    }
    if (question.draft) card.append(draft)
    card.append(form, status)
    card.hidden = false
    tick()
  }

  async function refresh() {
    if (document.hidden || $('mine').hidden || polling) return
    polling = true
    try { draw(await call('question/active')) } catch { /* The next poll can recover. */ }
    finally { polling = false }
  }
  void refresh()
  setInterval(tick, 1000)
  setInterval(refresh, 4500)
  document.addEventListener('visibilitychange', refresh)
}
