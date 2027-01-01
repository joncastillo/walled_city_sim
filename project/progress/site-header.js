import './site-header.css'
import './site-panels.css'
import './iphone.css'
import './site-transition.js'
import { art, call, count, make, post, signOut, whoami } from './contributor.js'
import { headerSign, meterName, usageTools } from './helper-sign.js'
import { bindHelperControls } from './helper-controls.js'
import { portrait } from './portrait.js'
import { crossfade } from './view-transition.js'

const header = document.querySelector('[data-site-header]')
const bar = make('div', 'site-header-bar')
const left = make('div', 'site-header-left')
const home = Object.assign(make('a', 'site-header-title', 'Rebuilding Kowloon Walled City'), { href: '/', title: 'Rebuilding Kowloon Walled City' })
const nav = make('nav', 'site-header-nav')
const actions = make('div', 'site-header-actions')
const landing = header.hasAttribute('data-site-home')
const contribute = document.getElementById('city-contribute')
const workspace = document.getElementById('join-workspace')
const waiting = document.getElementById('tasks-waiting')
nav.setAttribute('aria-label', 'Site navigation')
const links = landing ? [] : [
    ['Back', 'Back', '/', 'm10 6-6 6 6 6M4 12h16'],
    ['Enter the City', 'Enter', '/play', 'M13 4h7v16h-7m-8-8h10m-4-4 4 4-4 4'],
  ]
function navigationIcon(path) {
  return art('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '" /></svg>', 'site-header-nav-icon')
}

for (const [label, short, href, path] of links) {
  if (href === '/' && header.hasAttribute('data-contributors')) continue
  const name = href === '/' ? 'Back to Main Page' : label === 'Shop' ? "Uncle Keung's Provision Shop" : label
  const link = Object.assign(make('a', 'plate plate-small header-sign'), { href, title: name, ariaLabel: name })
  link.append(make('b', 'site-header-long-label', label), navigationIcon(path), make('span', 'site-header-short-label', short))
  nav.append(link)
}
actions.setAttribute('data-header-news', '')

const centre = make('div', 'site-header-helper')
const sign = Object.assign(make('span', 'site-header-helper-icon'), { hidden: true })
const meters = Object.assign(make('span', 'site-header-meters'), { hidden: true })
const controls = Object.assign(make('div', 'site-header-controls'), { hidden: true })
const pause = Object.assign(make('button', 'site-header-control'), { type: 'button' })
const cancel = Object.assign(make('button', 'site-header-control helper-cancel'), { type: 'button' })
function controlIcon(path, classes) {
  return art('<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="' + path + '" /></svg>', classes)
}
const pauseLabel = make('span', 'site-header-short-label', 'Pause')
pause.append(controlIcon('M4 3h2v10H4zm6 0h2v10h-2z', 'pause-icon'), controlIcon('M5 3v10l8-5z', 'resume-icon'), pauseLabel)
cancel.append(controlIcon('M4 4h8v8H4z', 'cancel-icon'), make('span', 'site-header-short-label', 'Stop'))
const trouble = Object.assign(make('output', 'site-header-control-status'), { hidden: true })
controls.append(pause, cancel, trouble)
const readings = make('div', 'site-header-readings')
// One link and one keyboard stop for the hammer and both allowance meters.
const helperStatus = Object.assign(make('a', 'site-header-helper-status'), {
  href: '/progress/contributions#helper', hidden: true,
})
helperStatus.append(sign, meters)
readings.append(helperStatus, controls)
centre.append(readings)
const pending = Object.assign(make('a', 'site-header-pending'), {
  hidden: true, href: header.hasAttribute('data-contributors') ? '#tasks' : '/progress/contributions.html#tasks',
})
const queueLabel = make('span')
pending.append(art('<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7" aria-hidden="true"><rect x="4" y="4" width="16" height="17" rx="3"/><path d="M8 9h8M8 13h6M8 17h4"/><circle cx="19" cy="5" r="3.5" fill="currentColor"/></svg>'), queueLabel)
readings.prepend(pending)
const account = make('div', 'site-header-account')
const signIn = 'Sign up / Log in'
const profile = Object.assign(make('a', 'site-header-profile link', signIn), { href: '/progress/contributions.html' })
const balance = Object.assign(make('a', 'site-header-balance'), {
  href: header.hasAttribute('data-contributors') ? '#shop' : '/progress/shop.html',
  hidden: true,
})
const tokenIcon = art('<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#c89b59"/><circle cx="12" cy="12" r="8.6" fill="none" stroke="#79522f"/><path d="M6 15c2-2 4 2 6 0s4 2 6 0m-11 3c2-1 3 1 5 0s3 1 5 0" stroke="#79522f" fill="none" stroke-linecap="round"/><circle cx="12" cy="9.5" r="2.3" fill="#151515"/></svg>', 'site-header-token-icon')
const tokenCount = make('span', 'site-header-token-count')
const compactTokenCount = make('span', 'site-header-token-compact')
const formatCompactBalance = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 })
balance.append(tokenIcon, tokenCount, compactTokenCount)
const logout = Object.assign(make('button', 'plate plate-small header-sign'), {
  type: 'button', ariaLabel: 'Log out', title: 'Log out', hidden: true,
})
const logoutStatus = Object.assign(make('output', 'site-header-control-status'), { hidden: true })
logout.append(make('b', 'site-header-long-label', 'Log out'), navigationIcon('M10 4H4v16h6m4-12 4 4-4 4m-5-4h9'),
  make('span', 'site-header-short-label', 'Log out'))
logout.onclick = async () => {
  logout.disabled = true
  logoutStatus.hidden = true
  try {
    await signOut()
    location.reload()
  } catch (error) {
    logoutStatus.textContent = error.message
    logoutStatus.hidden = false
    logout.disabled = false
  }
}
account.append(profile, balance)
if (!landing) actions.append(nav)
actions.append(logout, logoutStatus)
left.append(home, account)
bar.append(left, centre, actions)
header.classList.add('site-header', 'site-glass')
header.replaceChildren(bar)

function fitButtons() {
  if (landing || bar.clientWidth <= 576) {
    bar.toggleAttribute('data-compact', true)
    return
  }
  bar.removeAttribute('data-compact')
  const edge = bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight)
  bar.toggleAttribute('data-compact', actions.getBoundingClientRect().right > edge + 0.5)
}

fitButtons()
new ResizeObserver(fitButtons).observe(bar)
new MutationObserver(fitButtons).observe(bar, { childList: true, subtree: true, attributeFilter: ['hidden', 'aria-expanded'] })

let accountRevision = 0, queueOwner, signedIn
balance.setAttribute('aria-haspopup', 'dialog')
balance.onclick = async event => {
  if (!signedIn || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  const { openCredits } = await import('./credit-dialog.js')
  if (signedIn) openCredits(signedIn, balance.href)
}
profile.onclick = async event => {
  if (!signedIn || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  const { openProfile } = await import('./profile-dialog.js')
  if (!signedIn) return
  openProfile(signedIn, saved => {
    showHeaderAccount(saved)
    document.dispatchEvent(new CustomEvent('profile-saved', { detail: saved }))
  })
}

export function showWaiting(total, available = true) {
  const known = Number.isSafeInteger(total) && total >= 0 && Boolean(signedIn)
  pending.hidden = !known || total === 0
  const title = count(total) + (total === 1 ? ' task waiting' : ' tasks waiting')
  pending.ariaLabel = pending.title = title
  queueLabel.textContent = known ? count(total) : ''
  if (waiting) {
    waiting.hidden = pending.hidden
    waiting.textContent = !pending.hidden ? 'Tasks waiting (' + count(total) + ')' : ''
  }
  const tasks = document.getElementById('tasks-tab')
  if (tasks) {
    const number = document.getElementById('task-count')
    number.hidden = pending.hidden
    number.textContent = known ? '(' + count(total) + ')' : ''
    tasks.toggleAttribute('data-available', !pending.hidden && available)
  }
}

export function showHeaderAccount(person) {
  accountRevision++
  signedIn = person
  if (!person || queueOwner !== person.name) showWaiting(null)
  if (workspace) workspace.hidden = !person
  queueOwner = person?.name
  if (contribute) {
    contribute.href = person ? '/progress/contributions.html' : '#help'
    contribute.querySelector('span').textContent = person ? "Contributor's Workspace" : 'Join the Project'
  }
  home.hidden = Boolean(person)
  balance.hidden = !person
  logout.hidden = !person
  if (!person) {
    profile.textContent = signIn
    profile.removeAttribute('aria-label')
    profile.removeAttribute('aria-haspopup')
    helperStatus.hidden = sign.hidden = meters.hidden = controls.hidden = true
    return
  }
  const nickname = make('span', 'site-header-nickname', person.shown || person.name)
  nickname.title = nickname.textContent
  profile.replaceChildren(portrait(person.pic, 28), nickname)
  profile.setAttribute('aria-label', 'Edit profile for ' + nickname.textContent)
  profile.setAttribute('aria-haspopup', 'dialog')
  const tokens = person.earned_tokens?.left, hasBalance = Number.isFinite(tokens)
  const compact = hasBalance && Math.abs(tokens) >= 1e6
  tokenCount.textContent = hasBalance ? count(tokens) : '-'
  compactTokenCount.textContent = compact ? formatCompactBalance.format(tokens) : ''
  balance.toggleAttribute('data-condensed', compact)
  const description = hasBalance ? tokenCount.textContent + (tokens === 1 ? ' Kowloon Credit' : ' Kowloon Credits') : 'Kowloon Credit balance unavailable'
  balance.title = description + '. How to earn credits'
  balance.setAttribute('aria-label', balance.title)
}

function drawMeters(helper) {
  const readings = []
  for (const tool of usageTools(helper)) {
    const name = meterName(helper, tool)
    const left = (helper.limits?.[tool]?.windows || [])
      .map(window => window.resets && Date.parse(window.resets) < Date.now() ? 100 : 100 - window.used)
      .filter(value => Number.isFinite(value))
    const label = make('span', 'site-header-meter')
    label.append(make('span', 'site-header-meter-name', name))
    if (left.length) {
      const percent = Math.max(0, Math.min(100, Math.min(...left)))
      const level = Object.assign(make('meter'), { min: 0, max: 100, value: percent, ariaLabel: name + ' allowance remaining' })
      label.title = name + ': ' + Math.round(percent) + '% of allowance remaining'
      label.append(level, make('span', 'tabular-nums', Math.round(percent) + '%'))
    } else {
      label.title = name + ' has not reported usage yet'
      label.append(make('span', '', 'Pending'))
    }
    readings.push(label)
  }
  meters.hidden = !helper.online || helper.stopping || helper.stopped || !readings.length
  meters.replaceChildren(...readings)
}

async function refreshHelper(animate = false) {
  const revision = accountRevision
  const view = await call('queue').catch(error => {
    if (revision === accountRevision) showWaiting(null)
    throw error
  })
  const draw = () => {
    if (revision !== accountRevision || balance.hidden) return
    showWaiting(view.pending_reviews)
    showHeaderHelper({ ...view.helper, limit: view.limited?.find(one => one.yours) })
  }
  if (animate) await crossfade(draw)
  else draw()
}

async function changeFromHeader(path, body) {
  trouble.hidden = true
  try {
    await post(path, body)
    await refreshHelper(true)
  } catch (error) {
    trouble.textContent = error.message
    trouble.hidden = false
  }
}

export function showHeaderHelper(helper, change = changeFromHeader) {
  if (balance.hidden) return
  headerSign(sign, helper)
  drawMeters(helper)
  helperStatus.hidden = sign.hidden && meters.hidden
  helperStatus.ariaLabel = ['Open your helper', sign.hidden ? '' : sign.title,
    ...Array.from(meters.children, meter => meters.hidden ? '' : meter.title)].filter(Boolean).join('. ')
  pauseLabel.textContent = bindHelperControls(helper, controls, pause, cancel, change, { iconOnly: true })
  pause.toggleAttribute('data-paused', Boolean(helper.paused))
}

// The shop shares this poll with the header. Discard a read that predates a purchase.
export function watchHeaderAccount(update = showHeaderAccount, failed = () => {}) {
  const refresh = async () => {
    const revision = accountRevision
    try {
      const person = await whoami()
      if (revision !== accountRevision) return
      update(person)
      if (person) await refreshHelper().catch(() => {})
    } catch (error) { if (revision === accountRevision) failed(error) }
  }
  refresh()
  setInterval(refresh, 30000)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
  addEventListener('pageshow', event => { if (event.persisted) refresh() })
}

if (!header.matches('[data-contributors], [data-shop]')) watchHeaderAccount()
