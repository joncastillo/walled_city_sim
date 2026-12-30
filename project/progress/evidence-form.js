// Keep one draft per starting point. Selections are local until the person presses Submit.
import { $, call, post } from './contributor.js'

export function evidenceForm(form, send) {
  const drafts = new Map()
  const { basis, place, source, text, credit } = form.elements
  const file = $('photo-image'), privacy = $('privacy-options')
  const privatePhoto = form.elements.namedItem('private')
  const noFaces = form.elements.namedItem('disallow_faces')
  const thumb = form.querySelector('.attached-photo img')
  const status = form.querySelector('[role=status]')
  const submit = form.querySelector('[type=submit]')
  let context, image, preview

  function refresh() {
    const research = basis.value === 'researched'
    const active = Boolean(image)
    privacy.hidden = privacy.disabled = !active
    thumb.parentElement.hidden = !active
    place.required = source.required = !active
    $('optional-place').hidden = !active
    $('illustrate-memory').hidden = active || research
    $('memory-title').textContent = research ? 'Share a finding or photo' : 'Share a memory or photo'
    $('source-label').textContent = (research ? 'Where did you find it?' : 'When were you there?') +
      (active ? ' (optional)' : '')
    $('finding-label').textContent = research ? 'What does the evidence suggest?' : 'What do you remember or see in the photo?'
    text.placeholder = research ? 'Describe the finding, how you reached it and what remains uncertain.' :
      'Describe a detail in at least 20 characters. Estimates are welcome.'
    source.rows = research ? 3 : 1
    $('citation-guide').hidden = !research
    source.placeholder = research ? 'Link, page, archive reference or full citation' : 'For example, the late 1980s'
  }

  function showPhoto(value) {
    image = value
    if (preview) URL.revokeObjectURL(preview)
    thumb.removeAttribute('src')
    if (image) thumb.src = preview = URL.createObjectURL(image)
    refresh()
  }

  function open(key) {
    if (form.hasAttribute('aria-busy') || context === key) return
    if (context) drafts.set(context, {
      basis:basis.value, place:place.value, source:source.value, text:text.value, credit:credit.value,
      image, private:privatePhoto.checked, noFaces:noFaces.checked,
    })
    context = key
    form.reset()
    const draft = drafts.get(key)
    basis.value = draft?.basis || key
    for (const field of [place,source,text,credit]) field.value = draft?.[field.name] || ''
    privatePhoto.checked = draft?.private ?? true
    noFaces.checked = draft?.noFaces ?? true
    status.textContent = ''
    showPhoto(draft?.image)
  }

  form.oninput = () => { status.textContent = '' }
  basis.onchange = refresh
  file.onchange = () => {
    const selected = file.files[0]
    if (!selected) return
    file.value = ''
    if (!['image/jpeg','image/png','image/webp'].includes(selected.type) || selected.size > 8 * 2**20 || !selected.size) {
      status.textContent = 'Choose a JPEG, PNG or WebP up to 8 MB.'
      return
    }
    credit.value = ''
    privatePhoto.checked = noFaces.checked = true
    showPhoto(selected)
  }
  $('remove-photo').onclick = () => {
    showPhoto(null)
    status.textContent = ''
    file.focus()
  }
  form.onsubmit = async event => {
    event.preventDefault()
    if (submit.disabled) return
    const note = { text:text.value.trim(), place:place.value.trim(), source:source.value.trim(),
      category:'scene', basis:basis.value }
    if (note.text.length < 20) {
      status.textContent = 'Describe the detail in at least 20 characters.'
      return
    }
    if (image ? !credit.value.trim() : !note.place || !note.source) {
      status.textContent = image ? 'Include the photographer or collection.' : 'Include the place and a period or source.'
      return
    }
    let deliver
    if (image) {
      // The image and account form one private-by-default photo contribution.
      // Do not also send a public note or submit a second claim for credit.
      const body = new FormData()
      const sources = [credit.value.trim(),note.source].filter(Boolean).join(' / ')
      if (sources.length > 500) {
        status.textContent = 'Keep the photo credit and source together under 500 characters.'
        return
      }
      body.set('image', image)
      body.set('description',note.text)
      body.set('source',sources)
      body.set('place',note.place)
      body.set('private',privatePhoto.checked ? '1' : '0')
      body.set('use_faces',noFaces.checked ? '0' : '1')
      body.set('basis',note.basis)
      deliver = () => call('photos', { method:'POST', body })
    } else deliver = () => post('notes', note)
    const controls = [...form.elements].filter(item => item !== submit && !item.disabled && !item.hasAttribute('data-close'))
    controls.forEach(item => { item.disabled = true })
    try {
      if (await send(form, deliver, 'Thank you. Your contribution is waiting for review.')) {
        drafts.delete(context)
        basis.value = context
        showPhoto(null)
      }
    } finally {
      controls.forEach(item => { item.disabled = false })
      refresh()
    }
  }
  return { open }
}
