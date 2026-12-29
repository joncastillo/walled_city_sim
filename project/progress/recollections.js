import { $, call, post } from './contributor.js'

const PATH = 'recollections'
const views = { main: 'Main view', inside: 'Inside or behind the entrance', side: 'Side view', opposite: 'Opposite side' }
const questions = {
  scene: 'What did the place look like? Think about the layout, light and surfaces.',
  products: 'What did people sell or use? Describe the packaging, colours and lettering.',
  equipment: 'What did the equipment look like? Describe its shape, materials and how people used it.',
}
const messages = {
  queued: 'Your illustration is waiting for the image worker.',
  painting: 'Creating your illustration. You can close this and return to your saved draft.',
  ready: 'Does the picture match what you remember? Tell us what should change, or submit it for review.',
  failed: 'The image worker could not finish this draft. Describe what you would like to try again.',
  submitted: 'Recollection submitted for review. Thank you.',
  imported: 'Recollection received for reconstruction and cutout review. Thank you.',
}

export function residentRecollections(signedIn) {
  const dialog = $('recollection'), start = $('recollection-start'), refine = $('recollection-refine')
  const submit = $('recollection-submit'), history = $('recollection-drafts'), image = $('recollection-image')
  const status = $('recollection-status'), review = $('recollection-review')
  const angle = refine.elements.namedItem('angle')
  const refineButton = refine.querySelector('button[type=submit]')
  let current = null, timer = 0, busy = false, navigation = 0, workerOnline = false
  function viewQuestion() {
    const newView = angle.value !== current?.angle
    $('recollection-change').textContent = newView ? 'What could you see from this view?' : 'What should change?'
    refineButton.textContent = newView ? 'Generate another view' : 'Generate a revision'
  }
  angle.onchange = viewQuestion
  const endpoint = (action, id) => PATH + '/' + action + '?id=' + encodeURIComponent(id)

  function stopPolling() {
    clearTimeout(timer)
    navigation++
  }
  function show(draft) {
    current = draft
    const waiting = draft && ['queued', 'painting'].includes(draft.state)
    start.hidden = Boolean(draft)
    review.hidden = !draft
    image.hidden = !draft?.image
    if (draft?.image && image.getAttribute('src') !== draft.image) image.src = draft.image
    if (!draft?.image) image.removeAttribute('src')
    $('recollection-caption').hidden = !draft?.image
    if (draft?.image) $('recollection-caption').textContent = 'AI illustration from a resident recollection / ' + views[draft.angle]
    refine.hidden = !draft || !['ready', 'failed', 'submitted', 'imported'].includes(draft.state)
    if (!refine.hidden) {
      const submitted = ['submitted', 'imported'].includes(draft.state)
      for (const option of angle.options) option.disabled = submitted && option.value === draft.angle
      angle.value = submitted ? [...angle.options].find(option => !option.disabled).value : draft.angle
      viewQuestion()
    }
    submit.hidden = draft?.state !== 'ready'
    start.querySelector('button[type=submit]').disabled = !workerOnline
    refineButton.disabled = !workerOnline
    const offline = 'The illustration worker is offline. You can still share a written memory.'
    status.textContent = !workerOnline && (!draft || ['ready', 'failed'].includes(draft.state)) ?
      offline : draft ? messages[draft.state] : ''
    clearTimeout(timer)
    if (waiting && dialog.open) {
      const lookup = navigation
      timer = setTimeout(async () => {
        try {
          const fresh = await call(endpoint('draft', draft.id))
          if (lookup === navigation && dialog.open) show(fresh)
        } catch (error) {
          if (lookup === navigation && dialog.open) status.textContent = error.message
        }
      }, 3500)
    }
  }
  async function saved(selected = current?.id) {
    const { drafts, available } = await call(PATH)
    workerOnline = available
    history.replaceChildren(new Option('Start a new recollection', ''))
    for (const draft of drafts) {
      const label = draft.place + ' / ' + views[draft.angle] + ' / ' + draft.state
      history.add(new Option(label, draft.id, draft.id === selected, draft.id === selected))
    }
    $('recollection-history').hidden = !drafts.length
    return drafts.find(draft => draft.id === selected) || null
  }
  async function send(form, makeDraft) {
    if (busy || !signedIn()) return
    const button = form.querySelector('button[type=submit]')
    busy = button.disabled = true
    stopPolling()
    try {
      const draft = await makeDraft()
      if (form !== start) form.reset()
      if (dialog.open) show(draft)
      await saved(draft.id)
    } catch (error) { status.textContent = error.message }
    finally {
      busy = false
      button.disabled = form !== submit && !workerOnline
    }
  }
  const category = start.elements.namedItem('category')
  category.onchange = () => { $('recollection-question').textContent = questions[category.value] }
  start.onsubmit = event => {
    event.preventDefault()
    send(start, () => post(PATH, Object.fromEntries(new FormData(start))))
  }
  refine.onsubmit = event => {
    event.preventDefault()
    const correction = refine.elements.namedItem('correction').value
    send(refine, () => post(PATH, { parent: current.id, correction, angle: angle.value }))
  }
  submit.onsubmit = event => {
    event.preventDefault()
    send(submit, () => post(endpoint('submit', current.id), { consent: true }))
  }
  history.onchange = async () => {
    stopPolling()
    const lookup = navigation
    try {
      const draft = history.value ? await call(endpoint('draft', history.value)) : null
      if (lookup === navigation && dialog.open) show(draft)
    } catch (error) { if (lookup === navigation) status.textContent = error.message }
  }
  const reopen = async () => {
    if (!signedIn()) {
      start.hidden = true
      return
    }
    try { show(await saved()) }
    catch (error) { status.textContent = error.message }
  }
  $('illustrate-memory').onclick = () => {
    const memory = $('memory-form').elements
    for (const [target, source] of [['place', 'place'], ['period', 'source'], ['memory', 'text']]) {
      const field = start.elements.namedItem(target)
      if (!field.value) field.value = memory.namedItem(source).value.slice(0, field.maxLength)
    }
    $('memory').close()
    dialog.showModal()
    void reopen()
  }
  dialog.addEventListener('close', stopPolling)
  return () => { if (dialog.open) void reopen() }
}
