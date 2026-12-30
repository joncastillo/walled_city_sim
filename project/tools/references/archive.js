import { groups, index, labels, results } from './catalog.js'

const $ = id => document.getElementById(id)
const base = '/__scene/objects/', scene = 'lane-20261220', batch = 20
const viewer = $('viewer')
const fields = { search:$('search'), scope:$('scene'), order:$('sort') }
const state = new URLSearchParams(location.hash.slice(1))
let items = [], list = [], position = -1
let group = Object.hasOwn(groups,state.get('group')) ? state.get('group') : 'originals'
let page = Number(state.get('page')) || 1, generation = 0
const make = (tag, text) => {
  const el = document.createElement(tag)
  if (text != null) el.textContent = text
  return el
}
const media = ({asset,hash},size) => base+'media?'+new URLSearchParams({asset,hash,size})
const title = r => r.description || r.purpose || r.id
const info = (item,r) => [labels[r.type], item.year || '', r.format.toUpperCase()].filter(Boolean).join(' / ')

function remember() {
  const params = new URLSearchParams({group})
  for (const [key,field] of Object.entries(fields)) if (field.value) params.set(key,field.value)
  if (page > 1) params.set('page',page)
  if (viewer.open) params.set('id',list[position].row.id)
  history.replaceState(null,'','#'+params)
}

const lazy = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) {
    const img = e.target
    lazy.unobserve(img)
    if (img.isConnected) img.src = img.dataset.src
  }
}, {rootMargin:'80px'})

function drawPage() {
  const total = Math.max(1, Math.ceil(list.length / batch))
  page = Math.max(1,Math.min(Math.trunc(page),total))
  $('prev').disabled = page < 2
  $('next').disabled = page >= total
  $('page').textContent = page+' / '+total
  const missing = list.filter(item=>!item.row.ready).length
  $('count').textContent = (list.length-missing).toLocaleString()+' images'+
    (missing ? ' and '+missing+' missing' : '')+' from '+
    list.reduce((count,item) => count + item.rows.length,0).toLocaleString()+' records'
  const gallery = $('gallery')
  lazy.disconnect()
  gallery.replaceChildren()
  const start = (page - 1) * batch
  for (const [i,item] of list.slice(start,start+batch).entries()) {
    const row = item.row
    const tile = make('button'), box = make('div')
    tile.className = 'tile'
    tile.title = row.id
    tile.onclick = () => openImage(start+i)
    box.className = 'image'
    if (row.ready) {
      const img = make('img')
      const note = make('small','Loading...')
      box.append(note)
      img.onload = () => note.remove()
      img.alt = ''
      img.decoding = 'async'
      img.dataset.src = media(row,'thumb')
      img.onerror = () => { img.remove(); note.textContent = 'Preview unavailable' }
      box.append(img)
      lazy.observe(img)
    } else box.textContent = 'Original missing'
    if (item.rows.length > 1) box.append(make('span',item.rows.length+' IDs'))
    tile.append(box,make('small',info(item,row)),make('strong',title(row)))
    gallery.append(tile)
  }
  if (!list.length) gallery.append(make('p','No images match these filters.'))
  remember()
}

function filter(reset=true) {
  if (reset) page = 1
  const args = Object.fromEntries(Object.entries(fields).map(([key,f])=>[key,f.value]))
  list = results(items,{...args,group})
  for (const btn of $('collections').children) {
    btn.setAttribute('aria-pressed',String(btn.value === group))
    btn.lastChild.textContent = items.filter(it => it.types.has(btn.value)).length.toLocaleString()
  }
  drawPage()
}

function show(row, size='preview') {
  const id = ++generation
  const close = size !== 'preview'
  const zoom = $('zoom')
  zoom.toggleAttribute('data-crop',close)
  zoom.ariaLabel = close ? 'Back to full image' : 'Inspect detail at original resolution'
  $('loading').textContent = row.ready ? 'Loading image...' : 'Original missing from the database'
  const img = $('view')
  img.hidden = true
  img.removeAttribute('src')
  if (!row.ready) return
  const image = new Image()
  image.onload = () => {
    if (id !== generation) return
    img.replaceWith(image)
    image.id = 'view'
    image.alt = title(row)
    $('loading').textContent = close ? 'Original pixels. Select to return.' : 'Select a detail to inspect the original pixels.'
  }
  image.onerror = () => {
    if (id === generation) $('loading').textContent = 'Image unavailable. Try the original file.'
  }
  image.src = media(row,size)
}

function openImage(i) {
  if (i < 0 || i >= list.length) return
  position = i
  const item = list[i], r = item.row
  if (!viewer.open) viewer.showModal()
  $('index').textContent = (i+1)+' / '+list.length
  $('earlier').disabled = i === 0
  $('later').disabled = i === list.length - 1
  $('copy').textContent = 'Copy ID'
  $('copy').onclick = async () => {
    try { await navigator.clipboard.writeText(r.id); $('copy').textContent = 'Copied' }
    catch { $('copy').textContent = 'Select ID below' }
  }
  $('download').hidden = $('compare').hidden = !r.ready
  $('download').href = media(r,'original')
  $('compare').href = '/tools/object-review/?'+new URLSearchParams({scene:r.scene || scene,ref:r.id})
  $('detail').textContent = info(item,r)+(r.size ? ' / '+r.size.join(' x ') : '')
  $('title').textContent = title(r)
  $('caption').textContent = r.caption || ''
  const notes = $('reading')
  notes.replaceChildren(make('h3','Text in this image'))
  const text = [...new Set(item.rows.flatMap(x=>x.letters))]
  if (!text.length) text.push('No text scan recorded yet.')
  for (const line of text) notes.append(make('p',line))
  $('ids').replaceChildren()
  for (const alias of item.rows) {
    $('ids').append(make('code',alias.id))
    for (const value of [alias.scene,alias.source,alias.purpose,alias.description]) {
      if (value && value !== title(r)) $('ids').append(make('p',value))
    }
  }
  viewer.querySelector('aside').scrollTop = 0
  show(r)
  remember()
}

$('zoom').onclick = e => {
  const row = list[position].row, img = $('view')
  if (img.hidden) return
  if ($('zoom').hasAttribute('data-crop')) return show(row)
  const p = img.getBoundingClientRect()
  const coord = (a,n) => Math.max(0,Math.min(10000,Math.round(10000*a/n)))
  const x = e.detail ? coord(e.clientX-p.left,p.width) : 5000
  const y = e.detail ? coord(e.clientY-p.top,p.height) : 5000
  show(row,'pixel-'+x+'-'+y)
}

$('close').onclick = () => viewer.close()
viewer.onclose = () => {
  generation++
  $('view').removeAttribute('src')
  const next = 1+Math.floor(position / batch)
  if (page !== next) {
    page = next
    drawPage()
  }
  $('gallery').children[position % batch]?.focus({preventScroll:true})
  remember()
}
$('earlier').onclick = () => openImage(position-1)
$('later').onclick = () => openImage(position+1)
viewer.onkeydown = e => {
  if (e.key === 'ArrowLeft') $('earlier').click()
  if (e.key === 'ArrowRight') $('later').click()
}
for (const [key,delta] of [['prev',-1],['next',1]]) $(key).onclick = () => {
  page += delta
  drawPage()
  $('collections').scrollIntoView()
}

async function init() {
  const rows = [], failed = []
  for (const collection of ['source','library','cutout']) {
    try {
      const response = await fetch(base+'query?'+new URLSearchParams({scene,op:'archive',collection}))
      if (!response.ok) throw Error()
      rows.push(...await response.json())
    } catch { failed.push(collection) }
  }
  if (failed.length) {
    $('notice').hidden = false
    $('notice').textContent = 'Unavailable collections ('+failed.join(', ')+'). Check the private viewer and database connection, then reload.'
  }
  items = index(rows)
  for (const value of [...new Set(rows.map(row=>row.scene).filter(Boolean))].sort()) {
    fields.scope.add(new Option(value,value))
  }
  for (const [k,el] of Object.entries(fields)) {
    if (state.get(k)) el.value = state.get(k)
    el.oninput = () => filter()
  }
  for (const [key,name] of Object.entries(groups)) {
    const button = make('button',name)
    button.value = key
    button.append(make('span'))
    button.onclick = () => { group=key; filter() }
    $('collections').append(button)
  }
  filter(false)
  const id = state.get('id')
  if (id) openImage(list.findIndex(item=>item.rows.some(row=>row.id===id)))
}
init()
