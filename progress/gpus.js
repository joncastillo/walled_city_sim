// The rented machines and what each one is doing. The list comes from /api/contribute/fleet, which a script on the
// owner's PC refreshes about once a minute (tools-project/rented-agents/dashboard.py).
const make = (tag, classes = '', text = '') => {
  const node = document.createElement(tag)
  node.className = classes
  node.textContent = text
  return node
}
const ago = at => {
  const minutes = Math.round((Date.now() - Date.parse(at)) / 60000)
  return minutes < 1 ? 'just now' : minutes < 90 ? minutes + ' min ago' : Math.round(minutes / 60) + ' h ago'
}
const MODELS = { fable: 'Claude Fable', sonnet: 'Claude Sonnet', opus: 'Claude Opus', haiku: 'Claude Haiku' }

function card(machine) {
  const box = make('section', 'rounded border border-line p-4'), busy = machine.sessions?.length > 0
  const head = make('div', 'flex flex-wrap items-baseline gap-x-3')
  head.append(make('h2', 'font-serif text-2xl', machine.place || 'Machine'),
    make('span', 'text-sm ' + (busy ? 'text-amber' : 'text-muted'), !machine.reachable ? 'not reachable' : busy ? 'working' : 'idle'),
    make('span', 'ml-auto text-sm text-muted', 'US$' + Number(machine.price || 0).toFixed(3) + ' an hour'))
  box.append(head)
  for (const session of machine.sessions || [])
    box.append(make('p', 'text-ivory', (MODELS[session.model] || session.model || 'An agent') + ', running for ' + session.minutes + ' min'))
  if (machine.job) box.append(make('p', '', 'Its objects: ' + machine.job))
  for (const gpu of machine.gpus || []) {
    const row = make('div', 'mt-3 flex flex-wrap items-center gap-x-3 text-sm text-muted'), meter = make('meter', 'w-24')
    meter.max = 100
    meter.value = gpu.busy
    row.append(make('span', 'text-ivory', gpu.name), meter, make('span', '', gpu.busy + '% busy'), make('span', '', gpu.used + ' of ' + gpu.total + ' MiB'))
    box.append(row)
  }
  if (machine.commits !== undefined) box.append(make('p', 'text-sm', machine.commits + ' finished steps waiting to be merged' + (machine.last ? '. Latest: ' + machine.last : '')))
  if (machine.lines?.length) {
    box.append(make('p', 'text-sm', 'Its latest notes (object | own score | worst fault):'))
    box.append(make('pre', 'mt-2 overflow-auto rounded bg-panel p-3 text-xs whitespace-pre-wrap text-ivory', machine.lines.join('\n')))
  }
  return box
}

async function show() {
  const status = document.getElementById('status')
  try {
    const list = await (await fetch('/api/contribute/fleet', { cache: 'no-store' })).json()
    const stale = !list.at || Date.now() - Date.parse(list.at) > 10 * 60000
    const total = list.machines.reduce((sum, machine) => sum + Number(machine.price || 0), 0)
    status.textContent = !list.at ? 'No list has been sent yet.'
      : list.machines.length + ' machines, US$' + total.toFixed(2) + ' an hour together. Updated ' + ago(list.at) + '.' + (stale ? ' The sender seems to have stopped.' : '')
    document.getElementById('machines').replaceChildren(...list.machines.map(card))
    // The work no machine has taken yet, in the order it will be handed out.
    const waiting = list.waiting || [], objects = waiting.reduce((sum, batch) => sum + batch.count, 0)
    document.getElementById('waiting-count').textContent = waiting.length
      ? waiting.length + ' batches with ' + objects + ' objects are waiting for a free machine.' : 'Nothing is waiting.'
    document.getElementById('waiting').replaceChildren(...waiting.map(batch => make('li', '',
      (MODELS[batch.model] || batch.model) + ': ' + batch.what + (batch.count > 1 ? ' and ' + (batch.count - 1) + ' more' : ''))))
  } catch {
    status.textContent = 'The list could not be read. Trying again soon.'
  }
}
show()
setInterval(show, 30000)
