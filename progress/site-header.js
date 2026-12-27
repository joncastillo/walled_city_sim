import './site-header.css'
import './site-transition.js'
import { call, count, make, whoami } from './contributor.js'
import { headerSign } from './helper-sign.js'
import { portrait } from './portrait.js'

const header = document.querySelector('[data-site-header]')
const bar = make('div', 'site-header-bar')
const left = make('div', 'site-header-left')
const identity = make('div', 'site-header-identity')
const home = Object.assign(make('a', 'site-header-title', 'The City of Darkness'), { href: '/' })
const nav = make('nav', 'site-header-nav')
const actions = make('div', 'site-header-actions')
const landing = header.hasAttribute('data-site-home')
nav.setAttribute('aria-label', 'Site navigation')
const links = landing
  ? [['Development Log', '/development_log'], ['Your Contributions', '/progress/contributions.html#contributions']]
  : [['Back', '/'], ['Enter the City', '/play']]
for (const [label, href] of links) {
  const link = Object.assign(make('a', 'plate plate-small header-sign'), { href })
  link.append(make('b', '', label))
  if (href === '/') link.setAttribute('aria-label', 'Back to Main Page')
  nav.append(link)
}
const news = landing ? actions : left
news.setAttribute('data-header-news', '')
left.append(identity)
actions.append(nav)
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
centre.append(sign, meters)
const account = Object.assign(make('a', 'site-header-account link', 'Sign in'), { href: '/progress/contributions.html' })
identity.append(home, account)
bar.append(left, centre, actions)
header.classList.add('site-header', 'site-glass')
header.replaceChildren(bar)

export function showHeaderAccount(person) {
  home.hidden = Boolean(person)
  account.setAttribute('aria-label', person ? 'Your contributions' : 'Sign in to contribute')
  if (!person) {
    account.textContent = 'Sign in'
    sign.hidden = meters.hidden = true
    return
  }
  const nickname = make('span', 'site-header-nickname', person.shown || person.name)
  nickname.title = nickname.textContent
  account.replaceChildren(portrait(person.pic, 28), nickname)
  if (Number.isFinite(person.earned_tokens?.left)) {
    const balance = make('span', 'site-header-balance', count(person.earned_tokens.left))
    balance.title = 'Earned Tokens available'
    account.append(balance)
    account.setAttribute('aria-label', nickname.textContent + ', ' + balance.textContent + ' Earned Tokens available. Your contributions')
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

export function showHeaderHelper(helper) {
  headerSign(sign, helper)
  drawMeters(helper)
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
