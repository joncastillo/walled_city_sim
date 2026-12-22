export const el = (tag, text, cls) => {
  const node = document.createElement(tag)
  if (text != null) node.textContent = text
  if (cls) node.className = cls
  return node
}
export const get = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
let photos, current, startX

function score(item) {
  return item.score == null ? 'Unscored' : item.score + ' / ' + (item.max || 5)
}

function describe(item) {
  return [item.view, item.stage].filter(Boolean).join(' / ')
}

function show(step) {
  current = (current + step + photos.length) % photos.length
  const item = photos[current]
  get('expanded').src = item.src
  get('expanded').alt = describe(item)
  get('position').textContent = (current + 1) + ' of ' + photos.length
  get('caption').textContent = describe(item)
  get('sub').textContent = item.view
    ? [score(item), item.archive && 'Shared area grade', ...(item.issues || [])].filter(Boolean).join('  /  ')
    : 'Reference image'
  get('prev').disabled = get('next').disabled = photos.length === 1
}
get('close').onclick = () => dialog.close()
get('next').onclick = () => show(1)
get('prev').onclick = () => show(-1)
dialog.onkeydown = e => {
  if (e.key === 'ArrowRight') show(1)
  if (e.key === 'ArrowLeft') show(-1)
}
dialog.addEventListener('touchstart', e => {
  startX = e.touches.length === 1 ? e.touches[0].clientX : null
})
dialog.addEventListener('touchend', e => {
  if (startX === null || e.touches.length) return
  const dx = startX - e.changedTouches[0].clientX
  if (Math.abs(dx) > 60) show(Math.sign(dx))
  startX = null
})

export function card(list, item, heading) {
  const button = el('button', null, 'card')
  const image = el('img')
  image.loading = heading ? 'eager' : 'lazy'
  image.src = heading ? item.src : item.thumb
  image.alt = describe(item)
  const bar = el('span', null, 'row')
  bar.append(el('strong', heading || item.stage))
  if (item.view) bar.append(el('b', score(item), item.score == null ? 'plain' : 'grade'))
  button.append(image, bar)
  if (item.view) {
    const flags = item.issues ? ' / ' + item.issues.length + ' flagged' : ''
    button.append(el('span', (heading ? describe(item) : item.view) + flags, 'meta'))
  }
  button.onclick = () => {
    current = list.indexOf(item)
    photos = list
    show(0)
    dialog.showModal()
  }
  return button
}

function strip(parent, title, list, empty) {
  const heading = el('h3', title)
  heading.append(el('span', String(list.length), 'count'))
  parent.append(heading)
  if (!list.length) return parent.append(el('p', empty))
  const grid = el('div', null, 'grid')
  for (const item of list) grid.append(card(list, item))
  parent.append(grid)
}

function inventory(parent, row, query) {
  if (!row.objects.length) return
  const box = el('details', null, 'objects')
  const link = el('a', 'View hierarchy and positions')
  link.href = 'index.html#' + encodeURIComponent(row.key)
  box.append(el('summary', 'Original objects (' + row.objects.length + ')'), link)
  box.append(el('p', 'Archive IDs belong to the original capture. Objects without close-ups share the area view.'))
  const list = el('div', null, 'inventory')
  const original = row.shots.filter(s => s.stage === 'Original')
  for (const [id, tag, name] of row.objects) {
    const label = '#' + id + '  ' + tag + ' / ' + name
    const line = el('button', label)
    if (query && label.toLowerCase().includes(query)) {
      line.className = 'match'
      box.open = true
    }
    line.title = 'Open original area image'
    line.disabled = !original.length
    line.onclick = () => {
      photos = original
      current = tag === 'thing-cat' && original.length > 1 ? 1 : 0
      show(0)
      dialog.showModal()
    }
    list.append(line)
  }
  box.append(list)
  parent.append(box)
}

export function gallery(parent, row, placement, query) {
  const images = row.shots.filter(s => !placement || s.archive)
  const picker = el('select')
  picker.setAttribute('aria-label', 'Compare camera views')
  picker.add(new Option('All views', ''))
  for (const name of new Set(images.map(s => s.view))) picker.add(new Option(name, name))
  const controls = el('div', null, 'row controls')
  controls.append(el('h3', 'Comparison'), picker)
  const pair = el('div', null, 'pair')
  const history = el('section')
  parent.append(controls, pair)
  strip(parent, 'Reference images', row.refs, 'No reference image linked to this area.')
  parent.append(history)
  function compare() {
    const list = images.filter(s => !picker.value || s.view === picker.value)
    pair.replaceChildren()
    history.replaceChildren()
    const featured = !placement && !picker.value && row.pair.map((src, i) => i ? list.findLast(s => s.src === src) : list.find(s => s.src === src))
    const [before, after] = featured.length === 2 && featured.every(Boolean)
      ? featured : [list[0], list.findLast(s => s.view === list[0]?.view)]
    const initial = list.find(s => s.stage === 'Original')
    if (initial && initial !== before) pair.append(card(list, initial, 'Original area'))
    if (before) pair.append(card(list, before, before === initial ? 'Original' : before === after ? 'First capture' : 'Before'))
    if (after && before !== after) pair.append(card(list, after, 'After'))
    strip(history, 'Generation history', list.slice().reverse(), 'Waiting for the first capture.')
    history.append(el('p', 'Newest first. Earlier inspections share an area grade across views. Detail grades run from 1 to 5, with 3 recognizable, 4 plausible in play and 5 near photographic. Missing grades stay unscored.'))
    if (picker.value) {
      const reset = el('button', 'Show all views', 'link')
      reset.onclick = () => { picker.value = ''; compare() }
      history.prepend(reset)
    }
  }
  picker.onchange = compare
  compare()
  inventory(parent, row, query)
}
