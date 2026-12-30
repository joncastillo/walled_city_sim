// What the contributor pages share: who is signed in, calls to the service and small page helpers.
// Sign-in uses the accounts shared by the owner's sites, so the browser holds only a session cookie.
// See docs/contributors.md.
export const $ = id => document.getElementById(id)
export const make = (tag, classes, text) => Object.assign(document.createElement(tag), { className: classes || '', textContent: text ?? '' })
// Drawings come only from the fixed tables in avatar.js.
export const art = (markup, classes) => Object.assign(make('span', classes || 'inline-flex'), { innerHTML: markup })
export const count = n => Number(n).toLocaleString('en')
export const money = cents => 'US$' + (cents / 100).toLocaleString('en', { minimumFractionDigits: 2 })

export async function call(path, options = {}) {
  const preview = document.body.hasAttribute('data-contributor-preview')
    || (import.meta.env.DEV && new URLSearchParams(location.search).has('sample'))
  if (preview) {
    const { previewCall } = await import('./contributor-preview.js')
    return previewCall(path, options)
  }
  const found = await fetch('/api/contribute/' + path, options)
  const data = await found.json().catch(() => {
    throw Object.assign(new Error('Contributions returned an unreadable response (HTTP ' + found.status + '). Try again shortly.'), { status: found.status })
  })
  if (!found.ok) throw Object.assign(new Error(data.error), { status: found.status })
  return data
}
export const post = (path, body) => call(path, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } })

export function row(table, cells, tag = 'td') {
  const line = make('tr')
  for (const cell of cells) {
    const box = make(tag)
    box.append(cell)
    line.append(box)
  }
  table.append(line)
}

// The signed-in person's account, or null for a visitor.
export const whoami = () => call('me').catch(error => { if (error.status === 401) return null; throw error })
export const signOut = () => post('account/logout', {})

const FORM = 'flex max-w-[640px] flex-col gap-2'
const input = (name, type, label, complete) =>
  Object.assign(make('input', 'min-h-11 min-w-0 flex-1 basis-44 rounded border border-line bg-ink p-2 text-base'), { name, type, required: true, placeholder: label, ariaLabel: label, autocomplete: complete })

// The sign-in box: a username or email with a password, a new account, or Google. done() runs once the person is in.
export function signInBox(box, done, say) {
  const form = make('form', 'flex flex-wrap items-center gap-2')
  const login = input('login', 'text', 'Username or email', 'username'), password = input('password', 'password', 'Password', 'current-password')
  const create = Object.assign(make('button', 'ghost', 'Create account'), { type: 'button' })
  // Greyed out until the owner has connected Google.
  const off = ['cursor-not-allowed', 'opacity-40'], google = make('a', 'ghost inline-flex items-center', 'Sign in with Google')
  google.classList.add(...off)
  google.ariaDisabled = 'true'
  form.append(make('h2', 'w-full font-display text-xl sm:w-auto sm:pr-2', 'Sign in to contribute'), login, password, make('button', 'action', 'Sign in'), create, google,
    make('p', 'mt-0 w-full text-sm', "One account works here and on the owner's other sites, such as Anzan and MidSentence. A new account needs a username of 3 to 20 letters, digits, - or _ and a password of at least 8 characters."))
  const send = async (path, body, words) => {
    if (!form.reportValidity()) return
    try {
      const found = await post(path, body)
      say(words + found.name + '.')
      done(path === 'account/signup')
    } catch (error) { say(error.message) }
  }
  form.onsubmit = event => { event.preventDefault(); send('account/login', { login: login.value, password: password.value }, 'Signed in as ') }
  create.onclick = () => send('account/signup', { username: login.value.trim(), password: password.value }, 'Welcome, ')
  call('info').then(info => {
    if (!info.google) return
    google.classList.remove(...off)
    google.removeAttribute('aria-disabled')
    google.href = '/api/contribute/account/google'
  }).catch(() => {})
  box.replaceChildren(form)
}

// Google sends the person back with a mark in the address. A new person then picks a username. True while that form shows.
export function afterGoogle(box, done, say) {
  const mark = location.hash
  if (!['#choose-name', '#google=off', '#google=failed'].includes(mark)) return false
  history.replaceState(null, '', location.pathname)
  if (mark !== '#choose-name') {
    say(mark === '#google=off' ? 'Google sign-in is not set up yet. Use a username and password.' : 'Google sign-in did not finish. Try again.')
    return false
  }
  const form = make('form', FORM), name = Object.assign(input('username', 'text', 'Username', 'username'), { pattern: '[A-Za-z0-9_-]{3,20}' })
  form.append(make('h2', 'font-display text-xl', 'Choose a username'),
    make('p', 'mt-0 text-sm', 'Google told us who you are. Pick the name shown beside your work: 3 to 20 letters, digits, - or _.'), name, make('button', 'action self-start', 'Save'))
  form.onsubmit = async event => {
    event.preventDefault()
    try {
      const found = await post('account/google/name', { username: name.value })
      say('Welcome, ' + found.name + '.')
      done(true)
    } catch (error) { say(error.message) }
  }
  box.replaceChildren(form)
  return true
}
