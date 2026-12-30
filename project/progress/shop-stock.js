// The service sets prices and checks purchases. Never infer ownership from a preview.
import { avatarItems, backgrounds, characterAvatars, COLOURS, items, SLOTS } from '../tools/contribute/shop.js'
import { readLook } from './avatar.js'

const free = (kind, key, name) => ({ kind, key, name, id: kind + ':' + key, price: 0 })
const portraitName = seed => /^f\d+$/.test(seed) ? 'Portrait ' + seed.slice(1) : seed[0].toUpperCase() + seed.slice(1)

export function stock(faces) {
  const premium = Object.entries(avatarItems).map(([id, item]) => {
    const [kind, key] = id.split(':')
    return { ...item, id, kind, key }
  })
  const accessories = Object.entries(items).map(([id, item]) => ({ ...item, id, key: id, kind: item.slot }))
  const shelf = (title, goods) => ({ title, goods })
  return {
    avatars: [
      shelf('Featured avatars', premium.filter(item => item.kind === 'face' && Object.hasOwn(characterAvatars, item.key))),
      shelf('Illustrated avatars', premium.filter(item => item.kind === 'face' && !Object.hasOwn(characterAvatars, item.key))),
      shelf('Free avatars', [
        ...Object.entries(characterAvatars).filter(([, item]) => !item.price)
          .map(([key, item]) => free('face', key, item.name)),
        ...faces.map(key => free('face', key, portraitName(key))),
      ]),
    ],
    backgrounds: [
      shelf('Still backgrounds', premium.filter(item => item.kind === 'background' && !item.video)),
      shelf('Animated backgrounds', premium.filter(item => item.video)),
      shelf('Free backgrounds', Object.entries(backgrounds).filter(([, item]) => !item.price)
        .map(([key, item]) => free('background', key, item.name))),
    ],
    colours: [
      shelf('Speech bubble colours', premium.filter(item => item.kind === 'colour')),
      shelf('Free colours', COLOURS.map(key => free('colour', key, key.toUpperCase()))),
    ],
    accessories: [
      shelf('Name emblems', accessories.filter(item => item.slot === 'emblem')),
      shelf('Outfits and accessories', accessories.filter(item => item.slot !== 'emblem')),
    ],
  }
}

export function quote(person, item) {
  const wallet = item.slot ? 'coins' : 'earned_tokens'
  const balance = person?.[wallet]
  const owned = !!balance?.owned.includes(item.id)
  const look = readLook(person?.look)
  const inUse = item.kind === 'face' ? person?.pic === item.id
    : item.kind === 'colour' ? person?.colour === item.key : look[item.kind] === item.key
  const price = owned || inUse ? 0 : item.price
  return { wallet, owned, inUse, price, left: balance?.left }
}

export function preview(person, item) {
  const look = { ...readLook(person.look) }
  if (item.kind === 'face') return { ...person, pic: item.id }
  if (item.kind === 'colour') return { ...person, colour: item.key }
  if (item.slot && look[item.slot] === item.key) delete look[item.slot]
  else look[item.kind] = item.key
  return { ...person, look }
}

// Buying and applying are separate operations. Keep a successful purchase even if saving
// the profile fails, so the next attempt only applies the item the contributor now owns.
export async function applyChoice(person, item, post, purchased) {
  const { price, wallet, left, inUse } = quote(person, item)
  if (inUse && !item.slot) return person
  if (price) {
    if (!Number.isFinite(left) || price > left) throw Error('Check your balance before continuing.')
    const balance = await post('buy', { item: item.id })
    person = { ...person, [wallet]: balance }
    purchased(person)
  }
  if (!item.slot) return post('profile', { [item.kind]: item.key })
  const { look } = preview(person, item)
  const outfit = Object.fromEntries(SLOTS.filter(slot => look[slot]).map(slot => [slot, look[slot]]))
  const saved = await post('wear', outfit)
  return { ...person, look: saved.look }
}
