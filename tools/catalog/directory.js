// Everything is local. Only source and guide links navigate away from the index.
'use strict'
const { folders, files } = window.toolDirectory
const get = id => document.getElementById(id)
const byPath = new Map(folders.map(f => [f.path, f]))
const dialog = document.querySelector('dialog')
const text = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const nameOf = path => path.split('/').pop()
const scopeOf = path => path.startsWith('project/') ? 'Kowloon' : 'Shared'
const areaNames = {
  All:'All tasks', Research:'Find references', Map:'Trace the city', Make:'Build the scene',
  Characters:'People and sound', Review:'Review the work', Checks:'Test and measure', Release:'Build and release', Manage:'Manage the work'
}
const usage = {
  Package:'A command in the root package file calls this tool.',
  Referenced:'A tracked file refers to this path or module.',
  Documented:'A guide or example describes this command.',
  Unconfirmed:'No clear caller or guide was found. This may be a manual step. Check before retiring it.',
  Compatibility:'An earlier command is kept for existing callers or data.',
  Restricted:'Access is reserved for the owner named in the project instructions.'
}
const query = get('search'), filters = ['scope','kind','status']
for (const key of ['kind','status']) {
  for (const v of [...new Set(files.map(r => r[key]))].sort()) get(key).add(new Option(v,v))
}
get('total').textContent = folders.length+' groups  /  '+files.length+' files'
let state = {}, visible = 36
function navigate(change,replace = false) {
  const next = { ...state, ...change }
  const params = new URLSearchParams(Object.entries(next).filter(([,value]) => value))
  history[replace ? 'replaceState' : 'pushState'](null,'','#'+params)
  render()
}
const source = path => '../'+path.split('/').map(encodeURIComponent).join('/')
const link = (path,title) => '<a href="'+source(path)+'" target="_blank" rel="noopener">'+text(title)+'</a>'
const flag = status => '<span class="flag '+text(status)+'">'+text(status)+'</span>'
function groupCard(folder,rows) {
  const top = rows.filter(r => ['Command','Check','Page','Service','Script'].includes(r.kind))
  const count = rows.length
  const detail = (top[0] ?? rows[0]).path
  return '<button class="card" data-folder="'+text(folder.path)+'"><span class="card-meta"><small>'+text(scopeOf(folder.path))+
    '</small><span>'+count+(count===1?' file':' files')+'</span></span><strong>'+text(folder.title)+'</strong>'+
    '<span class="note">'+text(folder.goal)+'</span><span class="foot"><code>'+text(state.q ? nameOf(detail) :
      folder.path.replace(/^.*tools\//,''))+'</code><b aria-hidden="true">&rarr;</b></span></button>'
}
function fileCard(r) {
  return '<button class="row" data-file="'+text(r.path)+'"><span class="row-title"><strong>'+text(nameOf(r.path))+
    '</strong><small>'+text(r.kind)+'</small></span>'+flag(r.status)+'<span class="note">'+text(r.description)+
    '</span><code>'+text(r.path)+'</code></button>'
}
function score(r,terms) {
  const group = byPath.get(r.folder)
  const name = nameOf(r.path).toLowerCase()
  const direct = [r.path,r.description,...(r.commands || [])].join(' ').toLowerCase()
  const all = [direct,group.title,group.goal,areaNames[group.area]].join(' ').toLowerCase()
  let rank = r.kind==='Alias' ? -2 : 0
  for (const term of terms) {
    if (!all.includes(term)) return null
    rank += r.path===term ? 32 : name===term ? 24 : name.includes(term) ? 10 : direct.includes(term) ? 3 : 1
  }
  return rank
}
function render(more = false) {
  const oldFile = state.file
  state = Object.fromEntries(new URLSearchParams(location.hash.slice(1)))
  if (!more && !oldFile && !state.file) visible = 36
  if (query.value!==(state.q || '')) query.value = state.q || ''
  for (const key of filters) get(key).value = state[key] || ''
  const terms = query.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const active = byPath.get(state.folder), area = active?.area || (Object.hasOwn(areaNames,state.area) ? state.area : 'All')
  const list = active || state.mode==='files' || terms.length && state.mode!=='groups'
  const items = files.map(r => [r,score(r,terms)]).filter(([r,rank]) => rank!==null &&
    (!state.scope || scopeOf(r.path)===state.scope) && (!state.kind || r.kind===state.kind) && (!state.status || state.status===r.status))
    .sort((a,b) => b[1]-a[1]).map(([row]) => row)
  get('areas').innerHTML = Object.entries(areaNames).map(([key,label]) => {
    const entries = items.filter(row => key==='All' || byPath.get(row.folder).area===key)
    const count = list ? entries.length : new Set(entries.map(row => row.folder)).size
    return '<button data-area="'+key+'" aria-pressed="'+(key===area)+'">'+label+'<span>'+count+'</span></button>'
  }).join('')
  const selected = items.filter(r => active ? r.folder===active.path : area==='All' || byPath.get(r.folder).area===area)
  const groups = new Map()
  for (const row of selected) {
    if (!groups.has(row.folder)) groups.set(row.folder,[])
    groups.get(row.folder).push(row)
  }
  get('reset').hidden = !terms.length && !filters.some(k => state[k]) && !active && area==='All'
  for (const button of get('mode').children) button.setAttribute('aria-pressed',(button.dataset.mode==='files')===!!list)
  const total = list ? selected.length : groups.size
  const result = total+' '+(list ? 'file' : 'group')+(total===1 ? '' : 's')
  get('matches').textContent = result
  const heading = active?.title || (terms.length ? 'Search results' : areaNames[area])
  const back = active ? '<button class="back" data-mode="groups">&larr; All groups</button>' : ''
  get('summary').innerHTML = back+'<div class="heading"><h2>'+text(heading)+'</h2><span>'+result+'</span></div>'+
    (active ? '<p>'+text(active.goal)+' '+link(active.path+'/README.md','Open guide')+'</p>'+
      (active.example ? command(active.example) : '') : '')
  const out = get('results')
  out.className = list ? 'list' : 'grid'
  let html = ''
  if (list) html = selected.slice(0,visible).map(fileCard).join('')
  else {
    for (const [key,label] of Object.entries(areaNames)) {
      const entries = [...groups].filter(([folder]) => byPath.get(folder).area===key)
      if (!entries.length) continue
      if (area==='All') html += '<h3>'+text(label)+'</h3>'
      if (!terms.length) entries.sort(([a],[b]) => byPath.get(a).title.localeCompare(byPath.get(b).title))
      html += entries.map(([k,rows]) => groupCard(byPath.get(k),rows)).join('')
    }
  }
  out.innerHTML = html || '<p class="empty">No matching files. <button data-reset>Clear the filters</button></p>'
  get('more').hidden = !list || selected.length<=visible
  const file = files.find(r => r.path===state.file)
  if (file) details(file)
  else if (dialog.open) dialog.close()
}
function command(value) {
  return '<div class="command"><code>'+text(value)+'</code><button data-copy="'+text(value)+'">Copy</button></div>'
}
function show(title,content) {
  get('detail').innerHTML = '<h2 id="heading">'+text(title)+'</h2>'+content
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function details(file) {
  const folder = byPath.get(file.folder)
  let html = '<p>'+text(file.description)+'</p>'+flag(file.status)+' <small>'+text(file.kind)+'</small>'+
    '<p class="note">'+text(usage[file.status])+'</p>'
  if (file.redirect) html += '<button class="back" data-file="'+text(file.redirect)+'">Open current tool &rarr;</button>'
  if (file.notice) html += '<p class="warning">'+text(file.notice)+'</p>'
  if (file.commands) html += '<h3>From the checkout root</h3>'+file.commands.map(command).join('')
  html += '<h3>Location</h3>'+command(file.path)
  html += '<div class="links">'+link(folder.path+'/README.md','Read the folder guide')
  if (file.status!=='Restricted') html += link(file.path,'Open source file')
  html += '</div>'
  if (file.links?.length) html += '<h3>Referenced in</h3><div class="links">'+file.links.map(p => link(p,p)).join('')+'</div>'
  html += '<button class="back" data-browse="'+text(folder.path)+'">Browse '+text(folder.title)+' &rarr;</button>'
  show(nameOf(file.path),html)
}
