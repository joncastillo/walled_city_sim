// Keep one draft per starting point. Selections are local until the person presses Submit.
import { $, call, post } from './contributor.js'

export function evidenceForm(form, send) {
  const drafts = new Map()
  const { basis, place, source, text, credit } = form.elements
  const file = $('photo-image'), privacy = $('privacy-options')
  const privatePhoto = form.elements.namedItem('private')
  const publicCopy = form.elements.namedItem('public_copy')
  const noFaces = form.elements.namedItem('disallow_faces')
  const thumb = form.querySelector('.attached-photo img')
  const status = form.querySelector('[role=status]')
  const submit = form.querySelector('[type=submit]')
  let context, image, preview, creditPage = false
  const details = $('memory-details'), next = $('photo-next'), back = $('edit-details')

  // Allow a reviewed public copy only with explicit permission for this file.
  function sharing() {
    if (privatePhoto.checked) publicCopy.checked = false
    $('public-permission').hidden = privatePhoto.checked
    publicCopy.disabled = privatePhoto.checked || !creditPage
  }
  privatePhoto.onchange = sharing

  function refresh() {
    const research = basis.value === 'researched'
    const active = Boolean(image)
    creditPage = active && creditPage
    details.hidden = creditPage
    next.hidden = !active || creditPage
    back.hidden = !creditPage
    privacy.hidden = privacy.disabled = !creditPage
    sharing()
    submit.hidden = active && !creditPage
    for (const input of [basis,place,text,source]) input.disabled = creditPage
    thumb.parentElement.hidden = !active
    place.required = source.required = !active
    $('optional-place').hidden = !active
    $('illustrate-memory').hidden = active || research
    $('memory-title').textContent = creditPage ? 'Photo permissions' : research ? 'Share a finding or photo' : 'Share a memory or photo'
    $('source-label').textContent = (research ? 'Where did you find it?' : 'When were you there?') +
      (active ? ' (optional)' : '')
    $('finding-label').textContent = research ? 'What did you find?' : 'What do you remember or see?'
    text.placeholder = 'Describe a detail in at least 20 characters.'
    source.rows = research ? 2 : 1
    $('citation-guide').hidden = !research
    source.placeholder = research ? 'Link, page or citation' : 'For example, the late 1980s'
  }

  function showPhoto(value) {
    creditPage = false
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
      image, private:privatePhoto.checked, publicCopy:publicCopy.checked, noFaces:noFaces.checked,
    })
    context = key
    form.reset()
    const draft = drafts.get(key)
    basis.value = draft?.basis || key
    for (const field of [place,source,text,credit]) field.value = draft?.[field.name] || ''
    privatePhoto.checked = draft?.private ?? true
    publicCopy.checked = draft?.publicCopy ?? false
    noFaces.checked = draft?.noFaces ?? true
    status.textContent = ''
    showPhoto(draft?.image)
  }

  function changePage(toCredit) {
    creditPage = toCredit
    status.textContent = ''
    refresh()
    if (creditPage) credit.focus()
    else next.focus()
  }
  next.onclick = () => {
    if (!form.reportValidity()) return
    if (text.value.trim().length < 20) {
      status.textContent = 'Describe the detail in at least 20 characters.'
      text.focus()
      return
    }
    changePage(true)
  }
  back.onclick = () => changePage(false)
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
  $('replace-photo').onclick = () => file.click()
  $('remove-photo').onclick = () => {
    showPhoto(null)
    status.textContent = ''
    file.focus()
  }
  form.onsubmit = async event => {
    event.preventDefault()
    if (image && !creditPage) { next.click(); return }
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
      body.set('public_copy',!privatePhoto.checked && publicCopy.checked ? '1' : '0')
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
