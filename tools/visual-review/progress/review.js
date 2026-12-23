import { shapeRows, shapeSets } from './review.shapes.js'
import { el, get, gallery, card, lines, gradeText } from './review.gallery.js'

const labels = { All: 'All areas', Processing: 'Current progress', Pending: 'Pending', Done: 'Done' }
let rows = [], shapes = [], last, filter = 'All'
let key = location.hash.slice(1) || ''
const mode = get('mode')
const order = get('order')
let byTime = localStorage.getItem('order') !== 'place', shown = 120
order.setAttribute('aria-pressed', byTime)

// When a picture was posted; database times carry no zone and are UTC.
function posted(shot) {
  const t = shot.timestamp || shot.time || shot.at
  if (!t) return 0
  return Date.parse(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(t) ? t.replace(' ', 'T') + 'Z' : t) || 0
}
const latest = row => Math.max(0, ...[...(row.shots || []), ...(row.attempts || [])].map(posted))

function floor(row) {
  const named = row.title.match(/\b(\d)\/F\b/i) || row.key.match(/-(\d)f-/)
  if (named) return named[1] + '/F'
  if (/^b1-(acu|clinic|home|toilet)/.test(row.key)) return '1/F'
  if (/^b1-entry/.test(row.key)) return 'Ground floor'
  if (/^b1-stair/.test(row.key)) return 'Stair'
  return row.title.includes(':') ? row.title.split(':')[0] : 'Other'
}

// Every picture at once: newest first, or under its floor or room.
function feed(main, list) {
  const items = list.flatMap(row => row.shots.filter(s => s.src).map(shot => ({row, shot})))
  const place = ({row}) => row.group + ' / ' + floor(row)
  items.sort(byTime ? (a, b) => posted(b.shot) - posted(a.shot)
    : (a, b) => place(a).localeCompare(place(b)) || a.row.title.localeCompare(b.row.title) || posted(b.shot) - posted(a.shot))
  main.append(el('h2', byTime ? 'All photos, newest first' : 'All photos, by floor and room'))
  const photos = items.map(i => i.shot)
  let grid, heading
  for (const item of items.slice(0, shown)) {
    if (!grid || (!byTime && place(item) !== heading)) {
      heading = place(item)
      if (!byTime) main.append(el('h3', heading))
      grid = el('div', null, 'grid')
      main.append(grid)
    }
    grid.append(card(photos, item.shot, item.row.title, true))
  }
  if (!items.length) main.append(el('p', 'No pictures here yet.'))
  if (items.length > shown) {
    const more = el('button', 'Show more (' + (items.length - shown) + ' left)', 'link')
    more.onclick = () => { shown += 120; draw() }
    main.append(more)
  }
}

// Newest first puts what is being processed at the top.
function sorted(list) {
  if (!byTime) return list
  const busy = row => Number(row[mode.value] === 'Processing')
  return [...list].sort((a, b) => busy(b) - busy(a) || latest(b) - latest(a))
}
const matches = row => filter === 'All' || row[mode.value] === filter

function select(keyToSelect) {
  if (keyToSelect === key) return
  location.hash = keyToSelect
}

function report() {
  const rounds = Array.from({length:10}, (_,i) => 5+i)
  const subjects = rows.map(row => ({row, images: rounds.map(n => row.shots.filter(s =>
    s.stage.split(' / ')[0] === 'Round ' + n))})).filter(group => group.images.some(images => images.length))
  const active = rows.filter(r => r.status === 'Processing')
  get('run').hidden = !subjects.length && !active.length
  get('rounds').hidden = !subjects.length
  const full = subjects.filter(group => group.images.every(list => list.length)).length
  const stopped = subjects.filter(group => group.row.stop)
  get('headline').textContent = subjects.length ? full + ' of ' + subjects.length + ' subjects have all ten rounds' : 'In progress'
  const notes = stopped.map(({row}) => row.title + ' / ' + row.stop)
  notes.push(...active.map(row => 'In progress / ' + row.title + ' / ' + row.note))
  if (!active.length) notes.push('No detail review is running. Other areas have separate placement and detail checks.')
  get('activity').textContent = gradeText(notes.join(' '))
  get('quick').replaceChildren()
  for (const [name,url] of [['Walk the build',rows.find(r=>r.key==='entry')?.link],
    ['Street signs',rows.some(r=>r.book)?'#db-library/city-1993/178-P0':null], ['Map and sections',rows.find(r=>r.plan)?.plan], ['Reconstruction',rows.find(r=>r.guide)?.guide]]) {
    if (!url) continue
    const link=el('a',name)
    link.href=url
    get('quick').append(link)
  }
  const matrix = get('matrix')
  matrix.replaceChildren()
  for (const {row,images} of subjects) {
    const line=el('div',null,'round-line')
    const title=el('button',row.title,'link')
    title.onclick=()=>{ filter='All'; get('search').value=''; mode.value='status'; select(row.key); draw(); get('content').scrollIntoView() }
    line.append(title)
    const cells=el('div',null,'round-cells')
    images.forEach((list,i)=>{
      const b=el('button',list.length ? String(rounds[i]) : '-')
      b.disabled=!list.length
      b.setAttribute('aria-label',row.title+' / Round '+rounds[i]+' / '+list.length+' captures')
      b.onclick=()=>card(list,list[0]).click()
      cells.append(b)
    })
    line.append(cells)
    matrix.append(line)
  }
}

function showShapes() {
  const query = get('search').value.trim().toLowerCase()
  const list = sorted(shapes.filter(row => matches(row) && [row.group, row.title, row.key,
    ...row.attempts.flatMap(s => [s.view, s.stage, s.model])].join(' ').toLowerCase().includes(query)))
  const tree = get('tree'), main = get('content')
  tree.replaceChildren()
  main.replaceChildren()
  get('total').textContent = list.length + ' / ' + shapes.length
  get('run').hidden = false
  get('headline').textContent = 'Hunyuan shapes'
  get('activity').textContent = 'Compare each source with its drafts. Open history for Blender and H3-Image.'
  if (key !== 'hunyuan') {
    key = 'hunyuan'
    history.replaceState(null, '', '#hunyuan')
  }
  if (!list.length) {
    main.append(el('p', shapes.length ? 'No matching objects.' : 'Waiting for the first Hunyuan input.'))
  }
  for (const row of list) {
    const block = el('section', null, 'shape')
    const jump = el('button', row.title, row.hunyuan)
    jump.onclick = () => block.scrollIntoView({block:'start'})
    tree.append(jump)
    const top = el('div', null, 'row')
    const link = el('a', 'Open history')
    link.href = '#' + row.key
    top.append(el('small', row.group), link)
    const title = el('div', null, 'row')
    title.append(el('h2', row.title), el('b', row.hunyuan, 'badge ' + row.hunyuan))
    block.append(top, title)
    const {other, drafts} = shapeSets([row.source, ...row.attempts].filter(Boolean))
    const images = [...other, ...drafts.flatMap(draft => [...draft.views, ...draft.models.map(m => m.image)])]
    const summary = el('div', null, 'shape-inputs')
    if (!row.source) summary.append(el('p', 'Source image missing'))
    const inputs = other.filter(s => s === row.source || /^(?:original|masked input|source)\b/i.test(s.stage))
    for (const image of inputs) summary.append(card(images, image))
    if (row.note) summary.append(el('p', gradeText(row.note)))
    block.append(summary)
    lines(block, other.filter(s => !inputs.includes(s)))
    for (const draft of drafts) {
      const head = el('div', null, 'row draft')
      head.append(el('h3', draft.name))
      for (const {image, detail} of draft.models) {
        const turn = el('button', 'Turn 3D model / ' + detail, 'link')
        turn.onclick = () => card(images, image).click()
        head.append(turn)
      }
      const grid = el('div', null, 'grid angles')
      for (const image of draft.views) {
        const tile = card(images, image)
        tile.querySelector('strong').textContent = image.view || image.stage
        grid.append(tile)
      }
      block.append(head, grid)
      for (const {image} of draft.models) {
        if (image.reason) block.append(el('p', gradeText(image.reason)))
      }
    }
    main.append(block)
  }
}

function draw() {
  const cloud = ['cloud','book'].includes(mode.value)
  get('rounds').hidden = cloud
  if (cloud) {
    get('headline').textContent = mode.value==='book' ? 'City of Darkness / 1993' : 'Object history'
    get('activity').textContent = mode.value==='book' ? 'Private scan references from Greg Girard and Ian Lambot. Search by page or subject.' : 'Recorded results, oldest to newest. Pending includes stalled objects. Choose Detail attempts for the Building 2 rounds.'
  } else report()
  const models = mode.value === 'hunyuan'
  document.querySelector('.layout').classList.toggle('shapes', models)
  get('areas').textContent = models ? 'Objects' : 'Areas'
  get('search').placeholder = models ? 'Find a shape or attempt' : 'Find a room or object'
  const all = models ? shapes : rows.filter(r => r[mode.value])
  get('filters').replaceChildren()
  for (const [status, label] of Object.entries(labels)) {
    const count = status === 'All' ? all.length : all.filter(r => r[mode.value] === status).length
    const button = el('button', null, status)
    const text = models ? (status === 'All' ? 'All objects' : status) : label
    button.append(el('span', text), el('strong', count))
    button.setAttribute('aria-pressed', filter === status)
    button.onclick = () => { filter = status; draw() }
    get('filters').append(button)
  }
  if (models) return showShapes()
  const query = get('search').value.trim().toLowerCase()
  const list = sorted(all.filter(r => matches(r) && (!query || [r.title, r.group, r.key,
    ...r.objects.map(o => '#' + o.join(' ')), ...r.shots.map(s => s.view)
  ].join(' ').toLowerCase().includes(query))))
  const row = list.find(r => r.key === key)
  const tree = get('tree')
  const main = get('content')
  tree.replaceChildren()
  main.replaceChildren()
  get('total').textContent = list.length + ' / ' + all.length
  if (!list.length) {
    main.append(el('h2', query ? 'No matching areas' : filter === 'Processing' ? 'No reviews in progress' : 'No areas here'))
    const reset = el('button', 'See all areas', 'link')
    reset.onclick = () => { filter = 'All'; get('search').value = ''; draw() }
    main.append(reset)
    return
  }
  const groups = new Map()
  const everything = el('button', 'All photos')
  everything.setAttribute('aria-current', !row)
  everything.onclick = () => { key = ''; history.replaceState(null, '', location.pathname); draw() }
  tree.append(everything)
  for (const item of byTime ? [] : list) {
    if (!groups.has(item.group)) {
      const details = el('details')
      details.open = item.group === row?.group || !!query
      const heading = el('summary', item.group)
      heading.append(el('span', list.filter(r => r.group === item.group).length))
      details.append(heading)
      groups.set(item.group, details)
      tree.append(details)
    }
    const button = el('button', item.title, item[mode.value])
    button.setAttribute('aria-current', item === row)
    button.onclick = () => select(item.key)
    groups.get(item.group).append(button)
  }
  if (byTime) for (const item of list) {
    const button = el('button', item.title, item[mode.value])
    button.append(el('small', ' ' + item.group))
    button.setAttribute('aria-current', item === row)
    button.onclick = () => select(item.key)
    tree.append(button)
  }
  const chosen = tree.querySelector('[aria-current=true]')
  tree.scrollTop = chosen ? chosen.offsetTop - (tree.clientHeight - chosen.clientHeight) / 2 : 0
  if (!row) return feed(main, list)
  const status = row[mode.value]
  const top = el('div', null, 'row')
  top.append(el('small', row.group + '  /  ' + mode.selectedOptions[0].text), el('b', labels[status], 'badge ' + status))
  main.append(top)
  const title = el('div', null, 'row')
  title.append(el('h2', row.title))
  if (row.plan) {
    const plan = el('a', 'Plan and sections')
    plan.href = row.plan
    title.append(plan)
  }
  if (row.link) {
    const walk = el('a', 'Walk here')
    walk.href = row.link
    title.append(walk)
  }
  main.append(title)
  const placement = mode.value === 'placement'
  const note = placement ? 'Placement checks cover collisions, support and clearance. Images share the recorded area grade.'
    : row.note || 'Awaiting a detail review. Earlier area captures are shown where available.'
  main.append(el('p', row.cloud ? note : gradeText(note)))
  gallery(main, row, placement, query)
  if (!row.book) main.append(el('footer', 'Done means the selected review is complete. Photographic acceptance is assessed separately.'))
}

window.onhashchange = () => {
  key = location.hash.slice(1)
  const requested=rows.find(row=>row.key===key)
  if (key === 'hunyuan') mode.value = 'hunyuan'
  if (requested && !requested[mode.value]) mode.value=requested.book?'book':requested.cloud?'cloud':'status'
  if (!rows.some(row => row.key === key && matches(row))) {
    filter = 'All'
    get('search').value = ''
  }
  draw()
}
order.onclick = () => {
  byTime = !byTime
  localStorage.setItem('order', byTime ? 'new' : 'place')
  order.setAttribute('aria-pressed', byTime)
  draw()
}
mode.onchange = () => { filter = 'All'; get('search').value=''; draw() }
get('search').oninput = draw

async function read(file) {
  const response=await fetch(file,{cache:'no-store'})
  if (!response.ok) throw Error(file)
  return response.text()
}
let remote=''
async function refresh() {
  if (document.hidden || document.querySelector('dialog').open) return
  try {
    const [archive, sync] = await Promise.all([read('gallery.json'),read('sync.json').then(JSON.parse).catch(()=>null)])
    const version=sync && [sync.revision,sync.missing].join('/')
    const signature=archive+'|'+version
    if (sync && signature!==last) remote=await read('cloud.json')
    if (signature!==last) {
      rows = [...JSON.parse(archive), ...JSON.parse(remote || '[]')]
      shapes = shapeRows(rows)
      const requested = rows.find(row => row.key === key)
      if (!last || (requested && !requested[mode.value])) {
        if (key === 'hunyuan') mode.value = 'hunyuan'
        else if (requested?.book) mode.value = 'book'
        else if (requested?.cloud) mode.value = 'cloud'
        else mode.value = 'status'
      }
      for (const option of mode.options) {
        option.disabled = option.value !== 'hunyuan' && !rows.some(r => r[option.value])
      }
      report()
      draw()
      last=signature
    }
    const date=sync && new Date(sync.checked)
    get('sync').textContent = !date ? 'Local archive / database unavailable' :
      (Date.now()-date.getTime()>120000?'Last sync / stale ':'Synced ') + date.toLocaleTimeString() +
      (sync.missing?' / '+sync.missing+' missing files':'')
  } catch {
    get('sync').textContent = 'Update failed / retrying'
  }
}
refresh()
setInterval(refresh, 20000)
document.addEventListener('visibilitychange', refresh)
