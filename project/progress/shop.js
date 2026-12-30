import { $, art, call, count, make, post, signInBox, whoami } from './contributor.js'
import { FACES, portrait, square, stored, tint, tinted } from './portrait.js'
import { avatar, emblem, readLook } from './avatar.js'
import { backdrop, profilePortrait } from './avatar-shop.js'
import { applyChoice, preview, quote, stock } from './shop-stock.js'
import { workspaceTabs } from './workspace-tabs.js'
import { showHeaderAccount, watchHeaderAccount } from './site-header.js'
import { API_TOKENS_PER_CONTRIBUTOR_TOKEN, ASTRA_TOKEN_MULTIPLIER, FABLE_TOKEN_MULTIPLIER, AVATAR_WELCOME_TOKENS } from '../tools/contribute/shop.js'

const shelves = stock(FACES)
const guest = { shown: 'Your name', pic: 'face:panda', look: { background: 'courtyard' } }
const popup = $('shop-preview'), login = $('shop-login'), action = $('shop-action')
const selectTab = workspaceTabs($('shop-tabs'), mode => { location.hash = mode })
function category() {
  const requested = location.hash.slice(1)
  if (['account', 'posters', 'welcome'].includes(requested)) return 'account'
  return Object.hasOwn(shelves, requested) ? requested : 'avatars'
}
const amount = (item, n) => count(n) + (item.slot ? (n === 1 ? ' coin' : ' coins') : (n === 1 ? ' credit' : ' credits'))
let person, selected, saving = false, accountFailed = false
let freeCount = 12, welcome = location.hash === '#welcome'

$('shop-rates').textContent = 'Start with ' + count(AVATAR_WELCOME_TOKENS) + ' credits. Earn 1 credit per ' +
  count(API_TOKENS_PER_CONTRIBUTOR_TOKEN) + ' AI tokens shared. Astra earns ' + ASTRA_TOKEN_MULTIPLIER +
  ' times that rate and Fable earns ' + FABLE_TOKEN_MULTIPLIER + ' times. Fractions carry over.'

function drawAccount() {
  const wallet = person?.earned_tokens
  $('current-look').hidden = !person
  if (person) {
    const name = make('span', '', person.shown)
    $('current-look').replaceChildren(profilePortrait(person), name, art(emblem(readLook(person.look).emblem)))
  } else $('current-look').replaceChildren()
  $('shop-signin').hidden = Boolean(person)
  $('shop-balance').textContent = wallet ? count(wallet.left) + ' available' : person ? 'Balance unavailable' : 'Free previews'
  $('account-note').textContent = welcome && wallet?.welcome
    ? 'Welcome! Your account includes ' + count(wallet.welcome) + ' Kowloon Credits.' : ''
  const totals = $('token-breakdown')
  totals.hidden = !wallet
  totals.replaceChildren()
  if (wallet) {
    for (const [label, value] of [['Welcome bonus', wallet.welcome || 0], ['From shared AI tokens', wallet.earned - (wallet.welcome || 0) - (wallet.interactive || 0)], ['Interactive reviews', wallet.interactive || 0], ['Spent', wallet.spent]]) {
      totals.append(make('dt', '', label), make('dd', '', count(value)))
    }
  }
  const pending = person?.avatar_new
  $('own-state').replaceChildren(...(pending ? [portrait(pending, 36), 'Awaiting review. Your current picture stays visible until approval.']
    : stored(person?.pic) ? ['Your own photo is in use.'] : []))
}

function sample(item) {
  if (item.kind === 'face') return portrait(item.id, 66)
  if (item.kind === 'emblem') return art(emblem(item.key, 52))
  if (item.slot) return art(avatar({ [item.slot]: item.key }, 66))
  if (item.kind === 'colour') {
    const bubble = make('span', 'speech-sample', 'Hello')
    bubble.style.color = item.key
    return bubble
  }
  const scene = make('span', 'background-sample')
  backdrop(scene, item.key)
  if (item.video) scene.append(make('span', '', 'Motion'))
  return scene
}

function tile(item) {
  const { owned, price, inUse } = quote(person, item)
  const label = inUse ? 'In use' : owned ? 'Owned' : price ? amount(item, price) : 'Free'
  const button = Object.assign(make('button', 'shop-item'), { type: 'button', ariaHasPopup: 'dialog' })
  button.dataset.item = item.id
  if (inUse || owned) button.dataset.owned = inUse ? 'active' : 'yes'
  const picture = make('span', 'sample')
  picture.setAttribute('aria-hidden', 'true')
  picture.append(sample(item))
  button.append(picture, make('b', '', item.name), make('small', '', label))
  button.onclick = () => {
    selected = item
    $('item-error').textContent = ''
    drawPreview()
    popup.showModal()
  }
  return button
}

function drawShelves() {
  const tab = category(), coins = person?.coins
  selectTab(tab)
  $('shop-counter').hidden = tab !== 'account'
  $('shop-goods').hidden = tab === 'account'
  if (tab === 'account') return
  $('shop-goods').setAttribute('aria-labelledby', 'shop-' + tab + '-tab')
  const root = $('shop-items')
  root.dataset.category = tab
  root.replaceChildren()
  $('shop-upload').hidden = !person || tab !== 'avatars'
  $('shelf-info').textContent = {
    avatars: 'Select an avatar to preview it beside your name.',
    backgrounds: 'Preview a scene behind your profile picture. Motion previews start when you open them.',
    colours: 'See how your name and messages will look in a speech bubble.',
    accessories: (coins ? count(coins.left) + ' coins available. ' : '') +
      'Accepted contributions earn separate coins for name emblems and the little figure on your profile.',
  }[tab]
  for (const { title, goods } of shelves[tab]) {
    const group = make('section'), grid = make('div', 'goods-grid')
    group.append(make('h2', '', title), grid)
    const more = Object.assign(make('button', 'ghost more-portraits'), { type: 'button' })
    function append(from, to) {
      grid.append(...goods.slice(from, to).map(tile))
      more.hidden = goods.length <= to
      more.textContent = 'Show ' + Math.min(24, Math.max(0, goods.length - to)) + ' more portraits'
    }
    append(0, freeCount)
    if (goods.length > freeCount) {
      more.onclick = () => {
        const previous = freeCount
        freeCount += 24
        append(previous, freeCount)
        grid.children[previous].focus()
      }
      group.append(more)
    }
    root.append(group)
  }
}

// Tiles only preview a choice. Spending requires a separate, explicitly priced action.
function drawPreview() {
  const item = selected
  const { price, left, inUse, owned } = quote(person, item)
  const next = preview(person || guest, item), look = readLook(next.look)
  $('item-title').textContent = item.name
  const panel = make('div', 'profile-preview')
  const label = make('div', 'preview-bubble'), name = make('b', '', next.shown)
  label.append(name, art(emblem(look.emblem, 23)))
  if (item.kind === 'colour') label.append(make('span', '', 'See you on Kwong Ming Street!'))
  tinted(label, name, tint(next))
  panel.append(item.slot && item.slot !== 'emblem' ? art(avatar(look, 82)) : portrait(next.pic, 76), label)
  backdrop(panel, look.background, true)
  $('preview-look').replaceChildren(panel)
  const unavailable = !Number.isFinite(left)
  const short = !unavailable && price > left
  const verb = item.slot ? (inUse ? 'Remove' : 'Wear') : 'Use'
  const currency = item.slot ? 'coins' : 'Kowloon Credits'
  action.hidden = Boolean(!item.slot && inUse)
  action.disabled = saving || accountFailed || Boolean(person && price && (unavailable || short))
  action.textContent = !person ? 'Sign in to choose' : price ? 'Redeem for ' + amount(item, price) : verb + ' ' + item.name
  $('item-terms').textContent = accountFailed
    ? 'We could not check your balance. Please try again shortly.'
    : !person
    ? (price ? count(price) + ' ' + currency + '. ' : 'Free. ') + 'Sign in to keep this on your profile.'
    : price && unavailable ? 'Your balance is unavailable. Please try again later.'
    : short ? 'You have ' + amount(item, left) + '. You need ' + count(price - left) + ' more.'
    : price ? 'Use ' + count(price) + ' ' + currency + ' to add this to your collection and apply it now. ' +
      'You will have ' + amount(item, left - price) + ' left.'
    : inUse ? 'Currently in use.' : owned ? 'Already yours. You can use it again for free.' : 'This is free to use.'
}

function refresh(personData) {
  if (saving) return
  const display = data => data && [data.name, data.shown, data.pic, data.look, data.colour, data.avatar_new, data.earned_tokens, data.coins]
  const changed = accountFailed || JSON.stringify(display(person)) !== JSON.stringify(display(personData))
  person = personData
  accountFailed = false
  showHeaderAccount(person)
  if (!changed) return
  drawAccount()
  drawShelves()
  if (popup.open) drawPreview()
}

function signin() {
  const say = message => { $('signin-status').textContent = message }
  say('')
  signInBox($('signin'), async created => {
    try {
      const signedIn = await whoami()
      if (!signedIn) return say('Please sign in again.')
      welcome = Boolean(created)
      refresh(signedIn)
      login.close()
    } catch (error) { say(error.message) }
  }, say)
  $('signin').querySelector('a').addEventListener('click', event => {
    if (event.currentTarget.hasAttribute('href')) {
      try { sessionStorage.setItem('shop-google', String(Date.now())) } catch {}
    }
  })
  login.showModal()
}

action.onclick = async () => {
  if (saving) return
  if (!person) return signin()
  const item = selected, removing = item.slot && quote(person, item).inUse
  let bought = false
  saving = action.disabled = true
  $('item-error').textContent = ''
  try {
    const updated = await applyChoice(person, item, post, next => {
      bought = true
      person = next
      showHeaderAccount(next)
      drawAccount()
      drawShelves()
    })
    saving = false
    popup.close()
    refresh(updated)
    $('shop-status').textContent = item.name + (removing ? ' removed.' : ' is now in use.')
    document.querySelector('[data-item="' + item.id + '"]')?.focus({ preventScroll: true })
  } catch (error) {
    saving = false
    if (error.status === 401) refresh(null)
    $('item-error').textContent = (bought ? 'Added to your collection. You can apply it again for free. ' : '') + error.message
    drawPreview()
  }
}
popup.oncancel = event => { if (saving) event.preventDefault() }
for (const box of [popup, login]) {
  box.querySelector('[data-close]').onclick = () => { if (!saving) box.close() }
}
popup.onclose = () => $('preview-look').replaceChildren()
$('compare-views').onclick = () => $('shop-views').showModal()
$('shop-signin').onclick = signin
document.querySelector('.site-header-profile').addEventListener('click', event => {
  if (!person) { event.preventDefault(); signin() }
})

$('own-picture').onchange = async event => {
  const input = event.target, file = input.files[0]
  if (!file || !person || saving) return
  saving = input.disabled = true
  $('own-state').textContent = 'Sending your profile photo...'
  try {
    const body = new FormData()
    const picture = await square(file)
    if (!picture) throw Error('Please choose another photo.')
    body.append('image', picture, 'picture')
    const result = await call('avatar', { method: 'POST', body })
    person = { ...person, avatar_new: result.avatar_new }
    drawAccount()
  } catch (error) {
    $('own-state').textContent = error.message || 'That file could not be read as a picture.'
  } finally {
    input.value = ''
    saving = input.disabled = false
    if (popup.open) drawPreview()
  }
}

function selectShelf() {
  $('shop-status').textContent = ''
  drawShelves()
  $('shop-content').scrollTop = 0
  if (location.hash === '#posters') $('posters').scrollIntoView({ block: 'nearest' })
}
addEventListener('hashchange', selectShelf)
selectShelf()
watchHeaderAccount(refresh, () => {
  accountFailed = true
  $('shop-balance').textContent = 'Balance unavailable'
  $('account-note').textContent = 'You can still preview items. We will check again shortly.'
  if (popup.open) drawPreview()
})
