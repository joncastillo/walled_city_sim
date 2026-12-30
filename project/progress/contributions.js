// The signed-in person's own page: what they sent, pictures of the improvement, and tokens by UTC day.
// See docs/contributors.md.
import { $, afterGoogle, call, count, make, money, post, signInBox } from './contributor.js'
import { stored } from './portrait.js'
import { drawCharts } from './stats.js'
import { dashboard, referenceCard, zoom } from './dashboard.js'
import { showHeaderAccount } from './site-header.js'
import { scrollPanel } from './scroll-panel.js'
import { preparePopup } from './popup.js'
import { workspaceTabs } from './workspace-tabs.js'
import { crossfade } from './view-transition.js'
import { wholeRating } from '../../tools/workflow/rating.js'

for (const dialog of document.querySelectorAll('dialog[data-title]')) preparePopup(dialog)
for (const panel of document.querySelectorAll('[data-scroll-panel]')) scrollPanel(panel)

const say = text => { $('status').textContent = text }
const dollars = usd => 'US$' + Number(usd).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const STATES = { pending: ['Waiting for review', 'text-amber'], accepted: ['Accepted', 'text-ivory'], rejected: ['Not used', 'text-muted'] }

const frame = 'aspect-[8/5] w-full rounded border border-line bg-panel'
const hoverPreview = make('div', 'pointer-events-none fixed inset-auto m-0 overflow-hidden rounded border border-line bg-panel shadow-lg')
hoverPreview.setAttribute('popover', 'manual')
hoverPreview.setAttribute('aria-hidden', 'true')
document.body.append(hoverPreview)

function previewImage(button, src) {
  if (!hoverPreview.showPopover || !matchMedia('(hover: hover)').matches) return
  const bounds = button.getBoundingClientRect(), width = Math.min(400, innerWidth - 24)
  const left = Math.max(12, Math.min(bounds.left, innerWidth - width - 12))
  const height = width * 5 / 8
  const top = bounds.top - height - 8 >= 12 ? bounds.top - height - 8 : Math.min(bounds.bottom + 8, innerHeight - height - 12)
  Object.assign(hoverPreview.style, { left: left + 'px', top: Math.max(12, top) + 'px', width: width + 'px' })
  hoverPreview.replaceChildren(Object.assign(make('img', 'block aspect-[8/5] w-full object-contain'), { src, alt: '' }))
  hoverPreview.showPopover()
}

function picture(label, value, score = null, noUpdate = false, scored = false) {
  const figure = make('figure', 'min-w-0'), caption = make('figcaption', 'mt-1 text-sm text-ivory', label)
  const src = stored(value) ? '/api/contribute/file/' + value : /^[0-9a-f]{64}$/.test(value || '') ? '/api/contribute/shot/' + value
    : typeof value === 'string' && /^(https:\/\/|\/(?![\/\\]))/.test(value) ? value : ''
  const placeholder = words => make('div', frame + ' grid place-items-center p-2 text-center text-xs text-muted', words)
  if (src) {
    const button = Object.assign(make('button', 'block w-full cursor-zoom-in'), { type: 'button', ariaLabel: 'Enlarge ' + label })
    button.onpointerenter = event => { if (event.pointerType === 'mouse') previewImage(button, src) }
    button.onpointerleave = () => hoverPreview.hidePopover?.()
    button.onclick = () => { hoverPreview.hidePopover?.(); zoom(src, label) }
    const image = make('img', frame + ' block object-contain')
    image.onerror = () => { hoverPreview.hidePopover?.(); button.replaceWith(placeholder('Screenshot could not be loaded')) }
    Object.assign(image, { alt: '', loading: 'lazy', src })
    button.append(image)
    figure.append(button)
  } else figure.append(placeholder('No screenshot saved'))
  if (scored) {
    const rating = wholeRating(score)
    const grade = rating == null ? 'Not scored yet' : rating + '%'
    const tone = score == null || noUpdate ? 'text-muted' : 'text-[#e9bf79]'
    caption.append(make('span', 'block text-xs tabular-nums ' + tone, grade))
  }
  figure.append(caption)
  return figure
}

function changeNotes(text) {
  const notes = make('details', 'm-0 overflow-visible')
  const icon = Object.assign(make('summary', 'grid size-11 list-none place-items-center rounded border border-line text-base hover:bg-panel', 'i'),
    { ariaLabel: 'Change notes', title: 'Change notes' })
  let pinned = false
  notes.onpointerenter = event => { if (event.pointerType === 'mouse') notes.open = true }
  notes.onpointerleave = () => { if (!pinned) notes.open = false }
  icon.onclick = event => { event.preventDefault(); pinned = !pinned; notes.open = pinned }
  notes.append(icon, make('p', 'mt-2 max-w-none whitespace-pre-wrap break-words text-sm', text))
  return notes
}

// What the agent that checked a report found.
const CHECKED = { fixed: 'An AI agent checked this and sent a fix. The fix waits for review.', right: 'An AI agent checked this and found it right. The work is queued.',
  wrong: 'An AI agent checked this against the project sources and found it mistaken.', unsure: 'An AI agent could not tell. A person will look at it.' }

// One line for each thing sent. A click opens it to show the details and pictures.
function card(item) {
  const box = Object.assign(make('details'), { id: 'sent-' + item.id })
  const [state, tone] = item.no_update
    ? [item.outcome === 'no-update' ? 'Review complete' : 'Earlier version retained', 'text-muted']
    : STATES[item.state] || [item.state, 'text-muted']
  const note = { moment: 'Scene idea for ', narration: 'Narration for ' }[item.category] || 'Report on '
  const what = { decision: 'Reviewed ' + (item.title || 'a draft'), token: item.title || 'Agent task', photo: (item.private ? 'Private reference photo' : 'Reference photo') + (item.anonymize ? '' : ', faces may be used for the scene'),
    comment: 'Comment on ' + item.place, note: note + item.place, money: money(item.cents) + ' toward servers' }[item.kind]
  const head = make('summary', 'cursor-pointer px-4 py-2 text-amber hover:bg-panel', item.at.slice(0, 10) + ' - ' + what)
  head.append(make('span', 'ml-3 text-sm ' + tone, state))
  if (item.kind === 'token') head.append(make('span', 'ml-3 text-sm text-muted tabular-nums', count(item.tokens) + ' AI tokens'))
  if (item.interactive_bonus) head.append(make('span', 'ml-3 text-sm text-amber', '+' + count(item.interactive_bonus) + ' Kowloon Credits for your review'))
  box.dataset.search = [head.textContent, item.model, item.text].filter(Boolean).join(' ').toLowerCase()
  box.append(head)
  box.ontoggle = () => {
    if (!box.open) return
    box.ontoggle = null
    box.append(workDetail(item))
  }
  return box
}

function workDetail(item) {
  const body = make('div', 'border-t border-line p-4')
  const token = item.kind === 'token', result = item.current || item.completed
  const shots = []
  if (token) {
    if (item.no_update) {
      const explanation = item.outcome === 'no-update'
        ? 'Your review counts as a contribution. The project kept the earlier version.'
        : 'The project kept the earlier version. Your submission and any review feedback are saved here.'
      body.append(make('p', 'mt-0 mb-3 text-sm text-muted', explanation))
    }
    if (item.previous) shots.push(picture('Original', item.previous, item.before_score, false, true))
    if (result) shots.push(picture('Your result', result, item.result_score, item.no_update, true))
    else if (['rendering', 'motion', 'characters', 'map'].includes(item.task_kind)) {
      body.append(make('p', 'mt-0 mb-3 text-sm text-muted', 'The helper submitted this attempt without a screenshot.'))
    }
    if (item.current && item.completed && item.completed !== item.current) shots.push(picture('Final', item.completed))
  } else if (item.image) {
    shots.push(picture(item.private ? 'Reference photo (Privately owned)' : 'Photo', item.image))
    if (item.kind === 'photo' && item.private && stored(item.image)) {
      body.append(Object.assign(make('a', 'link mb-2 inline-block text-sm', 'Download your private reference'), {
        href: '/api/contribute/file/' + item.image, download: '',
      }))
    }
  }
  if (shots.length) {
    const grid = make('div', 'mb-3 grid grid-cols-2 gap-3 sm:justify-start sm:grid-cols-[repeat(auto-fit,minmax(0,9rem))]')
    grid.append(...shots)
    body.append(grid)
  }
  if (token) {
    const usage = make('p', 'mt-0 text-sm', count(item.tokens) + ' AI tokens with ' + item.model)
    if (item.cost) usage.append(make('span', 'block text-xs text-muted', 'About ' + dollars(item.cost) + ' in equivalent API costs (estimate only)'))
    body.append(usage)
    if (item.text) body.append(changeNotes(item.text))
  }
  // A fix that was accepted is in the game. The agent's own words follow when it left any.
  const checked = item.triage === 'fixed' && item.state === 'accepted' ? 'An AI agent checked this and fixed it.' : CHECKED[item.triage]
  if (checked) body.append(make('p', 'mt-0 text-sm text-muted', checked + (item.triage_note ? ' It said: ' + item.triage_note : '')))
  // The verdict with its evidence: what was checked, who read the work, and the commit it went into the game with.
  if (item.review_note) {
    const why = item.state === 'accepted' ? 'Why it was accepted' : item.state === 'rejected' ? 'Review feedback. The task is open for another attempt.' : 'Why it still waits'
    body.append(make('h4', 'text-sm font-semibold text-ivory', why), make('p', 'mt-1 max-w-none whitespace-pre-wrap break-words text-sm', item.review_note))
  }
  if (item.commit_sha) {
    const change = Object.assign(make('a', 'link mt-2 inline-block text-sm', 'See the change on GitHub'), { href: 'https://github.com/joncastillo/walled_city_sim/commit/' + item.commit_sha, target: '_blank', rel: 'noopener' })
    body.append(change)
  }
  if (!token && item.text) body.append(make('p', 'whitespace-pre-wrap break-words', item.text))
  if (!body.children.length) body.append(make('p', 'mt-0 text-sm text-muted', 'Nothing more to show.'))
  return body
}

let profile, workLoaded = false, workOffset = 0, workReading = false, statsReading = false, statsReady = false

function filterWork() {
  const words = $('work-filter').value.trim().toLowerCase().match(/\S+/g) || []
  const cards = [...$('work').children]
  for (const box of cards) box.hidden = !words.every(word => box.dataset.search.includes(word))
  $('work-hint').textContent = !cards.length ? 'Nothing sent yet.'
    : cards.every(box => box.hidden) ? 'No loaded contributions match. Try another search or load older entries.' : ''
}

async function loadWork(reset) {
  if (!profile || workReading) return
  const name = profile.name
  workReading = $('work-refresh').disabled = $('work-more').disabled = true
  $('work-hint').textContent = 'Loading contributions...'
  try {
    const { work, more } = await call('mine/work?from=' + (reset ? 0 : workOffset))
    if (profile?.name !== name) return
    const list = $('work')
    if (reset) {
      list.replaceChildren()
      $('work-scroll').scrollTop = 0
      workOffset = 0
    }
    list.append(...work.filter(item => !$('sent-' + item.id)).map(card))
    workOffset += work.length
    workLoaded = true
    $('work-more').hidden = !more
    filterWork()
  } catch (error) {
    if (profile?.name === name) $('work-hint').textContent = error.message
  } finally {
    workReading = $('work-refresh').disabled = $('work-more').disabled = false
  }
}

$('work-filter').oninput = () => { if (workLoaded) filterWork() }
$('work-refresh').onclick = () => loadWork(true)
$('work-more').onclick = () => loadWork(false)

const communityFilter = $('community-filter')
let communityParams = new URLSearchParams()
const clearCommunity = $('community-clear')
let communityRequest, communityLoaded = false, communityOffset = 0

function communityGeneration(generation) {
  const block = make('article', 'w-[min(23rem,100%)] shrink-0 rounded border border-line bg-ink p-2')
  block.append(make('div', 'grid grid-cols-2 gap-2'))
  block.firstChild.append(picture('Before', generation.before, generation.before_score, false, true),
    picture('Result', generation.after, generation.score, generation.not_kept, true))
  block.append(make('div', 'mt-2 break-words text-sm text-ivory', generation.username),
    make('div', 'text-xs text-muted', [generation.at.slice(0, 10), generation.model, generation.not_kept ? 'Earlier version retained' : null].filter(Boolean).join(' / ')))
  if (generation.details) {
    const detail = make('details', 'mt-2')
    detail.append(make('summary', 'cursor-pointer text-sm text-amber', 'Helper response'),
      make('p', 'mt-1 max-w-none whitespace-pre-wrap break-words text-sm', generation.details))
    block.append(detail)
  }
  return block
}

function communityCard(item) {
  const card = make('article', 'min-w-0 rounded border border-line p-3')
  const title = make('h3', 'font-display text-xl break-words', item.title)
  card.append(title, make('p', 'mt-1 text-sm text-muted', 'Location: ' + (item.place || 'Unrecorded')))
  const usernames = [...new Set(item.generations.map(generation => generation.username).filter(Boolean))]
  if (usernames.length) {
    const credit = make('p', 'mt-1 break-words text-sm text-ivory', (item.earlier ? 'Recent work by ' : 'Worked on by ') + usernames.join(', '))
    card.append(credit)
  }
  const details = make('details', 'mt-1 text-sm')
  details.append(make('summary', 'cursor-pointer text-amber', 'Object metadata'),
    make('p', 'mt-1 max-w-none break-words', [item.kind, item.status, item.key].filter(Boolean).join(' / ')))
  if (item.metadata) details.append(make('p', 'mt-1 max-w-none break-words', item.metadata))
  card.append(details)

  const layout = make('div', 'mt-3 grid min-w-0 gap-3 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]')
  const references = make('section', 'min-w-0')
  references.append(make('h4', 'text-sm font-semibold text-ivory', 'Reference photos'))
  const photos = make('div', 'mt-2 flex gap-2 overflow-x-auto pb-1')
  photos.append(...item.references.map(referenceCard))
  for (let i = 0; i < item.private_references; i++) {
    photos.append(make('div', 'grid aspect-[4/3] w-36 shrink-0 place-items-center rounded border border-line bg-ink p-2 text-sm text-muted', 'Privately owned'))
  }
  if (photos.children.length) references.append(photos)
  else references.append(make('p', 'mt-1 text-sm text-muted', 'No reference photo on record.'))
  const revisions = make('section', 'min-w-0')
  revisions.append(make('h4', 'text-sm font-semibold text-ivory', 'Generations'))
  const strip = make('div', 'mt-2 flex items-start gap-2 overflow-x-auto pb-2')
  strip.append(...item.generations.map(communityGeneration))
  revisions.append(strip)

  if (item.earlier) {
    const earlier = Object.assign(make('button', 'ghost mt-2', 'Get earlier generations'), { type: 'button' })
    const status = make('p', 'mt-1 text-sm text-muted')
    status.setAttribute('role', 'status')
    earlier.onclick = async () => {
      earlier.disabled = true
      status.textContent = ''
      try {
        const search = new URLSearchParams({ object: item.key, from: String(strip.children.length) })
        const { generations, more } = await call('community/history?' + search)
        strip.append(...generations.map(communityGeneration))
        earlier.hidden = !more
      } catch (error) { status.textContent = error.message }
      finally { earlier.disabled = false }
    }
    revisions.append(earlier, status)
  }
  layout.append(references, revisions)
  card.append(layout)
  return card
}

async function loadCommunity(reset) {
  if (!profile || (!reset && communityRequest)) return
  if (reset) {
    communityRequest?.abort()
    communityOffset = 0
  }
  const request = communityRequest = new AbortController()
  const name = profile.name, status = $('community-status'), moreButton = $('community-more'), list = $('community-rows')
  const params = new URLSearchParams(communityParams)
  params.set('from', String(communityOffset))
  moreButton.disabled = true
  if (reset) {
    list.replaceChildren()
    $('community-scroll').scrollTop = 0
  }
  status.textContent = 'Loading reviewed contributions...'
  try {
    const { rows, more, limit } = await call('community?' + params, { signal: request.signal })
    if (request.signal.aborted || profile?.name !== name) return
    list.append(...rows.map(communityCard))
    communityOffset += rows.length
    communityLoaded = true
    moreButton.textContent = 'Get ' + limit + ' more'
    moreButton.hidden = !more
    status.textContent = communityOffset ? 'Showing ' + communityOffset + ' objects' : 'No contributions match these filters.'
  } catch (error) {
    if (!request.signal.aborted && profile?.name === name) status.textContent = error.message
  } finally {
    if (communityRequest === request) { communityRequest = undefined; moreButton.disabled = false }
  }
}

function closeCommunityFilter(menu) {
  menu.open = false
  menu.querySelector('summary').focus()
}

for (const menu of communityFilter.querySelectorAll('details')) {
  const form = menu.querySelector('form')
  const input = form.querySelector('input')
  form.onsubmit = event => {
    event.preventDefault()
    const value = input.value.trim()
    if (value && value !== input.defaultValue) communityParams.set(input.name, value)
    else communityParams.delete(input.name)
    menu.toggleAttribute('data-filtered', communityParams.has(input.name))
    clearCommunity.disabled = !communityParams.size
    closeCommunityFilter(menu)
    void loadCommunity(true)
  }
  menu.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !menu.open) return
    event.stopPropagation()
    closeCommunityFilter(menu)
  })
}

clearCommunity.onclick = () => {
  communityParams = new URLSearchParams()
  for (const menu of communityFilter.querySelectorAll('details')) {
    menu.querySelector('form').reset()
    menu.removeAttribute('data-filtered')
    menu.open = false
  }
  clearCommunity.disabled = true
  communityFilter.querySelector('summary').focus()
  void loadCommunity(true)
}
$('community-more').onclick = () => loadCommunity(false)

function draw(data) {
  showHeaderAccount(data)
  profile = data
}

function drawStats(data) {
  drawCharts($('charts'), data)
  const has = data.hardware
  $('computer').textContent = has.os ? has.os + ', ' + has.cores + ' cores, ' + has.ram + ' GB memory, ' + (has.gpu ? has.gpu + ' with ' + has.vram + ' GB' : 'no NVIDIA graphics card') +
    ', ' + has.disk + ' GB free disk. Programs: ' + (has.programs.join(', ') || 'none') + '. Tasks that need more are not handed to you.'
    : 'Shown once the helper has taken its first task.'
}

async function loadStats() {
  if (!profile || statsReading || statsReady) return
  const name = profile.name
  statsReading = true
  try {
    const data = await call('mine?summary=1')
    if (profile?.name === name) { drawStats(data); statsReady = true }
  } catch (error) {
    if (profile?.name === name) say(error.message)
  } finally { statsReading = false }
}

$('open-info').onclick = () => {
  $('computer-details').showModal()
  loadStats()
}

let started = false
// Old bookmarks still open the shop, including when signed out.
function openAvatarLink() {
  if (location.hash !== '#avatars') return false
  location.replace('/progress/shop.html')
  return true
}

// Return only to a fixed local route requested in this tab, including Google's name step.
function enterCity() {
  const explicit = location.hash === '#enter-city'
  try {
    const start = Number(sessionStorage.getItem('city-google'))
    sessionStorage.removeItem('city-google')
    return explicit || (Date.now() - start < 15 * 60 * 1000 &&
      ['', '#choose-name', '#google=failed', '#google=off'].includes(location.hash))
  } catch { return explicit }
}
const visiting = enterCity()
$('signin').addEventListener('click', event => {
  if (!visiting || !event.target.closest('a[href="/api/contribute/account/google"]')) return
  try {
    sessionStorage.removeItem('shop-google')
    sessionStorage.setItem('city-google', String(Date.now()))
  } catch { /* The signed-in contributor can still open the game from the header. */ }
})

// Google returns to this page. Only a sign-in begun in the shop returns there.
function returningToShop() {
  try {
    const began = Number(sessionStorage.getItem('shop-google'))
    sessionStorage.removeItem('shop-google')
    return Date.now() - began < 15 * 60 * 1000 && !location.hash
  } catch { return false }
}

async function load(newAccount = false) {
  let data = null
  try { data = await call('me') } catch (error) { if (error.status !== 401) say(error.message) }
  if (profile?.name !== data?.name) {
    workLoaded = statsReady = false
    workOffset = 0
    for (const id of ['work', 'charts', 'computer', 'work-hint']) $(id).replaceChildren()
    $('work-more').hidden = true
    $('work-filter').value = ''
    $('computer-details').close()
    communityRequest?.abort()
    communityRequest = undefined
    communityLoaded = false
    communityOffset = 0
    $('community-rows').replaceChildren()
    $('community-more').hidden = true
  }
  if (visiting && data) {
    location.replace('/play')
    return
  }
  $('enter-city').hidden = !visiting
  $('intro').hidden = visiting || Boolean(data)
  $('signin').hidden = Boolean(data)
  $('mine').hidden = !data
  if (data && returningToShop()) {
    location.replace('/progress/shop.html' + (newAccount === true ? '#welcome' : ''))
    return
  }
  if (data) {
    draw(data)
    if (newAccount === true && data.earned_tokens?.welcome) {
      say('Welcome! You have ' + data.earned_tokens.welcome + " Kowloon Credits to spend at Uncle Keung's Provision Shop.")
    }
  } else { profile = null; showHeaderAccount(null) }
  // The dashboard starts once, the first time the person is known to be signed in.
  if (data && !started) {
    started = true
    await dashboard(say)
  }
  if (data) tabs()
  else if (!afterGoogle($('signin'), load, say)) signInBox($('signin'), load, say)
}

document.addEventListener('profile-saved', event => { profile = event.detail })

// The steps differ by computer. Windows has a starter to double-click: it fetches the newest helper and asks for the
// key, so the page shows the key alone and nobody types a command. A Mac or Linux takes one line in Terminal that
// fetches the newest helper into the folder kowloon-helper and starts it with the key.
const platform = navigator.userAgentData?.platform || navigator.platform || navigator.userAgent
let system = /win/i.test(platform) ? 'win' : /linux/i.test(platform) ? 'linux' : 'mac', key = ''
const selectSystem = workspaceTabs($('setup-tabs'), mode => { system = mode; steps() })
function steps() {
  selectSystem(system)
  $('setup-steps').setAttribute('aria-labelledby', system + '-tab')
  for (const part of document.querySelectorAll('[data-os]')) {
    const inactive = !part.dataset.os.split(' ').includes(system)
    if (part.closest('.setup-copy')) part.inert = inactive
    else part.hidden = inactive
  }
  const line = 'mkdir -p ~/kowloon-helper && cd ~/kowloon-helper && curl -fsSL ' + location.origin + '/contribute.py -o contribute.py && python3 contribute.py start --key '
  if (key) $('shown-key').value = system === 'win' ? key : line + key
  $('copy-key').textContent = 'Copy'
}
steps()
const guide = $('guide-dialog'), movie = guide.querySelector('iframe')
$('open-guide').onclick = () => {
  movie.src = '/progress/how-to-help.html?inside=workspace'
  guide.showModal()
}
guide.onclose = () => movie.removeAttribute('src')
$('show-steps').onclick = () => $('setup-dialog').showModal()
$('make-key').onclick = async () => {
  $('make-key').disabled = true
  $('key-status').textContent = ''
  try {
    const made = await post('key', {})
    key = made.key
    steps()
    $('key-reminder').hidden = $('shown-key').hidden = $('copy-key').hidden = false
  } catch (error) { $('key-status').textContent = error.message }
  finally { $('make-key').disabled = false }
}
$('copy-key').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('shown-key').value)
    $('copy-key').textContent = 'Copied'
    $('key-status').textContent = ''
  } catch {
    $('shown-key').select()
    $('key-status').textContent = 'Copy the selected text using your device menu.'
  }
}

// The address names the open tab so a link can open it and Back returns to the previous tab.
const TABS = ['helper', 'tasks', 'contributions', 'shop']
const statsWindow = $('stats-dialog')
const isStats = page => page === 'leaderboard' || page === 'stats'
$('stats-tab').onclick = () => { location.hash = 'stats' }
statsWindow.onclose = () => {
  if (isStats(location.hash.slice(1))) history.replaceState(null, '', '#helper')
}
const selectStats = workspaceTabs($('stats-tabs'), mode => { location.hash = mode })
const selectWork = workspaceTabs($('work-tabs'), mode => { location.hash = mode })
const selectTab = workspaceTabs($('tabs'), mode => { location.hash = mode })
function showTasks(showing) {
  const access = showing === 'helper' && $('helper').dataset.mode === 'manual'
  $('browse-tasks').hidden = !access
  if (!access && $('task-picker').open) $('task-picker').close()
}

async function loadShop() {
  try {
    const shop = await import('./workspace-shop.js')
    await shop.openShop(profile)
  } catch {
    const message = make('p', '', 'The shop could not load.')
    const retry = Object.assign(make('button', 'ghost', 'Try again'), { type: 'button', onclick: loadShop })
    $('shop-panel').replaceChildren(message, retry)
  }
}

function tabs() {
  const requested = location.hash.slice(1)
  if (requested === 'settings' && profile && !$('open-settings').disabled) {
    history.replaceState(null, '', '#helper')
    $('open-settings').click()
  }
  const active = requested === 'community' ? 'contributions' : requested
  const showing = TABS.includes(active) ? active : TABS[0]
  $('helper').hidden = showing !== 'helper'
  for (const panel of document.querySelectorAll('[data-tab]')) panel.hidden = panel.dataset.tab !== showing
  showTasks(showing)
  selectTab(showing)
  const stats = requested === 'leaderboard' ? 'leaderboard' : 'stats'
  if (profile && isStats(requested)) {
    if (!statsWindow.open) statsWindow.showModal()
  } else if (statsWindow.open) statsWindow.close()
  const work = requested === 'community' ? 'community' : 'contributions'
  selectStats(stats)
  selectWork(work)
  $('leaderboard').hidden = stats !== 'leaderboard'
  $('personal-stats').hidden = stats === 'leaderboard'
  $('community-panel').hidden = work !== 'community'
  $('contributions-panel').hidden = work === 'community'
  const pane = $('workspace-content')
  if (pane.dataset.current !== requested) pane.scrollTop = 0
  pane.dataset.current = requested
  if (!profile) return
  if (showing === 'shop') loadShop()
  if (requested === 'leaderboard') import('./leaderboard.js').catch(() => { $('leader-status').textContent = 'Rankings could not be loaded.' })
  if (requested === 'contributions' && !workLoaded) loadWork(true)
  if (requested === 'community' && !communityLoaded && !communityRequest) loadCommunity(true)
  if (requested === 'stats') loadStats()
}
$('helper').addEventListener('helper-mode', () => showTasks($('tabs').querySelector('[aria-selected="true"]')?.dataset.show))
addEventListener('hashchange', () => { if (!openAvatarLink()) crossfade(tabs) })
if (!openAvatarLink()) {
  tabs()
  load()
}
