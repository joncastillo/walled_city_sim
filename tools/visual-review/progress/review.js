import { el, get, gallery, card, gradeText } from './review.gallery.js'

const labels = { All: 'All areas', Processing: 'Current progress', Pending: 'Pending', Done: 'Done' }
let rows = [], last, filter = 'All'
let key = location.hash.slice(1) || ''
const mode = get('mode')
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

function draw() {
  const cloud = ['cloud','book'].includes(mode.value)
  get('rounds').hidden = cloud
  if (cloud) {
    get('headline').textContent = mode.value==='book' ? 'City of Darkness / 1993' : 'Object history'
    get('activity').textContent = mode.value==='book' ? 'Private scan references from Greg Girard and Ian Lambot. Search by page or subject.' : 'Recorded results, oldest to newest. Pending includes stalled objects. Choose Detail attempts for the Building 2 rounds.'
  } else report()
  const all = rows.filter(r => r[mode.value])
  get('filters').replaceChildren()
  for (const [status, label] of Object.entries(labels)) {
    const count = status === 'All' ? all.length : all.filter(r => r[mode.value] === status).length
    const button = el('button', null, status)
    button.append(el('span', label), el('strong', count))
    button.setAttribute('aria-pressed', filter === status)
    button.onclick = () => { filter = status; draw() }
    get('filters').append(button)
  }
  const query = get('search').value.trim().toLowerCase()
  const list = all.filter(r => matches(r) && (!query || [r.title, r.group, r.key,
    ...r.objects.map(o => '#' + o.join(' ')), ...r.shots.map(s => s.view)
  ].join(' ').toLowerCase().includes(query)))
  const row = list.find(r => r.key === key) || list[0]
  const tree = get('tree')
  const main = get('content')
  tree.replaceChildren()
  main.replaceChildren()
  get('total').textContent = list.length + ' / ' + all.length
  if (!row) {
    main.append(el('h2', query ? 'No matching areas' : filter === 'Processing' ? 'No reviews in progress' : 'No areas here'))
    const reset = el('button', 'See all areas', 'link')
    reset.onclick = () => { filter = 'All'; get('search').value = ''; draw() }
    main.append(reset)
    return
  }
  if (row.key !== key) {
    key = row.key
    history.replaceState(null, '', '#' + key)
  }
  const groups = new Map()
  for (const item of list) {
    if (!groups.has(item.group)) {
      const details = el('details')
      details.open = item.group === row.group || !!query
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
  const chosen = tree.querySelector('[aria-current=true]')
  tree.scrollTop = chosen.offsetTop - (tree.clientHeight - chosen.clientHeight) / 2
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
  if (requested && !requested[mode.value]) mode.value=requested.book?'book':requested.cloud?'cloud':'status'
  if (!rows.some(row => row.key === key && matches(row))) {
    filter = 'All'
    get('search').value = ''
  }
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
      const requested=rows.find(row=>row.key===key)
      if (!last || (requested && !requested[mode.value])) {
        // Open on the attempts while agents are posting there.
        const posting=rows.some(row=>row.status==='Processing')
        mode.value=requested?.book?'book':requested?.cloud || (!requested && remote && !posting)?'cloud':'status'
      }
      for(const option of mode.options) option.disabled=!rows.some(r=>r[option.value])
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
