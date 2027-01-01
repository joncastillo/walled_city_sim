import { $, post } from './contributor.js'
import flat from './contribution-images/mei-room.webp'
import building from './cutaway.jpg'

// Keep these IDs tied to their original, uncropped images so older pins still land in the same place.
const pictures = [
  ['flat', "Mei's apartment", flat],
  ['shops', "Uncle Keung's shop and the barber", '/progress/textures/street-shops.webp'],
  ['building', 'Apartment building', building],
]

export function sceneReview(send) {
  const box = $('review-scene'), form = $('scene-note'), select = $('review-picture')
  const image = $('review-image'), photo = image.querySelector('img'), pin = image.querySelector('span')
  const submit = form.querySelector('button'), status = form.querySelector('[role=status]')
  const { text, basis, source } = form.elements
  let signedIn = false, point = null
  const drafts = new Map()
  for (const [key, label] of pictures) select.add(new Option(label, key))
  function update() {
    pin.hidden = !point
    if (point) {
      pin.style.left = point.x / 10 + '%'
      pin.style.top = point.y / 10 + '%'
    }
    $('review-point').textContent = point ? 'Detail marked. Tap again to move the pin.' : 'Choose a spot in the picture'
    source.required = basis.value === 'researched'
    source.previousElementSibling.textContent = source.required ? 'Source, page or link' : 'Years you were there (optional)'
    submit.disabled = !signedIn || !point || form.hasAttribute('aria-busy')
  }
  function save() {
    drafts.set(select.value, { point, text: text.value, basis: basis.value, source: source.value })
    status.textContent = ''
    update()
  }
  function show() {
    const [, label, src] = pictures[select.selectedIndex]
    photo.alt = label
    photo.src = src
    const draft = drafts.get(select.value)
    point = draft?.point || null
    text.value = draft?.text || ''
    basis.value = draft?.basis || 'lived'
    source.value = draft?.source || ''
    status.textContent = ''
    update()
  }
  const bound = value => Math.max(0, Math.min(1000, Math.round(value)))
  function mark(x, y) {
    if (form.hasAttribute('aria-busy')) return
    point = { x: bound(x), y: bound(y) }
    save()
  }
  image.onclick = event => {
    if (!event.detail) return mark(point?.x ?? 500, point?.y ?? 500)
    const r = photo.getBoundingClientRect()
    if (r.width && r.height) mark(1000 * (event.clientX - r.left) / r.width, 1000 * (event.clientY - r.top) / r.height)
  }
  image.onkeydown = event => {
    const move = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key]
    if (!move) return
    event.preventDefault()
    const step = event.shiftKey ? 50 : 5
    mark((point?.x ?? 500) + move[0] * step, (point?.y ?? 500) + move[1] * step)
  }
  select.onchange = show
  form.oninput = save
  form.onsubmit = async event => {
    event.preventDefault()
    if (submit.disabled || !point) return
    const [key, label] = pictures[select.selectedIndex]
    const link = location.origin + '/#review-scene/' + key + '/' + point.x + '/' + point.y
    const fields = { ...Object.fromEntries(new FormData(form)), place: label + ' ' + link }
    select.disabled = text.disabled = basis.disabled = source.disabled = true
    try {
      if (await send(form, () => post('notes', fields), 'Thank you. Your correction is waiting for review.')) {
        drafts.delete(key)
        point = null
      }
    } finally {
      select.disabled = text.disabled = basis.disabled = source.disabled = false
      update()
    }
  }
  box.addEventListener('close', () => {
    if (location.hash.startsWith('#review-scene')) history.replaceState(null, '', '/#city')
  })
  return {
    signedIn(value) { signedIn = value; update() },
    open(hash = '') {
      const [, key, x, y] = hash.split('/')
      if (pictures.some(([id]) => id === key)) select.value = key
      show()
      if (key === select.value && [x, y].every(v => /^\d{1,4}$/.test(v) && Number(v) <= 1000)) mark(+x, +y)
      box.showModal()
    },
  }
}
