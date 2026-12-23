import { batches } from './review.batches.js'

export const el = (tag, text, cls) => {
  const node = document.createElement(tag)
  if (text != null) node.textContent = text
  if (cls) node.className = cls
  return node
}
export const get = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
let photos, current, startX, stop, shown = 0

function score(item) {
  return item.score == null ? 'Unscored' : (100 * item.score / (item.max ?? 5)).toFixed(1) + '%'
}

export function gradeText(text) {
  return text.replace(/\b(\d+(?:\.\d+)?)\s*\/\s*(100|5)\b/g, (raw,value,max) =>
    Number(value)<=Number(max) ? score({score:Number(value),max:Number(max)}) : raw)
}

function recorded(item) {
  const timestamp = item.timestamp || item.time || item.at
  if (!timestamp) return 'Time unavailable'
  const utc = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(timestamp)
  const date = new Date(utc ? timestamp.replace(' ','T')+'Z' : timestamp)
  return (item.view==='Legacy'?'Imported ':'Recorded ') + date.toLocaleString()
}

function describe(item) {
  return gradeText([item.view, item.stage].filter(Boolean).join(' / '))
}

// Swap the picture for its 3D model once that has loaded.
async function turnable(item) {
  const request = ++shown
  stop?.()
  stop = null
  get('model').hidden = true
  get('expanded').hidden = false
  get('hint').textContent = item?.glb ? 'Loading 3D model' : ''
  if (!item?.glb) return
  try {
    const { open } = await import('./review.viewer.js')
    if (request !== shown) return
    const close = await open(get('model'), item.glb)
    if (request !== shown) return close()
    stop = close
    get('model').hidden = false
    get('expanded').hidden = true
    get('hint').textContent = 'Drag to turn. Pinch or scroll to zoom.'
  } catch {
    if (request === shown) get('hint').textContent = '3D model unavailable. Showing its picture.'
  }
}

function show(step) {
  current = (current + step + photos.length) % photos.length
  const item = photos[current]
  get('expanded').src = item.src
  get('expanded').alt = describe(item)
  get('position').textContent = (current + 1) + ' of ' + photos.length
  get('caption').textContent = describe(item)
  get('sub').textContent = item.view
    ? [score(item), recorded(item), item.archive && 'Shared area grade', ...(item.issues || [])].filter(Boolean).join('  /  ')
    : 'Reference image'
  get('prev').disabled = get('next').disabled = photos.length === 1
  turnable(item)
}
dialog.addEventListener('close', () => turnable())
get('close').onclick = () => dialog.close()
get('next').onclick = () => show(1)
get('prev').onclick = () => show(-1)
dialog.onkeydown = e => {
  if (e.key === 'ArrowRight') show(1)
  if (e.key === 'ArrowLeft') show(-1)
}
dialog.addEventListener('touchstart', e => {
  startX = e.touches.length === 1 && !get('model').contains(e.target) ? e.touches[0].clientX : null
})
dialog.addEventListener('touchend', e => {
  if (startX === null || e.touches.length) return
  const dx = startX - e.changedTouches[0].clientX
  if (Math.abs(dx) > 60) show(Math.sign(dx))
  startX = null
})

export function card(list, item, heading, lazy) {
  const button = el('button', null, 'card')
  const image = el('img')
  const eager = heading && !lazy
  image.loading = eager ? 'eager' : 'lazy'
  if (item.src) image.src = eager ? item.src : item.thumb || item.src
  else button.disabled = true
  image.alt = item.src ? describe(item) : 'No saved image'
  const bar = el('span', null, 'row')
  bar.append(el('strong', gradeText(heading || item.stage)))
  if (item.view) bar.append(el('b', score(item), item.score == null ? 'plain unscored' : 'grade'))
  if (item.glb) bar.append(el('b', '3D', 'plain'))
  button.append(image, bar)
  if (item.view) {
    button.append(el('span', recorded(item) + (item.by ? ' / ' + item.by : ''), 'meta'))
    const flags = item.issues?.length ? ' / ' + item.issues.length + ' flagged' : ''
    button.append(el('span', (heading ? describe(item) : gradeText(item.view)) + flags, 'meta'))
  }
  button.onclick = () => {
    current = list.indexOf(item)
    photos = list.filter(s=>s.src)
    current = photos.indexOf(item)
    show(0)
    dialog.showModal()
  }
  return button
}

// Show one line for each revision. A line scrolls sideways when it is full.
export function lines(parent, shots) {
  const groups = batches(shots)
  const order = groups.flatMap(group => group.shots)
  for (const group of groups) {
    const line = el('section', null, 'batch')
    const top = el('div', null, 'row')
    const title = el('h4', gradeText(group.name))
    title.append(el('span', String(group.shots.length), 'count'))
    top.append(title)
    const rail = el('div', null, 'timeline')
    rail.tabIndex = 0
    for (const item of group.shots) rail.append(card(order, item))
    if (group.shots.length > 1) {
      const steps = el('div', null, 'steps')
      for (const [label, dir] of [['Previous', -1], ['Next', 1]]) {
        const button = el('button', label, 'link')
        button.setAttribute('aria-label', label + ' picture in ' + group.name)
        button.onclick = () => rail.scrollBy({ left: dir * (rail.firstElementChild.offsetWidth + 12), behavior: 'smooth' })
        steps.append(button)
      }
      top.append(steps)
    }
    line.append(top, rail)
    parent.append(line)
  }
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
  if (row.book) {
    for (const item of row.refs) parent.append(card(row.refs,item,item.stage))
    return
  }
  const history = el('section')
  const controls = el('div',null,'row controls')
  const picker = el('select')
  picker.setAttribute('aria-label','Filter camera views')
  picker.add(new Option('All views',''))
  for(const name of new Set(images.map(s=>s.view))) picker.add(new Option(name,name))
  const progress=el('div')
  controls.append(el('h3','Progression'))
  if(!row.cloud && picker.length>2) controls.append(picker)
  function showHistory() {
    progress.replaceChildren()
    const original=images.find(s=>s.stage==='Original')
    const list=images.filter(s=>s!==original && (!picker.value || s.view===picker.value))
    if(original) list.unshift(original)
    if(!list.length) progress.append(el('p','Waiting for the first capture.'))
    lines(progress,list)
  }
  picker.onchange=showHistory
  showHistory()
  history.append(controls,progress)
  parent.append(history)
  strip(parent,'Reference images',row.refs,'No reference image linked.')
  inventory(parent,row,query)
}
