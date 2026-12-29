import { robot } from '/fleet-robot.js'

const $ = id => document.getElementById(id)
const token = document.querySelector('meta[name="fleet-token"]').content
const paths = {
  city: 'M2 21h20M4 21V9h5v12M9 21V3h6v18M15 21V7h5v14M12 6v1m0 3v1m0 3v1m5.5-5v1m0 3v1m-11-3v1m0 3v1',
  settings: 'M3 6h8m4 0h6M3 12h3m4 0h11M3 18h11m4 0h3M15 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M18 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', play: 'M6 4l13 8-13 8z', pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  resume: 'M4 5v14M9 5l11 7-11 7z', stop: 'M5 5h14v14H5z', finish: 'M4 21V4q4-2 8 0t8 0v10q-4 2-8 0t-8 0',
  more: 'M6 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0M20 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  trash: 'M4 6h16M9 6V3h6v3m-9 0 1 15h10l1-15m-8 4v7m4-7v7',
  server: 'M3 4h18v6H3zM3 14h18v6H3zM6 7h1m-1 10h1',
  pulse: 'M2 12h5l3-9 4 18 3-9h5', bell: 'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  wallet: 'M19 8V4L5 6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16V8H3m18 4h-6v4h6',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  refresh: 'M20 10a8 8 0 1 0-1 6M20 4v6h-6', activity: 'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5', login: 'M14 4h6v16h-6M3 12h12m-5-5 5 5-5 5',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.3',
  ok: 'M4 12l5 5L20 6', close: 'M6 6l12 12M6 18 18 6'
}
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  svg.classList.add('ico')
  const path = document.createElementNS(svg.namespaceURI, 'path')
  path.setAttribute('d', paths[name] || paths.info)
  svg.append(path)
  return svg
}
for (const item of document.querySelectorAll('[data-icon]')) item.prepend(icon(item.dataset.icon))
for (const button of document.querySelectorAll('[data-close]')) button.onclick = () => button.closest('dialog').close()

function node(tag, cls, text) {
  const item = document.createElement(tag)
  item.className = cls
  if (text != null) item.textContent = text
  return item
}
function button(text, symbol, click, cls = '') {
  const b = node('button', cls, text)
  b.prepend(icon(symbol))
  b.onclick = click
  return b
}
const money = amount => 'US$' + amount.toFixed(3)
const amount = (n, singular, plural = singular + 's') => n + ' ' + (n === 1 ? singular : plural)
const time = seconds => new Date(seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
const names = { astra: 'GPT Astra', sonnet: 'Sonnet', haiku: 'Haiku', fable: 'Fable', opus: 'Opus' }
const titles = { rent: 'Rent', start: 'Start', pause: 'Pause', resume: 'Resume', stop: 'Stop', finish: 'Finish and destroy', destroy: 'Destroy', apply: 'Apply timers' }
const verbs = { rent: 'Renting', start: 'Starting', pause: 'Pausing', resume: 'Resuming', stop: 'Stopping', finish: 'Finishing', destroy: 'Destroying', apply: 'Setting timers' }
let machines = [], jobs = [], config = null, inventory = 0, online = false, sending = false
let loginId = '', detailId = '', downloading = false, pollTimer, fetching = false, again = false
const active = job => !job.ended && job.state === 'running'
const pending = id => jobs.find(j => active(j) && (j.pending || j.ids).includes(id))
const buying = () => jobs.some(j => active(j) && j.command === 'rent' && !j.ids.length)
const machine = id => machines.find(m => m.id === id)
const loginWait = id => pending(id)?.waiting?.[id]
const astra = m => (m?.model || config?.model) === 'astra'
const providers = { claude: 'Claude', openai: 'OpenAI' }
const providerOf = m => m.model === 'astra' ? 'openai' : names[m.model] ? 'claude' : null
let orderModel = ''
const actor = m => m.nick.split(' ').at(-1)
const isWorking = m => m.reached && m.helper && !m.paused && !m.finishing && m.activity !== 'reserve'
const rateLabel = m => m.state === 'stopped' ? 'Storage only' : money(m.price) + '/h'
const isReady = m => m.reached && m.ready && !m.helper && !m.finishing && (!astra(m) || m.codex_ready)
const needsLogin = m => astra(m) && m.reached && m.ready && !m.helper && !m.finishing && !m.codex_ready
const error = m => m.state !== 'running' && /error|failed|failure|no space left/i.test(m.message)

// Keep long provider diagnostics inside Details so one error cannot stretch a whole row.
function status(m) {
  const j = pending(m.id)
  if (error(m)) return ['Vast error', 'bad', 'View error', 'info', 'details']
  if (j && !['start', 'rent'].includes(j.command)) return [verbs[j.command], 'wait', 'Details', 'info', 'details']
  if (m.state === 'stopped') return ['Stopped', '', 'Details', 'info', 'details']
  if (m.state !== 'running') {
    const loading = ['created', 'loading', 'starting', 'scheduling'].includes(m.state)
    return [loading ? 'Loading' : m.state.slice(0, 15), loading ? 'wait' : 'bad', 'Details', 'info', 'details']
  }
  if (!m.reached) {
    if (m.checking && !m.checked) return ['Connecting', 'wait', 'Details', 'info', 'details']
    if (!m.checked) return ['Starting up', 'wait', 'Details', 'info', 'details']
    return ['Unreachable', 'bad', 'Recheck', 'refresh', 'refresh']
  }
  if (m.finishing) return ['Finishing', 'wait', 'Details', 'info', 'details']
  if (m.paused) return ['Paused', '', 'Resume', 'resume', 'resume']
  if (m.helper && m.activity === 'reserve') return ['Weekly reserve', 'attention', 'Details', 'info', 'details']
  if (m.helper) {
    const label = { waiting: 'In queue', limit: 'At limit', retry: 'Retrying', running: 'Running' }[m.activity] || 'Working'
    return [label, label === 'Working' ? 'good' : 'wait', 'Pause', 'pause', 'pause']
  }
  if (!m.ready) return /SETUP FAILED/i.test(m.line)
    ? ['Setup failed', 'bad', 'View error', 'info', 'details']
    : ['Setting up', 'wait', 'Details', 'info', 'details']
  if (needsLogin(m)) return ['Needs sign-in', 'attention', 'Sign in', 'login', 'login']
  if (j) return ['Starting', 'wait', 'Details', 'info', 'details']
  return ['Ready to start', 'attention', 'Start helper', 'play', 'start']
}

// CPU work runs alongside the model. A waiting model says nothing about its CPU.
// The controller returns its last snapshot immediately while probing the rentals.
function cpuStatus(m) {
  if (!m.cpu || !m.helper || m.state !== 'running') return null
  if (!online || !m.checked || Date.now() / 1000 - m.checked > 45) {
    return { label: online ? 'Refreshing CPU status' : 'CPU status unavailable', stale: true }
  }
  const { state, recipe, name, attempt } = m.cpu
  const job = recipe === 'bake-walk' ? 'check' : 'motion'
  const active = state === 'running'
  const labels = {
    running: 'CPU ' + job, finished: 'Finished CPU ' + job, release: 'Returned CPU ' + job,
    measuring: 'Measuring spare CPU', capacity: 'Reserving CPU for helper', 'no-fit': 'Waiting for compatible CPU work',
    empty: 'CPU queue checked', retry: 'Retrying CPU queue', error: 'CPU job needs a retry',
    'weekly-reserve': 'CPU on reserve', paused: 'CPU paused', runtime: 'Waiting for CPU tools', inactive: 'CPU waiting for helper'
  }
  const named = typeof name === 'string' && name && (active || state === 'finished' || state === 'release')
  const title = named ? ' / ' + name.replaceAll('-', ' ') : ''
  const take = active && attempt && job === 'motion' ? ' / take ' + attempt : ''
  return { label: (labels[state] || 'CPU ready') + title + take, active, job }
}

function cpuSummary() {
  const entries = machines.map(cpuStatus).filter(Boolean), summary = $('cpu-summary')
  if (!summary) return
  summary.hidden = !entries.length
  const count = job => entries.filter(item => item.active && item.job === job).length
  const stale = entries.filter(item => item.stale).length
  const running = count('motion') + ' generating / ' + count('check') + ' checking'
  const pending = online ? 'refreshing' : 'unavailable'
  summary.textContent = 'Spare CPUs   ' + (stale === entries.length ? 'Status ' + pending :
    running + (stale ? ' / ' + stale + ' ' + pending : ''))
}

function machineRow(m, state, cpu) {
  const [label, tone, text, symbol, action] = state
  const row = node('article', 'row machine')
  row.dataset.id = m.id
  const who = node('div', 'who'), photo = node('span', 'robot')
  photo.innerHTML = robot(m.nick).svg
  const identity = node('div', 'identity'), title = node('div', 'nickname')
  title.append(node('span', 'prefix', m.nick.slice(0, m.nick.lastIndexOf(' ') + 1)), node('b', '', actor(m)))
  const sent = Number.isInteger(m.submitted) ? ' / ' + m.submitted + ' sent' : ''
  const subtitle = node('div', 'sub', '#' + m.id + sent)
  if (m.task) row.title = m.task
  subtitle.dataset.meta = [m.card, m.place.split(',').at(-1).trim(), rateLabel(m)].filter(Boolean).join(' / ')
  identity.append(title, subtitle)
  if (cpu) identity.append(node('div', cpu.active ? 'processor busy' : 'processor', cpu.label))
  who.append(photo, identity)
  const hardware = node('div', 'hardware', m.card || 'GPU pending')
  hardware.append(node('div', 'sub', m.place))
  const pill = node('span', 'pill ' + tone, label)
  const actions = node('div', 'actions')
  const primary = button(text, symbol, () => act(action, m.id), tone === 'attention' ? 'highlight' : '')
  primary.dataset.action = action
  primary.setAttribute('aria-label', text + ' for ' + actor(m))
  const more = button('', 'more', () => details(m.id))
  more.title = 'More actions for ' + actor(m)
  more.setAttribute('aria-label', more.title)
  actions.append(primary, more)
  row.append(who, hardware, node('div', 'rate', m.state === 'stopped' ? 'Storage' : '$' + m.price.toFixed(3)), pill, actions)
  return row
}

function renderList() {
  const box = $('rows'), query = $('search').value.trim().toLowerCase()
  const existing = new Map([...box.children].map(row => [row.dataset.id, row]))
  let visible = 0
  for (const m of machines) {
    const state = status(m)
    const cpu = cpuStatus(m)
    const key = JSON.stringify([m.nick, m.place, m.card, m.price, m.submitted, m.task, m.state, state, cpu])
    let row = existing.get(m.id)
    existing.delete(m.id)
    if (row?.dataset.key !== key) {
      const change = machineRow(m, state, cpu)
      change.dataset.key = key
      if (row) {
        const focus = row.contains(document.activeElement)
        row.replaceWith(change)
        if (focus) change.querySelector('button').focus({ preventScroll: true })
      } else box.append(change)
      row = change
    }
    row.hidden = ![m.nick, m.place, m.card, '#' + m.id, state[0], cpu?.label, m.cpu?.name].join(' ').toLowerCase().includes(query)
    if (!row.hidden) visible++
  }
  for (const old of existing.values()) old.remove()
  $('empty').hidden = visible > 0
  $('empty-title').textContent = !inventory ? (online ? 'Connecting to Vast...' : 'Waiting for the fleet controller') : machines.length ? 'No matches' : 'No machines rented'
  $('empty-detail').textContent = !inventory ? 'Machines will appear as they respond.' : machines.length ? 'Try a name, ID or status.' : 'Choose Rent machines to begin.'
  fitRows()
}
$('search').oninput = renderList

// Fit whole rows, including wrapped names, beneath the fixed set of controls.
const list = $('list'), columns = list.querySelector('.columns')
function fitRows() {
  const available = innerHeight - (list.getBoundingClientRect().top + scrollY) - list.nextElementSibling.offsetHeight - 20
  let height = columns.offsetHeight, count = 0
  for (const row of $('rows').children) {
    if (row.hidden) continue
    const rowHeight = row.getBoundingClientRect().height
    if (count >= 2 && height + rowHeight > available) break
    height += rowHeight
    count++
  }
  list.style.maxHeight = count ? height + 'px' : ''
  range()
}
function range() {
  $('range').hidden = list.scrollHeight <= list.clientHeight
  if ($('range').hidden) return
  const rows = [...$('rows').children].filter(r => !r.hidden)
  const top = list.getBoundingClientRect().top
  const first = rows.findIndex(r => r.getBoundingClientRect().bottom > top + columns.offsetHeight + 1)
  const last = rows.filter(r => r.getBoundingClientRect().top < top + list.clientHeight - 1).length
  $('range').textContent = (first + 1) + '-' + last + ' of ' + rows.length
}
list.onscroll = range
window.addEventListener('resize', fitRows)
const layout = new ResizeObserver(fitRows)
for (const el of [$('feedback'), $('warning'), document.querySelector('.toolbar')]) layout.observe(el)

function tell(text, tone = 'wait') {
  const box = $('feedback')
  box.hidden = !text
  box.className = tone
  const close = button('', 'close', () => { box.hidden = true }, 'flat')
  close.setAttribute('aria-label', 'Dismiss message')
  const marker = icon(tone === 'good' ? 'ok' : tone === 'wait' ? 'refresh' : 'info')
  if (tone === 'wait') marker.classList.add('spinning')
  box.replaceChildren(marker, node('span', '', text), close)
}

function jobName(j) {
  if (j.command === 'rent') return 'Rent ' + amount(j.requested, 'machine')
  return titles[j.command] + ' ' + (j.ids.length === 1 ? '#' + j.ids[0] : amount(j.ids.length, 'machine'))
}
let lastMessage = ''
function activity() {
  const latest = jobs[0]
  if (latest && !sending) {
    let message = latest.message
    if (active(latest) && latest.command === 'rent' && !latest.ids.length && latest.before) {
      const seen = machines.filter(m => !latest.before.includes(m.id)).length
      if (seen) message = 'Vast lists ' + seen + ' new so far. Waiting for the rental result.'
    }
    const signature = [latest.key, latest.state, message].join('|')
    if (signature !== lastMessage) {
      lastMessage = signature
      tell(jobName(latest) + ' - ' + message, latest.state === 'done' ? 'good' : latest.state === 'attention' ? 'attention' : 'wait')
    }
  }
  if (!$('history').open) return
  const rows = jobs.map(j => {
    const row = node('div', 'job')
    row.append(node('time', '', time(j.created)), node('b', '', jobName(j)), node('p', '', j.message))
    return row
  })
  $('jobs').replaceChildren(...rows)
  if (!rows.length) $('jobs').append(node('p', '', 'No recent requests from this controller.'))
}
$('activity').onclick = () => { $('history').showModal(); activity() }
$('raw').ontoggle = async () => {
  if (!$('raw').open) return
  $('log').textContent = 'Reading log...'
  try {
    const { lines } = await (await fetch('/api/fleet/log')).json()
    $('log').textContent = lines.join('\n') || 'No activity recorded.'
    $('log').scrollTop = $('log').scrollHeight
  } catch { $('log').textContent = 'Could not read the log.' }
}

function targets(command) {
  return machines.filter(m => {
    if (command === 'destroy') return true
    if (command === 'apply') return m.state === 'running' && m.reached
    if (command === 'start') return isReady(m) && !pending(m.id)
    if (command === 'pause') return isWorking(m)
    if (command === 'resume') return m.paused && !m.finishing
    return m.helper && !m.finishing
  }).map(m => m.id)
}

const commands = ['start', 'pause', 'resume', 'stop', 'finish', 'destroy']
function controls() {
  const blocked = sending || !online || !inventory
  $('settings').disabled = !config || sending
  $('rent').disabled = blocked || buying() || machines.length >= 15
  $('rent').title = buying() ? 'Rental request in progress' : machines.length >= 15 ? 'Maximum of 15 machines' : ''
  $('moreAll').disabled = blocked || !machines.length
  fleetSize(blocked || buying())
  for (const command of commands) {
    const count = targets(command).length
    const b = $(command + 'All')
    b.disabled = blocked || !count
    b.title = count ? titles[command] + ' ' + amount(count, 'machine') : 'No eligible machines'
  }
  for (const b of $('rows').querySelectorAll('[data-action]')) {
    b.disabled = blocked && !['details', 'refresh'].includes(b.dataset.action)
  }
}
function display(data) {
  machines = data.machines
  jobs = data.actions
  config = data.settings
  inventory = data.inventory_at
  online = !data.error
  $('model-label').textContent = names[config.model]
  $('warning').hidden = !data.error
  $('warning').textContent = data.error + (data.error && inventory ? ' Last check ' + time(inventory) + '.' : '')
  $('machine-count').textContent = inventory ? machines.length : '-'
  $('working-count').textContent = inventory ? machines.filter(m => isWorking(m) && (!m.activity || m.activity === 'working')).length : '-'
  $('action-count').textContent = inventory ? machines.filter(m => ['attention', 'bad'].includes(status(m)[1])).length : '-'
  function price(id, value, digits) {
    $(id).replaceChildren()
    if (value == null) $(id).textContent = '-'
    else $(id).append(node('small', '', 'US$'), value.toFixed(digits))
  }
  price('hourly-cost', inventory ? data.hourly : null, 3)
  const billing = []
  if (machines.some(m => m.activity === 'reserve')) billing.push('The weekly Codex reserve has been reached. Running rentals still incur charges.')
  if (machines.some(m => m.state === 'stopped')) billing.push('Stopped rentals keep their disks. The active rate excludes their storage charges.')
  $('billing-note').textContent = billing.join(' ')
  $('billing-note').hidden = !billing.length
  price('credit', data.credit_error ? null : data.credit, 2)
  $('credit').title = data.credit_error || ''
  const checking = machines.filter(m => m.checking).length
  $('sync').textContent = data.error ? 'Waiting for Vast' : !inventory ? 'Checking Vast...' :
    checking ? 'Checking ' + amount(checking, 'machine') + '...' : data.refreshing ? 'Refreshing...' : 'Updated ' + time(inventory)
  $('refresh').firstElementChild.classList.toggle('spinning', data.refreshing || checking > 0)
  cpuSummary()
  renderList()
  controls()
  activity()
  if ($('sign-in').open) loginState()
  if ($('details').open) showDetails()
  if ($('rent-dialog').open) quote()
  return checking || data.refreshing || jobs.some(active) || $('sign-in').open
}

async function refresh(force = false) {
  if (fetching) { again ||= force; return }
  clearTimeout(pollTimer)
  fetching = true
  if (force) $('sync').textContent = 'Refreshing...'
  let fast = false
  try {
    const reply = await fetch('/api/fleet/status' + (force ? '?refresh=1' : ''), { signal: AbortSignal.timeout(10000) })
    if (!reply.ok) throw Error()
    fast = display(await reply.json())
  } catch {
    online = false
    $('warning').hidden = false
    $('warning').textContent = 'The local controller is unavailable. Reconnecting automatically.'
    $('sync').textContent = inventory ? 'Last check ' + time(inventory) : 'Waiting for the controller'
    cpuSummary()
    renderList()
    if ($('details').open) showDetails()
    controls()
  } finally {
    fetching = false
    if (again) { again = false; refresh(true) }
    else pollTimer = setTimeout(refresh, fast ? 1500 : 5000)
  }
}
$('refresh').onclick = () => refresh(true)

const headers = { 'X-Token': token, 'Content-Type': 'application/json' }
async function send(command, fields) {
  if (sending) return false
  sending = true
  controls()
  tell(command === 'settings' ? 'Saving settings...' : 'Sending request to the fleet controller...')
  try {
    const reply = await fetch('/api/fleet/' + command, {
      method: 'POST', headers, body: JSON.stringify({ ...fields, request_id: crypto.randomUUID() }),
      signal: AbortSignal.timeout(12000)
    })
    const result = await reply.json()
    if (!reply.ok) {
      tell(reply.status === 403 ? 'Reload Fleet to reconnect to the controller.' : result.error || 'Request declined.', 'bad')
      return false
    }
    if (result.action) {
      jobs.unshift(result.action)
      tell(jobName(result.action) + ' - ' + result.said)
    } else tell(result.said, 'good')
    return true
  } catch {
    tell('Receipt unavailable. Check Activity and the list before trying again.', 'bad')
    return false
  } finally {
    sending = false
    controls()
    refresh(true)
  }
}

function menu(open) {
  $('moreAll').setAttribute('aria-expanded', String(open))
  $('more-actions').hidden = !open
}
$('moreAll').onclick = () => menu($('more-actions').hidden)
document.addEventListener('click', e => { if (!e.target.closest('.more')) menu(false) })
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('more-actions').hidden) { menu(false); $('moreAll').focus() }
})
function ask(command, ids, nowipe = false, size = null) {
  if (!ids.length || sending) return
  menu(false)
  const label = command === 'cancel-start' ? 'Cancel automatic start for' : titles[command]
  const note = {
    start: 'Ready machines will take work using the selected model.',
    pause: 'Pausing keeps the rental active. A paused task may be reassigned after 15 minutes.',
    resume: 'The paused helpers will continue working.',
    stop: 'Returns unfinished tasks to the queue. Rentals remain active until idle cleanup.',
    'cancel-start': 'This cancels the pending start. The machine stays rented and the idle limit still applies.',
    finish: 'Each helper will finish its current task and destroy its rental. Automatic replacement will turn off.',
    destroy: nowipe ? 'This permanently destroys the machine without verifying removal of its credentials or files.'
      : 'Permanently delete these rentals and any unfinished work. Automatic replacement will turn off.',
  }
  const single = ids.length === 1 && machine(ids[0])
  $('confirm-title').textContent = label + ' ' + (single ? actor(single) : amount(ids.length, 'machine')) + '?'
  $('confirm-scope').textContent = ids.map(id => '#' + id).join(', ')
  $('confirm-message').textContent = note[command]
  if (size) {
    const { provider, target } = size
    const name = providers[provider]
    $('confirm-title').textContent = 'Reduce ' + name + ' to ' + amount(target, 'worker') + '?'
    $('confirm-message').textContent = amount(ids.length, name + ' worker') +
      ' will finish current work, then be shut down and removed from Vast. Charges continue until removal.'
  }
  const confirm = $('confirm-action')
  confirm.textContent = nowipe ? 'Destroy without wipe' : command === 'cancel-start' ? 'Cancel start' : label
  if (size) confirm.textContent = 'Queue ' + amount(ids.length, 'worker') + ' for shutdown'
  confirm.className = ['stop', 'finish', 'destroy'].includes(command) ? 'danger' : 'primary'
  confirm.onclick = () => {
    $('confirm').close()
    if (!online || ids.some(id => !machine(id))) return tell('The fleet changed. Review the list before continuing.', 'attention')
    if (size && !canReduce(size, ids)) return tell('The fleet changed. Adjust the slider again to review the new count.', 'attention')
    if (nowipe && machine(ids[0]).reached) return tell('The machine is reachable again. Use normal cleanup.', 'attention')
    send(command, { ids, nowipe })
  }
  $('confirm').showModal()
}
for (const command of commands) $(command + 'All').onclick = () => ask(command, targets(command))
function act(action, id) {
  if (action === 'details') return details(id)
  if (action === 'login') return signIn(id)
  if (action === 'refresh') return refresh(true)
  ask(action, [id])
}

function providerFleet(provider) {
  return machines.filter(m => providerOf(m) === provider && !m.finishing && pending(m.id)?.command !== 'finish')
}

function canFinish(m) {
  return m.reached && m.helper && !m.paused && !m.finishing && !pending(m.id)
}

function canReduce({ provider, target }, ids) {
  const pool = providerFleet(provider)
  return pool.length - target === ids.length && ids.every(id => pool.some(m => m.id === id && canFinish(m)))
}

function fleetSize(blocked) {
  for (const provider of Object.keys(providers)) {
    const slider = $(provider + '-size')
    if (slider.dataset.dragging) continue
    const pool = providerFleet(provider)
    slider.min = pool.length - pool.filter(canFinish).length
    slider.max = pool.length + Math.max(0, 15 - machines.length)
    slider.value = pool.length
    slider.disabled = blocked || slider.min === slider.max
    $(provider + '-count').textContent = inventory ? pool.length : '-'
  }
}

for (const provider of Object.keys(providers)) {
  const slider = $(provider + '-size')
  slider.oninput = () => {
    slider.dataset.dragging = 'yes'
    $(provider + '-count').textContent = slider.value
  }
  slider.onchange = () => {
    const target = slider.valueAsNumber
    delete slider.dataset.dragging
    const pool = providerFleet(provider), change = target - pool.length
    fleetSize(sending || !online || !inventory || buying())
    if (!online || sending || !inventory || buying() || !change) return
    if (change > 0) {
      const model = provider === 'openai' ? 'astra' : astra() ? 'sonnet' : config.model
      return rentDialog(change, model)
    }
    const selected = pool.filter(canFinish).sort((a, b) => b.price - a.price || b.id.localeCompare(a.id)).slice(0, -change)
    const ids = selected.map(m => m.id), size = { provider, target }
    if (canReduce(size, ids)) ask('finish', ids, false, size)
    else tell('The fleet changed. Adjust the slider again to review the new count.', 'attention')
  }
  slider.addEventListener('pointercancel', () => {
    delete slider.dataset.dragging
    fleetSize(sending || !online || !inventory || buying())
  })
}

function quote() {
  const n = $('more').valueAsNumber, limit = 15 - machines.length
  $('more').max = limit
  const valid = $('more').validity.valid && online && !buying()
  $('minus').disabled = n <= 1
  $('plus').disabled = n >= limit
  $('order-now').disabled = !valid
  $('order-now').textContent = valid ? 'Rent ' + amount(n, 'machine') : 'Confirm rental'
  $('rent-help').textContent = 'You can add ' + amount(limit, 'machine') + '. Each costs up to US$0.070 per hour.'
  $('new-total').textContent = valid ? machines.length + ' + ' + n + ' = ' + (machines.length + n) : '-'
  $('extra-cost').textContent = valid ? 'Up to ' + money(n * .07) : '-'
  $('approval-option').hidden = orderModel !== 'astra'
  $('order-hint').textContent = orderModel !== 'astra' ? 'Helpers start when setup finishes.' :
    $('after-login').checked ? 'Approve ChatGPT once on each rental within 15 minutes of setup.' :
    'After signing in, choose Start helper on each rental.'
}
function rentDialog(count, model) {
  orderModel = model
  $('rent-title').textContent = 'Rent ' + names[model] + ' workers'
  $('more').value = count
  $('after-login').checked = true
  quote()
  $('rent-dialog').showModal()
}
$('rent').onclick = () => rentDialog(1, config.model)
$('order').oninput = quote
$('minus').onclick = () => { $('more').stepDown(); quote() }
$('plus').onclick = () => { $('more').stepUp(); quote() }
$('order').onsubmit = e => {
  e.preventDefault()
  if ($('order-now').disabled || !online) return
  $('rent-dialog').close()
  send('rent', { count: $('more').valueAsNumber, model: orderModel,
    after_login: orderModel === 'astra' && $('after-login').checked })
}

const numbers = ['idle_minutes', 'max_hours', 'count'], toggles = ['keep_idle', 'restart', 'hold']
function editSettings() {
  const needsApproval = $('model').value === 'astra'
  $('hold').disabled = needsApproval
  $('replacement-note').hidden = !needsApproval
  $('idle_minutes').disabled = $('keep_idle').checked
  $('count').disabled = $('count-field').hidden = needsApproval || !$('hold').checked
}
$('settings').onclick = () => {
  for (const key of [...numbers, 'model', 'on_limit']) $(key).value = config[key]
  for (const key of toggles) $(key).checked = config[key]
  $('apply').checked = false
  $('apply').disabled = !targets('apply').length
  $('saved').textContent = ''
  editSettings()
  $('settings-dialog').showModal()
}
$('settings-form').oninput = editSettings
$('settings-form').onsubmit = async e => {
  e.preventDefault()
  if (sending) return
  const values = { model: $('model').value, on_limit: $('on_limit').value }
  for (const key of numbers) values[key] = $(key).valueAsNumber
  for (const key of toggles) values[key] = $(key).checked && !$(key).disabled
  const ids = $('apply').checked && targets('apply')
  $('save').disabled = true
  $('saved').textContent = 'Saving...'
  const ok = await send('settings', values)
  $('save').disabled = false
  if (!ok) { $('saved').textContent = $('feedback').textContent; return }
  $('settings-dialog').close()
  if (ids?.length) send('apply', { ids })
}

function idleLimit(m) {
  if (m.idle_seconds >= 1e9) return 'Idle cleanup is off.'
  return m.idle_seconds ? 'Idle cleanup after ' + m.idle_seconds / 60 + ' minutes.' : 'Idle cleanup may apply.'
}
function details(id) {
  detailId = id
  showDetails()
  $('details').showModal()
}
function showDetails() {
  const m = machine(detailId)
  if (!m) { $('details').close(); return }
  $('detail-title').textContent = m.nick
  $('detail-spec').textContent = ['#' + m.id, m.place, m.card, rateLabel(m)].filter(Boolean).join(' / ')
  const [label, tone] = status(m)
  $('detail-state').replaceChildren(node('span', 'pill ' + tone, label))
  const note = error(m) ? 'Vast could not prepare the container.' + (m.container === 'stopped' ? ' The container is stopped.' : ' The helper cannot start yet.') :
    m.state === 'stopped' ? 'Compute is stopped. Storage charges continue while the disk is kept. Restart in Vast if a GPU is available.' :
    !m.reached ? 'Waiting for a connection to the machine.' :
    needsLogin(m) ? 'Sign in to ChatGPT on this machine.' :
    m.finishing ? 'This machine will be destroyed after its last task.' :
    m.paused ? 'Paused tasks can be reassigned after 15 minutes.' :
    m.helper && m.activity === 'working' ? (m.task || 'The model is working on a task.') :
    m.helper && m.activity === 'waiting' ? 'The helper is waiting for a matching task.' :
    m.helper && m.activity === 'limit' ? 'The model is at its usage limit. The helper will retry.' :
    m.helper && m.activity === 'reserve' ? 'This helper has stopped taking tasks to preserve the remaining weekly Codex allowance. The rental is running until stopped in Vast.' :
    m.helper && m.activity === 'retry' ? 'The helper is retrying a failed request.' :
    m.helper ? 'The helper is running.' : m.ready ? 'The helper has not started yet.' : 'Installing tools and preparing the project.'
  const sent = Number.isInteger(m.submitted) ? ' ' + m.submitted + ' sent for review on this rental.' : ''
  $('detail-note').textContent = note + sent + (m.reached && m.activity !== 'reserve' ? ' ' + idleLimit(m) : '')
  const processor = cpuStatus(m)
  if (processor?.stale) $('detail-note').textContent += ' ' + processor.label + '.'
  else if (processor) {
    const cpu = m.cpu
    const activity = {
      measuring: 'Measuring spare CPU capacity.', empty: 'No CPU work at the last check.', 'no-fit': 'Waiting for compatible CPU work.',
      'weekly-reserve': 'CPU work paused at the weekly reserve.', inactive: 'CPU work is waiting for the helper.',
      paused: 'CPU work is paused.', capacity: 'Keeping resources free for the helper.', retry: 'Retrying the CPU queue.',
      error: 'The last CPU task needs another attempt.', release: 'CPU task returned to the queue.',
      finished: 'Finished a CPU task.', runtime: 'Waiting for compatible CPU tools.'
    }
    const work = cpu.recipe === 'bake-walk' ? 'Checking ' + cpu.name + ' (CPU only).' :
      'Refining ' + cpu.name + ' (CPU only). Take ' + cpu.attempt + ', ' + cpu.misses + ' of ' + cpu.tries + ' without improvement.'
    const capacity = Number.isFinite(cpu.used) ?
      ' Using ' + cpu.used + ' of ' + cpu.quota + ' CPU cores, with ' + cpu.free + ' GiB RAM free.' : ''
    const last = cpu.name && ['finished', 'release'].includes(cpu.state) ? ' Last job ' + cpu.name + '.' : ''
    const note = cpu.state === 'running' ? work : activity[cpu.state] || 'CPU worker ready.'
    $('detail-note').textContent += ' ' + note + last + capacity + ' Checked at ' + time(m.checked) + '.'
  }
  $('detail-log').textContent = (m.line || m.message || '').trim()
  $('detail-log').hidden = !$('detail-log').textContent
  const choices = $('detail-actions')
  const options = []
  const add = (text, symbol, fn, cls) => options.push(button(text, symbol, () => { $('details').close(); fn() }, cls))
  if (m.helper && !m.finishing) {
    add('Stop helper', 'stop', () => ask('stop', [m.id]))
    add('Finish task, then destroy', 'finish', () => ask('finish', [m.id]))
  }
  if (loginWait(m.id) && !m.helper) add('Cancel automatic start', 'stop', () => ask('cancel-start', [m.id]))
  if (!m.helper && !m.ready && m.state === 'running' && !pending(m.id)) {
    add('Start setup', 'play', () => ask('start', [m.id]))
  }
  add('Destroy now', 'trash', () => ask('destroy', [m.id]), 'danger')
  if (m.checked && !m.reached && m.state === 'running') {
    add('Destroy without wipe', 'trash', () => ask('destroy', [m.id], true), 'danger')
  }
  const key = JSON.stringify([m.id, options.map(b => b.textContent)])
  if (key !== choices.dataset.key) { choices.replaceChildren(...options); choices.dataset.key = key }
}

const login = $('sign-in'), download = $('download-login')
const system = $('login-system'), method = $('login-method')
system.value = /Win/.test(navigator.platform) ? 'windows' : 'unix'
function signIn(id) {
  loginId = id
  approved = false
  $('login-fallback').open = false
  clearCode()
  const order = jobs.find(j => j.command === 'rent' && j.ids.includes(id))
  $('login-start').checked = !config.held.includes(id) && (!order || order.after_login)
  $('login-status').textContent = ''
  loginSteps()
  login.showModal()
}
function loginSteps() {
  $('login-open').textContent = system.value === 'windows' ? 'Open the downloaded .cmd file on this PC.' :
    'In Terminal type sh and a space, drag the .sh file into the window and press Return.'
  const device = method.value === 'device'
  $('login-approve').textContent = device ? 'Open the link from Codex. Approve only the code in that window. Never share it.' :
    'Open the Codex link on this computer. Keep Terminal open until sign-in finishes.'
  $('login-tip').textContent = device ? 'Device codes disabled? Choose Browser over SSH above.' :
    'Uses SSH port forwarding on local port 1455.'
  loginState()
}
function loginState() {
  const m = machine(loginId), wait = loginWait(loginId)
  const allowed = m && needsLogin(m) && online && !approved
  $('login-id').textContent = (m?.nick || 'Rental') + ' / #' + loginId
  $('login-options').hidden = !allowed
  $('login-choice').hidden = Boolean(wait || pending(loginId)?.after_login)
  $('login-help').textContent = (wait ? 'Approve by ' + time(wait) + ' to start automatically. ' :
    pending(loginId)?.after_login || $('login-start').checked ? 'Work starts after approval. ' : 'Choose Start helper after approval. ') + (m ? idleLimit(m) : '')
  system.disabled = method.disabled = $('login-start').disabled = downloading || !!attempt
  device.hidden = $('login-fallback').hidden = !!attempt
  device.disabled = download.disabled = downloading || !!attempt || !allowed
  $('login-close').textContent = attempt && !approved ? 'Cancel sign-in' : 'Close'
  if (!allowed && !(approved && m && !m.codex_ready && !m.helper)) $('login-status').textContent = !m ? 'This rental is no longer listed.' :
    m.helper ? 'Signed in. The helper is running.' :
    m.codex_ready ? (pending(m.id) ? 'Signed in. Starting the helper...' : 'Signed in. Choose Start helper on the machine.') :
    'Waiting for the rental to respond.'
  return allowed
}
const device = $('device-start'), signInStatus = $('login-status')
let attempt, approved = false
function clearCode() {
  $('device-prompt').hidden = true
  $('device-code').textContent = ''
  $('device-note').textContent = 'Keep Fleet open. Never share your code.'
}
login.addEventListener('close', () => {
  attempt?.abort()
  attempt = undefined
  clearCode()
  loginId = ''
})
$('device-open').onclick = async () => {
  // The link is fixed. No code, hostname or credential goes into the URL.
  const current = attempt
  try {
    await navigator.clipboard.writeText($('device-code').textContent)
    if (current === attempt) $('device-note').textContent = 'Code copied. Paste it into ChatGPT and approve. Keep Fleet open.'
  } catch {
    if (current === attempt) $('device-note').textContent = 'Select the code and copy it by hand. Paste it into ChatGPT.'
  }
}
const deviceMessages = {
  preparing: 'Checking the rental and its SSH connection...',
  connecting: 'Starting Codex on the rental. The first installation may take a few minutes.',
  waiting: 'Waiting for ChatGPT approval. This request closes after 10 minutes.',
  busy: 'A sign-in is already open for this rental. Finish it first.',
  expired: 'Sign-in timed out. Request a new code.',
  disabled: 'Device sign-in is disabled. Use Browser over SSH below.',
  unavailable: 'Refresh Fleet and choose a rental that is ready to sign in.',
  network: 'The rental could not download Codex. Check its connection and try again.',
  failed: 'Sign-in failed. Refresh Fleet and try again, or use the sign-in file below.'
}
async function receiveDevice(reply, current) {
  if (!reply.ok || !reply.headers.get('Content-Type')?.startsWith('application/x-ndjson')) {
    signInStatus.textContent = reply.status === 403 ? 'Reload Fleet and try again.' : deviceMessages.failed
    return false
  }
  const reader = reply.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  while (current === attempt) {
    const { value, done } = await reader.read()
    if (current !== attempt) return false
    if (done) throw Error()
    const lines = (buffer + value).split('\n')
    buffer = lines.pop()
    for (const line of lines) {
      const { state, code } = JSON.parse(line)
      if (state === 'heartbeat') continue
      if (state === 'approved') return true
      signInStatus.textContent = deviceMessages[state] || deviceMessages.failed
      if (state === 'waiting' && /^[A-Z0-9]{3,6}-[A-Z0-9]{3,6}$/.test(code)) {
        $('device-code').textContent = code
        $('device-prompt').hidden = false
        $('device-open').focus()
      } else if (state !== 'preparing' && state !== 'connecting') {
        if (state === 'disabled') {
          method.value = 'browser'
          $('login-fallback').open = true
          loginSteps()
        }
        return false
      }
    }
  }
}
device.onclick = async () => {
  if (attempt || downloading || !loginState()) return
  const id = loginId, auto = $('login-start').checked && !pending(id)
  const current = attempt = new AbortController()
  $('login-fallback').open = false
  loginState()
  signInStatus.textContent = deviceMessages.preparing
  try {
    const reply = await fetch('/api/fleet/codex-device', {
      method: 'POST', headers, body: JSON.stringify({ id }), signal: current.signal, cache: 'no-store'
    })
    if (!await receiveDevice(reply, current) || attempt !== current) return
    approved = true
    clearCode()
    signInStatus.textContent = 'Signed in. Refreshing the rental...'
    if (auto && !pending(id) && !machine(id)?.helper && !machine(id)?.finishing) {
      signInStatus.textContent = 'Signed in. Starting the helper...'
      if (!await send('start', { ids: [id] }) && attempt === current)
        signInStatus.textContent = 'Signed in. Check Activity before starting the helper.'
    }
  } catch {
    if (current === attempt) signInStatus.textContent = 'Connection lost. Check the rental before requesting a new code.'
  } finally {
    current.abort()
    if (attempt === current) {
      attempt = undefined
      clearCode()
      loginState()
      refresh(true)
    }
  }
}
system.onchange = method.onchange = loginSteps
$('login-start').onchange = loginState
download.onclick = async () => {
  if (attempt || downloading || !loginState()) return
  const id = loginId, platform = system.value, auto = $('login-start').checked && !pending(id)
  downloading = true
  loginState()
  $('login-status').textContent = 'Preparing the sign-in file for #' + id + '...'
  try {
    const reply = await fetch('/api/fleet/codex-download', {
      method: 'POST', headers, body: JSON.stringify({ id, platform, method: method.value })
    })
    if (!reply.ok || !reply.headers.get('Content-Type')?.startsWith('application/octet-stream')) {
      const result = await reply.json()
      if (loginId === id) $('login-status').textContent = reply.status === 403 ? 'Reload Fleet and try again.' :
        result.error || 'Refresh the rental and try again.'
      return
    }
    const file = await reply.blob()
    if (loginId !== id || !login.open || !loginState()) return
    const link = document.createElement('a')
    link.download = 'codex-login-' + id + (platform === 'windows' ? '.cmd' : '.sh')
    link.href = URL.createObjectURL(file)
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    $('login-status').textContent = 'Open ' + link.download + ' from Downloads to continue.'
    if (auto && !pending(id) && !await send('start', { ids: [id], after_login: true }) && loginId === id) {
      $('login-status').textContent += ' Check Activity to see whether automatic start was accepted.'
    }
  } catch {
    if (loginId === id) $('login-status').textContent = 'Could not download the file. Check the fleet controller and try again.'
  } finally {
    downloading = false
    if (login.open) loginState()
  }
}

refresh()
