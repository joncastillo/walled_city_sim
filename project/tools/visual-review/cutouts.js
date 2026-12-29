// File URLs work offline. Draw original pixels so a crop never needs another JPEG.
const get = id => document.getElementById(id)
const base = '../../docs/research/'
const all = photos.flatMap(photo => photo.parts.map(part => ({ photo, part })))
const matched = all.filter(row => row.part.shots.length).length
const storage = 'kowloon-detail-review-v2'
const ratingText = shot => shot.rating == null ? 'Unscored' : Math.round(shot.rating * 100 / (shot.max || 5)) + '/100'
let notes = {}
try {
  const saved = localStorage.getItem(storage)
  notes = JSON.parse(saved || localStorage.getItem('kowloon-detail-review-v1') || '{}')
  if (!saved) for (const entry of Object.values(notes)) {
    if (entry.rating != null) entry.rating *= 20
    entry.max = 100
  }
} catch { /* Export still works. */ }
let index = 0, key
const revisions = {
  'current': '703c7a6', 'before': 'a2482a7', 'lit': '2f44669',
  'water': 'f5a34b0', 'toilet': 'b771fd5', 'washroom': 'd98eeaa'
}

function button(parent, text, run, current) {
  const b = document.createElement('button')
  b.textContent = text
  b.setAttribute('aria-current', String(current))
  b.onclick = run
  parent.append(b)
  return b
}

function crop(link, url, rect, label) {
  const [x, y, w, h] = rect
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.setAttribute('aria-label', label)
  link.replaceChildren(canvas)
  link.href = url
  const image = new Image()
  image.onload = () => canvas.getContext('2d').drawImage(image, x, y, w, h, 0, 0, w, h)
  image.onerror = () => { if (canvas.isConnected) link.textContent = 'Image unavailable' }
  image.src = url
}

function show(n, version) {
  index = (n + all.length) % all.length
  const { photo, part } = all[index]
  const url = base + 'photos/' + photo.file
  get('photo').value = photo.id
  location.hash = part.id
  get('key').textContent = part.id + '  /  ' + (index + 1) + ' of ' + all.length
  get('title').textContent = part.label
  get('context').textContent = photo.id === 'U10'
    ? 'Mirrored source. Check the lettering against P18. Compare fixtures only.'
    : 'Compare the named detail. The camera and address may differ.'
  get('list').replaceChildren()
  get('markers').replaceChildren()
  const overview = document.querySelector('#overview img')
  overview.alt = photo.name
  overview.onload = () => {
    get('markers').replaceChildren()
    photo.parts.forEach((p, j) => {
      const marker = button(get('markers'), j + 1, () => go(p.id), p === part)
      const [x, y, w, h] = p.rect
      marker.title = p.label
      Object.assign(marker.style, {
        left: 100 * x / overview.naturalWidth + '%', width: 100 * w / overview.naturalWidth + '%',
        top: 100 * y / overview.naturalHeight + '%', height: 100 * h / overview.naturalHeight + '%'
      })
    })
  }
  overview.src = url
  photo.parts.forEach((p, j) => {
    const latest = p.shots.at(-1)
    button(get('list'), (j + 1) + '. ' + p.label + (latest ? '  ' + ratingText(latest) : '  (pending)'), () => go(p.id), p === part)
  })
  crop(get('original'), url, part.rect, part.label)
  const shot = part.shots[version ?? part.shots.length - 1]
  get('versions').replaceChildren()
  part.shots.forEach((s, i) => button(get('versions'), 'Pass ' + (i + 1) + '  ' + ratingText(s), () => show(index, i), s === shot))
  if (shot) {
    crop(get('render'), base + 'views/' + shot.view + '.webp', shot.area, 'Game detail')
    get('build').textContent = 'Game  /  ' + (shot.revision ?? revisions[shot.view.split('-')[0]]) + '  /  ' + (shot.scorer ?? 'Codex') + ' ' + ratingText(shot)
    get('note').textContent = shot.note
  } else {
    get('build').textContent = 'Game  /  Unscored'
    get('render').removeAttribute('href')
    get('render').textContent = 'Matching view needed'
    get('note').textContent = 'Confirm a suitable scene and camera before scoring.'
  }
  key = part.id + '/' + (shot?.view ?? 'pending')
  get('rating').disabled = !shot
  get('rating').value = notes[key]?.rating ?? ''
  get('feedback').value = notes[key]?.note ?? ''
  get('saved').textContent = 'Feedback stays in this browser. Export it to share with the next reviewer.'
}

function go(id) {
  const i = all.findIndex(row => row.part.id === id)
  if (i >= 0 && (i !== index || !key)) show(i)
}
for (const p of photos) get('photo').add(new Option(p.id + '  ' + p.name, p.id))
get('photo').onchange = e => go(photos.find(p => p.id === e.target.value).parts[0].id)
get('status').textContent = photos.length + ' photos  /  ' + matched + ' scored  /  ' + (all.length - matched) + ' awaiting a view'
get('prev').onclick = () => show(index - 1)
get('next').onclick = () => show(index + 1)
get('gap').hidden = matched === all.length
get('gap').onclick = () => {
  for (let i = 1; i <= all.length; i++) {
    if (!all[(index + i) % all.length].part.shots.length) return show(index + i)
  }
}
document.querySelector('form').oninput = () => {
  const rating = get('rating').value, note = get('feedback').value
  if (!get('rating').validity.valid) {
    get('saved').textContent = 'Use a whole number from 0 to 100.'
    return
  }
  if (rating || note) notes[key] = { max: 100, rating: rating === '' ? null : Number(rating), note }
  else delete notes[key]
  try {
    localStorage.setItem(storage, JSON.stringify(notes))
    get('saved').textContent = 'Saved locally. Export feedback to share it.'
  } catch { get('saved').textContent = 'Browser storage unavailable. Export before closing.' }
}
get('save').onclick = () => {
  const a = document.createElement('a')
  a.download = 'kowloon-detail-feedback.json'
  a.href = URL.createObjectURL(new Blob([JSON.stringify(notes, null, 2)], { type: 'application/json' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
window.onhashchange = () => go(location.hash.slice(1))
go(location.hash.slice(1))
if (!key) show(0)
