// What the contributor pages share: the saved sign-in key, calls to the service and small page helpers.
// See docs-project/contributors.md.
export const store = 'contribute-token', named = 'contribute-name'
export const $ = id => document.getElementById(id)
export const make = (tag, classes, text) => Object.assign(document.createElement(tag), { className: classes || '', textContent: text ?? '' })
// Drawings come only from the fixed tables in avatar.js.
export const art = (markup, classes) => Object.assign(make('span', classes || 'inline-flex'), { innerHTML: markup })
export const count = n => Number(n).toLocaleString('en')
export const money = cents => 'US$' + (cents / 100).toLocaleString('en', { minimumFractionDigits: 2 })
export const key = () => localStorage.getItem(store)

export async function call(path, options = {}) {
  const token = key()
  const found = await fetch('/api/contribute/' + path, { ...options, headers: { ...(token && { authorization: 'Bearer ' + token }), ...options.headers } })
  const data = await found.json()
  if (!found.ok) throw new Error(data.error)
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

// The sign-in key is the long token given at joining. It signs the same person in on any device and in the script.
export async function signIn(typed) {
  const found = await fetch('/api/contribute/me', { headers: { authorization: 'Bearer ' + typed.trim() } })
  const data = await found.json()
  if (!found.ok) throw new Error(found.status === 401 ? 'That sign-in key was not accepted.' : data.error)
  localStorage.setItem(store, typed.trim())
  localStorage.setItem(named, data.name)
  return data
}

export function signOut() {
  localStorage.removeItem(store)
  localStorage.removeItem(named)
}
