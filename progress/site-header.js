import './site-header.css'
import { call, count, make, post, whoami } from './contributor.js'
import { headerSign } from './helper-sign.js'
import { portrait } from './portrait.js'

const header = document.querySelector('[data-site-header]')
const bar = make('div', 'site-header-bar')
const left = make('div', 'site-header-left')
const identity = make('div', 'site-header-identity')
const home = Object.assign(make('a', 'site-header-title', 'The City of Darkness'), { href: '/' })
const nav = make('nav', 'site-header-nav')
nav.setAttribute('aria-label', 'Site navigation')
nav.setAttribute('data-header-nav', '')
const links = [
  ['Progress', '/progress/'], ['Your contributions', '/progress/contributions.html'],
  ['Ways to help', '/#help'], ['Enter the City', '/play'],
]
if (!header.hasAttribute('data-site-home')) links.unshift(['Back to Main Page', '/'])
for (const [label, href] of links) {
  const link = Object.assign(make('a', 'plate plate-small header-sign'), { href })
  link.append(make('b', '', label))
  if (location.pathname === href) link.setAttribute('aria-current', 'page')
  nav.append(link)
}
left.append(identity, nav)
if (header.hasAttribute('data-edition')) {
  const edition = make('span', 'hidden text-sm text-muted sm:inline')
  edition.id = 'edition'
  left.append(edition)
}

const centre = make('div', 'site-header-helper')
const sign = Object.assign(make('a', 'inline-flex items-center gap-2 text-sm text-muted'), {
  href: '/progress/contributions.html#helper', hidden: true,
})
const meters = Object.assign(make('div', 'site-header-meters'), { hidden: true })
const controls = Object.assign(make('div', 'inline-flex items-center gap-2'), { hidden: true })
const pause = Object.assign(make('button', 'ghost min-h-9 px-3 text-sm', 'Pause'), { type: 'button' })
const stop = Object.assign(make('button', 'ghost min-h-9 px-3 text-sm', 'Stop'), { type: 'button', hidden: true })
const status = make('span', 'sr-only')
status.setAttribute('role', 'status')
controls.append(pause, stop)
centre.append(sign, meters, controls, status)
const account = Object.assign(make('a', 'site-header-account link', 'Sign in'), { href: '/progress/contributions.html' })
identity.append(home, account)
bar.append(left, centre)
header.classList.add('site-header', 'site-glass')
header.replaceChildren(bar)

export function showHeaderAccount(person) {
  home.hidden = Boolean(person)
  account.setAttribute('aria-label', person ? 'Your contributions' : 'Sign in to contribute')
  if (!person) {
    account.textContent = 'Sign in'
    sign.hidden = controls.hidden = meters.hidden = true
    return
  }
  const nickname = make('span', 'site-header-nickname', person.shown || person.name)
  nickname.title = nickname.textContent
  account.replaceChildren(portrait(person.pic, 28), nickname)
  if (Number.isFinite(person.earned_tokens?.left)) {
    const balance = make('span', 'site-header-balance', count(person.earned_tokens.left) + ' Earned Tokens')
    balance.title = 'Spendable contributor tokens'
    account.append(balance)
    account.setAttribute('aria-label', nickname.textContent + ', ' + balance.textContent + ' available. Your contributions')
  }
}

function drawMeters(helper) {
  const readings = []
  for (const [tool, name] of [['claude', 'Claude'], ['codex', 'Codex']]) {
    const left = (helper.limits?.[tool]?.windows || [])
      .map(window => window.resets && Date.parse(window.resets) < Date.now() ? 100 : 100 - window.used)
      .filter(value => Number.isFinite(value))
    if (!left.length) continue
    const percent = Math.max(0, Math.min(100, Math.min(...left)))
    const label = make('span', 'site-header-meter', name)
    const level = Object.assign(make('meter'), { min: 0, max: 100, value: percent, ariaLabel: name + ' allowance remaining' })
    label.title = name + ': ' + Math.round(percent) + '% of allowance remaining'
    label.append(level, make('span', 'tabular-nums', Math.round(percent) + '%'))
    readings.push(label)
  }
  meters.hidden = !helper.online || !readings.length
  meters.replaceChildren(...readings)
}

async function refreshHelper() {
  const view = await call('queue')
  showHeaderHelper({ ...view.helper, limit: view.limited?.find(one => one.yours) })
}

async function changeHelper(path, body) {
  try {
    await post(path, body)
    await refreshHelper()
    status.textContent = path === 'cancel' ? 'Task stopped and helper paused.' : body.paused ? 'Helper paused.' : 'Helper resumed.'
  } catch (error) {
    status.classList.remove('sr-only')
    status.textContent = error.message
  }
}

export function showHeaderHelper(helper, change = changeHelper) {
  headerSign(sign, helper)
  drawMeters(helper)
  controls.hidden = !helper.online
  pause.textContent = helper.paused ? 'Resume' : 'Pause'
  pause.onclick = () => change('helper', { paused: !helper.paused })
  stop.hidden = !helper.doing
  stop.onclick = () => {
    if (confirm('Stop this task? Its unfinished work is handed back and earns no tokens.')) change('cancel', {})
  }
}

if (!header.hasAttribute('data-contributors')) {
  const refresh = async () => {
    try {
      const person = await whoami()
      showHeaderAccount(person)
      if (person) await refreshHelper()
    } catch { /* The next poll retries. */ }
  }
  refresh()
  setInterval(refresh, 30000)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
}
