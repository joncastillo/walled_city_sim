import './site-header.css'
import './site-panels.css'
import './site-transition.js'
import { art, call, count, make, whoami } from './contributor.js'
import { headerSign } from './helper-sign.js'
import { portrait } from './portrait.js'

const header = document.querySelector('[data-site-header]')
const bar = make('div', 'site-header-bar')
const left = make('div', 'site-header-left')
const home = Object.assign(make('a', 'site-header-title', 'The City of Darkness'), { href: '/', title: 'The City of Darkness' })
const nav = make('nav', 'site-header-nav')
const actions = make('div', 'site-header-actions')
const landing = header.hasAttribute('data-site-home')
nav.setAttribute('aria-label', 'Site navigation')
const links = landing
  ? [
    ['Progress', '/development_log', 'M5 4h14v16H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm2 0v16m3-11h5m-5 4h5'],
    ['Your Contributions', '/progress/contributions.html#contributions', 'M4 4h16v16H4zM8 9h8m-8 4h3m2 2 2 2 3-4'],
  ]
  : [
    ['Back', '/', 'm10 6-6 6 6 6M4 12h16'],
    ['Enter the City', '/play', 'M13 4h7v16h-7m-8-8h10m-4-4 4 4-4 4'],
  ]
for (const [label, href, path] of links) {
  const name = href === '/' ? 'Back to Main Page' : label
  const link = Object.assign(make('a', 'plate plate-small header-sign'), { href, title: name, ariaLabel: name })
  const icon = art('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '" /></svg>', 'site-header-nav-icon')
  link.append(make('b', '', label), icon)
  nav.append(link)
}
actions.setAttribute('data-header-news', '')
actions.append(nav)

const centre = make('div', 'site-header-helper')
const sign = Object.assign(make('a', 'inline-flex items-center gap-2 text-sm text-muted'), {
  href: '/progress/contributions.html#helper', hidden: true,
})
const meters = Object.assign(make('div', 'site-header-meters'), { hidden: true })
const readings = make('div', 'site-header-readings')
readings.append(sign, meters)
centre.append(readings)
const account = make('div', 'site-header-account')
const profile = Object.assign(make('a', 'site-header-profile link', 'Sign in'), { href: '/progress/contributions.html' })
const balance = Object.assign(make('a', 'site-header-balance'), {
  href: '/progress/contributions.html#avatars',
  title: 'Contributor Tokens are coupons you can redeem on Your Contributions. Open avatar selection.',
  hidden: true,
})
const tokenIcon = make('span', 'site-header-token-icon')
tokenIcon.setAttribute('aria-hidden', 'true')
const tokenCount = make('span', 'site-header-token-count')
const tokenArrow = make('span', 'site-header-token-arrow', '>')
tokenArrow.setAttribute('aria-hidden', 'true')
balance.append(tokenIcon, tokenCount, tokenArrow)
account.append(profile, balance)
left.append(home, account)
bar.append(left, centre, actions)
header.classList.add('site-header', 'site-glass')
header.replaceChildren(bar)

function fitButtons() {
  bar.removeAttribute('data-compact')
  const edge = bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight)
  bar.toggleAttribute('data-compact', actions.getBoundingClientRect().right > edge + 0.5)
}

fitButtons()
new ResizeObserver(fitButtons).observe(bar)
new MutationObserver(fitButtons).observe(bar, { childList: true, subtree: true, attributeFilter: ['hidden', 'aria-expanded'] })

export function showHeaderAccount(person) {
  home.hidden = Boolean(person)
  balance.hidden = !person
  if (!person) {
    profile.textContent = 'Sign in'
    profile.setAttribute('aria-label', 'Sign in to contribute')
    sign.hidden = meters.hidden = true
    return
  }
  const nickname = make('span', 'site-header-nickname', person.shown || person.name)
  nickname.title = nickname.textContent
  profile.replaceChildren(portrait(person.pic, 28), nickname)
  profile.setAttribute('aria-label', nickname.textContent + '. Your contributions')
  const hasBalance = Number.isFinite(person.earned_tokens?.left)
  tokenCount.textContent = hasBalance ? count(person.earned_tokens.left) : '-'
  const description = hasBalance ? tokenCount.textContent + ' Contributor Tokens' : 'Contributor Token balance unavailable'
  balance.setAttribute('aria-label', description + '. Open avatar selection.')
}

function drawMeters(helper) {
  const readings = []
  for (const [tool, name] of [['claude', 'Claude'], ['codex', 'Codex']]) {
    const left = (helper.limits?.[tool]?.windows || [])
      .map(window => window.resets && Date.parse(window.resets) < Date.now() ? 100 : 100 - window.used)
      .filter(value => Number.isFinite(value))
    if (!left.length) continue
    const percent = Math.max(0, Math.min(100, Math.min(...left)))
    const label = make('span', 'site-header-meter')
    const level = Object.assign(make('meter'), { min: 0, max: 100, value: percent, ariaLabel: name + ' allowance remaining' })
    label.title = name + ': ' + Math.round(percent) + '% of allowance remaining'
    label.append(make('span', 'site-header-meter-name', name), level, make('span', 'tabular-nums', Math.round(percent) + '%'))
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
