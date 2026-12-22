// Contributor commands. Run with no arguments for help. Your token stays in .local/contribute.json on this computer.
import { existsSync, mkdirSync, openAsBlob, readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'

const file = '.local/contribute.json'
const saved = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
const site = process.env.CONTRIBUTE_URL || saved.site || 'https://kowloon.joncastillo.dev'
const [command, ...rest] = process.argv.slice(2)
const flags = {}, words = []
for (let i = 0; i < rest.length; i++) rest[i].startsWith('--') ? flags[rest[i].slice(2)] = rest[++i] : words.push(rest[i])

async function call(method, path, body) {
  const form = body instanceof FormData
  const found = await fetch(site + '/api/contribute/' + path, { method, body: form ? body : body && JSON.stringify(body),
    headers: { ...(saved.token && { authorization: 'Bearer ' + saved.token }), ...(body && !form && { 'content-type': 'application/json' }) } })
  const data = await found.json()
  if (!found.ok) { console.error(data.error); process.exit(1) }
  return data
}
async function form(values, image) {
  const out = new FormData()
  for (const [key, value] of Object.entries(values)) if (value) out.append(key, value)
  if (image) out.append('image', await openAsBlob(image), basename(image))
  return out
}
const need = (...names) => { for (const name of names) if (!flags[name]) { console.error('Add --' + name); process.exit(1) } }
// Find which agent tools this computer can run, so only fitting tasks arrive.
async function tools() {
  const { execFileSync } = await import('node:child_process')
  return ['claude', 'codex'].filter(tool => { try { execFileSync(tool, ['--version'], { stdio: 'ignore', shell: true }); return true } catch { return false } })
}

const commands = {
  async join() {
    if (saved.token) return console.log('Already joined as ' + saved.name)
    const made = await call('POST', 'join', { name: words.join(' '), weekly_cap: Number(flags['weekly-tokens']) || 0 })
    mkdirSync('.local', { recursive: true })
    writeFileSync(file, JSON.stringify({ site, name: made.name, token: made.token }, null, 2))
    console.log('Joined as ' + made.name + '. Token saved in ' + file)
  },
  async status() { console.log(await call('GET', 'me')) },
  async claim() {
    const task = await call('POST', 'claim', { tools: flags.tools ? flags.tools.split(',') : await tools() })
    console.log('Task ' + task.id + ': ' + task.title + '\nHeld until ' + task.lease_until + '\n' +
      (task.previous ? 'Before: ' + task.previous + '\n' : '') + '\n' + task.brief)
  },
  async submit() {
    need('task', 'model', 'tokens', 'link')
    console.log(await call('POST', 'submit', await form({ task: flags.task, model: flags.model, tokens: flags.tokens, link: flags.link, summary: flags.summary }, flags.image)))
  },
  async photo() {
    need('image', 'description', 'source')
    console.log(await call('POST', 'photos', await form({ description: flags.description, source: flags.source, place: flags.place }, flags.image)))
  },
  async note() {
    need('place', 'text', 'basis', 'source')
    console.log(await call('POST', 'notes', { place: flags.place, text: flags.text, basis: flags.basis, source: flags.source, at: flags.at }))
  },
}

if (!commands[command]) {
  console.log(`Usage: node tools-project/contribute/client.mjs COMMAND
  join NAME [--weekly-tokens N]   N caps the tokens you give each week. Leave it out for no cap.
  status                          Your cap and this week's use
  claim [--tools claude,codex]    Take one agent task
  submit --task ID --model M --tokens N --link PULL_REQUEST [--image FILE] [--summary TEXT]
  photo --image FILE --description TEXT --source TEXT [--place TEXT]
  note --place TEXT --text TEXT --basis lived|visited|researched --source TEXT`)
} else await commands[command]()
