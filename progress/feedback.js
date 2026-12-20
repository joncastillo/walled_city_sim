// A small chat for the owner to report bugs from any device. Public site only: the server is part of the release.
const store = 'feedback-key'
const make = (tag, classes, text) => Object.assign(document.createElement(tag), { className: classes, textContent: text || '' })

function start() {
  // A link ending in #key=... unlocks the chat once on a new device. The fragment never reaches the server.
  const given = /#key=([\w-]+)/.exec(location.hash)
  if (given) { localStorage.setItem(store, given[1]); history.replaceState(null, '', location.pathname + '#scoring') }

  const open = make('button', 'fixed right-4 bottom-4 z-50 min-h-11 rounded-full border border-amber bg-panel px-4 text-sm', 'Feedback')
  const panel = make('section', 'fixed right-2 bottom-18 z-50 flex max-h-[70vh] w-[min(22rem,calc(100vw-1rem))] flex-col gap-2 rounded-lg border border-amber bg-panel p-3')
  const log = make('div', 'min-h-24 overflow-y-auto text-sm'), status = make('p', 'text-xs text-muted')
  const form = make('form', 'flex gap-2'), input = make('textarea', 'min-h-11 min-w-0 flex-1 rounded border border-line bg-ink p-2 text-base')
  const send = make('button', 'min-h-11 rounded border border-line px-3 text-sm', 'Send')
  input.rows = 2
  input.placeholder = 'A bug, or what would not run'
  input.setAttribute('aria-label', 'Feedback')
  form.append(input, send)
  panel.append(log, status, form)
  panel.hidden = true
  document.body.append(open, panel)

  const call = async body => {
    const found = await fetch('/api/feedback', { method: body ? 'POST' : 'GET', cache: 'no-store',
      headers: { authorization: 'Bearer ' + (localStorage.getItem(store) || ''), 'content-type': 'application/json' },
      body: body && JSON.stringify(body) })
    if (found.status === 401) localStorage.removeItem(store)
    const data = await found.json()
    if (!found.ok) throw new Error(data.error)
    return data
  }
  const show = message => {
    const line = make('p', 'mb-2 whitespace-pre-wrap break-words ' + (message.from === 'claude' ? 'text-amber' : ''))
    line.textContent = (message.from === 'claude' ? 'Claude: ' : 'You: ') + message.text
    line.title = new Date(message.at).toLocaleString()
    log.append(line)
    log.scrollTop = log.scrollHeight
  }
  let timer
  const refresh = async () => {
    if (!localStorage.getItem(store)) return
    try {
      const messages = await call()
      log.replaceChildren()
      messages.forEach(show)
      status.textContent = messages.length ? '' : 'No messages yet.'
    } catch (error) { status.textContent = error.message }
  }
  open.onclick = () => {
    panel.hidden = !panel.hidden
    clearInterval(timer)
    if (panel.hidden) return
    if (!localStorage.getItem(store)) {
      const key = prompt('Feedback passcode')
      if (key) localStorage.setItem(store, key.trim())
      else status.textContent = 'A passcode is needed.'
    }
    refresh()
    timer = setInterval(refresh, 30000)
  }
  form.onsubmit = async event => {
    event.preventDefault()
    const text = input.value.trim()
    if (!text) return
    send.disabled = true
    try {
      show(await call({ text, page: location.hash, device: navigator.userAgent }))
      input.value = ''
      status.textContent = 'Sent.'
    } catch (error) { status.textContent = error.message }
    send.disabled = false
  }
}

if (!['127.0.0.1', 'localhost'].includes(location.hostname)) start()
