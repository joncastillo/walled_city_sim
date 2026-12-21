import ledger from 'virtual:checklist'
import earlierScores from './scores.json'
import earlierGenerations from './scoring.json'
import { edition, pickEdition } from './editions'
import { renderUsage } from './usage'
import reading from './reading.json'
import { photos } from './references'
import { logs as earlierLogs } from './objects'
import { renderScoring } from './scoring'
import reviews from './reviews.json'

const get = id => document.getElementById(id)
const editionLists = import.meta.glob('./editions/*/checklist.json', { eager: true, import: 'default' })
// In development, running agents report in .local status files. Those rows join the edition's checklist.
const liveKey = edition && 'live-checklist-' + edition.id
const live = import.meta.env.DEV && edition ? JSON.parse(sessionStorage.getItem(liveKey) || '[]') : []
const checklist = edition
  ? [...new Map([...editionLists['./editions/' + edition.id + '/checklist.json'], ...live].map(row => [row.key, row])).values()].reverse()
  : ledger
if (import.meta.env.DEV && edition) {
  const read = async url => {
    try {
      const found = await fetch(url, { cache: 'no-store' })
      return found.ok ? await found.json() : []
    } catch { return [] }
  }
  const poll = async () => {
    const rows = await Promise.all(['main', 'pipes', 'walls', 'ground', 'shops', 'doc-lane', 'doc-shops', 'doc-road']
      .map(who => read('/.local/reviews/' + edition.id + '/status-' + who + '.json')))
    const text = JSON.stringify(rows.flat())
    // The cutouts and their scores change on their own, so watch those files too.
    const studies = JSON.stringify(await Promise.all((edition.studies || [])
      .map(who => read('/.local/reviews/' + edition.id + '/studies-' + who + '.json'))))
    const stale = text !== (sessionStorage.getItem(liveKey) || '[]')
    const seen = sessionStorage.getItem(liveKey + '-studies')
    sessionStorage.setItem(liveKey, text)
    sessionStorage.setItem(liveKey + '-studies', studies)
    if (stale || (seen !== null && seen !== studies)) location.reload()
  }
  poll()
  setInterval(poll, 10000)
}
const scores = edition ? {} : earlierScores
const generations = edition ? {} : earlierGenerations
const logs = edition ? [] : earlierLogs
pickEdition(get('edition-select'))
function scorecard(key, fallback) {
  const result = fallback || scores[key]
  const card = document.createElement('div')
  card.className = 'mt-2 text-sm'
  if (!result) {
    card.className += ' text-muted'
    card.textContent = 'Not scored'
    return card
  }
  const header = document.createElement('div')
  header.className = 'flex flex-wrap justify-between gap-x-3'
  const value = document.createElement('strong')
  value.className = 'mt-0 text-xl text-amber'
  value.textContent = result.score == null ? 'Not scored' : result.score + ' / ' + result.max
  header.append(result.criterion, value)
  const source = document.createElement('p')
  source.className = 'mt-1 text-xs'
  source.textContent = 'Scorer: ' + result.scorer + (result.note ? ' / ' + result.note : '')
  card.append(header, source)
  if (result.criteria) {
    const details = document.createElement('details')
    details.className = 'my-2'
    const summary = document.createElement('summary')
    summary.textContent = 'Score breakdown'
    details.append(summary)
    for (const [name, number] of Object.entries(result.criteria)) {
      const row = document.createElement('div')
      row.className = 'mt-2 grid grid-cols-[1fr_28%_3rem] items-center gap-2 text-xs'
      const bar = document.createElement('progress')
      bar.className = 'w-full accent-amber'
      bar.max = result.criteriaMax || result.max
      bar.value = number
      bar.setAttribute('aria-label', name)
      row.append(name, bar, String(number))
      details.append(row)
    }
    card.append(details)
  }
  return card
}

// Show the last reported stage, even when there is no running session.
const stages = [
  ['In progress', ['Working'], 'No active task reported.'],
  ['Queued', ['Queued'], 'No artifacts queued.'],
  ['Needs attention', ['Blocked', 'Defective'], ''],
  ['Pending review', ['Provisional', 'Self-reviewed'], ''],
  ['Done', ['Verified', 'Done'], 'No completed items recorded yet.'],
  ['Queued for reassessment', ['Recheck'], ''],
  ['Superseded', ['Superseded'], ''],
]
for (const item of checklist) {
  if (!stages.some(([, states]) => states.includes(item.state))) item.state = 'Provisional'
}
const latest = checklist.map(item => item.date).sort().at(-1)
get('snapshot').textContent = latest
  ? 'Last reported ' + latest + (import.meta.env.DEV && edition ? ' / Checks for new reports every 10 seconds.' : ' / Updated with each build. No live monitoring.')
  : 'No updates recorded yet.'
for (const [title, states, empty] of stages) {
  const items = checklist.filter(item => states.includes(item.state))
  if (title === 'Queued') items.reverse()
  if (!items.length && !empty) continue
  const group = document.createElement('details')
  group.className = 'my-0 border-t border-line py-4'
  group.open = title !== 'Superseded' && (items.length <= 6 || title === 'In progress')
  const summary = document.createElement('summary')
  summary.className = 'font-semibold'
  summary.textContent = title + ' (' + items.length + ')'
  group.append(summary)
  if (!items.length) {
    const message = document.createElement('p')
    message.className = 'mt-1 text-sm'
    message.textContent = empty
    group.append(message)
  }
  const list = document.createElement('ul')
  for (const item of items) {
    const li = document.createElement('li')
    li.className = 'mt-3 grid grid-cols-[4rem_1fr] gap-2 text-sm'
    const id = document.createElement('span')
    id.className = 'text-muted'
    id.textContent = item.key
    const body = document.createElement('div')
    const meta = document.createElement('div')
    meta.className = 'text-xs text-muted mt-1'
    meta.textContent = item.state + ' / ' + item.date
    body.append(item.name, meta)
    if (item.key !== 'MAP' && !['Queued', 'Working', 'Superseded'].includes(item.state)) {
      body.append(scorecard(item.key, item.result))
    }
    li.append(id, body)
    list.append(li)
  }
  group.append(list)
  get('work-list').append(group)
}

get('questions').hidden = Boolean(edition) || reviews.length === 0
for (const review of edition ? [] : reviews) {
  const item = document.createElement('li')
  const title = document.createElement('a')
  title.href = review.url
  title.target = '_blank'
  title.rel = 'noopener'
  title.className = 'link font-semibold'
  title.textContent = review.title
  const ask = document.createElement('p')
  ask.className = 'mt-1 text-sm text-muted'
  ask.textContent = review.ask + ' (updated ' + review.updated + ')'
  item.append(title, ask)
  for (const [label, url] of review.also) {
    const more = document.createElement('a')
    more.href = url
    more.target = '_blank'
    more.rel = 'noopener'
    more.className = 'link mr-4 text-sm'
    more.textContent = label
    item.append(more)
  }
  get('question-list').append(item)
}

const earlierNotes = import.meta.glob('./updates/*.md', { eager: true, query: '?raw', import: 'default' })
const editionNotes = import.meta.glob('./editions/*/updates/*.md', { eager: true, query: '?raw', import: 'default' })
const notes = edition
  ? Object.fromEntries(Object.entries(editionNotes).filter(([path]) => path.startsWith('./editions/' + edition.id + '/')))
  : earlierNotes
const paths = Object.keys(notes).sort().reverse()
if (edition) {
  // An edition has no build days, so there is no timeline to list. The earlier record keeps it.
  const aside = document.querySelector('aside')
  aside.parentElement.classList.remove('lg:grid', 'lg:grid-cols-[17rem_minmax(0,1fr)]')
  aside.hidden = true
  // Hide the earlier articles, day views and release list.
  for (const child of document.querySelector('[data-panel="timeline"]').children) if (child.id !== 'updates') child.style.display = 'none'
  document.querySelector('[data-earlier]').hidden = true
  if (!paths.length) {
    const empty = document.createElement('p')
    empty.className = 'mt-6 text-sm text-muted'
    empty.textContent = 'No progress recorded in this edition yet.'
    document.querySelector('[data-panel="timeline"]').append(empty)
  }
}
const captures = []
get('updates').hidden = paths.length === 0
for (const path of paths) {
  const [heading, ...lines] = notes[path].trim().split(/\r?\n/)
  const scoreIndex = lines.findIndex(line => line.startsWith('Score: '))
  const keys = scoreIndex < 0 ? [] : lines.splice(scoreIndex, 1)[0].slice(7).split(',').map(id => id.trim()).filter(Boolean)
  const entry = document.createElement('article')
  const visual = lines.find(line => line.startsWith('!['))
  const match = visual?.match(/^!\[([^\]]+)\]\((\/progress\/textures\/[a-z0-9-]+\.webp)\)$/)
  if (match) {
    for (const key of keys) captures.push({ key, image: match[2], label: heading.replace(/^# /, ''), note: match[1] })
    const image = new Image()
    image.alt = match[1]
    image.src = match[2]
    image.loading = 'lazy'
    const button = document.createElement('button')
    button.className = 'zoom'
    button.onclick = () => enlarge(image.alt, [image])
    button.append(image)
    entry.append(button)
    lines.splice(lines.indexOf(visual), 1)
  }
  const title = document.createElement('h2')
  const text = document.createElement('p')
  title.className = 'mt-1 font-semibold'
  title.textContent = heading.replace(/^# /, '')
  text.className = 'mt-1 text-sm text-muted'
  text.textContent = lines.join(' ').trim()
  const stamp = document.createElement('div')
  stamp.className = 'mt-3 text-xs text-muted'
  stamp.textContent = path.split('/').pop().slice(0, 10)
  entry.append(stamp, title, text)
  for (const key of keys) {
    if (keys.length === 1 || scores[key]) entry.append(scorecard(key))
  }
  get('notes').append(entry)
}
const names = {
  repair: 'Television repair bench',
  water: 'Running water at the standpipe',
  tap: 'Mei turns off the tap',
  mother: "A customer remembers Kit",
  handoff: 'Uncle Keung hands Mei the soy sauce',
  tea: 'Tea and soap counters',
  plumbing: 'Plumbing supplies',
  treatment: 'Acupuncture and massage',
  herbs: 'Herbalist entrance',
  provisions: 'Provision shop entrance',
  clinic: 'Medicine shop',
  grocer: 'Grocer',
  bounce: 'Pavement bounce at noodle shop',
  fresh: 'Rice, produce and cold storage',
  shopWash: 'Shop washroom',
  accounts: 'Workshop accounts',
  noodles: 'Noodle roller',
  streetWC: 'Ground floor common toilet',
  barWC: 'Second floor common toilet',
  booths: 'Bar seating',
  firstHall: 'First floor corridor',
  panFlat: 'Private wash corner',
  northFeed: 'North junction',
  southFeed: 'Standpipe junction',
  kitchenette: 'Smaller flat kitchen',
  vent: 'Washroom extractor',
  renter: 'Fourth floor bedsit',
  sinkCorner: 'Shop corner above the washstand',
  roadUp: 'Looking up from Tung Tau Tsuen Road',
  nightWindow: 'Laundry window at night',
  moon: 'Moon above the roof',
  night: 'Tung Tau Tsuen Road at night',
  keeper: 'Shopkeeper at the counter',
  partition: 'Noodle workshop partition',
  slider: 'Noodle shop gate',
  joined: 'Joined flat on 3/F',
  stock: 'Shopkeeper counter',
  shared: 'Common toilet',
  meters: 'Ground floor meters',
  lowerSteps: 'Lower stairs',
  bicycles: 'Cycle repairs',
  postman: 'Service passage',
  boards: 'Looking back toward the shops',
  shutter: 'Shutter notices',
  climb: 'Concrete stairs',
  overlook: 'Street from the roof',
  drying: 'Laundry window',
  line: 'Rooftop washing',
  fourth: 'Rear flat on 4/F',
  fifth: 'Rear flat on 5/F',
  bar: 'Bar',
  metal: 'Metal workshop',
  lips: 'Two-step neon',
  alley: 'Kwong Ming Street', passage: 'North passage', road: 'Tung Tau Tsuen Road',
  home: 'Family flat 3/F', bedside: 'Bed and storage', conversion: 'Enlarged flat',
  flats: 'Neighbours', salon: 'Salon mirror', northSky: 'Above the north passage', steps: 'North alley steps', skyline: 'Above Kwong Ming Street', rubber: 'Rubber workshop study', flat: "Mei's flat", barber: 'Hair salon', workshop: 'Noodle workshop',
  outside: 'South street', shop: 'Sundries shop', stair: 'Stairwell',
  laundry: 'Laundry', flight: 'South facade', threshold: 'Street-level threshold',
  neighbours: 'Neighbouring homes', washroom: 'Washroom', rooftop: 'Rooftop',
}
const dateLabel = date => new Date(date + 'T12:00:00').toLocaleDateString('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric',
})
const dialog = document.querySelector('dialog')
get('close').onclick = () => dialog.close()
function enlarge(title, images) {
  get('viewer-title').textContent = title
  get('viewer').classList.toggle('paired', images.length === 2)
  get('viewer').replaceChildren(...images.map(image => {
    const copy = new Image()
    copy.referrerPolicy = 'no-referrer'
    copy.src = image.src
    copy.alt = image.alt
    copy.onclick = () => copy.classList.toggle('actual')
    copy.title = 'Tap to toggle full resolution'
    return copy
  }))
  dialog.showModal()
  dialog.scrollTop = 0
}

function gallery(entries) {
  const records = [...photos, ...reading]
  const cards = []
  for (const p of records) {
    const card = document.createElement('article')
    card.innerHTML = `<button class="zoom"><img loading="lazy" referrerpolicy="no-referrer"
      src="${p.src}" alt="${p.title}"></button>
      <div class="mt-4 text-xs font-medium text-amber">${p.credit} &middot; ${p.year}</div>
      <h2 class="mt-1 font-serif text-2xl">${p.title}</h2>
      <p class="mt-1 text-sm">${p.note}</p>
      <div class="mt-2 flex flex-wrap items-center gap-4 text-sm">
        <a class="link py-3" target="_blank" rel="noopener noreferrer" href="${p.source}">View source &#8599;</a>
      </div>`
    cards.push(card)
    get('photos').append(card)
    if (!p.src) {
      card.querySelector('button').remove()
      card.querySelector('div').textContent = p.credit
      continue
    }
    if (p.topics?.length) {
      const label = document.createElement('p')
      label.className='mt-2 text-xs text-muted'
      label.textContent='Worker views - '+p.topics.join(', ')
      card.append(label)
    }
    const image = card.querySelector('img')
    const title = p.title + ' / ' + p.credit
    const zoom = card.querySelector('button')
    zoom.onclick = () => enlarge(title, [image])
    const full = document.createElement('a')
    full.href = p.src
    full.target = '_blank'
    full.rel = 'noopener'
    full.className = 'link py-3'
    full.textContent = 'Full image'
    card.querySelector('a').before(full)
    const matched = entries.find(entry => entry.views[p.view])
    const shot = matched?.views[p.view]
    const compare = document.createElement('button')
    if (shot) {
      compare.className = 'ghost'
      compare.textContent = 'Compare with game'
      compare.onclick = () => enlarge('Photo / Game - ' + title,
        [image, {src: shot, alt: names[p.view] + ' / ' + matched.title}])
      card.querySelector('a').parentElement.append(compare)
    }
    image.onerror = () => {
      zoom.textContent = 'Photo unavailable. Open the original source.'
      zoom.classList.add('p-6')
      zoom.onclick = () => card.querySelector('a').click()
      compare.hidden = true
    }
  }
  function filter() {
    const q = get('ref-search').value.trim().toLowerCase()
    const type = get('ref-type').value
    let count = 0
    records.forEach((p,i)=>{
      const language = p.source.includes('/tc/') || p.source.includes('/sc/') || p.credit.includes('Chinese')
      const match = !type || (type==='agent' ? p.topics?.length : type==='Chinese' ? language :
        type==='Reddit' ? p.credit.includes('Reddit') : type===(p.src?'image':'text'))
      cards[i].hidden = !match || ![p.title,p.credit,p.note,p.year,p.source,p.view,p.topics].join(' ').toLowerCase().includes(q)
      if (!cards[i].hidden) count++
    })
    get('ref-count').textContent = count+' shown / '+photos.length+' photos and plans / '+reading.length+' reading and album links'
  }
  get('ref-search').oninput=filter
  get('ref-type').onchange=filter
  filter()
}

function current(element, active) {
  if (active) element.setAttribute('aria-current', 'true')
  else element.removeAttribute('aria-current')
}

function menu(open) {
  get('selected').textContent = get('selected').textContent.slice(0, -1) + (open ? '-' : '+')
  get('menu').setAttribute('aria-expanded', String(open))
  get('chapters').classList.toggle('hidden', !open)
}
get('menu').onclick = () => menu(get('menu').getAttribute('aria-expanded') !== 'true')

// One entry per day: its latest picture of each view and all its changes, newest first.
function byDay(builds) {
  const days = new Map()
  for (const build of builds) {
    if (!days.has(build.date)) days.set(build.date, { key: build.date, date: build.date, title: dateLabel(build.date), builds: [], views: {}, changes: [] })
    const day = days.get(build.date)
    day.builds.push(build.key)
    day.views = { ...build.views, ...day.views }
    day.changes.push(...[...(build.changes || [build.detail])].reverse())
  }
  return [...days.values()]
}
const shown = 8

function archive(builds) {
  const entries = byDay(builds)
  let compare = false
  for (const [i, entry] of entries.entries()) {
    const a = document.createElement('a')
    a.href = '#timeline/' + entry.key
    a.innerHTML = `<span class="mb-1 block text-xs text-muted">Day ${entries.length - i}</span>${entry.title}`
    a.onclick = () => menu(false)
    get('chapters').append(a)
  }

  function render() {
    const [tab, id, key] = location.hash.slice(1).split('/')
    const panel = ['photos', 'usage', 'textures', 'checklist', 'scoring'].includes(tab) ? tab : 'timeline'
    const entry = entries.find(e => e.key === id || e.builds.includes(id)) || entries[0]
    const index = entries.indexOf(entry)
    for (const section of document.querySelectorAll('[data-panel]'))
      section.hidden = section.dataset.panel !== panel
    for (const a of document.querySelectorAll('#tabs a'))
      current(a, a.hash === '#' + panel)
    for (const [i, a] of [...get('chapters').children].entries())
      current(a, panel === 'timeline' && i === index)
    get('selected').textContent = (panel === 'timeline' && entry ? entry.title : 'Choose a day') + ' +'
    menu(false)
    if (panel === 'scoring' && !get('score-totals').childElementCount) {
      renderScoring({ checklist, scores, logs, captures, generations }, scorecard, enlarge)
    }
    if (panel !== 'timeline' || !entry) return
    const view = Object.hasOwn(entry.views, key) ? key : Object.keys(entry.views)[0]
    const earlier = entries.slice(index + 1).find(e => e.views[view])
    get('title').textContent = entry.title
    get('date').textContent = entry.builds.length + (entry.builds.length === 1 ? ' build' : ' builds')
    const items = entry.changes.map(change => {
      const item = document.createElement('li')
      item.textContent = change
      return item
    })
    get('changes').replaceChildren(...items.slice(0, shown))
    get('more').replaceChildren(...items.slice(shown))
    get('rest').hidden = items.length <= shown
    get('rest').open = false
    get('rest').firstElementChild.textContent = 'All ' + items.length + ' changes'
    get('views').replaceChildren()
    get('strip').replaceChildren()
    for (const [name, src] of Object.entries(entry.views)) {
      get('views').add(new Option(names[name], name, false, name === view))
      const b = document.createElement('button')
      b.dataset.key = name
      b.innerHTML = `<img loading="lazy" src="${src}" alt="">${names[name]}`
      current(b, name === view)
      b.onclick = () => choose(name)
      get('strip').append(b)
    }
    function choose(name) {
      location.hash = 'timeline/' + entry.key + '/' + name
    }
    get('views').onchange = e => choose(e.target.value)
    get('strip').hidden = get('views').length === 1
    const walk = get('walk')
    const interaction = { tap:'water', mother:'salon', handoff:'keeper' }[view]
    walk.href = interaction ? '/?start=' + interaction : view === 'moon' ? '/?start=moon&time=night' : view === 'night' ? '/?start=road&time=night' : view === 'nightWindow' ? '/?start=drying&time=night' : view === 'rubber' ? '/?preview=rubber' : view === 'flight' ? '/?preview=facade' :
      ['workshop', 'barber', 'stair'].includes(view) ? '/' : '/?start=' + view
    walk.textContent = view === 'rubber' ? 'Inspect workshop' : view === 'flight' ? 'Flyover' : 'Explore'
    const pair = Boolean(compare && earlier)
    get('compare').hidden = !earlier
    get('compare').textContent = pair ? 'Single view' : 'Compare'
    get('compare').onclick = () => { compare = !compare; render() }
    get('earlier').hidden = !pair
    get('comparison').classList.toggle('paired', pair)
    function frame(side, source) {
      const img = get(side)
      img.src = source.views[view]
      img.alt = names[view] + ' / ' + source.title
      img.parentElement.onclick = () => enlarge(img.alt, [img])
      img.parentElement.nextElementSibling.textContent = img.alt
    }
    frame('after', entry)
    if (pair) frame('before', earlier)
  }
  window.addEventListener('hashchange', () => {
    dialog.close()
    render()
    window.scrollTo(0, 0)
  })
  render()
}

async function load() {
  // A fresh checkout has no local usage records, so fall back to the checked-in totals.
  const data = await fetch('./summary.json').then(found => found.json()).catch(async () => {
    renderUsage((await import('./data/usage.json')).default)
    throw Error('No summary.json')
  })
  renderUsage(data)
  gallery(data.timeline)
  archive(edition ? [] : data.timeline)
  get('loading').hidden = true
}
load().catch(() => {
  get('loading').textContent = 'Archive unavailable. Milestones and Checklist are still available.'
  archive([])
})
