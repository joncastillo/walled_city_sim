import { $, count, make, post } from './contributor.js'
import { FACES, portrait } from './portrait.js'
import { readLook } from './avatar.js'
import { avatarItems, backgrounds } from '../tools-project/contribute/shop.js'

const nameOf = seed => /^f\d+$/.test(seed) ? 'Portrait ' + seed.slice(1) : seed[0].toUpperCase() + seed.slice(1)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

export function backdrop(node, key, animate = false) {
  const item = Object.hasOwn(backgrounds, key) && backgrounds[key]
  node.classList.add('profile-backdrop')
  if (!item) return
  if (item.fill) node.style.backgroundImage = item.fill
  if (item.image) node.style.backgroundImage = "url('" + item.image + "')"
  if (item.video && animate && !reducedMotion.matches) {
    const video = Object.assign(make('video'), { src: item.video, muted: true, autoplay: true,
      loop: true, playsInline: true, poster: item.image, preload: 'metadata' })
    video.setAttribute('aria-hidden', 'true')
    node.prepend(video)
  }
}

export function profilePortrait(data) {
  const box = make('span', 'relative isolate inline-flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line')
  const face = portrait(data.pic, 52)
  face.classList.add('relative', 'z-10')
  box.append(face)
  const look = readLook(data.look)
  backdrop(box, look.background, true)
  return box
}

export function drawShop(data, freeOnly, saved) {
  const root = $('shop-items'), balance = data.earned_tokens || { left: 0, owned: [] }
  const look = readLook(data.look)
  let pending
  $('shop-balance').hidden = freeOnly
  $('shop-balance').textContent = data.earned_tokens ? count(balance.left) + ' Contributor Tokens available' : 'Token balance unavailable'
  $('shop-rates').hidden = freeOnly || !data.earned_tokens
  const start = balance.rate_since && new Date(balance.rate_since).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })
  $('shop-rates').textContent = start
    ? 'From ' + start + ' (UTC), 10 contributed tokens earn 1 coupon, or 1.5 with Fable or Astra. Earlier coupons keep their value.'
    : 'Each contributed token earns 1 coupon, or 1.5 with Fable or Astra.'
  $('shop-upload').hidden = freeOnly
  $('shop-title').textContent = freeOnly ? 'Choose your look' : 'Avatar shop'

  function preview() {
    const view = $('shop-preview'), action = $('shop-action')
    const pic = pending?.kind === 'face' ? 'face:' + pending.key : data.pic
    const colour = pending?.kind === 'colour' ? pending.key : data.colour
    const background = pending?.kind === 'background' ? pending.key : look.background
    const panel = make('div', 'relative isolate flex min-h-24 items-center justify-center gap-3 overflow-hidden rounded-lg border border-line p-4')
    const label = make('span', 'relative z-10 rounded-full bg-black/70 px-3 py-1 font-semibold', data.shown)
    if (colour) label.style.color = colour
    const avatar = portrait(pic, 62)
    avatar.classList.add('relative', 'z-10')
    panel.append(avatar, label)
    backdrop(panel, background, true)
    view.replaceChildren(panel)
    action.hidden = !pending
    if (!pending) return
    const selected = pending, tokenKey = selected.kind + ':' + selected.key
    const price = selected.price && !balance.owned.includes(tokenKey) ? selected.price : 0
    action.disabled = price > balance.left
    action.textContent = price ? 'Redeem ' + count(price) + ' tokens for ' + selected.name : 'Use ' + selected.name
    action.onclick = async () => {
      action.disabled = true
      try {
        if (price) await post('buy', { item: tokenKey })
        const next = await post('profile', { [selected.kind]: selected.key })
        await saved(next)
      } catch (error) {
        $('shop-status').textContent = error.message
        action.disabled = false
      }
    }
  }

  function group(title, kind, entries) {
    const panel = make('div'), legend = make('h3', 'mb-2 text-sm font-semibold text-amber', title)
    const tiles = make('div', 'flex flex-wrap gap-2')
    for (const [key, item] of entries) {
      const selected = kind === 'face' ? data.pic === 'face:' + key : kind === 'colour' ? data.colour === key : look.background === key
      const title = selected ? 'In use' : balance.owned.includes(kind + ':' + key) ? 'Owned' : item.price ? count(item.price) + ' tokens' : ''
      const tile = Object.assign(make('button', 'min-w-20 rounded-lg border p-1.5 text-center text-xs ' +
        (selected ? 'border-amber bg-panel' : 'border-line hover:bg-panel')), { type: 'button', ariaPressed: String(selected) })
      if (kind === 'face') {
        tile.append(portrait('face:' + key, 42))
      } else if (kind === 'colour') {
        const swatch = make('span', 'mx-auto block h-8 w-8 rounded-full ring-1 ring-white/25')
        swatch.style.backgroundColor = key
        tile.append(swatch)
      } else {
        const sample = make('span', 'mx-auto block h-10 w-20 rounded')
        backdrop(sample, key)
        tile.append(sample)
      }
      tile.append(make('span', 'mt-1 block', item.name), ...(title ? [make('span', 'block text-muted', title)] : []))
      tile.onclick = () => { pending = { key, kind, ...item }; preview() }
      tiles.append(tile)
    }
    panel.append(legend, tiles)
    return panel
  }

  const face = FACES.map(seed => [seed, { name: nameOf(seed) }])
  const basic = data.colours.map(colour => [colour, { name: colour.toUpperCase() }])
  const freeBackgrounds = Object.entries(backgrounds).filter(([, item]) => !item.price)
  const free = group('Free avatars', 'face', face.slice(0, 16))
  if (!freeOnly) {
    const more = make('details', 'mt-2')
    more.append(make('summary', 'cursor-pointer text-sm text-muted', 'More free avatars'), group('Free portraits', 'face', face.slice(16)))
    free.append(more)
  }
  root.replaceChildren(free, group('Basic colours', 'colour', basic), group('Free backgrounds', 'background', freeBackgrounds))
  if (!freeOnly) {
    const premium = kind => Object.entries(avatarItems).filter(([key]) => key.startsWith(kind + ':')).map(([key, item]) => [key.split(':')[1], item])
    root.append(group('Premium avatars', 'face', premium('face')), group('Premium colours', 'colour', premium('colour')),
      group('Premium backgrounds', 'background', premium('background').filter(([, item]) => !item.video)),
      group('Video backgrounds', 'background', premium('background').filter(([, item]) => item.video)))
  }
  preview()
}
