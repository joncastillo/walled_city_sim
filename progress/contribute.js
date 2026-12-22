// The contributor page: join, send photos and notes, and read the boards. See docs-project/contributors.md.
const store = 'contribute-token', $ = id => document.getElementById(id)
const make = (tag, classes, text) => Object.assign(document.createElement(tag), { className: classes || '', textContent: text ?? '' })
const say = text => { $('status').textContent = text }
const count = n => Number(n).toLocaleString('en')
const money = cents => 'USD ' + (cents / 100).toFixed(2)

async function call(path, options = {}) {
  const token = localStorage.getItem(store)
  const found = await fetch('/api/contribute/' + path, { ...options, headers: { ...(token && { authorization: 'Bearer ' + token }), ...options.headers } })
  const data = await found.json()
  if (!found.ok) throw new Error(data.error)
  return data
}
const post = (path, body) => call(path, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } })

function row(table, cells, tag = 'td') {
  const line = make('tr')
  for (const cell of cells) {
    const box = make(tag)
    box.append(cell)
    line.append(box)
  }
  table.append(line)
}

async function board() {
  const table = $('board')
  try {
    const { rows } = await call('board?period=' + $('period').value + '&by=' + $('by').value)
    table.replaceChildren()
    row(table, ['Name', 'Tokens', 'Tasks', 'Photos', 'Notes', 'Servers'], 'th')
    for (const item of rows) {
      const link = make('a', 'link', item.name)
      link.href = '#' + encodeURIComponent(item.name)
      row(table, [link, count(item.tokens), count(item.tasks), count(item.photos), count(item.notes), money(item.cents)])
    }
    if (!rows.length) row(table, ['Nobody yet. Be the first.'])
  } catch (error) { say(error.message) }
}

// A stored upload is served by this site. The owner sets the before and finished addresses.
const address = value => /^[0-9a-f]{32}\.(jpg|png|webp)$/.test(value) ? '/api/contribute/file/' + value : value
function picture(label, value) {
  const figure = make('figure'), image = make('img', 'aspect-[8/5] w-full rounded bg-panel object-contain')
  image.src = address(value)
  image.alt = label
  image.loading = 'lazy'
  figure.append(image, make('figcaption', '', label))
  return figure
}

async function person() {
  const name = decodeURIComponent(location.hash.slice(1))
  $('person').hidden = !name
  if (!name) return
  try {
    const data = await call('people/' + encodeURIComponent(name))
    $('who').textContent = data.name
    $('models').replaceChildren()
    row($('models'), ['Model', 'Tokens', 'Tasks'], 'th')
    for (const item of data.models) row($('models'), [item.model, count(item.tokens), count(item.tasks)])
    $('work').replaceChildren()
    for (const item of data.work) {
      const card = make('article', 'rounded border border-line p-4')
      const what = { token: count(item.tokens) + ' tokens, ' + item.model, photo: 'Reference photo', note: 'Note on ' + item.place, money: money(item.cents) + ' toward servers' }[item.kind]
      card.append(make('h3', 'text-amber', item.at.slice(0, 10) + ' - ' + what))
      if (item.text) card.append(make('p', 'whitespace-pre-wrap break-words', item.text))
      const shots = [['Previous', item.previous], ['Current', item.current], ['Completed', item.completed], ['Photo', item.image]].filter(pair => pair[1])
      if (shots.length) {
        const grid = make('div', 'mt-3 grid gap-3 sm:grid-cols-3')
        grid.append(...shots.map(pair => picture(...pair)))
        card.append(grid)
      }
      $('work').append(card)
    }
    $('person').scrollIntoView()
  } catch (error) { say(error.message) }
}

function account() {
  const name = localStorage.getItem('contribute-name')
  $('join').hidden = Boolean(name)
  $('joined').hidden = !name
  $('joined').textContent = name ? 'You are ' + name + '. This browser keeps your token.' : ''
}

$('join').onsubmit = async event => {
  event.preventDefault()
  try {
    const made = await post('join', { name: new FormData(event.target).get('name') })
    localStorage.setItem(store, made.token)
    localStorage.setItem('contribute-name', made.name)
    account()
    say('Welcome, ' + made.name + '.')
  } catch (error) { say(error.message) }
}
$('photo').onsubmit = async event => {
  event.preventDefault()
  try {
    await call('photos', { method: 'POST', body: new FormData(event.target) })
    event.target.reset()
    say('Photo sent. It will appear after review.')
  } catch (error) { say(error.message) }
}
$('note').onsubmit = async event => {
  event.preventDefault()
  try {
    await post('notes', Object.fromEntries(new FormData(event.target)))
    event.target.reset()
    say('Note sent. It will appear after review.')
  } catch (error) { say(error.message) }
}
$('period').onchange = $('by').onchange = board
addEventListener('hashchange', person)

account()
board()
person()
call('info').then(({ give }) => {
  if (!give || !/^https:\/\//.test(give)) return
  const link = make('a', 'link', 'Give toward server costs')
  link.href = give
  $('give').replaceChildren(link, ' Tell the owner your display name so the gift is credited.')
}).catch(() => {})
